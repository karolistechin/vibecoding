import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import {
  LETTER_H,
  LETTER_W,
  WORD_DELAY_MS,
  inLaughZone,
  letterHits,
  overlapsPlayer,
  planWave,
  spawnWord,
  updateLaugh,
  updateLetters,
  type Letter,
} from '../../mechanics/laugh';
import { sfx } from '../../audio/sfx';

/** Raidžių spalvos: kaip kalėdiniai saldainiai. */
const COLORS: Record<string, string> = { C: '#d62828', H: '#4a9e2a', A: '#d62828' };

interface LetterView {
  text: Phaser.GameObjects.Text;
  shadow: Phaser.GameObjects.Ellipse;
  wall: Phaser.GameObjects.Zone | null;
}

/**
 * 14 Grinčo trukdis: Grinčo juokas.
 * Grinčas garsiai juokiasi iš savo olos, o iš dangaus krenta didelės
 * raidės „CHA CHA CHA“. Nuo krentančių raidžių reikia išsisukti, o per
 * nukritusias peršokti.
 */
export class LaughZone implements LevelFeature {
  letters: Letter[] = [];
  /** Kiek kartų veikėją pataikė raidė. */
  letterHits = 0;
  /** Kiek kartų Grinčas nusijuokė. */
  laughs = 0;
  private views: LetterView[] = [];
  private timer = 0;
  private pending: { at: number; left: number }[] = [];
  private elapsed = 0;
  private walls: Phaser.Physics.Arcade.StaticGroup;
  private grinch: Phaser.GameObjects.Image;

  constructor(private scene: GameScene) {
    const { laugh: cfg, groundY } = scene.level;
    this.walls = scene.physics.add.staticGroup();
    scene.physics.add.collider(scene.player, this.walls);

    // Grinčo ola: uolų kalva su tamsia anga ruožo gale.
    const g = scene.add.graphics().setDepth(0);
    const cx = cfg.caveX;
    g.fillStyle(0x2c3856, 1).fillEllipse(cx, groundY + 10, 300, 300);
    g.fillStyle(0x3b4a6b, 1).fillEllipse(cx - 10, groundY + 14, 270, 270);
    g.fillStyle(0xeaf4ff, 1).fillEllipse(cx - 20, groundY - 124, 150, 26).fillEllipse(cx + 40, groundY - 112, 90, 18);
    g.fillStyle(0x0b0f1a, 1).fillEllipse(cx, groundY - 30, 110, 130);
    g.fillRect(cx - 55, groundY - 30, 110, 32);
    // Žali Grinčo kerų žiburėliai olos viduje.
    g.fillStyle(0x7bd442, 0.35).fillCircle(cx - 30, groundY - 50, 5).fillCircle(cx + 28, groundY - 64, 4);
    this.grinch = scene.add.image(cx, groundY + 2, 'grinch').setOrigin(0.5, 1).setDepth(0).setScale(1.3).setFlipX(true);

    // Lentelė prieš ruožą.
    const s = scene.add.graphics().setDepth(1);
    s.fillStyle(0x4a3b2a, 1).fillRect(cfg.from - 44, groundY - 60, 6, 60);
    s.fillStyle(0x5c9e31, 1).fillRect(cfg.from - 96, groundY - 66, 110, 26);
    s.fillStyle(0xffffff, 1).fillRoundedRect(cfg.from - 98, groundY - 70, 114, 8, 4);
    scene.add
      .text(cfg.from - 41, groundY - 53, 'GRINČO OLA', { fontFamily: 'sans-serif', fontSize: '11px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(1);
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { laugh: cfg, groundY } = s.level;
    const body = s.player.body;
    const inZone = inLaughZone(cfg, body.center.x) && !s.shardCollected;
    this.elapsed += deltaMs;

    const l = updateLaugh(this.timer, deltaMs, inZone);
    this.timer = l.timer;
    if (!inZone) this.pending = [];
    if (l.laugh) this.laugh(body.center.x);

    // Suplanuoti žodžiai pradeda kristi.
    const due = this.pending.filter((p) => p.at <= this.elapsed);
    this.pending = this.pending.filter((p) => p.at > this.elapsed);
    for (const p of due) for (const letter of spawnWord(p.left)) this.addLetter(letter);

    const rect = { x: body.x, y: body.y, width: body.width, height: body.height };
    const r = updateLetters(this.letters, deltaMs, groundY);
    this.letters = r.letters;
    for (const i of r.landed) this.land(i, rect);

    // Piešimas ir ištirpusių raidžių valymas.
    const keep: Letter[] = [];
    const keepViews: LetterView[] = [];
    this.letters.forEach((letter, i) => {
      const v = this.views[i];
      if (letter.state === 'gone') {
        v.wall?.destroy();
        v.shadow.destroy();
        s.tweens.add({ targets: v.text, alpha: 0, scale: 0.6, duration: 300, onComplete: () => v.text.destroy() });
        return;
      }
      v.text.setPosition(letter.x + LETTER_W / 2, letter.y + LETTER_H / 2);
      if (letter.state === 'falling') {
        // Šešėlis ant žemės auga, kuo arčiau raidė.
        const k = Phaser.Math.Clamp((letter.y + 80) / (groundY - LETTER_H + 80), 0, 1);
        v.shadow.setScale(0.4 + 0.6 * k).setAlpha(0.35 + 0.55 * k);
        v.text.setAngle(Math.sin(this.elapsed * 0.02 + letter.x) * 8);
      } else {
        v.shadow.setVisible(false);
        v.text.setAngle(0);
        // Prieš ištirpdama raidė sumirksi.
        if (letter.timer > 1600) v.text.setAlpha(Math.sin(letter.timer * 0.03) > 0 ? 1 : 0.4);
      }
      keep.push(letter);
      keepViews.push(v);
    });
    this.letters = keep;
    this.views = keepViews;

    if (s.time.now < s.invulnerableUntil) return;
    const hit = this.letters.findIndex((letter) => letterHits(letter, rect));
    if (hit >= 0) {
      this.letterHits++;
      this.smash(hit);
      sfx.letterHit();
      s.respawn('Bumpt! Pataikė Grinčo raidė. Žiūrėk į šešėlius ir išsisuk!');
    }
  }

  status(): string | null {
    const s = this.scene;
    if (s.shardCollected || !inLaughZone(s.level.laugh, s.player.body.center.x)) return null;
    if (this.letters.some((l) => l.state === 'falling')) return '😂 CHA CHA CHA! Krenta raidės: žiūrėk į šešėlius ir išsisuk!';
    if (this.letters.some((l) => l.state === 'landed')) return '⬆ Per nukritusias raides šok!';
    return '😂 Grinčas juokiasi iš savo olos...';
  }

  private laugh(playerX: number): void {
    const s = this.scene;
    const { laugh: cfg, groundY } = s.level;
    this.laughs++;
    sfx.bigLaugh();
    s.cameras.main.shake(500, 0.004);
    // Grinčas iškiša galvą iš olos ir kvatoja.
    s.tweens.add({ targets: this.grinch, y: groundY - 10, scaleY: 1.45, yoyo: true, repeat: 2, duration: 160 });
    const bubble = s.add
      .text(cfg.caveX, groundY - 150, 'CHA CHA CHA!', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#9cf06b', fontStyle: 'bold', stroke: '#0b1630', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(22);
    s.tweens.add({ targets: bubble, y: bubble.y - 40, alpha: 0, delay: 900, duration: 700, onComplete: () => bubble.destroy() });
    planWave(playerX, cfg, Math.random, this.letters).forEach((left, i) => this.pending.push({ at: this.elapsed + 200 + i * WORD_DELAY_MS, left }));
  }

  private addLetter(letter: Letter): void {
    const s = this.scene;
    const { groundY } = s.level;
    const text = s.add
      .text(letter.x + LETTER_W / 2, letter.y + LETTER_H / 2, letter.ch, {
        fontFamily: 'Georgia, serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: COLORS[letter.ch] ?? '#d62828',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(7);
    const shadow = s.add.ellipse(letter.x + LETTER_W / 2, groundY + 2, LETTER_W + 6, 12, 0x0b1630, 0.3).setDepth(2).setScale(0.4);
    this.letters.push(letter);
    this.views.push({ text, shadow, wall: null });
  }

  private land(i: number, rect: { x: number; y: number; width: number; height: number }): void {
    const s = this.scene;
    const letter = this.letters[i];
    const v = this.views[i];
    sfx.letterThud();
    this.puff(letter.x + LETTER_W / 2, s.level.groundY);
    s.tweens.add({ targets: v.text, scaleY: 0.85, scaleX: 1.1, yoyo: true, duration: 90 });
    if (overlapsPlayer(letter, rect)) {
      // Raidė nukrito ant (nepažeidžiamos) veikėjos: subyra, kad jos neįstrigdytų.
      this.letters[i] = { ...letter, state: 'gone' };
      return;
    }
    const wall = s.add.zone(letter.x + LETTER_W / 2, letter.y + LETTER_H / 2, LETTER_W, LETTER_H);
    this.walls.add(wall);
    v.wall = wall;
  }

  private smash(i: number): void {
    const letter = this.letters[i];
    this.letters[i] = { ...letter, state: 'gone' };
    this.puff(letter.x + LETTER_W / 2, letter.y + LETTER_H);
  }

  private puff(x: number, y: number): void {
    const p = this.scene.add
      .particles(x, y, 'flake', { speed: { min: 40, max: 160 }, angle: { min: 190, max: 350 }, lifespan: 600, scale: { start: 1.4, end: 0 }, emitting: false })
      .setDepth(6);
    p.explode(14);
    this.scene.time.delayedCall(700, () => p.destroy());
  }
}
