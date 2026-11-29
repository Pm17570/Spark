import { isAdmin, noAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// ดาวน์โหลดสำเนาฐานข้อมูลทั้งก้อน (เฉพาะแอดมินหลัก)
export async function GET() {
  if (!(await isAdmin())) return noAdmin();
  db().pragma('wal_checkpoint(TRUNCATE)');
  const buf = db().serialize();
  const d = new Date();
  const name = `spark-backup-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.db`;
  return new Response(buf, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store' } });
}
