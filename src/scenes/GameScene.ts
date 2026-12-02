import Phaser from 'phaser';
import { level1, type LevelData } from '../levels/level1';
import { speedMultiplierAt } from '../mechanics/snowdrift';

const RUN_SPEED = 260;
const JUMP_SPEED = 620;

export class GameScene extends Phaser.Scene {
  private level: LevelData = level1;
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<'A' | 'D' | 'W' | 'SPACE', Phaser.Input.Keyboard.Key>;
  private statusText!: Phaser.GameObjects.Text;
  private shardCollected = false;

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

    // Pusnys piešiamos virš elfo, kad atrodytų, jog jis į jas įklimpsta.
    for (const d of this.level.snowdrifts) this.drawSnowdrift(d);

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.add
      .text(16, 14, `${this.level.name}   ← → / A D: bėgti   ↑ / W / tarpas: šokti`, {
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

    if (!this.shardCollected) {
      this.statusText.setText(this.speedMultiplier < 1 ? '❄ Klampi pusnis! Greitis ×0.5' : '');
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
    g.destroy();
  }
}
