import { describe, expect, it } from 'vitest';
import { characters } from './index';

describe('personažų JSON failai', () => {
  it('turi unikalius id', () => {
    const ids = characters.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('turi lygiai vieną žaidžiamą herojų ir vieną piktadarį', () => {
    expect(characters.filter((c) => c.playable)).toHaveLength(1);
    expect(characters.filter((c) => c.role === 'villain')).toHaveLength(1);
  });

  it('paveikslėlių aprašymuose nėra žinomų personažų vardų', () => {
    for (const c of characters) expect(c.imagePrompt.en).not.toMatch(/grinch|grinč|seuss/i);
  });

  it('naudoja tik leistinus vaidmenis', () => {
    const roles = ['hero', 'companion', 'mentor', 'villain', 'npc-group'];
    for (const c of characters) expect(roles).toContain(c.role);
  });

  it('nurodo tik egzistuojančias intro scenas (1–12) ir teisingas spalvas', () => {
    for (const c of characters) {
      for (const n of c.introScenes) {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(12);
      }
      for (const color of Object.values(c.appearance.palette)) expect(color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
