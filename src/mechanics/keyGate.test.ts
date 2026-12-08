import { describe, expect, it } from 'vitest';
import {
  KEY_PARTS,
  collectPart,
  createKeyState,
  gateRect,
  hasFullKey,
  missingParts,
  nearGate,
  partsCollected,
  shouldOpenGate,
  touchesKeyPart,
} from './keyGate';
import { level1 } from '../levels/level1';

const groundY = 480;
const gate = { x: 1000, top: 240, width: 28 };
const at = (x: number) => ({ x, y: groundY - 44, width: 32, height: 44 });

describe('rakto dalys ir vartai', () => {
  it('raktas turi tris skirtingas dalis', () => {
    expect(KEY_PARTS).toHaveLength(3);
    expect(new Set(KEY_PARTS).size).toBe(3);
  });

  it('vartai neatsidaro, kol nesurinktos visos trys dalys', () => {
    let s = createKeyState();
    expect(shouldOpenGate(s, gate, groundY, at(960))).toBe(false);
    s = collectPart(s, 'bow');
    s = collectPart(s, 'shaft');
    expect(partsCollected(s)).toBe(2);
    expect(missingParts(s)).toEqual(['bit']);
    expect(shouldOpenGate(s, gate, groundY, at(960))).toBe(false);
    s = collectPart(s, 'bit');
    expect(hasFullKey(s)).toBe(true);
    expect(shouldOpenGate(s, gate, groundY, at(960))).toBe(true);
  });

  it('ta pati dalis du kartus neskaičiuojama', () => {
    let s = collectPart(createKeyState(), 'bow');
    s = collectPart(s, 'bow');
    expect(partsCollected(s)).toBe(1);
    expect(hasFullKey(s)).toBe(false);
  });

  it('net su visu raktu vartai atsidaro tik priėjus prie jų', () => {
    let s = createKeyState();
    for (const k of KEY_PARTS) s = collectPart(s, k);
    expect(nearGate(gate, groundY, at(500))).toBe(false);
    expect(shouldOpenGate(s, gate, groundY, at(500))).toBe(false);
  });

  it('rakto dalis paimama tik ją palietus', () => {
    const part = { kind: 'bow' as const, x: 300, y: 450, hint: '' };
    expect(touchesKeyPart(part, at(290))).toBe(true);
    expect(touchesKeyPart(part, at(400))).toBe(false);
  });

  it('vartai per aukšti, kad per juos būtų galima peršokti', () => {
    // Šuolio aukštis: v² / 2g = 620² / 2800 ≈ 137 px, veikėja 44 px aukščio.
    const r = gateRect(level1.gate, level1.groundY);
    expect(level1.groundY - 44 - 137).toBeGreaterThan(r.y);
  });

  it('lygyje paslėptos visos trys dalys ir visos prieš vartus', () => {
    expect(level1.keyParts.map((p) => p.kind).sort()).toEqual([...KEY_PARTS].sort());
    for (const p of level1.keyParts) expect(p.x).toBeLessThan(level1.gate.x);
  });
});
