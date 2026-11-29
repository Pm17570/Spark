import fs from 'node:fs';
import path from 'node:path';
import { isAdmin, noAdmin } from '@/lib/auth';
import { UPLOAD_DIR } from '@/lib/db';
import { makeZip } from '@/lib/zip';

export const dynamic = 'force-dynamic';

// ดาวน์โหลดรูปประกอบโจทย์ทั้งหมดเป็นไฟล์ .zip (เฉพาะแอดมินหลัก)
export async function GET() {
  if (!(await isAdmin())) return noAdmin();
  const files = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).filter((f) => /^[a-f0-9]{16}\.(png|jpg|jpeg|gif|webp)$/.test(f)) : [];
  const zip = makeZip(files.map((f) => ({ name: f, data: fs.readFileSync(path.join(UPLOAD_DIR, f)) })));
  const d = new Date();
  const name = `spark-images-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.zip`;
  return new Response(zip, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store' } });
}
