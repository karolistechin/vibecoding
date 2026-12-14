import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import {
  LANTERN_BURN_MS,
  batsLeft,
  burnLantern,
  canTakeLantern,
  createBats,
  guardingBat,
  inCave,
  swoop,
  updateBats,
  type Bat,
} from '../../mechanics/bats';
import { sfx } from '../../audio/sfx';

const CEILING_Y = 200;
const CAVE_DARK = 0.82;

/**
 * 10 Grinčo trukdis: šviesos bijantys šikšnosparniai.
 * Tamsioje oloje kelią saugo šikšnosparniai. Prie įėjimo kabo žibintai:
 * paimtas žibintas dega 9 s, ir tik jo šviesa nubaido šikšnosparnius.
 */
export class BatCave implements LevelFeature {
  bats: Bat[];
  /** Kiek dar degs nešamas žibintas (ms). */
  burnLeft = 0;
  /** Kiek kartų šikšnosparniai atstūmė veikėją. */
  pushes = 0;
  private batSprites: Phaser.GameObjects.Image[] = [];
  private eyeSprites: Phaser.GameObjects.Image[] = [];
  private held: Phaser.GameObjects.Image;
  private flame: Phaser.GameObjects.Image;
  private bar: Phaser.GameObjects.Graphics;
  private elapsed = 0;

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { cave, groundY } = scene.level;
    this.bats = createBats(cave);

    // Olos galinė siena už veikėjos.
    const wall = scene.add.graphics();
    wall.fillStyle(0x161a2c, 1).fillRect(cave.from, CEILING_Y - 10, cave.to - cave.from, groundY - CEILING_Y + 10);
    wall.fillStyle(0x20263d, 1);
    for (let x = cave.from + 40; x < cave.to; x += 130) wall.fillEllipse(x, groundY - 60 - ((x * 7) % 90), 70, 40);
    scene.children.moveBelow(wall as unknown as Phaser.GameObjects.GameObject, scene.player as unknown as Phaser.GameObjects.GameObject);

    // Olos lubos su stalaktitais ir įėjimo arkos.
    const g = scene.add.graphics().setDepth(2);
    g.fillStyle(0x2c3856, 1).fillRect(cave.from - 30, 0, cave.to - cave.from + 60, CEILING_Y);
    g.fillStyle(0x3b4a6b, 1);
    for (let x = cave.from - 10; x < cave.to + 20; x += 46) {
      const len = 18 + ((x * 13) % 30);
      g.fillTriangle(x - 12, CEILING_Y - 2, x + 12, CEILING_Y - 2, x, CEILING_Y + len);
    }
    g.fillStyle(0x3b4a6b, 1).fillRoundedRect(cave.from - 40, 0, 40, groundY - 150, 16).fillRoundedRect(cave.to, 0, 40, groundY - 150, 16);
    g.fillStyle(0xeaf4ff, 1).fillRect(cave.from - 30, 0, cave.to - cave.from + 60, 8);

    // Žibintų stovas prie įėjimo.
    const lx = cave.lanternX;
    g.fillStyle(0x4a3b2a, 1).fillRect(lx - 3, groundY - 96, 6, 96).fillRect(lx - 3, groundY - 96, 26, 5);
    scene.add.image(lx + 20, groundY - 76, 'lantern').setDepth(2);
    scene.add.particles(lx + 20, groundY - 80, 'sparkle', { lifespan: 500, scale: { start: 0.8, end: 0 }, frequency: 300, tint: 0xffd75e, speedY: { min: -30, max: -10 } }).setDepth(2);
    scene.add
      .text(lx, groundY - 112, 'ŽIBINTAI', { fontFamily: 'sans-serif', fontSize: '11px', color: '#ffd75e', fontStyle: 'bold', stroke: '#0b1630', strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(2);

    for (const b of this.bats) {
      this.batSprites.push(scene.add.image(b.x, b.y, 'batHang').setDepth(8));
      // Akys šviečia net tamsoje, kad žaidėjas matytų, kur jie laukia.
      this.eyeSprites.push(scene.add.image(b.x, b.y + 6, 'batEyes').setDepth(21));
    }

    this.held = scene.add.image(0, 0, 'lantern').setDepth(21).setVisible(false);
    this.flame = scene.add.image(0, 0, 'sparkle').setDepth(22).setTint(0xffb347).setVisible(false);
    this.bar = scene.add.graphics().setDepth(23);
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { cave } = s.level;
    const body = s.player.body;
    const px = body.center.x;
    this.elapsed += deltaMs;

    // Žibintas: paimamas prie įėjimo, dega ribotą laiką.
    const wasLit = this.burnLeft > 0;
    if (canTakeLantern(cave, px, this.burnLeft)) {
      this.burnLeft = LANTERN_BURN_MS;
      sfx.lanternLight();
      s.say('🏮 Žibintas paimtas! Jis degs 9 sekundes. Šikšnosparniai bijo šviesos!', '#ffd75e', 2200);
    } else {
      this.burnLeft = burnLantern(this.burnLeft, deltaMs);
    }
    const lit = this.burnLeft > 0;
    if (wasLit && !lit) {
      sfx.lanternOut();
      // Užgesęs žibintas patamsėja ir dingsta.
      this.held.setTint(0x555555);
      s.tweens.add({ targets: this.held, alpha: 0, delay: 600, duration: 500, onComplete: () => this.held.setVisible(false) });
      s.say('🕯 Žibintas užgeso! Grįžk prie olos įėjimo pasiimti naujo.', '#ff8787', 2500);
    }
    s.lanternLit = lit;
    this.drawLantern(lit);

    // Olos tamsa sklandžiai užeina prie įėjimo.
    const depthIn = Math.min(px - cave.from, cave.to - px);
    const target = depthIn > 0 ? CAVE_DARK * Math.min(1, depthIn / 120 + 0.3) : 0;
    s.caveDarkness = Phaser.Math.Linear(s.caveDarkness, Math.max(0, target), Math.min(1, deltaMs / 200));

    const prev = this.bats;
    this.bats = updateBats(prev, deltaMs, px, lit);
    this.bats.forEach((b, i) => {
      if (prev[i].state !== 'fleeing' && b.state === 'fleeing') this.flee(i);
    });

    const g = guardingBat(this.bats, px);
    if (g >= 0 && !lit && s.time.now >= s.controlLockUntil) {
      this.bats = swoop(this.bats, g);
      this.pushes++;
      this.swoopAt(g);
      body.setVelocity(-380, -320);
      s.controlLockUntil = s.time.now + 450;
      sfx.batScreech();
      s.say('🦇 Šikšnosparniai neleidžia praeiti! Pasiimk žibintą prie olos įėjimo.', '#ff8787', 2000);
    }

    // Kabantys šikšnosparniai lengvai siūbuoja.
    this.bats.forEach((b, i) => {
      if (b.state !== 'hanging') return;
      const sway = Math.sin(this.elapsed * 0.004 + i * 2) * 6;
      this.batSprites[i].setAngle(sway);
      this.eyeSprites[i].setPosition(b.x + sway * 0.6, b.y + 6);
    });
  }

  status(): string | null {
    const s = this.scene;
    const { cave } = s.level;
    const px = s.player.body.center.x;
    if (px < cave.lanternX - 120 || px > cave.to) return null;
    if (this.burnLeft > 0) return `🏮 Žibintas dega: ${Math.ceil(this.burnLeft / 1000)} s`;
    if (batsLeft(this.bats) === 0) return null;
    return inCave(cave, px) ? '🦇 Tamsu... Šikšnosparniai bijo tik šviesos!' : '🏮 Prieš olą pasiimk žibintą!';
  }

  private drawLantern(lit: boolean): void {
    const p = this.scene.player;
    const side = p.flipX ? -16 : 16;
    if (lit) {
      this.scene.tweens.killTweensOf(this.held);
      this.held.clearTint().setAlpha(1).setVisible(true);
    }
    if (this.held.visible) this.held.setPosition(p.x + side, p.y + 2);
    const flicker = 0.9 + Math.sin(this.elapsed * 0.03) * 0.25;
    this.flame.setVisible(lit).setPosition(p.x + side, p.y + 2).setScale(flicker * 1.4);

    this.bar.clear();
    if (!lit) return;
    const w = 40;
    const frac = this.burnLeft / LANTERN_BURN_MS;
    this.bar.fillStyle(0x0b1630, 0.8).fillRoundedRect(p.x - w / 2 - 2, p.y - 40, w + 4, 8, 3);
    this.bar.fillStyle(frac > 0.3 ? 0xffd75e : 0xff7b1c, 1).fillRoundedRect(p.x - w / 2, p.y - 38, w * frac, 4, 2);
  }

  private swoopAt(i: number): void {
    const s = this.scene;
    const b = this.bats[i];
    const img = this.batSprites[i].setTexture('batFly').setAngle(0);
    const eyes = this.eyeSprites[i];
    const p = s.player;
    s.tweens.add({
      targets: [img, eyes],
      x: p.x + 10,
      y: p.y - 10,
      duration: 220,
      yoyo: true,
      ease: 'Sine.inOut',
      onComplete: () => {
        img.setPosition(b.x, b.y).setTexture('batHang');
        eyes.setPosition(b.x, b.y + 6);
      },
    });
    s.tweens.add({ targets: img, scaleY: 0.6, yoyo: true, repeat: 3, duration: 55 });
  }

  /** Šviesos išgąsdintas šikšnosparnis plasnodamas išskrenda pro olos lubas. */
  private flee(i: number): void {
    const s = this.scene;
    const img = this.batSprites[i].setTexture('batFly').setAngle(0);
    const eyes = this.eyeSprites[i];
    s.tweens.killTweensOf([img, eyes]);
    sfx.batFlee();
    const dx = Phaser.Math.Between(120, 260);
    s.tweens.add({ targets: [img, eyes], x: `+=${dx}`, y: -40, alpha: 0, duration: 1100, ease: 'Sine.in' });
    s.tweens.add({ targets: img, scaleY: 0.5, yoyo: true, repeat: 8, duration: 60 });
    const squeak = s.add
      .text(img.x, img.y - 20, 'Cyp!', { fontFamily: 'sans-serif', fontSize: '14px', color: '#ffd75e', stroke: '#0b1630', strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(22);
    s.tweens.add({ targets: squeak, y: squeak.y - 26, alpha: 0, duration: 800, onComplete: () => squeak.destroy() });
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('batHang')) return;
  const g = scene.make.graphics({}, false);
  // Kabantis šikšnosparnis: susiglaudę sparnai, galva žemyn.
  g.fillStyle(0x3a2f4f).fillEllipse(14, 14, 18, 26);
  g.fillStyle(0x4c3f66).fillTriangle(5, 6, 9, 0, 11, 6).fillTriangle(17, 6, 19, 0, 23, 6);
  g.fillStyle(0x3a2f4f).fillTriangle(8, 26, 12, 30, 12, 24).fillTriangle(20, 26, 16, 30, 16, 24);
  g.generateTexture('batHang', 28, 32);
  g.clear();
  // Skrendantis šikšnosparnis: išskėsti dantyti sparnai.
  g.fillStyle(0x3a2f4f).fillEllipse(24, 14, 14, 16);
  g.fillStyle(0x4c3f66);
  g.fillTriangle(18, 10, 0, 4, 6, 20).fillTriangle(6, 20, 18, 10, 18, 18);
  g.fillTriangle(30, 10, 48, 4, 42, 20).fillTriangle(42, 20, 30, 10, 30, 18);
  g.fillTriangle(19, 7, 21, 1, 23, 7).fillTriangle(25, 7, 27, 1, 29, 7);
  g.generateTexture('batFly', 48, 26);
  g.clear();
  g.fillStyle(0xff5a5a).fillCircle(3, 3, 2.5).fillCircle(11, 3, 2.5);
  g.generateTexture('batEyes', 14, 6);
  g.clear();
  // Žibintas: raudonas Kalėdinis žibintas su šilta liepsna.
  g.fillStyle(0x2b2f3a).fillRect(7, 0, 6, 4);
  g.fillStyle(0xd62828).fillRoundedRect(2, 4, 16, 5, 2).fillRoundedRect(2, 22, 16, 5, 2);
  g.fillStyle(0xffe9a3, 0.9).fillRect(4, 9, 12, 13);
  g.fillStyle(0xff9f1c).fillEllipse(10, 16, 6, 9);
  g.generateTexture('lantern', 20, 28);
  g.destroy();
}
