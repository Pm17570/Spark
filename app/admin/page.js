'use client';
import { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/admin/AdminShell';
import { api, fmtDT } from '@/lib/client';
import { PHASE } from '@/lib/model';
import { useStaff } from '@/components/admin/StaffContext';

function List() {
  const isAdmin = useStaff().role === 'admin';
  const [exams, setExams] = useState(null);
  const [title, setTitle] = useState('');
  const [err, setErr] = useState('');
  const [storage, setStorage] = useState(null);
  const [rmsg, setRmsg] = useState(null);
  const load = useCallback(async () => {
    const r = await api('/api/admin/exams');
    if (r.ok) { setExams(r.data.exams); setStorage(r.data.storage || null); } else setErr(r.error);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  async function create(sample) {
    const r = await api('/api/admin/exams', { method: 'POST', body: sample ? { sample: true } : { title: title || 'ข้อสอบใหม่' } });
    if (r.ok) location.href = `/admin/exams/${r.data.id}`; else setErr(r.error);
  }
  async function restore(ev) {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    if (!confirm(`กู้คืนจากไฟล์ “${f.name}”?\n\nข้อสอบ/รายชื่อ/คำตอบทั้งหมดที่มีอยู่ตอนนี้จะถูกแทนที่ด้วยข้อมูลในไฟล์ (ระบบเก็บสำเนาข้อมูลปัจจุบันไว้ในโฟลเดอร์ data ให้) รหัสผ่านแอดมินปัจจุบันจะไม่เปลี่ยน`)) return;
    setRmsg({ ok: true, t: 'กำลังกู้คืน…' });
    try {
      const r = await fetch('/api/admin/restore', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: f });
      const d = await r.json();
      setRmsg(r.ok ? { ok: true, t: `กู้คืนสำเร็จ: ข้อสอบ ${d.exams} · ผู้เข้าสอบ ${d.participants}` } : { ok: false, t: d.error || 'กู้คืนไม่สำเร็จ' });
      if (r.ok) load();
    } catch { setRmsg({ ok: false, t: 'กู้คืนไม่สำเร็จ' }); }
  }
  async function restoreImages(ev) {
    const fs_ = [...(ev.target.files || [])];
    ev.target.value = '';
    if (!fs_.length) return;
    const fd = new FormData();
    fs_.forEach((f) => fd.append('files', f));
    setRmsg({ ok: true, t: `กำลังอัปโหลดรูป ${fs_.length} ไฟล์…` });
    try {
      const r = await fetch('/api/admin/restore-images', { method: 'POST', body: fd });
      const d = await r.json();
      setRmsg(r.ok ? { ok: d.skipped.length === 0, t: `กู้คืนรูปแล้ว ${d.saved} ไฟล์${d.skipped.length ? ` · ข้าม ${d.skipped.length} ไฟล์ (ชื่อไม่ตรงรูปแบบ): ${d.skipped.slice(0, 5).join(', ')}` : ''}` } : { ok: false, t: d.error || 'กู้คืนรูปไม่สำเร็จ' });
    } catch { setRmsg({ ok: false, t: 'กู้คืนรูปไม่สำเร็จ' }); }
  }
  async function del(e) {
    if (!confirm(`ลบข้อสอบ "${e.title}" พร้อมผู้เข้าสอบและคำตอบทั้งหมด? ย้อนกลับไม่ได้`)) return;
    await api(`/api/admin/exams/${e.id}`, { method: 'DELETE' });
    load();
  }
  return (
    <div className="wrap">
      <h1>ข้อสอบทั้งหมด</h1>
      {storage && !storage.ok && <div className="alert bad" style={{ marginBottom: 12 }}>⚠ <b>ข้อมูลอาจหายตอน deploy ใหม่:</b> {storage.warning}</div>}
      {isAdmin && <div className="card row between"><span className="small muted">สำรองข้อมูล: ดาวน์โหลดฐานข้อมูล (ข้อสอบ + รายชื่อ + คำตอบ + ข้อความ) และรูปประกอบโจทย์ (.zip) เก็บไว้เป็นระยะ</span><a className="btn sm" style={{ textDecoration: 'none' }} href="/api/admin/backup">⬇ สำรองฐานข้อมูล (.db)</a>
        <label className="btn sm" style={{ cursor: 'pointer' }}>⬆ กู้คืนจากไฟล์สำรอง<input type="file" accept=".db,application/octet-stream" onChange={restore} style={{ display: 'none' }} /></label>
        <a className="btn sm" style={{ textDecoration: 'none' }} href="/api/admin/backup-images">⬇ สำรองรูป (.zip)</a>
        <label className="btn sm" style={{ cursor: 'pointer' }}>⬆ กู้คืนรูป (เลือกหลายไฟล์)<input type="file" accept="image/*" multiple onChange={restoreImages} style={{ display: 'none' }} /></label></div>}
      {rmsg && <div className={'alert ' + (rmsg.ok ? 'ok' : 'bad')} style={{ marginBottom: 12 }}>{rmsg.t}</div>}
      {isAdmin && <div className="card row">
        <input className="input grow" placeholder="ชื่อข้อสอบใหม่" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="btn primary" onClick={() => create(false)}>+ สร้างข้อสอบ</button>
        <button className="btn" onClick={() => create(true)}>สร้างข้อสอบตัวอย่าง</button>
      </div>}
      {err && <div className="alert bad">{err}</div>}
      {exams === null ? <p className="muted">กำลังโหลด…</p> : exams.length === 0 ? <div className="card muted center">ยังไม่มีข้อสอบ</div> : exams.map((e) => {
        const [lab, cls] = PHASE[e.phase];
        return (
          <div className="card" key={e.id}>
            <div className="row between">
              <div className="grow"><h3 style={{ margin: 0 }}>{e.title}</h3>
                <div className="small muted">{e.subjects} วิชา · {e.questions} ข้อใหญ่ · {e.parts} ข้อย่อย · {e.points} คะแนน · เวลา {e.durationMin ? `${e.durationMin} นาที` : 'ไม่จำกัด'} · สร้าง {fmtDT(e.createdAt)}</div></div>
              <span className={'badge ' + cls}>{lab}</span>
            </div>
            <div className="row between" style={{ marginTop: 10 }}>
              <div className="small">ผู้เข้าสอบ {e.participants} · เริ่มแล้ว {e.started} · ส่งแล้ว {e.submitted}</div>
              <div className="row"><a className="btn primary sm" href={`/admin/exams/${e.id}`} style={{ textDecoration: 'none' }}>{isAdmin ? 'จัดการ' : 'เข้าดู'}</a>{isAdmin && <button className="btn danger sm" onClick={() => del(e)}>ลบ</button>}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
export default function Page() { return <AdminShell current="exams"><List /></AdminShell>; }
