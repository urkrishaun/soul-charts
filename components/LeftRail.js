'use client';
import {
  MousePointer2, TrendingUp, ArrowUpRight, AlignJustify, Square, Type, SlidersHorizontal,
  Ruler, Magnet, Lock, Unlock, Eye, EyeOff, Trash2, MoreHorizontal,
} from 'lucide-react';
import Popover from './Popover';

const TOOLS = [
  ['cursor', MousePointer2, 'Cursor (Esc)'],
  ['trend', TrendingUp, 'Trend line'],
  ['arrow', ArrowUpRight, 'Arrow'],
  ['hline', AlignJustify, 'Horizontal line'],
  ['rect', Square, 'Rectangle'],
  ['text', Type, 'Text label'],
  ['fib', SlidersHorizontal, 'Fib retracement'],
  ['measure', Ruler, 'Measure'],
];

export default function LeftRail({
  tool, setTool, magnet, setMagnet, locked, setLocked, hidden, setHidden, onClear, onUndo, onRedo,
}) {
  return (
    <aside className="rail">
      {TOOLS.map(([id, Icon, label]) => (
        <button
          key={id}
          title={label}
          disabled={locked && id !== 'cursor'}
          className={`rail-btn ${tool === id ? 'on' : ''}`}
          onClick={() => setTool(id)}
        >
          <Icon size={19} />
        </button>
      ))}
      <div className="rail-sep" />
      <button
        title="Magnet: snap to candle highs, lows and closes"
        className={`rail-btn ${magnet ? 'on' : ''}`}
        onClick={() => setMagnet(!magnet)}
      >
        <Magnet size={19} />
      </button>
      <button
        title={locked ? 'Unlock drawing tools' : 'Lock drawing tools'}
        className={`rail-btn ${locked ? 'on' : ''}`}
        onClick={() => setLocked(!locked)}
      >
        {locked ? <Lock size={19} /> : <Unlock size={19} />}
      </button>
      <button
        title={hidden ? 'Show drawings' : 'Hide drawings'}
        className={`rail-btn ${hidden ? 'on' : ''}`}
        onClick={() => setHidden(!hidden)}
      >
        {hidden ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
      <button title="Remove all drawings on this symbol" className="rail-btn" onClick={onClear}>
        <Trash2 size={19} />
      </button>
      <div className="spacer" />
      <Popover
        align="side"
        trigger={() => (
          <button title="More" className="rail-btn">
            <MoreHorizontal size={19} />
          </button>
        )}
      >
        {(close) => (
          <div className="menu-list">
            <button className="menu-item" onClick={() => { onUndo(); close(); }}>Undo last drawing</button>
            <button className="menu-item" onClick={() => { onRedo(); close(); }}>Redo drawing</button>
            <button className="menu-item" onClick={() => { onClear(); close(); }}>Clear drawings</button>
          </div>
        )}
      </Popover>
    </aside>
  );
}
