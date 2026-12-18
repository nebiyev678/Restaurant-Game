import React, { useEffect, useState } from 'react';

/**
 * The restaurant "opens for the night" while the game loads: the real loading steps print on a
 * kitchen order ticket and get ticked off as they actually finish. Matches the static splash in
 * index.html so the hand-over from the browser to React is seamless.
 */

export const LOADING_STEPS = [
  'Unpack the kitchen',
  'Set the tables',
  'Dress the chef',
  'Plate the dishes',
  'Light up the street',
] as const;

const TIPS = [
  'Guests who wait too long leave without paying. Serve the oldest order first.',
  'Combo orders pay a bonus on top of every dish.',
  'Tap a machine to start cooking. Tap a guest to serve.',
  'Staff keep working while you shop in town.',
  'Your old restaurant keeps earning on Food Street after you move on.',
  'Clean tables quickly: a tidy room earns better reviews.',
  'Each dish earns medals the more you cook it.',
];

interface Props {
  /** How many steps are finished (0–5). */
  done: number;
  /** Fading out: the game is ready underneath. */
  leaving: boolean;
}

export const LoadingScreen: React.FC<Props> = ({ done, leaving }) => {
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length));

  useEffect(() => {
    // The static splash from index.html hands over to this screen
    document.getElementById('boot-splash')?.remove();
    const id = window.setInterval(() => setTip((t) => (t + 1) % TIPS.length), 3800);
    return () => window.clearInterval(id);
  }, []);

  const pct = Math.round((Math.min(done, LOADING_STEPS.length) / LOADING_STEPS.length) * 100);

  return (
    <div className={`rg-load ${leaving ? 'rg-load--leaving' : ''}`} role="status" aria-live="polite" aria-label={`Loading ${pct}%`}>
      <div className="rg-load__lamp" aria-hidden>
        <span className="rg-load__cord" />
        <span className="rg-load__shade" />
        <span className="rg-load__glow" />
      </div>

      <header className="rg-load__brand">
        <h1 className="rg-load__title">Restaurant Empire</h1>
        <p className="rg-load__subtitle">Chef to Millionaire</p>
      </header>

      {/* Plain flow in portrait; ticket and tip side by side on short landscape screens */}
      <div className="rg-load__row">
      <div className="rg-load__order">
      <div className="rg-load__slot" aria-hidden />
      <section className="rg-load__ticket">
        <div className="rg-load__ticket-head">
          <span>Order 001</span>
          <span>Table 1</span>
        </div>
        <ol className="rg-load__steps">
          {LOADING_STEPS.map((label, i) => {
            const state = i < done ? 'done' : i === done ? 'now' : 'todo';
            return (
              <li key={label} className={`rg-load__step rg-load__step--${state}`}>
                <span className="rg-load__box" aria-hidden>
                  {state === 'done' ? '✓' : ''}
                </span>
                <span className="rg-load__label">{label}</span>
                {state === 'now' && <span className="rg-load__dots" aria-hidden />}
              </li>
            );
          })}
        </ol>
        <div className="rg-load__bar" aria-hidden>
          <span className="rg-load__fill" style={{ transform: `scaleX(${Math.max(0.04, pct / 100)})` }} />
        </div>
        <div className="rg-load__total">
          <span>{done >= LOADING_STEPS.length ? 'Order up!' : 'Preparing'}</span>
          <span>{pct}%</span>
        </div>
      </section>
      </div>

      <p className="rg-load__tip" key={tip}>
        {TIPS[tip]}
      </p>
      </div>
    </div>
  );
};
