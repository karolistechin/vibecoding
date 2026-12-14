import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import { createPenguins, giftCost, giveGift, penguinsAngry, updatePenguins, type Penguin } from '../../mechanics/penguins';
import { sfx } from '../../audio/sfx';

/**
 * 13 Grinčo trukdis: pikti pingvinai.
 * Kalėdų Senelis pamiršo pingvinus. Jie čiuožia ant pilvukų ir stumdo
 * Bitutę atgal, kol ji neatiduoda dovanos (G klavišas): dalies taškų.
 */
export class PenguinColony implements LevelFeature {
  penguins: Penguin[];
  bumps = 0;
  /** Kiek taškų atiduota pingvinams. */
  giftPaid = 0;
  private sprites: Phaser.GameObjects.Image[] = [];
  private brows: Phaser.GameObjects.Text[] = [];
  private giftKey: Phaser.Input.Keyboard.Key;
  private button: Phaser.GameObjects.Text;
  private elapsed = 0;

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { penguins: cfg, groundY } = scene.level;
    this.penguins = createPenguins(cfg);

    // Ledinė teritorija ir lentelė su užrašu.
    const g = scene.add.graphics().setDepth(1);
    g.fillStyle(0xbfe6ff, 0.6).fillRect(cfg.from, groundY - 2, cfg.to - cfg.from, 6);
    g.fillStyle(0x4a3b2a, 1).fillRect(cfg.from - 30, groundY - 60, 6, 60);
    g.fillStyle(0x1b1b1f, 1).fillRect(cfg.from - 70, groundY - 66, 86, 26);
    g.fillStyle(0xffffff, 1).fillRoundedRect(cfg.from - 72, groundY - 70, 90, 8, 4);
    scene.add
      .text(cfg.from - 27, groundY - 53, 'PINGVINAI', { fontFamily: 'sans-serif', fontSize: '11px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(1);

    for (const p of this.penguins) {
      this.sprites.push(scene.add.image(p.x, groundY + 2, 'penguin').setOrigin(0.5, 1).setDepth(5));
      this.brows.push(scene.add.text(p.x, groundY - 56, '', { fontSize: '16px' }).setOrigin(0.5).setDepth(6));
    }

    this.giftKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.G);
    this.button = scene.add
      .text(scene.scale.width / 2, scene.scale.height - 40, '', { fontFamily: 'sans-serif', fontSize: '20px', color: '#0b1630', backgroundColor: '#ffd75e', padding: { x: 16, y: 8 }, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(30)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.button.on('pointerdown', () => this.gift());
  }

  update(deltaMs: number): void {
    const s = this.scene;
    const { penguins: cfg, groundY } = s.level;
    const body = s.player.body;
    this.elapsed += deltaMs;
    const wasAngry = penguinsAngry(this.penguins);
    const r = updatePenguins(this.penguins, cfg, deltaMs, body.center.x, body.bottom > groundY - 30);
    const moved = r.penguins.map((p, i) => p.x !== this.penguins[i].x);
    this.penguins = r.penguins;
    if (!wasAngry && penguinsAngry(this.penguins)) {
      sfx.penguinAngry();
      s.say('🐧 Pikti pingvinai! Kalėdų Senelis juos pamiršo. Jie stumdys tave, kol negaus dovanos!', '#ff8787', 3500);
    }

    this.penguins.forEach((p, i) => {
      const img = this.sprites[i];
      if (p.mood === 'happy') return;
      img.setX(p.x).setFlipX(p.dir > 0);
      // Čiuoždami ant pilvukų pingvinai atsigula, stovėdami kraipo galvą.
      if (moved[i]) img.setAngle(p.dir * 70).setY(groundY - 6);
      else img.setAngle(Math.sin(this.elapsed * 0.006 + i) * 6).setY(groundY + 2);
      this.brows[i].setPosition(p.x, groundY - 64).setText(p.mood === 'angry' ? '💢' : '');
    });

    for (const i of r.bumped) {
      this.bumps++;
      body.setVelocity(-360, -280);
      s.controlLockUntil = s.time.now + 400;
      sfx.penguinBump();
      const img = this.sprites[i];
      s.tweens.add({ targets: img, y: img.y - 24, yoyo: true, duration: 140 });
      const cost = giftCost(s.points);
      s.say(cost > 0 ? `🐧 Bumpt! Pingvinai nori dovanos: spausk G (−${cost} taškų).` : '🐧 Bumpt! Pingvinai nori dovanos: spausk G.', '#ff8787', 2200);
    }

    const angry = penguinsAngry(this.penguins);
    if (angry) {
      const cost = giftCost(s.points);
      this.button.setVisible(true).setText(`🎁 Duoti dovaną pingvinams (G)  −${cost} taškų`);
      if (Phaser.Input.Keyboard.JustDown(this.giftKey)) this.gift();
    } else this.button.setVisible(false);
  }

  status(): string | null {
    return penguinsAngry(this.penguins) ? '🐧 Pingvinai pyksta! Duok jiems dovaną: spausk G.' : null;
  }

  private gift(): void {
    const s = this.scene;
    if (!penguinsAngry(this.penguins)) return;
    const g = giveGift(this.penguins, s.points);
    this.penguins = g.penguins;
    this.giftPaid += g.cost;
    s.points = g.points;
    this.button.setVisible(false);
    sfx.gift();
    s.say(
      g.cost > 0
        ? `🎁 Pingvinai gavo dovaną (−${g.cost} taškų) ir nudžiugo! Linksmų Kalėdų, pingvinai!`
        : '🎁 Taškų neturi, bet pingvinai priėmė apkabinimą ir nudžiugo!',
      '#9cf06b',
      3000,
    );
    const { groundY } = s.level;
    this.sprites.forEach((img, i) => {
      this.brows[i].setText('');
      img.setAngle(0).setY(groundY + 2);
      // Kiekvienas pingvinas gauna dovanėlę, pastriksi iš džiaugsmo ir nukiūtina į šoną.
      const box = s.add.image(img.x, img.y - 60, 'giftBox').setDepth(6).setScale(0.3);
      s.tweens.add({ targets: box, y: img.y - 26, scale: 1, duration: 400, ease: 'Back.out' });
      const hearts = s.add.particles(img.x, img.y - 50, 'heart', { speedY: { min: -80, max: -30 }, speedX: { min: -30, max: 30 }, lifespan: 1000, scale: { start: 1, end: 0.3 }, frequency: 200, alpha: { start: 1, end: 0 } }).setDepth(6);
      s.time.delayedCall(2600, () => hearts.stop());
      s.tweens.add({ targets: img, y: img.y - 18, yoyo: true, repeat: 3, duration: 160, delay: 400 + i * 80 });
      const awayX = s.level.penguins.to + 120 + i * 50;
      s.tweens.add({
        targets: [img, box],
        x: awayX,
        delay: 1800,
        duration: 2400,
        onUpdate: () => img.setAngle(Math.sin(s.time.now * 0.02) * 10),
        onComplete: () => {
          img.setVisible(false);
          box.setVisible(false);
          hearts.destroy();
        },
      });
    });
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('penguin')) return;
  const g = scene.make.graphics({}, false);
  // Pingvinas: juoda nugara, baltas pilvukas, oranžinis snapas ir kojytės.
  g.fillStyle(0x1b1f2b).fillEllipse(20, 28, 36, 48);
  g.fillStyle(0xffffff).fillEllipse(22, 32, 22, 36);
  g.fillStyle(0x1b1f2b).fillCircle(20, 12, 12);
  g.fillStyle(0xffffff).fillCircle(15, 11, 4).fillCircle(24, 11, 4);
  g.fillStyle(0x111111).fillCircle(14, 12, 2).fillCircle(23, 12, 2);
  g.fillStyle(0xff9f1c).fillTriangle(5, 15, 13, 13, 13, 18);
  g.fillStyle(0xff9f1c).fillEllipse(14, 51, 12, 5).fillEllipse(28, 51, 12, 5);
  g.fillStyle(0x2a3042).fillTriangle(34, 22, 40, 40, 32, 38);
  g.generateTexture('penguin', 42, 54);
  g.clear();
  // Dovanėlė su kaspinu.
  g.fillStyle(0xd62828).fillRect(2, 8, 20, 16);
  g.fillStyle(0xffd75e).fillRect(10, 8, 4, 16).fillRect(2, 14, 20, 4);
  g.fillStyle(0xffd75e).fillEllipse(8, 6, 8, 6).fillEllipse(16, 6, 8, 6);
  g.generateTexture('giftBox', 24, 26);
  g.clear();
  g.fillStyle(0xff5a7a).fillCircle(4, 4, 4).fillCircle(10, 4, 4).fillTriangle(0, 5, 14, 5, 7, 13);
  g.generateTexture('heart', 14, 14);
  g.destroy();
}
