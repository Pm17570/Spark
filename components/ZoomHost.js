'use client';
// ดับเบิลใช้งานทั้งเว็บ: คลิกรูปใดก็ได้ที่มี data-zoom → เปิดดูเต็มจอ ซูมเข้า-ออก ลากเลื่อนได้
import { useCallback, useEffect, useRef, useState } from 'react';

function Lightbox({ src, onClose }) {
  const [scale, setScale] = useState(1);
  const [nat, setNat] = useState(null);
  const [vp, setVp] = useState({ w: 1000, h: 700 });
  const box = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false); // เพิ่งลากเมาส์ → คลิกที่ตามมาตอนปล่อยเมาส์ต้องไม่ปิดภาพ

  useEffect(() => {
    const upd = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    upd();
    window.addEventListener('resize', upd);
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(6, s * 1.25));
      if (e.key === '-') setScale((s) => Math.max(1, s / 1.25));
    };
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('resize', upd); window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [onClose]);

  const fit = nat ? Math.min(nat.w, vp.w * 0.94, (vp.h * 0.82 * nat.w) / nat.h) : 0;
  const width = fit * scale;
  const zoom = useCallback((f) => setScale((s) => Math.max(1, Math.min(6, s * f))), []);

  return (
    <div className="zoom-bg" onClick={(e) => { if (dragged.current) return; if (e.target === e.currentTarget || e.target === box.current) onClose(); }}>
      <div className="zoom-bar" onClick={(e) => e.stopPropagation()}>
        <button className="btn sm" onClick={() => zoom(1 / 1.25)} aria-label="ซูมออก">－</button>
        <span className="small" style={{ minWidth: 46, textAlign: 'center' }}>{Math.round(scale * 100)}%</span>
        <button className="btn sm" onClick={() => zoom(1.25)} aria-label="ซูมเข้า">＋</button>
        <button className="btn sm" onClick={() => setScale(1)}>พอดีจอ</button>
        <button className="btn sm primary" onClick={onClose}>ปิด ✕</button>
      </div>
      <div
        ref={box}
        className="zoom-box"
        onWheel={(e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12); }}
        onPointerDown={(e) => { if (scale > 1 && box.current) { dragged.current = false; drag.current = { x: e.clientX, y: e.clientY, l: box.current.scrollLeft, t: box.current.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); } }}
        onPointerMove={(e) => { const d = drag.current; if (d && box.current) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) dragged.current = true; box.current.scrollLeft = d.l - (e.clientX - d.x); box.current.scrollTop = d.t - (e.clientY - d.y); } }}
        onPointerUp={() => { drag.current = null; if (dragged.current) setTimeout(() => { dragged.current = false; }, 80); }}
        onPointerCancel={() => { drag.current = null; dragged.current = false; }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          draggable={false}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onDoubleClick={() => setScale((s) => (s > 1 ? 1 : 2.5))}
          style={{ width: width || undefined, maxWidth: 'none', margin: 'auto', background: '#fff', borderRadius: 6, cursor: scale > 1 ? 'grab' : 'zoom-in', visibility: nat ? 'visible' : 'hidden', flex: 'none' }}
        />
      </div>
      <div className="zoom-hint small">ล้อเมาส์/ปุ่ม ＋ － เพื่อซูม · ลากเพื่อเลื่อน · ดับเบิลคลิกเพื่อขยาย · Esc เพื่อปิด</div>
    </div>
  );
}

export default function ZoomHost() {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    const h = (e) => {
      const img = e.target?.closest?.('img[data-zoom]');
      if (!img) return;
      e.preventDefault(); // กันไม่ให้คลิกรูปในตัวเลือกไปติ๊กตัวเลือกด้วย
      e.stopPropagation();
      setSrc(img.currentSrc || img.src);
    };
    document.addEventListener('click', h, true);
    return () => document.removeEventListener('click', h, true);
  }, []);
  const close = useCallback(() => setSrc(null), []);
  return src ? <Lightbox src={src} onClose={close} /> : null;
}
