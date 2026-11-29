import fs from 'node:fs';
import path from 'node:path';
import { json, fail, isAdmin, noAdmin } from '@/lib/auth';
import { UPLOAD_DIR } from '@/lib/db';

export const dynamic = 'force-dynamic';

const NAME = /^[a-f0-9]{16}\.(png|jpg|jpeg|gif|webp)$/;
const isImage = (b) =>
  b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || (b[0] === 0xff && b[1] === 0xd8) ||
  b.slice(0, 3).toString() === 'GIF' || (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP');

// กู้คืนรูปประกอบโจทย์: เลือกไฟล์รูปหลายไฟล์พร้อมกัน (ต้องใช้ชื่อไฟล์เดิมที่ระบบตั้งไว้)
export async function POST(req) {
  if (!(await isAdmin())) return noAdmin();
  let form;
  try { form = await req.formData(); } catch { return fail('อ่านไฟล์ไม่ได้'); }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let saved = 0;
  const skipped = [];
  for (const f of form.getAll('files')) {
    if (!f || typeof f === 'string') continue;
    const name = String(f.name || '').split(/[\\/]/).pop();
    if (!NAME.test(name) || f.size > 5 * 1024 * 1024) { skipped.push(name); continue; }
    const buf = Buffer.from(await f.arrayBuffer());
    if (!isImage(buf)) { skipped.push(name); continue; }
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    saved++;
  }
  return json({ saved, skipped });
}
