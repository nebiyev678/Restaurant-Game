import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  level: number;
  money: number;
  dishes: number;
  daysPlayed: number;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asked before a career is deleted (title "New Career" and Settings "Reset Career").
 * The safe choice comes first and gets the focus, so Enter or a stray tap keeps the career.
 */
export const ConfirmResetDialog: React.FC<Props> = ({ level, money, dishes, daysPlayed, onConfirm, onCancel }) => (
  <div
    className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/80 p-4"
    onClick={onCancel}
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="reset-title"
      aria-describedby="reset-desc"
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-sm rounded-2xl bg-slate-950 border border-rose-500/40 p-5 shadow-2xl animate-slide-in"
    >
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-10 h-10 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </span>
        <div>
          <h2 id="reset-title" className="font-display text-lg font-extrabold text-white leading-tight">
            Start a new career?
          </h2>
          <p id="reset-desc" className="mt-1 text-sm text-slate-300 leading-snug">
            Your current career will be deleted for good. This can't be undone.
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        {[
          ['Level', String(level)],
          ['Money', `$${Math.round(money).toLocaleString()}`],
          ['Dishes', String(dishes)],
          ['Days played', String(daysPlayed)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2">
            <dt className="text-[11px] text-slate-400">{k}</dt>
            <dd className="font-mono-num font-bold text-white">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-col gap-2">
        <button
          onClick={onCancel}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
        >
          Keep my career
        </button>
        <button
          onClick={onConfirm}
          className="w-full py-3 rounded-xl bg-transparent hover:bg-rose-950/60 border border-rose-500/60 text-rose-300 font-bold text-sm cursor-pointer"
        >
          Delete and start over
        </button>
      </div>
    </div>
  </div>
);
