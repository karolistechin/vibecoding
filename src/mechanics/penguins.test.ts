import { describe, expect, it } from 'vitest';
import {
  BUMP_COOLDOWN_MS,
  NOTICE_RANGE,
  createPenguins,
  giftCost,
  giveGift,
  penguinsAngry,
  touchesCandy,
  updatePenguins,
  type PenguinConfig,
} from './penguins';

const cfg: PenguinConfig = { from: 1000, to: 1600, penguins: [1300, 1450] };

describe('pikti pingvinai', () => {
  it('dovana kainuoja dalį taškų (30 %, suapvalinta iki dešimčių)', () => {
    expect(giftCost(0)).toBe(0);
    expect(giftCost(10)).toBe(10);
    expect(giftCost(100)).toBe(30);
    expect(giftCost(250)).toBe(80);
    expect(giftCost(300)).toBe(90);
  });

  it('pingvinai laukia, kol Bitutė priartėja, tada supyksta ir čiuožia link jos', () => {
    let r = updatePenguins(createPenguins(cfg), cfg, 100, 1300 - NOTICE_RANGE - 10, true);
    expect(r.penguins[0].mood).toBe('waiting');
    r = updatePenguins(r.penguins, cfg, 100, 1100, true);
    expect(r.penguins[0].mood).toBe('angry');
    expect(r.penguins[0].x).toBeLessThan(1300);
  });

  it('pingvinai neiščiuožia iš savo teritorijos', () => {
    let ps = updatePenguins(createPenguins(cfg), cfg, 16, 1100, true).penguins;
    for (let i = 0; i < 100; i++) ps = updatePenguins(ps, cfg, 50, 900, true).penguins;
    expect(Math.min(...ps.map((p) => p.x))).toBe(cfg.from);
  });

  it('pingvinas stumteli Bitutę ir trumpai pailsi', () => {
    const ps = createPenguins(cfg);
    let r = updatePenguins(ps, cfg, 16, 1305, true);
    expect(r.bumped).toEqual([0]);
    r = updatePenguins(r.penguins, cfg, 16, 1305, true);
    expect(r.bumped).toEqual([]);
    r = updatePenguins(r.penguins, cfg, BUMP_COOLDOWN_MS, 1305, true);
    expect(r.bumped).toContain(0);
  });

  it('pingvinai pralenkia bėgančią Bitutę', () => {
    let ps = createPenguins(cfg);
    let x = 1310;
    let bumps = 0;
    for (let t = 0; t < 2000; t += 16) {
      x = Math.min(1600, x + 260 * 0.016);
      const r = updatePenguins(ps, cfg, 16, x, true);
      ps = r.penguins;
      bumps += r.bumped.length;
    }
    expect(bumps).toBeGreaterThan(0);
  });

  it('gavę dovaną pingvinai nudžiunga ir nebestumdo', () => {
    let ps = updatePenguins(createPenguins(cfg), cfg, 16, 1200, true).penguins;
    expect(penguinsAngry(ps)).toBe(true);
    const g = giveGift(ps, 200);
    expect(g.points).toBe(140);
    expect(g.cost).toBe(60);
    ps = g.penguins;
    expect(penguinsAngry(ps)).toBe(false);
    expect(updatePenguins(ps, cfg, 16, ps[0].x, true).bumped).toEqual([]);
  });

  it('saldainis paimamas jį palietus', () => {
    expect(touchesCandy({ x: 100, y: 450 }, 110, 458)).toBe(true);
    expect(touchesCandy({ x: 100, y: 450 }, 160, 458)).toBe(false);
  });
});
