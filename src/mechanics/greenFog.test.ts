import { describe, expect, it } from 'vitest';
import {
  FOG_CYCLE_MS,
  FOG_GATHER_MS,
  FOG_THICK_MS,
  FOG_WIDTH,
  fogDensity,
  fogPhase,
  inFogZone,
  touchesFog,
  type FogConfig,
} from './greenFog';

const groundY = 480;
const cfg: FogConfig = { from: 1000, to: 1600, vents: [{ x: 1200, phase: 0 }, { x: 1440, phase: -1200 }] };
const at = (x: number, y = groundY - 44) => ({ x: x - 16, y, width: 32, height: 44 });

describe('žalias rūkas', () => {
  it('rūkas pirma ruseni, tada sutirštėja, tada išsisklaido', () => {
    const v = cfg.vents[0];
    expect(fogPhase(v, 0)).toBe('gathering');
    expect(fogPhase(v, FOG_GATHER_MS + 10)).toBe('thick');
    expect(fogPhase(v, FOG_GATHER_MS + FOG_THICK_MS + 10)).toBe('clear');
    expect(fogPhase(v, FOG_CYCLE_MS)).toBe('gathering');
  });

  it('rusenantis rūkas dar nepavojingas, tirštas nuneša į pradžią', () => {
    expect(touchesFog(cfg, 100, at(1200), groundY)).toBe(false);
    expect(touchesFog(cfg, FOG_GATHER_MS + 100, at(1200), groundY)).toBe(true);
  });

  it('tirštas rūkas per aukštas, kad jį peršoktum', () => {
    expect(touchesFog(cfg, FOG_GATHER_MS + 100, at(1200, groundY - 44 - 137), groundY)).toBe(true);
  });

  it('tarp plyšių saugu', () => {
    const between = (1200 + 1440) / 2;
    for (let t = 0; t < FOG_CYCLE_MS * 2; t += 50) expect(touchesFog(cfg, t, at(between), groundY)).toBe(false);
  });

  it('pro kiekvieną plyšį spėjama prabėgti, kol rūkas išsisklaidęs', () => {
    const clearMs = FOG_CYCLE_MS - FOG_GATHER_MS - FOG_THICK_MS;
    const crossMs = ((FOG_WIDTH + 32) / 260) * 1000;
    expect(clearMs + FOG_GATHER_MS).toBeGreaterThan(crossMs * 2);
  });

  it('tankis sklandžiai kinta', () => {
    const v = cfg.vents[0];
    expect(fogDensity(v, 0)).toBeLessThan(0.5);
    expect(fogDensity(v, FOG_GATHER_MS + 200)).toBe(1);
    expect(fogDensity(v, FOG_CYCLE_MS - 10)).toBe(0);
    expect(inFogZone(cfg, 1100)).toBe(true);
    expect(inFogZone(cfg, 900)).toBe(false);
  });
});
