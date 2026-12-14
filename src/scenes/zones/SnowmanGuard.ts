import Phaser from 'phaser';
import type { GameScene } from '../GameScene';
import type { LevelFeature } from './LevelFeature';
import { askRiddle, atSnowman, isCorrect, type AskedRiddle } from '../../mechanics/riddle';
import { sfx } from '../../audio/sfx';

const SNOWMAN_H = 180;

/**
 * 12 Grinčo trukdis: sargas su mįsle.
 * Sniego senis (su žaliu Grinčo šaliku) užtveria kelią. Jis per aukštas,
 * kad per jį peršoktum. Priėjus jis užduoda klausimą apie Kalėdas:
 * atsakyk klavišais 1, 2, 3 arba spustelėk atsakymą.
 */
export class SnowmanGuard implements LevelFeature {
  solved = false;
  /** Dabar užduotas klausimas (arba null). */
  asked: AskedRiddle | null = null;
  wrongAnswers = 0;
  private snowman: Phaser.GameObjects.Image;
  private collider: Phaser.Physics.Arcade.Collider;
  private panel: Phaser.GameObjects.Container;
  private question: Phaser.GameObjects.Text;
  private options: Phaser.GameObjects.Text[] = [];
  private keys: Phaser.Input.Keyboard.Key[][];
  private answering = false;

  constructor(private scene: GameScene) {
    makeTextures(scene);
    const { snowmanX: x, groundY } = scene.level;
    this.snowman = scene.add.image(x, groundY + 4, 'snowman').setOrigin(0.5, 1).setDepth(4);
    const wall = scene.add.zone(x, groundY - SNOWMAN_H / 2, 60, SNOWMAN_H);
    scene.physics.add.existing(wall, true);
    this.collider = scene.physics.add.collider(scene.player, wall);
    scene.add
      .text(x, groundY - SNOWMAN_H - 20, '?', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#ffd75e', fontStyle: 'bold', stroke: '#0b1630', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(4)
      .setName('mark');

    // Klausimo lentelė ekrano viduryje.
    const w = 620;
    const h = 236;
    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w, h, 14);
    bg.fillStyle(0xeaf4ff, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    bg.lineStyle(3, 0x2a6fa8, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    const title = scene.add
      .text(0, -h / 2 + 18, '☃ Sniego senio klausimas', { fontFamily: 'sans-serif', fontSize: '16px', color: '#2a6fa8', fontStyle: 'bold' })
      .setOrigin(0.5, 0);
    this.question = scene.add
      .text(0, -h / 2 + 50, '', { fontFamily: 'sans-serif', fontSize: '21px', color: '#0b1630', fontStyle: 'bold', align: 'center', wordWrap: { width: w - 60 } })
      .setOrigin(0.5, 0);
    const parts: Phaser.GameObjects.GameObject[] = [bg, title, this.question];
    for (let i = 0; i < 3; i++) {
      const t = scene.add
        .text(0, -h / 2 + 108 + i * 40, '', { fontFamily: 'sans-serif', fontSize: '19px', color: '#0b1630', backgroundColor: '#cfe4f7', padding: { x: 14, y: 5 }, fixedWidth: 360, align: 'center' })
        .setOrigin(0.5, 0)
        .setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => this.answer(i));
      t.on('pointerover', () => t.setBackgroundColor('#ffe9a3'));
      t.on('pointerout', () => t.setBackgroundColor('#cfe4f7'));
      this.options.push(t);
      parts.push(t);
    }
    this.panel = scene.add.container(scene.scale.width / 2, 178, parts).setScrollFactor(0).setDepth(31).setVisible(false);

    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = [
      [kb.addKey(K.ONE), kb.addKey(K.NUMPAD_ONE)],
      [kb.addKey(K.TWO), kb.addKey(K.NUMPAD_TWO)],
      [kb.addKey(K.THREE), kb.addKey(K.NUMPAD_THREE)],
    ];
  }

  update(): void {
    if (this.solved) return;
    const s = this.scene;
    const body = s.player.body;
    if (!this.asked && atSnowman(s.level.snowmanX, body.right) && body.blocked.down) this.ask();
    if (!this.asked || this.answering) return;
    s.controlLockUntil = s.time.now + 100;
    body.setVelocityX(0);
    this.keys.forEach((pair, i) => {
      if (pair.some((k) => Phaser.Input.Keyboard.JustDown(k))) this.answer(i);
    });
  }

  status(): string | null {
    if (this.solved || this.asked) return null;
    const dx = this.scene.level.snowmanX - this.scene.player.x;
    return dx > 0 && dx < 260 ? '☃ Kelią užtvėrė sniego senis. Prieik ir atsakyk į jo klausimą!' : null;
  }

  private ask(): void {
    this.asked = askRiddle();
    this.answering = false;
    sfx.riddle();
    this.question.setText(this.asked.question);
    this.asked.answers.forEach((a, i) => this.options[i].setText(`${i + 1})  ${a}`).setBackgroundColor('#cfe4f7'));
    this.panel.setVisible(true).setAlpha(0).setScale(0.8);
    this.scene.tweens.add({ targets: this.panel, alpha: 1, scale: 1, duration: 250, ease: 'Back.out' });
    this.speech('Stok! Atsakyk į mano klausimą!');
    this.scene.say('☃ Pasirink atsakymą: spausk 1, 2 arba 3 (arba spustelėk).', '#bfe3ff', 4000);
  }

  private answer(i: number): void {
    const r = this.asked;
    if (!r || this.answering) return;
    this.answering = true;
    const s = this.scene;
    const ok = isCorrect(r, i);
    this.options[i].setBackgroundColor(ok ? '#9cf06b' : '#ff9a9a');
    if (!ok) this.options[r.correct].setBackgroundColor('#9cf06b');
    s.time.delayedCall(900, () => {
      this.scene.tweens.add({ targets: this.panel, alpha: 0, duration: 200, onComplete: () => this.panel.setVisible(false) });
      if (ok) this.stepAside();
      else this.sendBack();
    });
    if (ok) sfx.correct();
    else sfx.wrong();
  }

  private stepAside(): void {
    const s = this.scene;
    this.solved = true;
    this.asked = null;
    this.collider.destroy();
    s.controlLockUntil = 0;
    this.speech('Teisingai! Linksmų Kalėdų! Praeik.');
    (s.children.getByName('mark') as Phaser.GameObjects.Text | null)?.setText('✓').setColor('#9cf06b');
    // Sniego senis nusirito į šoną ir atsitraukė į foną.
    s.tweens.add({ targets: this.snowman, x: this.snowman.x + 110, y: this.snowman.y - 12, scale: 0.8, duration: 900, ease: 'Sine.inOut' });
    s.tweens.add({ targets: s.children.getByName('mark'), x: this.snowman.x + 110, alpha: 0, delay: 800, duration: 600 });
    this.snowman.setDepth(0);
    s.say('☃ Teisingai! Sniego senis pasitraukė iš kelio.', '#9cf06b', 2500);
  }

  private sendBack(): void {
    const s = this.scene;
    this.wrongAnswers++;
    this.speech('Neteisingai! Grįžk į pradžią!');
    s.tweens.add({ targets: this.snowman, angle: { from: -6, to: 6 }, yoyo: true, repeat: 2, duration: 90, onComplete: () => this.snowman.setAngle(0) });
    s.time.delayedCall(700, () => {
      this.asked = null;
      s.controlLockUntil = 0;
      s.teleportToStart('☃ Neteisingai! Sniego senis grąžino tave į pačią pradžią. Kitą kartą jis užduos kitą klausimą.');
    });
  }

  private speech(text: string): void {
    const s = this.scene;
    const t = s.add
      .text(this.snowman.x, s.level.groundY - SNOWMAN_H - 50, text, { fontFamily: 'sans-serif', fontSize: '16px', color: '#ffffff', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(22);
    s.tweens.add({ targets: t, y: t.y - 20, alpha: 0, delay: 1500, duration: 600, onComplete: () => t.destroy() });
  }
}

function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('snowman')) return;
  const g = scene.make.graphics({}, false);
  // Trys sniego gniūžtės.
  g.fillStyle(0xb9d3ee).fillCircle(52, 146, 40);
  g.fillStyle(0xffffff).fillCircle(50, 144, 38);
  g.fillStyle(0xb9d3ee).fillCircle(52, 88, 30);
  g.fillStyle(0xffffff).fillCircle(50, 86, 28);
  g.fillStyle(0xb9d3ee).fillCircle(52, 42, 23);
  g.fillStyle(0xffffff).fillCircle(50, 40, 21);
  // Anglių akys, sagos ir morkos nosis.
  g.fillStyle(0x1b1b1f).fillCircle(43, 36, 3).fillCircle(57, 36, 3);
  g.fillCircle(50, 78, 3.5).fillCircle(50, 92, 3.5).fillCircle(50, 106, 3.5);
  g.fillStyle(0xff8c1a).fillTriangle(50, 42, 50, 47, 72, 45);
  g.lineStyle(2, 0x1b1b1f).beginPath().arc(50, 46, 8, 0.4, Math.PI - 0.4).strokePath();
  // Žalias Grinčo šalikas ir raudona kepurė.
  g.fillStyle(0x4a9e2a).fillRoundedRect(28, 58, 46, 10, 4).fillRect(60, 62, 10, 26);
  g.fillStyle(0xd62828).fillTriangle(28, 24, 72, 24, 60, 0);
  g.fillStyle(0xffffff).fillRoundedRect(26, 20, 48, 7, 3).fillCircle(60, 2, 4);
  // Šakų rankos.
  g.lineStyle(4, 0x5a3d22).beginPath().moveTo(24, 84).lineTo(2, 66).moveTo(10, 72).lineTo(4, 80).moveTo(76, 84).lineTo(98, 66).moveTo(90, 72).lineTo(96, 80).strokePath();
  g.generateTexture('snowman', 104, 190);
  g.destroy();
}
