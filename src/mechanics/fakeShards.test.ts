import { describe, expect, it } from 'vitest';
import { createShards, nearShard, notesFound, pickRealIndex, touchShard } from './fakeShards';
import { level1 } from '../levels/level1';

const slots = [
  { x: 100, y: 400 },
  { x: 200, y: 300 },
  { x: 300, y: 400 },
  { x: 400, y: 250 },
];

describe('sumaišytos šukės', () => {
  it('tikra tik viena šukė, kitos netikros su skirtingais rašteliais', () => {
    const shards = createShards(slots, 2);
    expect(shards.filter((s) => s.real)).toHaveLength(1);
    expect(shards[2].real).toBe(true);
    expect(shards.filter((s) => !s.real).map((s) => s.note)).toEqual([0, 1, 2]);
  });

  it('paimta netikra šukė pavirsta anglimi ir parodo raštelį', () => {
    const r = touchShard(createShards(slots, 2), 0);
    expect(r.result).toBe('fake');
    expect(r.shards[0].state).toBe('coal');
    expect(r.note).toBe(0);
    expect(notesFound(r.shards)).toBe(1);
  });

  it('tikra šukė paimama be anglies ir be raštelio', () => {
    const r = touchShard(createShards(slots, 2), 2);
    expect(r.result).toBe('real');
    expect(r.shards[2].state).toBe('taken');
    expect(r.note).toBeNull();
  });

  it('anglimi pavirtusi šukė antrą kartą nieko nedaro', () => {
    const first = touchShard(createShards(slots, 1), 0);
    const again = touchShard(first.shards, 0);
    expect(again.result).toBe('none');
    expect(notesFound(again.shards)).toBe(1);
  });

  it('tikroji šukė parenkama atsitiktinai, bet visada vienoje iš vietų', () => {
    expect(pickRealIndex(4, () => 0)).toBe(0);
    expect(pickRealIndex(4, () => 0.99)).toBe(3);
    expect(pickRealIndex(4, () => 0.5)).toBe(2);
  });

  it('šukę galima paimti tik priėjus', () => {
    expect(nearShard({ x: 100, y: 400 }, { x: 110, y: 410 })).toBe(true);
    expect(nearShard({ x: 100, y: 400 }, { x: 200, y: 410 })).toBe(false);
  });

  it('lygyje kiekvienai netikrai šukei yra raštelis su užuomina apie 50 metų senumo įvykį', () => {
    const fakes = level1.shardSlots.length - 1;
    expect(fakes).toBeGreaterThanOrEqual(2);
    expect(level1.grinchNotes.length).toBeGreaterThanOrEqual(fakes);
    for (const n of level1.grinchNotes) expect(n).toMatch(/– G\.$/);
    expect(level1.grinchNotes.some((n) => n.includes('50 metų'))).toBe(true);
  });

  it('šukės yra už ežero', () => {
    const lakeEnd = level1.lake.x + level1.lake.pattern.length * level1.lake.tileWidth;
    for (const s of level1.shardSlots) expect(s.x).toBeGreaterThan(lakeEnd);
  });
});
