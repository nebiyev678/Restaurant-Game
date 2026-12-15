import React, { useEffect, useState } from 'react';
import { STORAGE_KEY, backupSave } from '../game/saveStorage';

const CRASH_COUNT_KEY = 'restaurant_empire_crashes';

function crashCount(): number {
  try {
    return Number(sessionStorage.getItem(CRASH_COUNT_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Keeps a backup of the save, removes it and reloads into a new game. */
function startFresh() {
  backupSave();
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(CRASH_COUNT_KEY);
  } catch {
    /* storage unavailable */
  }
  window.location.reload();
}

/**
 * Full-screen message shown instead of a blank screen when the game can't run:
 * - 'graphics': the phone couldn't start 3D graphics (WebGL 2)
 * - 'crash': something unexpected broke the interface
 */
export const StartupErrorScreen: React.FC<{ kind: 'graphics' | 'crash' }> = ({ kind }) => {
  useEffect(() => {
    // The static splash from index.html would otherwise stay on top
    document.getElementById('boot-splash')?.remove();
  }, []);

  const graphics = kind === 'graphics';
  // Crashed again after Restart: the save itself may be the problem, so offer a way out
  const [repeated] = useState(() => !graphics && crashCount() >= 1);
  const [confirmFresh, setConfirmFresh] = useState(false);
  return (
    <div
      role="alert"
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 text-center"
      style={{
        background:
          'radial-gradient(120% 60% at 50% 0%, rgba(246,185,65,.22) 0%, rgba(246,185,65,0) 55%), #1a2238',
        color: '#f7f0e1',
        fontFamily: 'Outfit, system-ui, sans-serif',
      }}
    >
      <div className="w-full max-w-sm">
        <div className="text-5xl mb-3" aria-hidden>
          {graphics ? '🍳' : '🧯'}
        </div>
        <h1 className="text-2xl font-extrabold leading-tight">
          {graphics ? "Your device can't show the 3D restaurant" : 'Something went wrong'}
        </h1>
        {graphics ? (
          <>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Restaurant Empire needs 3D graphics (WebGL 2), and it couldn't be started on this device.
            </p>
            <ul className="mt-4 text-left text-sm text-slate-200 space-y-1.5 rounded-xl bg-slate-950/50 border border-slate-700/70 p-4">
              <li>• Update <b>Android System WebView</b> and <b>Google Chrome</b> in the Play Store</li>
              <li>• Close other apps, or restart your phone</li>
              <li>• Then open the game again</li>
            </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            The game hit an unexpected problem. Your saved progress is kept on this device. Tap Restart to keep playing.
          </p>
        )}
        <button
          onClick={() => window.location.reload()}
          className="mt-6 w-full rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 py-3 text-sm font-extrabold text-slate-950 cursor-pointer transition-transform"
        >
          {graphics ? 'Try again' : 'Restart'}
        </button>
        {repeated && (
          <>
            <p className="mt-5 text-xs text-slate-400 leading-relaxed">
              Still not working? Start a new game. Your old save is kept as a backup on this device.
            </p>
            <button
              onClick={() => (confirmFresh ? startFresh() : setConfirmFresh(true))}
              className="mt-2 w-full rounded-xl border border-slate-500 bg-slate-800/70 active:scale-95 py-3 text-sm font-bold text-slate-100 cursor-pointer transition-transform"
            >
              {confirmFresh ? 'Tap again to start a new game' : 'Start a new game'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

/** Last line of defence: any error while drawing the interface shows a Restart screen instead of a blank one. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Restaurant Empire crashed', error);
    try {
      sessionStorage.setItem(CRASH_COUNT_KEY, String(crashCount() + 1));
    } catch {
      /* storage unavailable */
    }
  }

  render() {
    return this.state.failed ? <StartupErrorScreen kind="crash" /> : this.props.children;
  }
}
