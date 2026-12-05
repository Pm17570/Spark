'use client';
// ส่วนแสดงข้อสอบ (แท็บวิชา → ปุ่มข้อ → ข้อใหญ่/ข้อย่อย) ใช้ร่วมกันระหว่างหน้าสอบจริงและพรีวิวของแอดมิน
import { useMemo, useState } from 'react';
import Rich from './Rich';
import PartView, { Img, isAnswered } from './PartView';

export default function PaperView({ paper, answers, onAnswer, disabled = false, badge = null }) {
  const [subj, setSubj] = useState(0);
  const [page, setPage] = useState(0);
  const sIdx = Math.min(subj, paper.subjects.length - 1);
  const s = paper.subjects[sIdx];

  // ข้อใหญ่แบบ same = 1 หน้า, แบบ split = 1 หน้าต่อข้อย่อย
  const pages = useMemo(() => {
    const out = [];
    (s?.questions || []).forEach((q, qi) => {
      if (q.layout === 'split' && q.parts.length > 1) q.parts.forEach((p, pi) => out.push({ q, qi, parts: [p], label: `${qi + 1}.${pi + 1}` }));
      else out.push({ q, qi, parts: q.parts, label: `${qi + 1}` });
    });
    return out;
  }, [s]);
  if (!s) return <div className="muted">ยังไม่มีวิชา</div>;
  const pg = pages[Math.min(page, pages.length - 1)] || { parts: [], q: null, qi: 0, label: '' };
  const pageDone = (x) => x.parts.every((p) => isAnswered(p, answers[p.id]));
  const go = (n) => { setPage(n); if (typeof window !== 'undefined' && !disabled) window.scrollTo(0, 0); };

  return (
    <div>
      <div className="subj-tabs">
        {paper.subjects.map((x, i) => {
          const n = x.questions.reduce((m, q) => m + q.parts.length, 0);
          const d = x.questions.reduce((m, q) => m + q.parts.filter((p) => isAnswered(p, answers[p.id])).length, 0);
          return <button key={x.id} className={'subj-tab' + (i === sIdx ? ' cur' : '')} onClick={() => { setSubj(i); setPage(0); }}>{x.title || `วิชา ${i + 1}`} <span className="small">({d}/{n})</span></button>;
        })}
      </div>
      {s.description && <Rich text={s.description} className="muted" />}
      <div className="navs" style={{ margin: '8px 0 14px' }}>
        {pages.map((x, i) => <button key={i} className={'navbtn' + (pageDone(x) ? ' done' : '') + (i === page ? ' cur' : '')} onClick={() => go(i)}>{x.label}</button>)}
      </div>
      {pg.q && (
        <div className="card">
          <div className="row" style={{ marginBottom: 6 }}>
            <span className="qnum">ข้อ {pg.qi + 1}{pg.q.layout === 'split' && pg.parts.length === 1 && pg.q.parts.length > 1 ? ` (ข้อย่อย ${pg.label})` : ''}</span>
            {pg.q.title && <b>{pg.q.title}</b>}
          </div>
          {pg.q.stem && <Rich text={pg.q.stem} />}
          <Img name={pg.q.stemImage} />
          {pg.parts.map((p, i) => (
            <div key={p.id} className="gcard" style={{ marginTop: 12 }}>
              <div className="row between small muted" style={{ marginBottom: 4 }}>
                <span>{pg.q.parts.length > 1 && pg.parts.length > 1 ? <b>{pg.qi + 1}.{i + 1} </b> : null}{p.points !== undefined && p.points !== null ? `(${p.points} คะแนน)` : null}</span>
                {badge && badge(p.id)}
              </div>
              <PartView part={p} value={answers[p.id]} onChange={(v) => onAnswer(p.id, v)} disabled={disabled} />
            </div>
          ))}
        </div>
      )}
      <div className="row between">
        <button className="btn" disabled={page === 0} onClick={() => go(page - 1)}>← ก่อนหน้า</button>
        <button className="btn" disabled={page >= pages.length - 1} onClick={() => go(page + 1)}>ถัดไป →</button>
      </div>
    </div>
  );
}
