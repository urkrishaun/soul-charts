'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Click-to-open menu. The menu is positioned with `fixed` so it is never clipped by scrolling
// containers. `trigger(open)` renders the button; children can be a node or (close) => node.
export default function Popover({ trigger, children, align = 'left', className = '' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const t = ref.current.getBoundingClientRect();
        const mw = menuRef.current.offsetWidth;
    const mh = menuRef.current.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const side = align === 'side' && vw > 820;
    let left;
    let top;
    if (side) {
      left = t.right + 10;
      top = t.top;
    } else if (align === 'right') {
      left = t.right - mw;
      top = t.bottom + 8;
    } else {
      left = t.left;
      top = t.bottom + 8;
    }
    left = Math.max(8, Math.min(left, vw - mw - 8));
    if (top + mh > vh - 8) {
      top = side ? Math.max(8, vh - mh - 8) : Math.max(8, t.top - mh - 8);
    }
    setPos({ left, top });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className={`pop ${className}`} ref={ref}>
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && (
        <div
          ref={menuRef}
          className="pop-menu"
          style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? 'visible' : 'hidden' }}
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}
