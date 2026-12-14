import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import {
  FOG_HEIGHT,
  FOG_WIDTH,
  fogDensity,
  fogPhase,
  inFogZone,
  touchesFog,
  type FogPhase,
} from '../../mechanics/greenFog';
import { sfx } from '../../audio/sfx';

/** Kiek debesėlių sudaro vieno plyšio rūko stulpą. */
const BLOBS = 7;

/**
 * 9 Grinčo trukdis: žalias rūkas.
 * Grinčas stovi ant uolos ir iš butelio leidžia žalią rūką, kuris kyla iš
 * plyšių žemėje. Patekus į tirštą rūką veikėja nunešama į žaidimo pradžią.
 */
export class FogZone implements LevelFeature {
  private elapsed = 0;
  private blobs: Phaser.GameObjects.Image[][] = [];
  private bubbles: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private phases: FogPhase[] = [];
  private grinch: Phaser.GameObjects.Image;
  private bottle: Phaser.GameObjects.Image;
  private grinchShown = false;

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { fog, groundY } = scene.level;

    // Įspėjamoji rodyklė prieš ruožą.
    const g = scene.add.graphics().setDepth(1);
    g.fillStyle(0x4a3b2a, 1).fillRect(fog.from - 34, groundY - 60, 6, 60);
    g.fillStyle(0x2f5e1c, 1).fillRect(fog.from - 76, groundY - 66, 92, 26);
    g.fillStyle(0xffffff, 1).fillRoundedRect(fog.from - 78, groundY - 70, 96, 8, 4);
    scene.add
      .text(fog.from - 30, groundY - 53, 'ŽALIAS RŪKAS', { fontFamily: 'sans-serif', fontSize: '11px', color: '#c8ff9e', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(1);

    for (const v of fog.vents) {
      // Plyšys žemėje, iš kurio sunkiasi žalia šviesa.
      g.fillStyle(0x1d3d12, 1).fillEllipse(v.x, groundY + 3, FOG_WIDTH * 0.7, 10);
      g.fillStyle(0x7bd442, 0.6).fillEllipse(v.x, groundY + 2, FOG_WIDTH * 0.45, 4);
      const column: Phaser.GameObjects.Image[] = [];
      for (let i = 0; i < BLOBS; i++) {
        column.push(scene.add.image(v.x, groundY, 'fogBlob').setDepth(9).setAlpha(0));
      }
      this.blobs.push(column);
      this.bubbles.push(
        scene.add
          .particles(v.x, groundY, 'fogBubble', {
            x: { min: -FOG_WIDTH * 0.3, max: FOG_WIDTH * 0.3 },
            speedY: { min: -80, max: -30 },
            lifespan: 900,
            scale: { start: 1, end: 0.2 },
            alpha: { start: 0.9, end: 0 },
            frequency: 70,
            emitting: false,
          })
          .setDepth(9),
      );
      this.phases.push('clear');
    }

    // Grinčas su rūko buteliu ant uolos virš ruožo vidurio.
    const rockX = (fog.vents[0].x + fog.vents[1].x) / 2;
    const rockY = 130;
    g.fillStyle(0x3b4a6b, 1).fillRoundedRect(rockX - 60, rockY, 120, 46, 14);
    g.fillStyle(0xeaf4ff, 1).fillRoundedRect(rockX - 64, rockY - 6, 128, 14, 7);
    this.grinch = scene.add.image(rockX, rockY - 4, 'grinch').setOrigin(0.5, 1).setDepth(4).setAlpha(0);
    this.bottle = scene.add.image(rockX + 26, rockY - 40, 'fogBottle').setDepth(4).setAlpha(0);
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { fog, groundY } = s.level;
    const body = s.player.body;
    this.elapsed += deltaMs;
    const t = this.elapsed;
    const near = Math.abs(body.center.x - (fog.from + fog.to) / 2) < (fog.to - fog.from) / 2 + 500;

    if (!this.grinchShown && body.center.x > fog.from - 260) this.showGrinch();

    fog.vents.forEach((v, i) => {
      const phase = fogPhase(v, t);
      const density = fogDensity(v, t);
      const prev = this.phases[i];
      if (phase !== prev) {
        this.phases[i] = phase;
        if (phase === 'gathering') {
          this.bubbles[i].start();
          if (near && this.grinchShown) this.grinchPours();
        } else this.bubbles[i].stop();
        if (phase === 'thick' && near) sfx.fogHiss();
      }
      // Rūko stulpas: debesėliai kyla aukštyn ir sutirštėja.
      this.blobs[i].forEach((b, k) => {
        const row = k / (BLOBS - 1);
        const wobble = Math.sin(t * 0.003 + k * 1.7) * 10;
        const rise = 0.35 + 0.65 * density;
        b.setPosition(v.x + wobble + (k % 2 ? 22 : -22) * (1 - row), groundY - 18 - row * (FOG_HEIGHT - 30) * rise);
        b.setScale(0.55 + 0.6 * density + Math.sin(t * 0.004 + k) * 0.05);
        b.setAlpha((phase === 'thick' ? 0.85 : 0.55) * density);
      });
    });

    if (s.time.now < s.invulnerableUntil) return;
    const rect = { x: body.x, y: body.y, width: body.width, height: body.height };
    if (touchesFog(fog, t, rect, groundY)) {
      s.teleportToStart('💚 Žalias rūkas! Grinčo burtai nunešė tave į pačią pradžią. Lauk, kol rūkas išsisklaidys!');
    }
  }

  status(): string | null {
    const s = this.scene;
    if (!inFogZone(s.level.fog, s.player.body.center.x)) return null;
    const danger = s.level.fog.vents.some((v, i) => this.phases[i] === 'gathering' && Math.abs(v.x - s.player.body.center.x) < 150);
    return danger ? '💚 Rūkas kyla! Palauk, kol išsisklaidys.' : '💚 Žalias rūkas: bėk, kai plyšys nurimsta!';
  }

  private showGrinch(): void {
    this.grinchShown = true;
    const s = this.scene;
    s.tweens.add({ targets: [this.grinch, this.bottle], alpha: 1, duration: 400 });
    const shout = s.add
      .text(this.grinch.x, this.grinch.y + 70, 'Cha! Paragauk žalio rūko!', { fontFamily: 'sans-serif', fontSize: '18px', color: '#7bd442', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(22);
    s.tweens.add({ targets: shout, y: shout.y - 24, alpha: 0, delay: 1800, duration: 700, onComplete: () => shout.destroy() });
    sfx.grinchLaugh();
  }

  /** Grinčas pakreipia butelį, ir iš jo nulašėja žalias lašas. */
  private grinchPours(): void {
    const s = this.scene;
    s.tweens.add({ targets: this.bottle, angle: { from: 0, to: 70 }, yoyo: true, duration: 300 });
    const drop = s.add.image(this.bottle.x + 8, this.bottle.y + 10, 'fogBubble').setDepth(4).setScale(1.4);
    s.tweens.add({ targets: drop, y: drop.y + 40, alpha: 0, duration: 600, onComplete: () => drop.destroy() });
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('fogBlob')) return;
  const g = scene.make.graphics({}, false);
  // Rūko debesėlis: minkšti žali apskritimai.
  g.fillStyle(0x5fbf3a, 0.35).fillCircle(40, 40, 40);
  g.fillStyle(0x7bd442, 0.45).fillCircle(40, 40, 28);
  g.fillStyle(0xb5f08a, 0.35).fillCircle(32, 32, 14);
  g.generateTexture('fogBlob', 80, 80);
  g.clear();
  g.fillStyle(0x9cf06b, 1).fillCircle(4, 4, 4);
  g.generateTexture('fogBubble', 8, 8);
  g.clear();
  // Grinčo butelis su žaliu rūku ir kamščiu.
  g.fillStyle(0xbfe3ff, 0.6).fillRoundedRect(2, 10, 18, 22, 6);
  g.fillStyle(0x7bd442, 1).fillRoundedRect(4, 16, 14, 14, 5);
  g.fillStyle(0xbfe3ff, 0.6).fillRect(7, 3, 8, 9);
  g.fillStyle(0x8a5a2b, 1).fillRect(7, 0, 8, 4);
  g.generateTexture('fogBottle', 22, 34);
  g.destroy();
}
