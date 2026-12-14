import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import {
  FREEZE_MS,
  NEEDLE_LENGTH,
  createFirs,
  inForest,
  needleHits,
  updateFirs,
  updateNeedles,
  type Fir,
  type Needle,
} from '../../mechanics/iceSpell';
import { sfx } from '../../audio/sfx';

/**
 * 11 Grinčo trukdis: ledo kerai.
 * Grinčo užkerėtos eglės, Bitutei praeinant, sustingsta į ledą ir
 * paleidžia ledo adatas. Adatas reikia peršokti.
 */
export class IceForest implements LevelFeature {
  firs: Fir[];
  needles: Needle[] = [];
  /** Kiek kartų veikėją pataikė ledo adata. */
  needleHits = 0;
  private green: Phaser.GameObjects.Image[] = [];
  private icy: Phaser.GameObjects.Image[] = [];
  private needleSprites: Phaser.GameObjects.Image[] = [];

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { forest, groundY } = scene.level;
    this.firs = createFirs(forest);

    // Tolimesnės eglės fone, kad atrodytų kaip miškas.
    for (let x = forest.from - 20; x < forest.to + 40; x += 70) {
      scene.add.image(x, groundY + 2, 'firGreen').setOrigin(0.5, 1).setScale(0.6).setAlpha(0.45).setTint(0x8fb3d9).setDepth(0);
    }
    const g = scene.add.graphics().setDepth(1);
    g.fillStyle(0x4a3b2a, 1).fillRect(forest.from - 44, groundY - 60, 6, 60);
    g.fillStyle(0x2a6fa8, 1).fillRect(forest.from - 90, groundY - 66, 98, 26);
    g.fillStyle(0xffffff, 1).fillRoundedRect(forest.from - 92, groundY - 70, 102, 8, 4);
    scene.add
      .text(forest.from - 41, groundY - 53, 'LEDO MIŠKAS', { fontFamily: 'sans-serif', fontSize: '11px', color: '#dff1ff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(1);

    for (const f of this.firs) {
      this.green.push(scene.add.image(f.x, groundY + 2, 'firGreen').setOrigin(0.5, 1).setDepth(3));
      this.icy.push(scene.add.image(f.x, groundY + 2, 'firIce').setOrigin(0.5, 1).setDepth(3).setAlpha(0));
      // Grinčo kerai: žalios kibirkštys aplink eglę.
      scene.add
        .particles(f.x, groundY - 70, 'sparkle', {
          x: { min: -40, max: 40 },
          y: { min: -60, max: 60 },
          lifespan: 900,
          scale: { start: 0.9, end: 0 },
          frequency: 320,
          tint: 0x7bd442,
        })
        .setDepth(3);
    }
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { groundY } = s.level;
    const body = s.player.body;
    const prev = this.firs;
    const r = updateFirs(prev, deltaMs, body.center.x, groundY);
    this.firs = r.firs;
    this.firs.forEach((f, i) => {
      if (prev[i].state === f.state) {
        if (f.state === 'freezing') {
          // Eglė pamažu baltėja ir dreba.
          const k = f.timer / FREEZE_MS;
          this.icy[i].setAlpha(k);
          this.green[i].setAlpha(1 - k * 0.8);
          const shake = Math.sin(f.timer * 0.12) * 2;
          this.icy[i].setX(f.x + shake);
          this.green[i].setX(f.x + shake);
        }
        return;
      }
      if (f.state === 'freezing') sfx.freeze();
      if (f.state === 'frozen') {
        this.icy[i].setAlpha(1).setX(f.x);
        this.green[i].setAlpha(0).setX(f.x);
        this.burst(f.x, groundY - 70);
        sfx.needles();
      }
      if (f.state === 'green') {
        s.tweens.add({ targets: this.icy[i], alpha: 0, duration: 600 });
        s.tweens.add({ targets: this.green[i], alpha: 1, duration: 600 });
      }
    });
    for (const n of r.fired) {
      this.needles.push(n);
      this.needleSprites.push(s.add.image(n.x, n.y, 'needle').setDepth(6).setFlipX(n.vx < 0).setScale(1.3));
    }

    // Adatos skrenda; nuskridusios savo atstumą ištirpsta.
    const moved: Needle[] = [];
    const kept: Phaser.GameObjects.Image[] = [];
    this.needles.forEach((n, i) => {
      const sprite = this.needleSprites[i];
      const m = updateNeedles([n], deltaMs)[0];
      if (m) {
        moved.push(m);
        kept.push(sprite.setPosition(m.x - Math.sign(m.vx) * (NEEDLE_LENGTH / 2), m.y));
      } else {
        this.scene.tweens.add({ targets: sprite, alpha: 0, duration: 150, onComplete: () => sprite.destroy() });
      }
    });
    this.needles = moved;
    this.needleSprites = kept;

    if (s.time.now < s.invulnerableUntil) return;
    const rect = { x: body.x, y: body.y, width: body.width, height: body.height };
    const hit = this.needles.findIndex((n) => needleHits(n, rect));
    if (hit >= 0) {
      this.needleHits++;
      this.needles.splice(hit, 1);
      this.needleSprites.splice(hit, 1)[0].destroy();
      sfx.needleHit();
      s.respawn('Au! Ledo adata! Kai eglė sustingsta, šok!');
    }
  }

  status(): string | null {
    const s = this.scene;
    const x = s.player.body.center.x;
    if (!inForest(s.level.forest, x)) return null;
    if (this.firs.some((f) => f.state === 'freezing')) return '❄ Eglė stingsta! Ruoškis šokti per ledo adatas!';
    return '🌲 Užkerėtas miškas: eglės šaudo ledo adatas.';
  }

  private burst(x: number, y: number): void {
    const p = this.scene.add
      .particles(x, y, 'iceBit', {
        speed: { min: 60, max: 200 },
        lifespan: 700,
        scale: { start: 1.6, end: 0 },
        emitting: false,
      })
      .setDepth(6);
    p.explode(24);
    this.scene.time.delayedCall(900, () => p.destroy());
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('firGreen')) return;
  const g = scene.make.graphics({}, false);
  const tree = (body: number, dark: number, snow: number, alpha = 1): void => {
    g.fillStyle(0x5a3d22).fillRect(36, 130, 12, 20);
    g.fillStyle(dark, alpha).fillTriangle(4, 132, 80, 132, 42, 62);
    g.fillStyle(body, alpha).fillTriangle(12, 100, 72, 100, 42, 30);
    g.fillStyle(dark, alpha).fillTriangle(20, 68, 64, 68, 42, 4);
    g.fillStyle(snow, 1).fillTriangle(30, 30, 54, 30, 42, 6).fillEllipse(42, 98, 40, 6).fillEllipse(42, 130, 58, 7);
  };
  tree(0x2f8f46, 0x1f6b33, 0xeaf4ff);
  g.generateTexture('firGreen', 84, 150);
  g.clear();
  // Ledinė eglė: permatoma melsva su blizgesiu.
  tree(0xbfe6ff, 0x8cc8f0, 0xffffff, 0.95);
  g.fillStyle(0xffffff, 0.9).fillTriangle(40, 20, 44, 20, 42, 60).fillTriangle(28, 90, 32, 90, 36, 120);
  g.generateTexture('firIce', 84, 150);
  g.clear();
  // Ledo adata.
  g.fillStyle(0xdff1ff).fillTriangle(0, 1, 0, 7, 26, 4);
  g.fillStyle(0xffffff).fillTriangle(0, 3, 0, 5, 20, 4);
  g.generateTexture('needle', 26, 8);
  g.destroy();
}
