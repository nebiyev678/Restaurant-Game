import { describe, expect, test } from 'bun:test';
import { GUIDE_STEPS, TUTORIAL_DONE, resumeGuideStep } from '../src/game/tutorial';

const at = (id: string) => GUIDE_STEPS.findIndex((s) => s.id === id);

describe('resumeGuideStep', () => {
  test('steps that need the live dish go back to the guest arriving', () => {
    expect(resumeGuideStep(at('collect'))).toBe(at('customer'));
    expect(resumeGuideStep(at('serve'))).toBe(at('customer'));
  });
  test('other steps and a finished tutorial are kept', () => {
    for (const id of ['welcome', 'joystick', 'move', 'customer', 'cook', 'clean', 'money', 'graphics', 'done']) {
      expect(resumeGuideStep(at(id))).toBe(at(id));
    }
    expect(resumeGuideStep(TUTORIAL_DONE)).toBe(TUTORIAL_DONE);
  });
});
