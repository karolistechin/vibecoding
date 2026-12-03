import Phaser from 'phaser';
import { level1, type LevelData } from '../levels/level1';
import { speedMultiplierAt } from '../mechanics/snowdrift';
import {
  createIcicle,
  findLandingY,
  hitsPlayer,
  respawnX,
  updateIcicle,
  type Icicle,
  type Rect,
} from '../mechanics/icicle';

const RUN_SPEED = 260;
const JUMP_SPEED = 620;
/** Kiek laiko po pataikymo veikėjas nepažeidžiamas. */
const INVULNERABLE_MS = 1200;

export class GameScene extends Phaser.Scene {
  private level: LevelData = level1;
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<'A' | 'D' | 'W' | 'SPACE', Phaser.Input.Keyboard.Key>;
  private statusText!: Phaser.GameObjects.Text;
  private shardCollected = false;
  private iciclesSprites: Phaser.GameObjects.Image[] = [];
  private messageUntil = 0;
  private invulnerableUntil = 0;

  /** Varveklių būsenos. Naudojama ir naršyklės testuose. */
  icicles: Icicle[] = [];
  /** Kiek kartų veikėją pataikė varveklis. */
  hits = 0;

  /** Dabartinis greičio daugiklis (1 arba 0.5 pusnyje). Naudojama ir testuose. */
  speedMultiplier = 1;

  constructor() {
    super('GameScene');
  }

  create(): void {
    const { width, groundY } = this.level;
    const viewH = this.scale.height;

    this.makeTextures();
    this.physics.world.setBounds(0, 0, width, viewH);
    this.cameras.main.setBounds(0, 0, width, viewH);

    this.drawBackground(width, viewH);

    // Žemė ir platformos.
    const solids = this.physics.add.staticGroup();
    const ground = this.add.rectangle(width / 2, groundY + (viewH - groundY) / 2, width, viewH - groundY, 0xdfe9f5);
    solids.add(ground);
    for (const p of this.level.platforms) {
      const r = this.add.rectangle(p.x + p.width / 2, p.y + p.height / 2, p.width, p.height, 0xa9c4e0);
      r.setStrokeStyle(2, 0xffffff);
      solids.add(r);
    }

    // Žvaigždės šukė lygio gale.
    const shard = this.physics.add.staticImage(this.level.shard.x, this.level.shard.y, 'shard');
    this.tweens.add({ targets: shard, y: shard.y - 10, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });

    // Elfas.
    const s = this.level.playerStart;
    this.player = this.physics.add.sprite(s.x, s.y, 'elf');
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, solids);
    this.physics.add.overlap(this.player, shard, () => this.collectShard(shard));

    this.createIcicles();
    this.drawCheckpoints();

    // Pusnys piešiamos virš elfo, kad atrodytų, jog jis į jas įklimpsta.
    for (const d of this.level.snowdrifts) this.drawSnowdrift(d);

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.add
      .text(16, 14, `${this.level.name}   ← → / A D: bėgti   ↑ / W / tarpas: šokti   Saugokis varveklių!`, {
        fontFamily: 'sans-serif',
        fontSize: '16px',
        color: '#ffffff',
      })
      .setScrollFactor(0);
    this.statusText = this.add
      .text(16, 40, '', { fontFamily: 'sans-serif', fontSize: '18px', color: '#bfe3ff', fontStyle: 'bold' })
      .setScrollFactor(0);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('A,D,W,SPACE') as typeof this.keys;

    this.addSnowfall(width);
  }

  update(): void {
    const body = this.player.body;
    this.speedMultiplier = speedMultiplierAt(body.center.x, body.bottom - 1, this.level.snowdrifts);

    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const jump = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown;

    const speed = RUN_SPEED * this.speedMultiplier;
    if (left) {
      body.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (right) {
      body.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      body.setVelocityX(0);
    }

    // Šuolis pusnyje nesulėtinamas, kad iš jos visada būtų galima išlipti.
    if (jump && body.blocked.down) body.setVelocityY(-JUMP_SPEED);

    this.updateIcicles(this.game.loop.delta);

    if (!this.shardCollected && this.time.now > this.messageUntil) {
      const shaking = this.icicles.some((ic) => ic.state === 'shaking');
      const lines = [];
      if (this.speedMultiplier < 1) lines.push('❄ Klampi pusnis! Greitis ×0.5');
      if (shaking) lines.push('⚠ Varveklis dreba!');
      this.statusText.setColor('#bfe3ff').setText(lines.join('   '));
    }
  }

  private createIcicles(): void {
    const g = this.add.graphics().setDepth(2);
    for (const r of this.level.rocks) {
      // Uolos atbraila: netaisyklingas tamsus akmuo su sniego kepure.
      g.fillStyle(0x3b4a6b, 1);
      g.fillRoundedRect(r.x, r.y, r.width, r.height, 14);
      g.fillStyle(0x2c3856, 1);
      g.fillTriangle(r.x + 10, r.y + r.height, r.x + r.width * 0.4, r.y + r.height, r.x + r.width * 0.25, r.y + r.height + 12);
      g.fillStyle(0xeaf4ff, 1);
      g.fillRoundedRect(r.x - 4, r.y - 6, r.width + 8, 14, 7);
    }
    this.icicles = this.level.icicles.map((cfg) => createIcicle(cfg, findLandingY(cfg, this.level.platforms, this.level.groundY)));
    this.iciclesSprites = this.icicles.map((ic) =>
      this.add.image(ic.x, ic.y, 'icicle').setOrigin(0.5, 0).setDisplaySize(16, ic.length).setDepth(3),
    );
  }

  private updateIcicles(deltaMs: number): void {
    const body = this.player.body;
    const playerRect: Rect = { x: body.x, y: body.y, width: body.width, height: body.height };
    this.icicles = this.icicles.map((ic, i) => {
      const next = updateIcicle(ic, deltaMs, playerRect);
      const sprite = this.iciclesSprites[i];
      if (ic.state !== 'broken' && next.state === 'broken') this.shatter(next.x, next.landingY);
      if (ic.state === 'broken' && next.state === 'idle') {
        sprite.setAlpha(0);
        this.tweens.add({ targets: sprite, alpha: 1, duration: 600 });
      }
      const shake = next.state === 'shaking' ? Math.sin(next.timer * 0.08) * 3 : 0;
      sprite.setPosition(next.x + shake, next.y + next.dropY).setVisible(next.state !== 'broken');
      return next;
    });

    if (this.time.now < this.invulnerableUntil) return;
    if (this.icicles.some((ic) => hitsPlayer(ic, playerRect))) this.hitByIcicle();
  }

  private hitByIcicle(): void {
    this.hits++;
    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    const x = respawnX(this.level.checkpoints, this.player.x);
    this.player.setPosition(x, this.level.groundY - 40);
    this.player.body.setVelocity(0, 0);
    this.cameras.main.shake(200, 0.008);
    this.tweens.add({ targets: this.player, alpha: 0.3, yoyo: true, repeat: 5, duration: 100, onComplete: () => this.player.setAlpha(1) });
    this.statusText.setColor('#ff8787').setText('Au! Pataikė varveklis. Grįžti prie žibinto.');
    this.messageUntil = this.time.now + 1800;
  }

  private shatter(x: number, y: number): void {
    const burst = this.add.particles(x, y, 'iceBit', {
      speed: { min: 80, max: 220 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 600,
      scale: { start: 1, end: 0.3 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    }).setDepth(6);
    burst.explode(12);
    this.time.delayedCall(800, () => burst.destroy());
  }

  private drawCheckpoints(): void {
    const g = this.add.graphics().setDepth(1);
    for (const x of this.level.checkpoints) {
      const top = this.level.groundY - 70;
      g.fillStyle(0x4a3b2a, 1).fillRect(x - 3, top, 6, 70);
      g.fillStyle(0xffd75e, 0.25).fillCircle(x, top - 6, 18);
      g.fillStyle(0xffd75e, 1).fillRoundedRect(x - 8, top - 16, 16, 18, 4);
    }
  }

  private collectShard(shard: Phaser.Physics.Arcade.Image): void {
    if (this.shardCollected) return;
    this.shardCollected = true;
    shard.destroy();
    this.statusText.setColor('#ffd75e').setText('★ Žvaigždės šukė surinkta! (1 / 12)');
  }

  private drawSnowdrift(d: { x: number; y: number; width: number; height: number }): void {
    const g = this.add.graphics().setDepth(5);
    // Pusnis kaip kelios susiliejusios kauburių elipsės. Pusiau permatoma,
    // kad matytųsi, kaip elfas į ją įklimpsta iki kelių.
    const ground = d.y + d.height;
    const top = ground - d.height * 0.6;
    const bumps = Math.max(2, Math.round(d.width / 90));
    g.fillStyle(0xffffff, 0.8);
    for (let i = 0; i < bumps; i++) {
      const cx = d.x + ((i + 0.5) * d.width) / bumps;
      g.fillEllipse(cx, ground, d.width / bumps + 30, (ground - top) * 2);
    }
    // Mažas ženklas, kad žaidėjas pastebėtų pavojų iš anksto.
    this.add
      .text(d.x + d.width / 2, top - 16, '❄', { fontSize: '18px', color: '#bfe3ff' })
      .setOrigin(0.5, 1)
      .setDepth(5);
  }

  private drawBackground(width: number, h: number): void {
    // Žvaigždės danguje ir tolimi kalnai.
    const sky = this.add.graphics().setScrollFactor(0.2);
    sky.fillStyle(0xffffff, 0.7);
    for (let i = 0; i < 120; i++) {
      sky.fillCircle(Phaser.Math.Between(0, width), Phaser.Math.Between(0, h * 0.6), Phaser.Math.FloatBetween(0.5, 1.8));
    }
    const hills = this.add.graphics().setScrollFactor(0.5);
    hills.fillStyle(0x1d3260, 1);
    for (let x = -200; x < width; x += 320) {
      hills.fillTriangle(x, h, x + 220, h * 0.45, x + 440, h);
    }
  }

  private addSnowfall(width: number): void {
    this.add.particles(0, -10, 'flake', {
      x: { min: 0, max: width },
      lifespan: 9000,
      speedY: { min: 30, max: 70 },
      speedX: { min: -15, max: 15 },
      scale: { min: 0.4, max: 1 },
      alpha: { min: 0.5, max: 0.9 },
      frequency: 60,
    }).setDepth(10);
  }

  private makeTextures(): void {
    if (this.textures.exists('elf')) return;
    const g = this.make.graphics({}, false);

    // Elfas: žalias kūnas, raudona kepurė, veidas.
    g.fillStyle(0x2f9e44).fillRect(6, 18, 20, 22);
    g.fillStyle(0xffd8b0).fillRect(8, 8, 16, 12);
    g.fillStyle(0xd62828).fillTriangle(6, 10, 26, 10, 25, 1);
    g.fillStyle(0xffffff).fillCircle(25, 3, 3);
    g.fillStyle(0x222222).fillRect(18, 12, 3, 3);
    g.fillStyle(0x7a4b26).fillRect(6, 40, 8, 4).fillRect(18, 40, 8, 4);
    g.generateTexture('elf', 32, 44);
    g.clear();

    // Šukė: auksinė žvaigždė.
    g.fillStyle(0xffd75e);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(new Phaser.Math.Vector2(18 + r * Math.cos(a), 18 + r * Math.sin(a)));
    }
    g.fillPoints(pts, true);
    g.generateTexture('shard', 36, 36);
    g.clear();

    g.fillStyle(0xffffff).fillCircle(3, 3, 3);
    g.generateTexture('flake', 6, 6);
    g.clear();

    // Varveklis: šviesiai mėlynas smailus trikampis su blizgesiu.
    g.fillStyle(0xcfe8ff).fillTriangle(0, 0, 16, 0, 8, 60);
    g.fillStyle(0xffffff, 0.8).fillTriangle(3, 0, 7, 0, 7, 40);
    g.generateTexture('icicle', 16, 60);
    g.clear();

    g.fillStyle(0xdff1ff).fillRect(0, 0, 4, 4);
    g.generateTexture('iceBit', 4, 4);
    g.destroy();
  }
}
