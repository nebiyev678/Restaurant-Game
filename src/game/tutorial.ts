// Guided beginner tutorial: one action per step, each step finishes when the player actually does it.
import type { GuideTargetKind } from './worldEngine';

export const TUTORIAL_DONE = 99;

export type GuideAdvance =
  /** Player taps the card's button. */
  | 'button'
  /** Pick the joystick side (touch screens only; skipped with a keyboard). */
  | 'choose_side'
  /** Walk a few steps. */
  | 'move'
  /** Button unlocks once a guest has placed an order. */
  | 'order'
  /** Start cooking at a machine. */
  | 'cook'
  /** Have a finished dish in your hands. */
  | 'hold'
  /** Serve an order. */
  | 'serve'
  /** Clean a dirty table. */
  | 'clean';

export interface GuideStep {
  id: string;
  icon: string;
  title: string;
  /** Text for touch screens and for keyboard/mouse. */
  body: { touch: string; desktop: string };
  advance: GuideAdvance;
  /** What the 3D arrow points at. */
  target: GuideTargetKind | null;
  /** Guests allowed while on this step (0 = none yet). */
  maxCustomers: number;
  buttonLabel?: string;
  /** Shown under the text while the step waits for something. */
  waitingHint?: string;
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'welcome',
    icon: '👨‍🍳',
    title: 'Welcome, Chef!',
    body: {
      touch: 'Guests order, you cook, you serve, you get paid. Let’s try once!',
      desktop: 'Guests order, you cook, you serve, you get paid. Let’s try once!',
    },
    advance: 'button',
    target: null,
    maxCustomers: 0,
    buttonLabel: 'Let’s cook!',
  },
  {
    id: 'joystick',
    icon: '👍',
    title: 'Which thumb do you walk with?',
    body: {
      touch: 'Pick the side for your walking thumb. You can change it in Settings.',
      desktop: '',
    },
    advance: 'choose_side',
    target: null,
    maxCustomers: 0,
  },
  {
    id: 'move',
    icon: '🕹️',
    title: 'Walk around',
    body: {
      touch: 'Drag your thumb on the {side} side to walk, or tap the floor.',
      desktop: 'Walk with W A S D or the arrow keys, or click the floor.',
    },
    advance: 'move',
    target: null,
    maxCustomers: 0,
    waitingHint: 'Walk a few steps…',
  },
  {
    id: 'customer',
    icon: '🙋',
    title: 'A guest is here',
    body: {
      touch: 'Follow the arrow. The bubble shows their dish; the bar is their patience.',
      desktop: 'Follow the arrow. The bubble shows their dish; the bar is their patience.',
    },
    advance: 'order',
    target: 'customer',
    maxCustomers: 1,
    buttonLabel: 'Got it',
    waitingHint: 'Your first guest is walking in…',
  },
  {
    id: 'cook',
    icon: '🔥',
    title: 'Cook the dish',
    body: {
      touch: 'Walk to the glowing machine, stand in its circle and tap Cook.',
      desktop: 'Walk to the glowing machine, stand in its circle and press Space.',
    },
    advance: 'cook',
    target: 'station',
    maxCustomers: 1,
    waitingHint: 'Start cooking at the glowing machine',
  },
  {
    id: 'collect',
    icon: '⏳',
    title: 'Collect it from the machine',
    body: {
      touch: 'Stay in the circle: the dish jumps into your hands when ready.',
      desktop: 'Stay in the circle: the dish jumps into your hands when ready.',
    },
    advance: 'hold',
    target: 'station',
    maxCustomers: 1,
    waitingHint: 'Wait for the dish…',
  },
  {
    id: 'serve',
    icon: '🍽️',
    title: 'Serve the guest',
    body: {
      touch: 'Carry the dish to the guest under the arrow and tap Serve.',
      desktop: 'Carry the dish to the guest under the arrow and press Space.',
    },
    advance: 'serve',
    target: 'serve',
    maxCustomers: 1,
    waitingHint: 'Bring the dish to the table',
  },
  {
    id: 'clean',
    icon: '🧽',
    title: 'Clean the table',
    body: {
      touch: 'Dirty tables stay empty. Walk to it and tap Clean.',
      desktop: 'Dirty tables stay empty. Walk to it and press Space.',
    },
    advance: 'clean',
    target: 'dirty_table',
    maxCustomers: 1,
    waitingHint: 'Waiting for the guest to finish eating…',
  },
  {
    id: 'money',
    icon: '💰',
    title: 'Money & new menus',
    body: {
      touch: 'Green money is the restaurant’s: buy new dishes in Kitchen. New menus unlock as you level up.',
      desktop: 'Green money is the restaurant’s: buy new dishes in Kitchen. New menus unlock as you level up.',
    },
    advance: 'button',
    target: null,
    maxCustomers: 1,
    buttonLabel: 'Next',
  },
  {
    id: 'graphics',
    icon: '⚙️',
    title: 'Smooth game or sharper picture?',
    body: {
      touch: 'Game slow or phone warm? ⚙️ Settings → Graphics: pick Low or Battery Saver.',
      desktop: 'Game slow? ⚙️ Settings → Graphics: pick Low or Battery Saver.',
    },
    advance: 'button',
    target: null,
    maxCustomers: 1,
    buttonLabel: 'Got it',
  },
  {
    id: 'done',
    icon: '🎉',
    title: 'You’re ready!',
    body: {
      touch: 'More guests are coming! Goals top right give quick rewards. Help: Settings → How to play.',
      desktop: 'More guests are coming! Goals top right give quick rewards. Help: Settings → How to play.',
    },
    advance: 'button',
    target: null,
    maxCustomers: 1,
    buttonLabel: 'Start playing',
  },
];

/**
 * Tutorial step to resume at when a saved game is loaded. The save keeps the step but not the live
 * restaurant (the dish on the machine, the dish in the chef's hands, the guest), so steps that need
 * those would point at nothing ("Collect it from the machine" with nothing cooking). They go back to
 * the guest arriving, and the cook → collect → serve run plays again from there.
 */
export function resumeGuideStep(step: number): number {
  const id = GUIDE_STEPS[step]?.id;
  if (id === 'collect' || id === 'serve') {
    const back = GUIDE_STEPS.findIndex((s) => s.id === 'customer');
    return back >= 0 ? back : step;
  }
  return step;
}
