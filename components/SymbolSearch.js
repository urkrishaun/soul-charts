'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import SymbolPicker from './SymbolPicker';

// Renders `trigger(open)` in place and the search dialog in a portal. If a chart is in real full screen,
// the dialog is mounted inside the full-screen element, otherwise the browser would hide it.
export default function SymbolSearch({ trigger, sources, onPick }) {
  const [open, setOpen] = useState(false);
  const host =
    open && typeof document !== 'undefined' ? document.fullscreenElement || document.webkitFullscreenElement || document.body : null;
  return (
    <>
      {trigger(() => setOpen(true))}
      {open && host && createPortal(<SymbolPicker sources={sources} onPick={onPick} onClose={() => setOpen(false)} />, host)}
    </>
  );
}
