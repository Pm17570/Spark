import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { json, fail, isAdmin, noAdmin } from '@/lib/auth';
import { db, DATA_DIR } from '@/lib/db';
import { getSetting } from '@/lib/repo';

export const dynamic = 'force-dynamic';

// กู้คืนฐานข้อมูลจากไฟล์ .db ที่สำรองไว้ (เฉพาะแอดมินหลัก)
// - รหัสผ่านแอดมินปัจจุบันถูกคงไว้ (ไม่ถูกเขียนทับด้วยรหัสในไฟล์เก่า)
// - ก่อนแทนที่ จะเก็บสำเนาข้อมูลปัจจุบันไว้ที่ data/spark.before-restore-*.db
export async function POST(req) {
  if (!(await isAdmin())) return noAdmin();
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 4096 || buf.length > 300 * 1024 * 1024) return fail('ขนาดไฟล์ไม่ถูกต้อง');
  if (buf.slice(0, 15).toString() !== 'SQLite format 3') return fail('นี่ไม่ใช่ไฟล์ฐานข้อมูล SQLite (.db)');

  const tmp = path.join(DATA_DIR, `restore-${Date.now()}.tmp.db`);
  fs.writeFileSync(tmp, buf);
  let counts;
  try {
    const t = new Database(tmp);
    try {
      const names = new Set(t.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
      for (const need of ['exams', 'participants', 'settings']) if (!names.has(need)) throw new Error(`ไม่พบตาราง ${need}`);
      if (t.pragma('integrity_check', { simple: true }) !== 'ok') throw new Error('ไฟล์เสียหาย');
      const keep = getSetting('admin_hash');
      const up = t.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
      if (keep) up.run('admin_hash', keep);
      const sec = getSetting('session_secret'); // คงกุญแจเซสชันปัจจุบัน ไม่ให้แอดมินที่ล็อกอินอยู่หลุด
      if (sec) up.run('session_secret', sec);
      up.run('seeded', '1');
      counts = { exams: t.prepare('SELECT COUNT(*) c FROM exams').get().c, participants: t.prepare('SELECT COUNT(*) c FROM participants').get().c };
    } finally {
      t.close();
    }
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    return fail(`ไฟล์สำรองใช้ไม่ได้: ${e.message}`);
  }

  // สำเนาข้อมูลปัจจุบันไว้ก่อน → ปิดฐานข้อมูล → แทนที่ไฟล์ → เปิดใหม่ (สร้างตารางที่เพิ่มมาใหม่ให้อัตโนมัติ)
  const cur = db();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(DATA_DIR, `spark.before-restore-${stamp}.db`), cur.serialize());
  cur.close();
  globalThis.__sparkDb = undefined;
  const main = path.join(DATA_DIR, 'spark.db');
  fs.rmSync(main + '-wal', { force: true });
  fs.rmSync(main + '-shm', { force: true });
  fs.copyFileSync(tmp, main);
  fs.rmSync(tmp, { force: true });
  db();
  return json({ ok: true, ...counts });
}
