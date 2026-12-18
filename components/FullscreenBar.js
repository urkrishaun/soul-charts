'use client';
import {
  MousePointer2, TrendingUp, ArrowUpRight, AlignJustify, Square, Type, SlidersHorizontal, Ruler, Trash2, X,
} from 'lucide-react';

const TOOLS = [
  ['cursor', MousePointer2, 'Cursor'],
  ['trend', TrendingUp, 'Trend line'],
  ['arrow', ArrowUpRight, 'Arrow'],
  ['hline', AlignJustify, 'Horizontal line'],
  ['rect', Square, 'Rectangle'],
  ['text', Type, 'Text'],
  ['fib', SlidersHorizontal, 'Fib'],
  ['measure', Ruler, 'Measure'],
];

// Small floating toolbar that is only visible while the charts are in full screen
export default function FullscreenBar({ tool, setTool, onClear, onExit }) {
  return (
    <div className="fs-bar">
      {TOOLS.map(([id, Icon, label]) => (
        <button key={id} title={label} className={tool === id ? 'on' : ''} onClick={() => setTool(id)}>
          <Icon size={17} />
        </button>
      ))}
      <i />
      <button title="Remove drawings" onClick={onClear}>
        <Trash2 size={17} />
      </button>
      <button title="Exit full screen" className="exit" onClick={onExit}>
        <X size={17} />
      </button>
    </div>
  );
}
