import React, { useEffect, useRef } from 'react';

/**
 * Screen stack for menus, popups and panels (the "model screens as a stack" rule).
 *
 * Every overlay registers itself while it's open, in the order it opened. The Android back
 * button and Escape close the top one only (closeTopOverlay); with nothing open they fall back
 * to pausing. This replaces a hand-written if/else over a few booleans that missed most popups
 * (back on the locked-machine popup paused the game behind it instead of closing it).
 *
 * Focus (keyboard, Android TV / Chromebook D-pad, Bluetooth gamepads):
 * - on open, the first control inside the overlay gets focus;
 * - focus can't wander to the game UI behind the top overlay;
 * - on close, focus goes back to where it was before the overlay opened.
 * Touch players never see this: browsers only draw the focus ring for keyboard-style input.
 */

interface Layer {
  close: () => void;
  el: HTMLElement | null;
  restore: Element | null;
  /** Focus trap and first-control focus: off for side panels that sit beside the game. */
  modal: boolean;
}

const layers: Layer[] = [];

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function firstFocusable(root: HTMLElement): HTMLElement | null {
  for (const el of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    if (el.getClientRects().length > 0) return el;
  }
  return null;
}

function topModal(): Layer | null {
  for (let i = layers.length - 1; i >= 0; i--) if (layers[i].modal && layers[i].el) return layers[i];
  return null;
}

/** Closes the top-most overlay. Returns false when nothing is open. */
export function closeTopOverlay(): boolean {
  const top = layers[layers.length - 1];
  if (!top) return false;
  top.close();
  return true;
}

let trapInstalled = false;
function installFocusTrap() {
  if (trapInstalled || typeof document === 'undefined') return;
  trapInstalled = true;
  // Keep focus inside the top modal: if Tab or the D-pad moves it behind, bring it back
  document.addEventListener('focusin', (e) => {
    const top = topModal();
    if (!top?.el || !(e.target instanceof Node) || top.el.contains(e.target)) return;
    firstFocusable(top.el)?.focus({ preventScroll: true });
  });
  // Tab past the last control wraps to the first (and Shift+Tab the other way)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const top = topModal();
    if (!top?.el) return;
    const items = [...top.el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

interface OverlayProps {
  /** Called by Back / Escape when this overlay is on top. */
  onClose: () => void;
  /** Register only while true (for overlays that stay mounted, like the side drawers). */
  active?: boolean;
  /** Trap focus and focus the first control (default). Side panels next to the game pass false. */
  modal?: boolean;
  children: React.ReactNode;
}

/** Wrap an overlay's markup; the wrapper adds no box of its own (display: contents). */
export const Overlay: React.FC<OverlayProps> = ({ onClose, active = true, modal = true, children }) => {
  const elRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!active) return;
    installFocusTrap();
    const layer: Layer = {
      close: () => closeRef.current(),
      el: elRef.current,
      restore: document.activeElement,
      modal,
    };
    layers.push(layer);
    // After the overlay's first paint, put focus on its first control
    const raf = requestAnimationFrame(() => {
      if (modal && layer.el && !layer.el.contains(document.activeElement)) {
        firstFocusable(layer.el)?.focus({ preventScroll: true });
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      const i = layers.indexOf(layer);
      if (i >= 0) layers.splice(i, 1);
      const back = layer.restore as HTMLElement | null;
      if (modal && back && back !== document.body && document.contains(back) && typeof back.focus === 'function') {
        back.focus({ preventScroll: true });
      }
    };
  }, [active, modal]);

  return (
    <div ref={elRef} style={{ display: 'contents' }}>
      <PanelBoundary onClose={onClose} active={active}>
        {children}
      </PanelBoundary>
    </div>
  );
};

/** Event sent when a menu or popup failed and was closed (App shows a short message). */
export const PANEL_ERROR_EVENT = 'restaurant-empire:panel-error';

/**
 * Safety net for one menu or popup: if something inside it fails while drawing, only that
 * panel closes (with a short message) and the game keeps running, instead of the whole game
 * falling back to the "Something went wrong" screen.
 */
class PanelBoundary extends React.Component<
  { onClose: () => void; active: boolean; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('A menu or popup failed and was closed', error);
    try {
      this.props.onClose();
    } catch {
      /* closing must never fail */
    }
    window.dispatchEvent(new CustomEvent(PANEL_ERROR_EVENT));
  }

  componentDidUpdate(prev: { active: boolean }) {
    // A panel that stays mounted (the menus) gets a fresh start the next time it opens or closes
    if (this.state.failed && prev.active !== this.props.active) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
