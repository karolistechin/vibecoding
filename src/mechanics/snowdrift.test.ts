import { describe, expect, it } from 'vitest';
import { SNOWDRIFT_SPEED_MULTIPLIER, speedMultiplierAt } from './snowdrift';

const drifts = [{ x: 100, y: 400, width: 200, height: 60 }];

describe('klampios pusnys', () => {
  it('pusnyje veikėjas juda dvigubai lėčiau', () => {
    expect(SNOWDRIFT_SPEED_MULTIPLIER).toBe(0.5);
    expect(speedMultiplierAt(150, 450, drifts)).toBe(0.5);
  });

  it('už pusnies ribų greitis normalus', () => {
    expect(speedMultiplierAt(50, 450, drifts)).toBe(1);
    expect(speedMultiplierAt(350, 450, drifts)).toBe(1);
    expect(speedMultiplierAt(150, 300, drifts)).toBe(1);
  });
});
