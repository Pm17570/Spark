'use client';
// พรีวิวข้อสอบแบบที่ผู้เข้าสอบเห็น (ใช้ข้อมูลที่กำลังแก้อยู่ แม้ยังไม่ได้บันทึก) — ไม่บันทึกคำตอบลงฐานข้อมูล
import { useMemo, useState } from 'react';
import PaperView from '../PaperView';
import { studentPaper } from '@/lib/exam';
import { gradeAttempt } from '@/lib/grade';
import { examCounts, partWarnings, allParts } from '@/lib/model';

export default function Preview({ exam }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [key, setKey] = useState(0);
  const paper = useMemo(() => {
    try { return studentPaper({ ...exam, shuffle: false }, 'preview'); } catch { return null; }
  }, [exam]);
  const warns = useMemo(() => allParts(exam).filter((x) => partWarnings(x.p).length).map((x) => ({ full: x.full, w: partWarnings(x.p) })), [exam]);
  if (!paper) return <div className="alert bad">แสดงพรีวิวไม่ได้ — ข้อมูลข้อสอบยังไม่ครบ</div>;
  const c = examCounts(exam);

  function check() {
    try { setResult(gradeAttempt({ ...exam, shuffle: false }, answers, {})); } catch { setResult(null); }
  }
  const badge = (id) => {
    if (!result) return null;
    const r = result.parts[id];
    if (!r) return null;
    if (r.needsManual) return <span className="badge warn">ตรวจเอง</span>;
    return <span className={'badge ' + (r.score >= r.max ? 'ok' : r.score > 0 ? 'warn' : 'bad')}>{r.score}/{r.max}</span>;
  };

  return (
    <div>
      <div className="card flat row between">
        <div><b>👁 โหมดพรีวิว</b> <span className="small muted">— หน้าตาเหมือนที่ผู้เข้าสอบเห็น ({c.subjects} วิชา · {c.parts} ข้อย่อย · {c.points} คะแนน) · คำตอบที่ลองทำไม่ถูกบันทึก</span></div>
        <div className="row">
          <button className="btn sm" onClick={check}>✔ ลองตรวจคำตอบที่ทำ</button>
          <button className="btn sm" onClick={() => { setAnswers({}); setResult(null); setKey((k) => k + 1); }}>ล้างคำตอบ</button>
        </div>
      </div>
      {warns.length > 0 && <div className="alert" style={{ marginBottom: 12 }}>⚠ มี {warns.length} ข้อที่ตั้งค่าไม่ครบ: {warns.slice(0, 4).map((x) => `${x.full} (${x.w.join(', ')})`).join(' · ')}{warns.length > 4 ? ' …' : ''}</div>}
      {result && <div className="alert ok" style={{ marginBottom: 12 }}>ผลลองตรวจ: <b>{result.score}/{result.max}</b> คะแนน{result.pending > 0 ? ` (มี ${result.pending} ข้อรอตรวจเอง)` : ''}</div>}
      <div className="preview-frame">
        <PaperView key={key} paper={paper} answers={answers} onAnswer={(id, v) => { setAnswers((a) => ({ ...a, [id]: v })); setResult(null); }} badge={badge} />
      </div>
    </div>
  );
}
