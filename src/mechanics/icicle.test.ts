import { describe, expect, it } from 'vitest';
import {
  SHAKE_MS,
  REGROW_MS,
  createIcicle,
  findLandingY,
  hitsPlayer,
  respawnX,
  updateIcicle,
  type Icicle,
  type Rect,
} from './icicle';

const far: Rect = { x: 1000, y: 436, width: 32, height: 44 };
const under: Rect = { x: 184, y: 436, width: 32, height: 44 }; // centras x = 200

const make = () => createIcicle({ x: 200, y: 150, length: 50 }, 480);
const step = (ic: Icicle, ms: number, p: Rect, frame = 16) => {
  for (let t = 0; t < ms; t += frame) ic = updateIcicle(ic, frame, p);
  return ic;
};

describe('varvekliai', () => {
  it('ramiai kabo, kol veikėjas toli', () => {
    expect(step(make(), 3000, far).state).toBe('idle');
  });

  it('veikėjui priartėjus sudreba, bet dar nekrenta', () => {
    const ic = step(make(), 16, under);
    expect(ic.state).toBe('shaking');
    expect(step(ic, SHAKE_MS - 50, far).state).toBe('shaking');
  });

  it('po sekundės drebėjimo nukrenta, net jei veikėjas jau pabėgo', () => {
    let ic = step(make(), 16, under);
    ic = step(ic, SHAKE_MS + 16, far);
    expect(ic.state).toBe('falling');
  });

  it('nukritęs sudūžta ant žemės ir po kiek laiko atauga', () => {
    let ic = step(step(make(), 16, under), SHAKE_MS + 16, far);
    ic = step(ic, 2000, far);
    expect(ic.state).toBe('broken');
    expect(ic.y + ic.length + ic.dropY).toBe(480);
    ic = step(ic, REGROW_MS + 16, far);
    expect(ic.state).toBe('idle');
    expect(ic.dropY).toBe(0);
  });

  it('krisdamas pataiko po juo stovintį veikėją, o kabodamas ne', () => {
    let ic = step(make(), 16, under);
    expect(hitsPlayer(ic, under)).toBe(false);
    ic = step(ic, SHAKE_MS + 16, under);
    let hit = false;
    for (let t = 0; t < 1500 && !hit; t += 16) {
      ic = updateIcicle(ic, 16, under);
      hit = hitsPlayer(ic, under);
    }
    expect(hit).toBe(true);
  });

  it('sudūžta ant platformos, jei ji po varvekliu', () => {
    const plat = [{ x: 150, y: 300, width: 100, height: 20 }];
    expect(findLandingY({ x: 200, y: 150, length: 50 }, plat, 480)).toBe(300);
    expect(findLandingY({ x: 400, y: 150, length: 50 }, plat, 480)).toBe(480);
  });

  it('veikėjas grąžinamas į paskutinį praeitą patikros tašką', () => {
    expect(respawnX([80, 1150, 1900], 1500)).toBe(1150);
    expect(respawnX([80, 1150, 1900], 50)).toBe(80);
  });
});
