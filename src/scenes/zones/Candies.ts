import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import { CANDY_POINTS, touchesCandy } from '../../mechanics/penguins';
import { sfx } from '../../audio/sfx';

/** Saldainiai (karamelinės lazdelės), už kuriuos gaunami taškai. */
export class Candies implements LevelFeature {
  private sprites: (Phaser.GameObjects.Image | null)[];
  private hud: Phaser.GameObjects.Text;

  constructor(private scene: GameScene) {
    makeTextures(scene);
    this.sprites = scene.level.candies.map((c, i) => {
      const img = scene.add.image(c.x, c.y, 'candy').setDepth(4);
      scene.tweens.add({ targets: img, y: c.y - 6, yoyo: true, repeat: -1, duration: 800 + (i % 5) * 60, ease: 'Sine.inOut' });
      return img;
    });
    this.hud = scene.add
      .text(scene.scale.width - 16, 72, '', { fontFamily: 'sans-serif', fontSize: '16px', color: '#ffb3c7', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(30);
    this.refresh();
  }

  update(): void {
    const s = this.scene;
    const body = s.player.body;
    s.level.candies.forEach((c, i) => {
      const img = this.sprites[i];
      if (!img || !touchesCandy(c, body.center.x, body.center.y)) return;
      this.sprites[i] = null;
      s.points += CANDY_POINTS;
      sfx.candy();
      s.tweens.killTweensOf(img);
      s.tweens.add({ targets: img, y: img.y - 30, alpha: 0, scale: 1.6, duration: 350, onComplete: () => img.destroy() });
      this.refresh();
    });
    if (this.hud.getData('pts') !== s.points) this.refresh();
  }

  status(): null {
    return null;
  }

  private refresh(): void {
    this.hud.setText(`🍬 Taškai: ${this.scene.points}`).setData('pts', this.scene.points);
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('candy')) return;
  const g = scene.make.graphics({}, false);
  // Karamelinė lazdelė: balta su raudonomis juostelėmis.
  g.lineStyle(6, 0xffffff).beginPath().arc(12, 9, 6, Math.PI, 0).lineTo(18, 30).strokePath();
  g.lineStyle(6, 0xd62828);
  g.beginPath().moveTo(18, 14).lineTo(18, 17).strokePath();
  g.beginPath().moveTo(18, 22).lineTo(18, 25).strokePath();
  g.beginPath().arc(12, 9, 6, Math.PI, Math.PI * 1.3).strokePath();
  g.beginPath().arc(12, 9, 6, Math.PI * 1.65, Math.PI * 1.9).strokePath();
  g.generateTexture('candy', 24, 32);
  g.destroy();
}
