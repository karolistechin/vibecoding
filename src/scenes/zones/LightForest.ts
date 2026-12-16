import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import {
  LIGHT_HEIGHT,
  WIN_LENGTH,
  createPuzzle,
  inLightForest,
  litFir,
  touchFir,
  touchedLight,
  updatePuzzle,
  type Puzzle,
  type PuzzlePhase,
} from '../../mechanics/firLights';
import { sfx } from '../../audio/sfx';

/** Kiekviena eglė turi savo lempučių spalvą ir savo natą. */
const COLORS = [0xff4d4d, 0xffd75e, 0x4dabff, 0xc77dff, 0xff9f40];
const BARRIER_H = 260;
/** Kiek laiko paliesta eglė sušvinta. */
const TOUCH_FLASH_MS = 350;

/**
 * 15 Grinčo trukdis: užburtos eglutės.
 * Grinčas užbūrė eglutes ir užrakino kelią per mišką. Eglių viršūnių
 * lemputės sumirksi tam tikra tvarka, o Bitutė turi ją atkartoti, pašokdama
 * į lemputes ta pačia seka. Seka kas ratą ilgėja viena egle, o suklydus
 * prasideda iš naujo. Atkartojus 5 eglių seką kelias atsirakina.
 */
export class LightForest implements LevelFeature {
  puzzle: Puzzle = createPuzzle();
  /** Kiek kartų suklysta. */
  mistakes = 0;
  /** Kurias egles veikėja palietė (eilės tvarka), testams. */
  touches: number[] = [];
  private bulbs: Phaser.GameObjects.Image[] = [];
  private glows: Phaser.GameObjects.Image[] = [];
  private small: Phaser.GameObjects.Image[][] = [];
  private flashUntil: number[];
  private lastTouched = -1;
  private lastLit = -1;
  private barrier: Phaser.GameObjects.Container;
  private collider: Phaser.Physics.Arcade.Collider;
  private grinch: Phaser.GameObjects.Image;
  private board: Phaser.GameObjects.Text;
  private sparkles: Phaser.GameObjects.Particles.ParticleEmitter[] = [];

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { lightForest: cfg, groundY } = scene.level;
    this.flashUntil = cfg.firs.map(() => 0);

    // Tolimesnės eglės fone.
    for (let x = cfg.from - 30; x < cfg.barrierX + 60; x += 64) {
      scene.add.image(x, groundY + 2, 'litFir').setOrigin(0.5, 1).setScale(0.55).setAlpha(0.4).setTint(0x6f8fb8).setDepth(0);
    }
    const g = scene.add.graphics().setDepth(1);
    g.fillStyle(0x4a3b2a, 1).fillRect(cfg.from - 44, groundY - 60, 6, 60);
    g.fillStyle(0x6a2c91, 1).fillRect(cfg.from - 106, groundY - 66, 130, 26);
    g.fillStyle(0xffffff, 1).fillRoundedRect(cfg.from - 108, groundY - 70, 134, 8, 4);
    scene.add
      .text(cfg.from - 41, groundY - 53, 'UŽBURTAS MIŠKAS', { fontFamily: 'sans-serif', fontSize: '11px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(1);

    cfg.firs.forEach((x, i) => {
      // Eglės ir lemputės piešiamos už Bitutės, kad šokinėjanti ji būtų matoma.
      const behind = (o: Phaser.GameObjects.GameObject): void => {
        scene.children.moveBelow(o, scene.player);
      };
      behind(scene.add.image(x, groundY + 2, 'litFir').setOrigin(0.5, 1));
      // Mažos lemputės ant šakų ir didelė lemputė viršūnėje (į ją reikia pašokti).
      this.small.push(
        [
          [-22, -40],
          [18, -52],
          [-12, -80],
          [14, -104],
        ].map(([dx, dy]) => scene.add.image(x + dx, groundY + dy, 'bulb').setTint(COLORS[i]).setAlpha(0.3)),
      );
      this.glows.push(scene.add.image(x, groundY - LIGHT_HEIGHT, 'glow').setTint(COLORS[i]).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD));
      this.bulbs.push(scene.add.image(x, groundY - LIGHT_HEIGHT, 'bigBulb').setTint(COLORS[i]).setAlpha(0.35));
      for (const o of [...this.small[i], this.glows[i], this.bulbs[i]]) behind(o);
      // Žalios Grinčo kerų kibirkštys, kol eglės užburtos.
      this.sparkles.push(
        scene.add
          .particles(x, groundY - 80, 'sparkle', { x: { min: -36, max: 36 }, y: { min: -60, max: 60 }, lifespan: 900, scale: { start: 0.8, end: 0 }, frequency: 380, tint: 0x7bd442 })
          .setDepth(4),
      );
    });

    // Užburti vartai: ledo stulpai su žalia spyna.
    const bx = cfg.barrierX;
    const wallG = scene.add.graphics();
    wallG.fillStyle(0x7bd442, 0.18).fillRoundedRect(-30, -BARRIER_H - 10, 60, BARRIER_H + 10, 16);
    for (let i = 0; i < 3; i++) {
      wallG.fillStyle(0xbfe6ff, 0.9).fillRoundedRect(-22 + i * 15, -BARRIER_H + i * 12, 14, BARRIER_H - i * 12, 6);
      wallG.fillStyle(0xffffff, 0.8).fillRect(-19 + i * 15, -BARRIER_H + 8 + i * 12, 3, BARRIER_H - 30 - i * 12);
    }
    wallG.fillStyle(0x4a9e2a, 1).fillRoundedRect(-16, -130, 32, 28, 6);
    wallG.lineStyle(5, 0x4a9e2a, 1).beginPath().arc(0, -130, 10, Math.PI, 0).strokePath();
    wallG.fillStyle(0x0b1630, 1).fillCircle(0, -118, 4);
    this.barrier = scene.add.container(bx, groundY, [wallG]).setDepth(4);
    const wall = scene.add.zone(bx, groundY - BARRIER_H / 2, 44, BARRIER_H);
    scene.physics.add.existing(wall, true);
    this.collider = scene.physics.add.collider(scene.player, wall);
    this.grinch = scene.add.image(bx + 60, groundY + 2, 'grinch').setOrigin(0.5, 1).setDepth(4).setFlipX(true);

    const mid = (cfg.firs[0] + cfg.firs[cfg.firs.length - 1]) / 2;
    this.board = scene.add
      .text(mid, groundY - 250, '', { fontFamily: 'sans-serif', fontSize: '20px', color: '#ffffff', fontStyle: 'bold', stroke: '#0b1630', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5)
      .setDepth(6);
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { lightForest: cfg, groundY } = s.level;
    const body = s.player.body;
    const prev = this.puzzle;
    const inZone = inLightForest(cfg, body.center.x);
    this.puzzle = updatePuzzle(prev, deltaMs, inZone, cfg.firs.length, Math.random);
    if (prev.phase !== this.puzzle.phase) this.enter(this.puzzle.phase, prev.phase);

    // Veikėja pašoko į lemputę.
    const touched = touchedLight(cfg.firs, groundY, { x: body.x, y: body.y, width: body.width, height: body.height });
    // Lemputė paliečiama tik šokant aukštyn (galva iš apačios), kad krentant pro šalį netyčia nepaliestum kaimynės.
    if (touched >= 0 && touched !== this.lastTouched && body.velocity.y < 0) this.touch(touched);
    this.lastTouched = touched;

    // Rodant seką kiekvienas mirksnis turi savo natą.
    const lit = litFir(this.puzzle);
    if (lit >= 0 && lit !== this.lastLit) sfx.firNote(lit);
    this.lastLit = lit;
    this.draw(lit);
  }

  status(): string | null {
    const s = this.scene;
    if (!inLightForest(s.level.lightForest, s.player.body.center.x)) return null;
    switch (this.puzzle.phase) {
      case 'intro':
      case 'showing':
        return '🎄 Įsimink, kuria tvarka sumirksi eglių lemputės!';
      case 'input':
        return `🎄 Pašok į lemputes ta pačia tvarka: ${this.puzzle.step} / ${this.puzzle.sequence.length}`;
      case 'fail':
        return '🎄 Suklydai! Seka prasideda iš naujo...';
      case 'solved':
        return null;
      default:
        return '🎄 Užburtas miškas: kelias užrakintas.';
    }
  }

  private touch(i: number): void {
    const s = this.scene;
    this.flashUntil[i] = s.time.now + TOUCH_FLASH_MS;
    if (this.puzzle.phase !== 'input') return;
    this.touches.push(i);
    sfx.firNote(i);
    const before = this.puzzle.phase;
    this.puzzle = touchFir(this.puzzle, i);
    if (before !== this.puzzle.phase) this.enter(this.puzzle.phase, before);
  }

  private enter(phase: PuzzlePhase, from: PuzzlePhase): void {
    const s = this.scene;
    if (phase === 'intro') {
      sfx.grinchLaugh();
      s.say('🎄 Grinčas: „Cha! Užbūriau eglutes! Jei neatsiminsi lempučių tvarkos, nepraeisi!“', '#9cf06b', 3000);
      s.tweens.add({ targets: this.grinch, y: this.grinch.y - 20, yoyo: true, repeat: 2, duration: 140 });
    }
    if (phase === 'success') {
      sfx.correct();
      s.say(`🎄 Teisingai! Dabar seka pailgės viena egle (reikia ${WIN_LENGTH}).`, '#9cf06b', 1800);
    }
    if (phase === 'fail' && from === 'input') {
      this.mistakes++;
      sfx.wrong();
      s.time.delayedCall(350, () => sfx.grinchLaugh());
      s.tweens.add({ targets: this.grinch, y: this.grinch.y - 20, yoyo: true, repeat: 2, duration: 140 });
      s.say('🎄 Ne ta eglė! Grinčas kikena. Viskas prasideda iš naujo, žiūrėk atidžiai.', '#ff8787', 2200);
    }
    if (phase === 'solved') this.unlock();
  }

  private unlock(): void {
    const s = this.scene;
    const { groundY } = s.level;
    sfx.correct();
    s.time.delayedCall(400, () => sfx.gateOpen());
    this.collider.destroy();
    for (const p of this.sparkles) p.stop();
    // Vartai subyra į ledo šukeles, o Grinčas piktai nubėga.
    const burst = s.add
      .particles(this.barrier.x, groundY - BARRIER_H / 2, 'iceBit', { speed: { min: 80, max: 260 }, lifespan: 900, scale: { start: 1.8, end: 0 }, gravityY: 500, emitting: false })
      .setDepth(6);
    burst.explode(40);
    s.time.delayedCall(1100, () => burst.destroy());
    s.tweens.add({ targets: this.barrier, alpha: 0, scaleY: 0.2, y: groundY, duration: 500 });
    s.tweens.add({ targets: this.grinch, y: this.grinch.y - 26, yoyo: true, repeat: 1, duration: 120 });
    s.tweens.add({ targets: this.grinch, x: this.grinch.x + 260, alpha: 0, delay: 500, duration: 1200, onComplete: () => this.grinch.setVisible(false) });
    s.say('🎄 Puiki atmintis! Kerai nutraukti, eglutės šviečia, o kelias per mišką atrakintas!', '#9cf06b', 3200);
  }

  private draw(lit: number): void {
    const s = this.scene;
    const p = this.puzzle;
    const now = s.time.now;
    this.bulbs.forEach((bulb, i) => {
      let on = i === lit || now < this.flashUntil[i];
      let tint = COLORS[i];
      if (p.phase === 'fail') {
        // Suklydus visos lemputės mirksi raudonai.
        on = Math.floor(p.timer / 200) % 2 === 0;
        tint = 0xff2a2a;
      }
      if (p.phase === 'success') on = Math.floor(p.timer / 150) % 2 === 0;
      if (p.phase === 'solved') on = true;
      const twinkle = p.phase === 'solved' ? 0.75 + 0.25 * Math.sin(now * 0.006 + i * 1.3) : 1;
      bulb.setTint(tint).setAlpha(on ? 1 : 0.35).setScale(on ? 1.25 : 1);
      this.glows[i].setTint(tint).setAlpha(on ? 0.9 * twinkle : 0);
      for (const b of this.small[i]) b.setTint(tint).setAlpha(on ? twinkle : 0.3);
    });

    const dots = (n: number, filled: number) => Array.from({ length: n }, (_, k) => (k < filled ? '●' : '○')).join(' ');
    let text = '';
    if (p.phase === 'showing' || p.phase === 'intro') text = `Įsimink! Seka: ${p.sequence.length} (reikia ${WIN_LENGTH})`;
    else if (p.phase === 'input') text = `Tavo eilė: ${dots(p.sequence.length, p.step)}`;
    else if (p.phase === 'success') text = 'Teisingai! ✓';
    else if (p.phase === 'fail') text = 'Iš naujo!';
    else if (p.phase === 'solved') text = 'Kelias atrakintas! ✨';
    this.board.setText(text);
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('litFir')) return;
  const g = scene.make.graphics({}, false);
  // Tamsiai žalia eglė be viršūnės papuošimo (jo vietoje didelė lemputė).
  g.fillStyle(0x5a3d22).fillRect(36, 130, 12, 20);
  g.fillStyle(0x1a5c2c).fillTriangle(2, 132, 82, 132, 42, 58);
  g.fillStyle(0x23743a).fillTriangle(10, 100, 74, 100, 42, 30);
  g.fillStyle(0x1a5c2c).fillTriangle(18, 70, 66, 70, 42, 10);
  g.fillStyle(0xeaf4ff).fillEllipse(42, 99, 42, 6).fillEllipse(42, 131, 60, 7).fillEllipse(42, 69, 26, 5);
  g.generateTexture('litFir', 84, 150);
  g.clear();
  // Maža lemputė (balta, spalva suteikiama atspalviu).
  g.fillStyle(0xffffff).fillCircle(5, 6, 5);
  g.fillStyle(0x777777).fillRect(3, 0, 4, 3);
  g.generateTexture('bulb', 10, 12);
  g.clear();
  // Didelė viršūnės lemputė.
  g.fillStyle(0x999999).fillRect(11, 0, 10, 7);
  g.fillStyle(0xffffff).fillCircle(16, 20, 14);
  g.fillStyle(0xffffff, 0.6).fillCircle(11, 15, 4);
  g.generateTexture('bigBulb', 32, 36);
  g.clear();
  // Švytėjimas aplink šviečiančią lemputę.
  for (let r = 40; r > 0; r -= 4) g.fillStyle(0xffffff, 0.05).fillCircle(40, 40, r);
  g.generateTexture('glow', 80, 80);
  g.destroy();
}
