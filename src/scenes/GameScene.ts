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
import {
  DARK_TOTAL_MS,
  THROW_INTERVAL_MS,
  aimPoint,
  createCoal,
  darknessAlpha,
  pickPerch,
  restartDarkness,
  smokeReaches,
  updateCoal,
  surfaceBelow,
  type Coal,
  type Point,
} from '../mechanics/coal';
import {
  KEY_PARTS,
  KEY_PART_NAMES,
  collectPart,
  createKeyState,
  gateRect,
  hasFullKey,
  missingParts,
  nearGate,
  partsCollected,
  shouldOpenGate,
  touchesKeyPart,
  type KeyPartKind,
  type KeyState,
} from '../mechanics/keyGate';
import {
  createIce,
  footprintPath,
  lakeWidth,
  overHole,
  updateIce,
  type IceTile,
} from '../mechanics/thinIce';
import {
  createShards,
  nearShard,
  notesFound,
  pickRealIndex,
  touchShard,
  type ShardSpot,
} from '../mechanics/fakeShards';
import {
  HEADWIND_MULTIPLIER,
  blockedByMound,
  createBlizzard,
  moundGrowth,
  updateBlizzard,
  type BlizzardState,
} from '../mechanics/blizzard';
import { sfx } from '../audio/sfx';
import type { LevelFeature } from './zones/LevelFeature';
import { FogZone } from './zones/FogZone';
import { BatCave } from './zones/BatCave';
import { IceForest } from './zones/IceForest';
import { SnowmanGuard } from './zones/SnowmanGuard';
import { Candies } from './zones/Candies';
import { PenguinColony } from './zones/PenguinColony';
import { LaughZone } from './zones/LaughZone';
import { LightForest } from './zones/LightForest';

const RUN_SPEED = 260;
const JUMP_SPEED = 620;
/** Kiek laiko po pataikymo veikėjas nepažeidžiamas. */
const INVULNERABLE_MS = 1200;
/** Pirmą anglį Grinčas meta tik po šio laiko, kad žaidėjas spėtų apsiprasti. */
const FIRST_THROW_MS = 2500;
/** Bitutės galvos žibintuvėlio šviesos spindulys tamsoje. */
const LAMP_RADIUS = 90;
/** Nešamo žibinto šviesos spindulys (10 trukdis). */
export const LANTERN_GLOW = 190;

export class GameScene extends Phaser.Scene {
  level: LevelData = level1;
  player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<'A' | 'D' | 'W' | 'SPACE', Phaser.Input.Keyboard.Key>;
  private statusText!: Phaser.GameObjects.Text;
  shardCollected = false;
  private iciclesSprites: Phaser.GameObjects.Image[] = [];
  private messageUntil = 0;
  invulnerableUntil = 0;
  /** Iki kada veikėja nevaldoma (atstumta, atsakinėja į mįslę). */
  controlLockUntil = 0;
  /** Surinkti taškai (saldainiai). Dalį jų tenka atiduoti pingvinams. */
  points = 0;
  /** Kiek kartų Grinčo burtai grąžino veikėją į pradžią. */
  teleports = 0;
  /** 9–13 trukdžių zonos (kiekviena savo faile). */
  private features: LevelFeature[] = [];
  private grinch!: Phaser.GameObjects.Image;
  private grinchPerch: Point | null = null;
  private throwTimer = THROW_INTERVAL_MS - FIRST_THROW_MS;
  private coalSprites: Phaser.GameObjects.Image[] = [];
  private darkRT!: Phaser.GameObjects.RenderTexture;
  private keyPartSprites = new Map<KeyPartKind, Phaser.GameObjects.Image>();
  private keyHudIcons = new Map<KeyPartKind, Phaser.GameObjects.Image>();
  private keyHudText!: Phaser.GameObjects.Text;
  private gateBars!: Phaser.GameObjects.Image;
  private gateLock!: Phaser.GameObjects.Text;
  private gateCollider!: Phaser.Physics.Arcade.Collider;
  private lockedSoundAt = -Infinity;
  private iceSprites: Phaser.GameObjects.Image[] = [];
  private iceBodies: Phaser.GameObjects.Zone[] = [];
  private footprintSprites: Phaser.GameObjects.Image[] = [];
  private lakeGrinch!: Phaser.GameObjects.Image;
  private grinchWalked = false;
  private shardSprites: Phaser.GameObjects.Image[] = [];
  private noteSprites: { sprite: Phaser.GameObjects.Image; note: number }[] = [];
  private notePanel!: Phaser.GameObjects.Container;
  private noteText!: Phaser.GameObjects.Text;
  private noteShownAt = -Infinity;
  private openNote: number | null = null;
  private moundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private moundSprites = new Map<number, { img: Phaser.GameObjects.Image; zone: Phaser.GameObjects.Zone }>();
  private blizzardFog!: Phaser.GameObjects.Rectangle;
  private blizzardSnow!: Phaser.GameObjects.Particles.ParticleEmitter;
  private blizzardGrinch!: Phaser.GameObjects.Image;
  private grinchBlew = false;
  /** Pūgos stiprumas ekrane (0..1), sklandžiai didėja ir mažėja. */
  blizzardIntensity = 0;

  /** 8 trukdis: pūga ir sniego kauburiai. Naudojama ir testuose. */
  blizzard: BlizzardState = createBlizzard();
  /** Ar veikėja dabar stovi atsirėmusi į kauburį. */
  blockedByMound = false;

  /** 7 trukdis: šukės (viena tikra). Naudojama ir testuose. */
  shards: ShardSpot[] = [];

  /** 6 trukdis: ežero ledo plytelės. Naudojama ir testuose. */
  ice: IceTile[] = [];
  /** Kiek kartų veikėja įlūžo į ežerą. */
  iceFalls = 0;

  /** 5 trukdis: kurios rakto dalys surinktos. Naudojama ir testuose. */
  keyState: KeyState = createKeyState();
  /** Ar vartai jau atidaryti. */
  gateOpen = false;

  /** Skrendančios anglys. Naudojama ir naršyklės testuose. */
  coals: Coal[] = [];
  /** Kiek laiko (ms) praėjo nuo paskutinių dūmų; tamsu, kol < DARK_TOTAL_MS. */
  darkElapsed = DARK_TOTAL_MS;
  /** Dabartinis ekrano tamsumas (0..1). Naudojama ir testuose. */
  darkness = 0;
  /** Olos tamsa (0..1), 10 trukdis. */
  caveDarkness = 0;
  /** Ar Bitutė neša degantį žibintą (didesnis šviesos ratas tamsoje). */
  lanternLit = false;
  /** Kiek anglių jau sudužo. */
  coalsShattered = 0;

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
    // Žemė iš dviejų dalių: tarp jų užšalęs ežeras (6 trukdis).
    const lakeL = this.level.lake.x;
    const lakeR = lakeL + lakeWidth(this.level.lake);
    for (const [from, to] of [[0, lakeL], [lakeR, width]]) {
      solids.add(this.add.rectangle((from + to) / 2, groundY + (viewH - groundY) / 2, to - from, viewH - groundY, 0xdfe9f5));
    }
    for (const p of this.level.platforms) {
      const r = this.add.rectangle(p.x + p.width / 2, p.y + p.height / 2, p.width, p.height, 0xa9c4e0);
      r.setStrokeStyle(2, 0xffffff);
      solids.add(r);
    }

    // Elfas.
    const s = this.level.playerStart;
    this.player = this.physics.add.sprite(s.x, s.y, 'elf');
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, solids);

    this.createIcicles();
    this.drawCheckpoints();

    // Pusnys piešiamos virš elfo, kad atrodytų, jog jis į jas įklimpsta.
    for (const d of this.level.snowdrifts) this.drawSnowdrift(d);

    this.createKeyAndGate();
    this.createLake();
    this.createShards();
    this.createBlizzard();
    this.createGrinch();
    this.features.push(new FogZone(this), new BatCave(this), new IceForest(this), new SnowmanGuard(this), new PenguinColony(this), new LaughZone(this), new LightForest(this));
    this.createDarkness();

    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.add
      .text(16, 14, `${this.level.name}   ← → / A D: bėgti   ↑ / W / tarpas: šokti   1 2 3: atsakyti   G: dovana`, {
        fontFamily: 'sans-serif',
        fontSize: '16px',
        color: '#ffffff',
        stroke: '#0b1630',
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(30);
    this.statusText = this.add
      .text(16, 40, '', { fontFamily: 'sans-serif', fontSize: '18px', color: '#bfe3ff', fontStyle: 'bold', stroke: '#0b1630', strokeThickness: 4, wordWrap: { width: 800 } })
      .setScrollFactor(0)
      .setDepth(30);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('A,D,W,SPACE') as typeof this.keys;

    this.createKeyHud();
    this.features.push(new Candies(this));
    this.createNotePanel();
    this.addSnowfall(width);
  }

  update(): void {
    const body = this.player.body;
    this.speedMultiplier = speedMultiplierAt(body.center.x, body.bottom - 1, this.level.snowdrifts);

    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const jump = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown;

    // Pūgoje vėjas pučia į veidą: į dešinę bėgti sunkiau.
    const headwind = this.blizzard.active && right && !left ? HEADWIND_MULTIPLIER : 1;
    const speed = RUN_SPEED * this.speedMultiplier * headwind;
    const locked = this.time.now < this.controlLockUntil;
    if (locked) {
      // Atstumta ar atsakinėjanti veikėja kelias akimirkas nevaldoma.
    } else if (left) {
      body.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (right) {
      body.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      body.setVelocityX(0);
    }

    // Šuolis pusnyje nesulėtinamas, kad iš jos visada būtų galima išlipti.
    if (jump && body.blocked.down && !locked) body.setVelocityY(-JUMP_SPEED);

    this.updateIcicles(this.game.loop.delta);
    this.updateCoalRain(this.game.loop.delta);
    this.updateKeyAndGate();
    this.updateLake(this.game.loop.delta);
    this.updateShards();
    this.updateBlizzardStorm(this.game.loop.delta);
    for (const f of this.features) f.update(this.game.loop.delta);

    if (!this.shardCollected && this.time.now > this.messageUntil) {
      const shaking = this.icicles.some((ic) => ic.state === 'shaking');
      const lines = [];
      if (this.speedMultiplier < 1) lines.push('❄ Klampi pusnis! Greitis ×0.5');
      if (shaking) lines.push('⚠ Varveklis dreba!');
      if (this.player.x > this.level.shardSlots[0].x - 160) lines.push('✨ Kuri šukė tikra? Įsižiūrėk, kuri žiba. Netikra pavirs anglimi!');
      if (this.onLake()) lines.push('👣 Eik tik žaliais Grinčo pėdsakais!');
      if (this.blockedByMound) lines.push('⬆ Šok per sniego kauburį!');
      else if (this.blizzard.active) lines.push('🌨 Pūga! Peršok sniego kauburius!');
      for (const f of this.features) {
        const line = f.status();
        if (line) lines.push(line);
      }
      if (this.darkness > 0) lines.push('💨 Juodi dūmai! Nieko nesimato...');
      else if (this.coals.length) lines.push('⚫ Grinčas mėto anglis!');
      let text = lines.join('   ');
      if (!this.gateOpen && this.keyHintVisible()) text = `${this.lockedMessage()}\n${text}`;
      this.statusText.setColor('#bfe3ff').setText(text);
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

  private createKeyAndGate(): void {
    // Rakto dalys tarp pusnies sniego (gylis 4) ir su blizgesiu, kad būtų galima pastebėti.
    for (const part of this.level.keyParts) {
      const img = this.add.image(part.x, part.y, `key-${part.kind}`).setDepth(4);
      this.tweens.add({ targets: img, angle: { from: -8, to: 8 }, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
      const glint = this.add.particles(part.x, part.y, 'sparkle', {
        speed: { min: 10, max: 30 },
        lifespan: 700,
        scale: { start: 0.8, end: 0 },
        alpha: { start: 1, end: 0 },
        frequency: 380,
        tint: 0xffe9a3,
      }).setDepth(6);
      img.setData('glint', glint);
      this.keyPartSprites.set(part.kind, img);
    }

    // Vartai: du akmeniniai stulpai, tarp jų geležiniai virbai su spyna.
    const { gate, groundY } = this.level;
    const r = gateRect(gate, groundY);
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(0x56607a, 1).fillRect(r.x - 18, r.y - 20, 18, r.height + 20).fillRect(r.x + r.width, r.y - 20, 18, r.height + 20);
    g.fillStyle(0xeaf4ff, 1).fillRoundedRect(r.x - 22, r.y - 28, 26, 12, 6).fillRoundedRect(r.x + r.width - 4, r.y - 28, 26, 12, 6);
    g.fillStyle(0x3b4a6b, 1).fillRect(r.x - 18, r.y - 20, r.width + 36, 10);
    this.gateBars = this.add.image(r.x, r.y, 'gate').setOrigin(0, 0).setDisplaySize(r.width, r.height).setDepth(2);
    this.gateLock = this.add
      .text(r.x + r.width / 2, groundY - 120, '🔒', { fontSize: '26px' })
      .setOrigin(0.5)
      .setDepth(4);
    const wall = this.add.zone(r.x + r.width / 2, r.y + r.height / 2, r.width, r.height);
    this.physics.add.existing(wall, true);
    this.gateCollider = this.physics.add.collider(this.player, wall);
  }

  private createKeyHud(): void {
    const right = this.scale.width - 16;
    this.keyHudText = this.add
      .text(right, 14, '', { fontFamily: 'sans-serif', fontSize: '16px', color: '#ffe9a3', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(30);
    KEY_PARTS.forEach((kind, i) => {
      const icon = this.add
        .image(right - 84 + i * 30, 52, `key-${kind}`)
        .setScrollFactor(0)
        .setDepth(30)
        .setTint(0x334055)
        .setAlpha(0.7);
      this.keyHudIcons.set(kind, icon);
    });
    this.refreshKeyHud();
  }

  private refreshKeyHud(): void {
    this.keyHudText.setText(this.gateOpen ? '🔓 Vartai atidaryti' : `🗝 Rakto dalys: ${partsCollected(this.keyState)} / 3`);
    for (const [kind, icon] of this.keyHudIcons) {
      if (this.keyState.collected.has(kind)) icon.clearTint().setAlpha(1);
    }
  }

  private updateKeyAndGate(): void {
    const body = this.player.body;
    const playerRect: Rect = { x: body.x, y: body.y, width: body.width, height: body.height };

    for (const part of this.level.keyParts) {
      if (this.keyState.collected.has(part.kind) || !touchesKeyPart(part, playerRect)) continue;
      this.keyState = collectPart(this.keyState, part.kind);
      this.pickUpKeyPart(part.kind);
    }

    if (this.gateOpen) return;
    if (shouldOpenGate(this.keyState, this.level.gate, this.level.groundY, playerRect)) {
      this.openGate();
    } else if (nearGate(this.level.gate, this.level.groundY, playerRect) && this.time.now - this.lockedSoundAt > 2500) {
      this.lockedSoundAt = this.time.now;
      sfx.locked();
      this.tweens.add({ targets: this.gateLock, x: this.gateLock.x + 4, yoyo: true, repeat: 3, duration: 50 });
    }
  }

  private pickUpKeyPart(kind: KeyPartKind): void {
    const img = this.keyPartSprites.get(kind)!;
    (img.getData('glint') as Phaser.GameObjects.Particles.ParticleEmitter).destroy();
    const icon = this.keyHudIcons.get(kind)!;
    // Dalis „nuskrenda“ į ekrano kampą, kur sudedamas raktas.
    const cam = this.cameras.main;
    this.tweens.add({
      targets: img,
      x: cam.worldView.x + icon.x,
      y: cam.worldView.y + icon.y,
      scale: 1.6,
      duration: 450,
      ease: 'Cubic.in',
      onComplete: () => {
        img.destroy();
        this.refreshKeyHud();
        this.tweens.add({ targets: icon, scale: 1.5, yoyo: true, duration: 150 });
      },
    });
    const n = partsCollected(this.keyState);
    if (hasFullKey(this.keyState)) {
      sfx.keyComplete();
      this.statusText.setColor('#ffe9a3').setText('🗝 Raktas sudėtas! Skubėk prie vartų.');
    } else {
      sfx.keyPart();
      this.statusText.setColor('#ffe9a3').setText(`🗝 Rasta: ${KEY_PART_NAMES[kind]} (${n} / 3)`);
    }
    this.messageUntil = this.time.now + 1800;
  }

  private openGate(): void {
    this.gateOpen = true;
    this.gateCollider.destroy();
    sfx.gateOpen();
    this.gateLock.setText('🔓');
    this.tweens.add({ targets: this.gateLock, alpha: 0, y: this.gateLock.y - 30, delay: 400, duration: 600 });
    this.tweens.add({ targets: this.gateBars, displayHeight: 8, duration: 1200, ease: 'Sine.inOut' });
    this.cameras.main.shake(400, 0.003);
    this.statusText.setColor('#ffe9a3').setText('🔓 Vartai atsidarė!');
    this.messageUntil = this.time.now + 1500;
    this.refreshKeyHud();
  }

  private createLake(): void {
    const { lake, groundY } = this.level;
    const viewH = this.scale.height;
    const left = lake.x;
    const w = lakeWidth(lake);
    // Tamsus ledinis vanduo po ledu.
    const water = this.add.graphics().setDepth(0);
    water.fillStyle(0x0d3a66, 1).fillRect(left, groundY + 6, w, viewH - groundY);
    water.fillStyle(0x1f5f96, 1).fillRect(left, groundY + 6, w, 6);
    // Krantai: sniego kraštai ežero šonuose.
    const shore = this.add.graphics().setDepth(5);
    shore.fillStyle(0xdfe9f5, 1).fillEllipse(left, groundY + 4, 40, 22).fillEllipse(left + w, groundY + 4, 40, 22);

    this.ice = createIce(lake);
    const group = this.physics.add.staticGroup();
    for (const t of this.ice) {
      this.iceSprites.push(this.add.image(t.x, groundY, 'iceTile').setOrigin(0, 0).setDisplaySize(t.width, 14).setDepth(1));
      const zone = this.add.zone(t.x + t.width / 2, groundY + 7, t.width, 14);
      group.add(zone);
      this.iceBodies.push(zone);
      if (t.safe) {
        // Du žali pėdsakai (kairė ir dešinė pėda), iš pradžių nematomi.
        const fp = this.add.image(t.x + t.width / 2, groundY + 5, 'footprint').setDepth(21).setAlpha(0).setScale(1.2); // švyti net per juodus dūmus
        this.footprintSprites.push(fp);
      }
    }
    this.physics.add.collider(this.player, group);
    this.lakeGrinch = this.add.image(left - 120, groundY, 'grinch').setOrigin(0.5, 1).setDepth(4).setVisible(false);
  }

  /** Grinčas pirmą kartą perbėga ežerą, palikdamas švytinčius žalius pėdsakus. */
  private grinchCrossesLake(): void {
    this.grinchWalked = true;
    const { groundY } = this.level;
    const path = footprintPath(this.ice);
    const g = this.lakeGrinch.setVisible(true).setAlpha(1).setPosition(this.level.lake.x - 20, groundY).setFlipX(false);
    this.smokePuff(g.x, groundY - 30, 6);
    const hop = (i: number): void => {
      if (i >= path.length) {
        const endX = this.level.lake.x + lakeWidth(this.level.lake) + 80;
        this.tweens.add({
          targets: g,
          x: endX,
          duration: 350,
          onComplete: () => {
            const laugh = this.add
              .text(endX, groundY - 90, 'Cha cha!', { fontFamily: 'sans-serif', fontSize: '18px', color: '#7bd442', stroke: '#0b1630', strokeThickness: 4 })
              .setOrigin(0.5)
              .setDepth(8);
            this.tweens.add({ targets: laugh, y: laugh.y - 24, alpha: 0, delay: 900, duration: 700, onComplete: () => laugh.destroy() });
            this.time.delayedCall(700, () => {
              this.smokePuff(g.x, groundY - 30, 8);
              g.setVisible(false);
            });
          },
        });
        return;
      }
      this.tweens.add({
        targets: g,
        x: path[i],
        duration: 420,
        onUpdate: (tw) => g.setY(groundY - Math.sin(tw.progress * Math.PI) * 40),
        onComplete: () => {
          g.setY(groundY);
          const fp = this.footprintSprites[i];
          fp.setAlpha(1);
          // Pėdsakai tyliai švyti, kad būtų matomi.
          this.tweens.add({ targets: fp, alpha: 0.55, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
          sfx.footstep();
          hop(i + 1);
        },
      });
    };
    hop(0);
  }

  private onLake(): boolean {
    const x = this.player.body.center.x;
    return x >= this.level.lake.x && x <= this.level.lake.x + lakeWidth(this.level.lake);
  }

  private updateLake(deltaMs: number): void {
    const body = this.player.body;
    const { groundY } = this.level;
    // Grinčas perbėga ežerą, kai tik Bitutė praeina pro vartus.
    if (!this.grinchWalked && body.center.x > this.level.gate.x + this.level.gate.width + 20) this.grinchCrossesLake();

    const standing = body.blocked.down && Math.abs(body.bottom - groundY) < 3;
    const feet = standing ? { left: body.x + 2, right: body.right - 2 } : null;
    const next = updateIce(this.ice, deltaMs, feet);
    next.forEach((t, i) => {
      const prev = this.ice[i];
      const sprite = this.iceSprites[i];
      if (prev.state !== t.state) {
        if (t.state === 'cracking') {
          sprite.setTexture('iceCracked');
          sfx.iceCrack();
        } else if (t.state === 'broken') {
          sprite.setVisible(false);
          // Statinį kūną reikia išimti iš fizikos pasaulio, ne tik išjungti.
          this.physics.world.disableBody(this.iceBodies[i].body as Phaser.Physics.Arcade.StaticBody);
          this.shatter(t.x + t.width / 2, groundY);
        } else {
          // Eketė vėl užšąla.
          sprite.setTexture('iceTile').setVisible(true).setAlpha(0);
          this.tweens.add({ targets: sprite, alpha: 1, duration: 500 });
          this.physics.world.enableBody(this.iceBodies[i], Phaser.Physics.Arcade.STATIC_BODY);
        }
      }
      if (t.state === 'cracking') sprite.setX(t.x + Math.sin(t.timer * 0.2) * 1.5);
      else sprite.setX(t.x);
    });
    this.ice = next;

    // Jei daugiau nei pusė pėdų virš eketės, veikėja nebeišsilaiko ir smenga.
    if (this.onLake() && overHole(this.ice, body.center.x) && body.bottom >= groundY - 2) {
      body.checkCollision.down = false;
    }
    // Įkritusi į vandenį veikėja grįžta prie žibinto.
    if (this.onLake() && body.bottom > groundY + 24) this.fallIntoLake();
  }

  private fallIntoLake(): void {
    this.iceFalls++;
    const { groundY } = this.level;
    const splash = this.add.particles(this.player.x, groundY + 8, 'waterDrop', {
      speed: { min: 120, max: 300 },
      angle: { min: 230, max: 310 },
      gravityY: 900,
      lifespan: 700,
      scale: { start: 1, end: 0.4 },
      emitting: false,
    }).setDepth(6);
    splash.explode(18);
    this.time.delayedCall(900, () => splash.destroy());
    sfx.splash();
    this.player.body.checkCollision.down = true;
    this.respawn('Pliumpt! Ledas lūžo. Eik tik žaliais Grinčo pėdsakais!');
  }

  private keyHintVisible(): boolean {
    const body = this.player.body;
    return nearGate(this.level.gate, this.level.groundY, { x: body.x, y: body.y, width: body.width, height: body.height });
  }

  private lockedMessage(): string {
    const missing = missingParts(this.keyState);
    const hints = this.level.keyParts.filter((p) => missing.includes(p.kind)).map((p) => `${KEY_PART_NAMES[p.kind]} (${p.hint})`);
    return `🔒 Vartai užrakinti! Trūksta: ${hints.join('; ')}.`;
  }

  private createBlizzard(): void {
    const { width, height } = this.scale;
    this.moundGroup = this.physics.add.staticGroup();
    this.physics.add.collider(this.player, this.moundGroup);
    // Balta migla per visą ekraną: pūgoje toli nesimato.
    this.blizzardFog = this.add.rectangle(0, 0, width, height, 0xe8f2ff, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(19).setAlpha(0);
    // Įstrižai lekiantis tankus sniegas (iš dešinės, prieš vėją).
    this.blizzardSnow = this.add
      .particles(0, 0, 'flake', {
        x: { min: width * 0.3, max: width + 40 },
        y: { min: -60, max: height },
        speedX: { min: -1100, max: -650 },
        speedY: { min: 120, max: 260 },
        scaleX: { min: 0.8, max: 1.6 },
        scaleY: { min: 0.3, max: 0.7 },
        alpha: { min: 0.5, max: 1 },
        lifespan: 1400,
        frequency: 10,
        quantity: 3,
        emitting: false,
      })
      .setScrollFactor(0)
      .setDepth(18);
    // Pūgos ruožo pradžioje stovi užpustyta rodyklė, kad pūga neužkluptų netikėtai.
    const { from } = this.level.blizzard;
    const gy = this.level.groundY;
    const sign = this.add.graphics().setDepth(1);
    sign.fillStyle(0x4a3b2a, 1).fillRect(from - 64, gy - 60, 6, 60);
    sign.fillStyle(0x7a5a36, 1).fillRect(from - 92, gy - 64, 64, 24);
    sign.fillStyle(0xffffff, 1).fillRoundedRect(from - 94, gy - 68, 68, 8, 4);
    this.add.text(from - 60, gy - 52, 'PŪGA', { fontFamily: 'sans-serif', fontSize: '13px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(1);
    this.blizzardGrinch = this.add.image(0, 0, 'grinch').setOrigin(0.5, 1).setDepth(21).setVisible(false);
  }

  /** Grinčas pasirodo pūgos ruožo pradžioje ir pučia pūgą Bitutei į veidą. */
  private grinchStartsBlizzard(): void {
    this.grinchBlew = true;
    const gy = this.level.groundY;
    const x = this.player.x + 260;
    const g = this.blizzardGrinch.setPosition(x, gy).setFlipX(false).setVisible(true).setAlpha(1).setScale(1);
    this.smokePuff(x, gy - 30, 6);
    sfx.grinchBlow();
    const shout = this.add
      .text(x, gy - 100, 'Fiū-ū-ū! Tegul pusto!', { fontFamily: 'sans-serif', fontSize: '18px', color: '#7bd442', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(22);
    // Grinčas išpučia skruostus ir pučia sniegą.
    this.tweens.add({ targets: g, scaleX: 1.15, scaleY: 0.92, yoyo: true, repeat: 3, duration: 220 });
    const gust = this.add.particles(x - 20, gy - 50, 'flake', {
      speedX: { min: -500, max: -250 },
      speedY: { min: -40, max: 60 },
      lifespan: 900,
      scale: { start: 1.2, end: 0.3 },
      frequency: 15,
    }).setDepth(21);
    this.time.delayedCall(1400, () => {
      gust.stop();
      this.smokePuff(g.x, gy - 30, 8);
      g.setVisible(false);
      this.tweens.add({ targets: shout, y: shout.y - 24, alpha: 0, duration: 600, onComplete: () => shout.destroy() });
      this.time.delayedCall(1000, () => gust.destroy());
    });
  }

  private updateBlizzardStorm(deltaMs: number): void {
    const body = this.player.body;
    const prev = this.blizzard;
    this.blizzard = updateBlizzard(prev, this.level.blizzard, deltaMs, body.center.x);
    const b = this.blizzard;

    if (b.active && !prev.active) {
      if (!this.grinchBlew) this.grinchStartsBlizzard();
      sfx.windStart();
      this.blizzardSnow.start();
    } else if (!b.active && prev.active) {
      sfx.windStop();
      this.blizzardSnow.stop();
    }
    // Pūga įsismarkauja ir nurimsta palaipsniui.
    const target = b.active ? 1 : 0;
    this.blizzardIntensity = Phaser.Math.Clamp(this.blizzardIntensity + Math.sign(target - this.blizzardIntensity) * (deltaMs / 1500), 0, 1);
    this.blizzardFog.setAlpha(0.38 * this.blizzardIntensity);

    const gy = this.level.groundY;
    const alive = new Set(b.mounds.map((m) => m.id));
    // Kauburius, kuriuos vėjas nupūtė, pašaliname su sniego debesėliu.
    for (const [id, m] of this.moundSprites) {
      if (alive.has(id)) continue;
      this.snowPuff(m.img.x, gy - 10, 10);
      this.tweens.add({ targets: m.img, alpha: 0, scaleY: 0, duration: 300, onComplete: () => m.img.destroy() });
      this.moundGroup.remove(m.zone, true, true);
      this.moundSprites.delete(id);
    }
    for (const m of b.mounds) {
      let entry = this.moundSprites.get(m.id);
      if (!entry) {
        const img = this.add.image(m.x, gy + 2, 'mound').setOrigin(0.5, 1).setDepth(5);
        // Kietas kūnas siauresnis už piešinį, nes kauburys apvalus.
        const zone = this.add.zone(m.x, gy - m.height / 2, m.width * 0.75, m.height);
        this.moundGroup.add(zone);
        entry = { img, zone };
        this.moundSprites.set(m.id, entry);
        this.snowPuff(m.x, gy - 6, 12);
        sfx.mound();
      }
      entry.img.setDisplaySize(m.width, Math.max(2, m.height * moundGrowth(m) + 2));
    }

    this.blockedByMound =
      body.blocked.down && blockedByMound(b.mounds, body.x, body.right, body.bottom, gy) && (body.blocked.left || body.blocked.right);
  }

  private snowPuff(x: number, y: number, count: number): void {
    const puff = this.add.particles(x, y, 'flake', {
      speed: { min: 40, max: 160 },
      angle: { min: 200, max: 340 },
      gravityY: 300,
      lifespan: 700,
      scale: { start: 1.4, end: 0.2 },
      emitting: false,
    }).setDepth(6);
    puff.explode(count);
    this.time.delayedCall(900, () => puff.destroy());
  }

  private createGrinch(): void {
    this.grinch = this.add.image(0, 0, 'grinch').setOrigin(0.5, 1).setDepth(4).setVisible(false);
  }

  private createDarkness(): void {
    const { width, height } = this.scale;
    this.darkRT = this.add.renderTexture(0, 0, width, height).setOrigin(0, 0).setScrollFactor(0).setDepth(20).setVisible(false);
  }

  private updateCoalRain(deltaMs: number): void {
    const body = this.player.body;
    const playerPos: Point = { x: body.center.x, y: body.center.y };

    // Grinčas persikelia į arčiausią atbrailą priešais Bitutę.
    const perch = this.shardCollected ? null : pickPerch(this.level.grinchPerches, playerPos.x);
    if (perch !== this.grinchPerch) this.moveGrinch(perch);

    if (this.grinchPerch) {
      this.grinch.setFlipX(playerPos.x > this.grinchPerch.x);
      this.throwTimer += deltaMs;
      if (this.throwTimer >= THROW_INTERVAL_MS) {
        this.throwTimer = 0;
        this.throwCoal(this.grinchPerch, playerPos, body.velocity.x);
      }
    }

    const kept: Coal[] = [];
    const keptSprites: Phaser.GameObjects.Image[] = [];
    this.coals.forEach((c, i) => {
      const next = updateCoal(c, deltaMs, this.level.platforms, this.level.groundY);
      const sprite = this.coalSprites[i];
      if (next.state === 'shattered') {
        sprite.destroy();
        this.coalShatter(next, playerPos);
      } else {
        sprite.setPosition(next.x, next.y).setRotation(sprite.rotation + deltaMs * 0.01);
        kept.push(next);
        keptSprites.push(sprite);
      }
    });
    this.coals = kept;
    this.coalSprites = keptSprites;

    this.darkElapsed = Math.min(DARK_TOTAL_MS, this.darkElapsed + deltaMs);
    this.darkness = darknessAlpha(this.darkElapsed);
    this.drawDarkness();
  }

  private moveGrinch(perch: Point | null): void {
    this.grinchPerch = perch;
    if (!perch) {
      this.tweens.add({ targets: this.grinch, alpha: 0, duration: 300, onComplete: () => this.grinch.setVisible(false) });
      return;
    }
    this.grinch.setPosition(perch.x, perch.y).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.grinch, alpha: 1, duration: 400 });
    this.smokePuff(perch.x, perch.y - 30, 6);
  }

  private throwCoal(from: Point, player: Point, playerVx: number): void {
    const hand = { x: from.x + (this.grinch.flipX ? 18 : -18), y: from.y - 52 };
    const target = aimPoint(player, playerVx, this.level.groundY, Phaser.Math.Between(-60, 60));
    target.x = Phaser.Math.Clamp(target.x, 20, this.level.width - 20);
    this.coals.push(createCoal(hand, target));
    this.coalSprites.push(this.add.image(hand.x, hand.y, 'coal').setDepth(6));
    // Grinčas pasilenkia mesdamas.
    this.tweens.add({ targets: this.grinch, scaleY: 0.88, scaleX: 1.08, yoyo: true, duration: 120 });
  }

  private coalShatter(coal: Coal, player: Point): void {
    this.coalsShattered++;
    const bits = this.add.particles(coal.x, coal.y, 'coalBit', {
      speed: { min: 80, max: 240 },
      angle: { min: 200, max: 340 },
      gravityY: 900,
      lifespan: 700,
      scale: { start: 1, end: 0.4 },
      emitting: false,
    }).setDepth(6);
    bits.explode(14);
    this.time.delayedCall(900, () => bits.destroy());
    this.smokePuff(coal.x, coal.y - 10, 14);

    if (smokeReaches(coal, player)) {
      this.darkElapsed = restartDarkness(this.darkElapsed);
      this.cameras.main.shake(120, 0.004);
    }
  }

  private smokePuff(x: number, y: number, count: number): void {
    const smoke = this.add.particles(x, y, 'smoke', {
      speedY: { min: -70, max: -20 },
      speedX: { min: -40, max: 40 },
      lifespan: 1600,
      scale: { start: 0.5, end: 2.2 },
      alpha: { start: 0.85, end: 0 },
      emitting: false,
    }).setDepth(7);
    smoke.explode(count);
    this.time.delayedCall(1800, () => smoke.destroy());
  }

  /** Juoda uždanga per visą ekraną su šviesos ratu aplink Bitutę (jos galvos žibintuvėlis). */
  private drawDarkness(): void {
    const dark = Math.max(this.darkness, this.caveDarkness);
    if (dark <= 0) {
      this.darkRT.setVisible(false);
      return;
    }
    const cam = this.cameras.main;
    const sx = this.player.x - cam.worldView.x;
    const sy = this.player.y - cam.worldView.y;
    this.darkRT.setVisible(true).clear().fill(0x050505, dark);
    this.darkRT.erase('lamp', sx - LAMP_RADIUS, sy - LAMP_RADIUS);
    if (this.lanternLit) this.darkRT.erase('lanternGlow', sx - LANTERN_GLOW, sy - LANTERN_GLOW - 10);
  }

  private hitByIcicle(): void {
    this.hits++;
    this.respawn('Au! Pataikė varveklis. Grįžti prie žibinto.');
  }

  /** Trumpam parodo pranešimą ekrano viršuje. */
  say(text: string, color = '#bfe3ff', ms = 1800): void {
    this.statusText.setColor(color).setText(text);
    this.messageUntil = this.time.now + ms;
  }

  /** Grinčo burtai: veikėja nunešama į pačią žaidimo pradžią. Surinkti daiktai lieka. */
  teleportToStart(message: string): void {
    this.teleports++;
    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    const s = this.level.playerStart;
    const from = { x: this.player.x, y: this.player.y };
    const swirl = this.add.particles(from.x, from.y, 'sparkle', {
      speed: { min: 60, max: 200 },
      lifespan: 900,
      scale: { start: 1.6, end: 0 },
      tint: 0x7bd442,
      emitting: false,
    }).setDepth(22);
    swirl.explode(30);
    this.time.delayedCall(1000, () => swirl.destroy());
    sfx.teleport();
    this.player.setPosition(s.x, this.level.groundY - 40);
    this.player.body.setVelocity(0, 0);
    this.player.body.checkCollision.down = true;
    const cam = this.cameras.main;
    cam.flash(500, 123, 212, 66);
    cam.centerOn(s.x, cam.midPoint.y);
    this.tweens.add({ targets: this.player, alpha: 0.3, yoyo: true, repeat: 5, duration: 100, onComplete: () => this.player.setAlpha(1) });
    this.say(message, '#9cf06b', 3200);
  }

  /** Grąžina veikėją prie paskutinio praeito žibinto. */
  respawn(message: string): void {
    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    const x = respawnX(this.level.checkpoints, this.player.x);
    this.player.setPosition(x, this.level.groundY - 40);
    this.player.body.setVelocity(0, 0);
    this.cameras.main.shake(200, 0.008);
    this.tweens.add({ targets: this.player, alpha: 0.3, yoyo: true, repeat: 5, duration: 100, onComplete: () => this.player.setAlpha(1) });
    this.statusText.setColor('#ff8787').setText(message);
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

  private createShards(): void {
    const slots = this.level.shardSlots;
    this.shards = createShards(slots, pickRealIndex(slots.length));
    this.shardSprites = this.shards.map((sh) => {
      const img = this.add.image(sh.x, sh.y, 'shard').setDepth(4);
      this.tweens.add({ targets: img, y: sh.y - 10, yoyo: true, repeat: -1, duration: 700 + Phaser.Math.Between(-80, 80), ease: 'Sine.inOut' });
      if (sh.real) {
        // Tikra šukė tyliai žiba auksinėmis kibirkštimis.
        const glint = this.add.particles(sh.x, sh.y, 'sparkle', {
          x: { min: -14, max: 14 },
          y: { min: -14, max: 14 },
          lifespan: 600,
          scale: { start: 1, end: 0 },
          frequency: 260,
          tint: 0xfff4c2,
        }).setDepth(5);
        img.setData('glint', glint);
      } else {
        // Netikra šukė retkarčiais trumpam sužaliuoja: Grinčo burtai.
        this.time.addEvent({
          delay: Phaser.Math.Between(2200, 3600),
          loop: true,
          callback: () => {
            if (!img.active || img.getData('coal')) return;
            img.setTint(0x8fe04a);
            this.time.delayedCall(140, () => img.active && img.clearTint());
          },
        });
      }
      return img;
    });
  }

  private updateShards(): void {
    const body = this.player.body;
    const p = { x: body.center.x, y: body.center.y };
    this.shards.forEach((sh, i) => {
      if (sh.state !== 'waiting' || !nearShard(sh, p)) return;
      const r = touchShard(this.shards, i);
      this.shards = r.shards;
      if (r.result === 'real') this.collectShard(i);
      else if (r.result === 'fake') this.fakeShard(i, r.note!);
    });
    // Ant žemės gulintį raštelį galima perskaityti dar kartą.
    for (const n of this.noteSprites) {
      if (this.openNote !== n.note && Math.hypot(n.sprite.x - p.x, n.sprite.y - p.y) < 34) this.showNote(n.note);
    }
    if (this.openNote !== null && this.time.now - this.noteShownAt > 6000) this.hideNote();
  }

  private fakeShard(i: number, note: number): void {
    const img = this.shardSprites[i];
    img.setData('coal', true);
    this.tweens.killTweensOf(img);
    sfx.fakeShard();
    // Šukė sudreba, pajuoduoja ir pavirsta anglimi, kuri nukrenta ant žemės.
    this.tweens.add({
      targets: img,
      angle: { from: -15, to: 15 },
      yoyo: true,
      repeat: 2,
      duration: 50,
      onComplete: () => {
        img.setTexture('coal').setScale(1.6).setAngle(0);
        this.smokePuff(img.x, img.y, 10);
        const floor = surfaceBelow(img.x, img.y, this.level.platforms, this.level.groundY);
        this.tweens.add({ targets: img, y: floor - 14, duration: 350, ease: 'Bounce.out' });
      },
    });
    img.setTint(0x333333);

    // Šalia iš oro nusklendžia Grinčo raštelis.
    const side = img.x + (this.player.x < img.x ? 34 : -34);
    const floor = surfaceBelow(side, img.y, this.level.platforms, this.level.groundY);
    const paper = this.add.image(side, img.y - 50, 'note').setDepth(4).setAlpha(0);
    this.tweens.add({ targets: paper, alpha: 1, y: floor - 8, angle: { from: -25, to: 8 }, duration: 900, ease: 'Sine.out' });
    this.noteSprites.push({ sprite: paper, note });

    const laugh = this.add
      .text(img.x, img.y - 50, 'Cha cha! Netikra!', { fontFamily: 'sans-serif', fontSize: '16px', color: '#7bd442', stroke: '#0b1630', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(8);
    this.tweens.add({ targets: laugh, y: laugh.y - 30, alpha: 0, delay: 700, duration: 800, onComplete: () => laugh.destroy() });
    this.showNote(note);
  }

  private createNotePanel(): void {
    const w = 560;
    const h = 150;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w, h, 10);
    bg.fillStyle(0xf3e6c4, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    bg.lineStyle(2, 0x8a6d3b, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    bg.fillStyle(0x7bd442, 1).fillCircle(w / 2 - 22, -h / 2 + 22, 7);
    const title = this.add
      .text(-w / 2 + 20, -h / 2 + 12, 'Grinčo raštelis', { fontFamily: 'Georgia, serif', fontSize: '14px', color: '#8a6d3b', fontStyle: 'bold' })
      .setOrigin(0, 0);
    this.noteText = this.add
      .text(0, 12, '', { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#3b2a14', fontStyle: 'italic', align: 'center', wordWrap: { width: w - 50 } })
      .setOrigin(0.5);
    this.notePanel = this.add
      .container(this.scale.width / 2, 170, [bg, title, this.noteText])
      .setScrollFactor(0)
      .setDepth(31)
      .setVisible(false);
  }

  private showNote(note: number): void {
    this.openNote = note;
    this.noteShownAt = this.time.now;
    this.noteText.setText(`„${this.level.grinchNotes[note] ?? '...'}“`);
    this.notePanel.setVisible(true).setAlpha(0).setAngle(-2);
    this.tweens.add({ targets: this.notePanel, alpha: 1, angle: 0, duration: 300 });
  }

  private hideNote(): void {
    this.openNote = null;
    this.tweens.add({ targets: this.notePanel, alpha: 0, duration: 400, onComplete: () => this.notePanel.setVisible(false) });
  }

  private collectShard(i: number): void {
    if (this.shardCollected) return;
    this.shardCollected = true;
    const img = this.shardSprites[i];
    (img.getData('glint') as Phaser.GameObjects.Particles.ParticleEmitter | undefined)?.destroy();
    this.tweens.killTweensOf(img);
    this.tweens.add({ targets: img, scale: 2.5, alpha: 0, angle: 180, duration: 700, onComplete: () => img.destroy() });
    sfx.shard();
    if (this.openNote !== null) this.hideNote();
    this.statusText.setColor('#ffd75e').setText('★ Žvaigždės šukė surinkta! (1 / 12)');
    const found = notesFound(this.shards);
    const banner = this.add
      .text(this.scale.width / 2, this.scale.height / 2 - 40, `★ Tikra žvaigždės šukė!  1 / 12\nGrinčo raštelių rasta: ${found} / ${this.shards.length - 1}\n🍬 Taškai: ${this.points}`, {
        fontFamily: 'sans-serif',
        fontSize: '30px',
        color: '#ffd75e',
        align: 'center',
        fontStyle: 'bold',
        stroke: '#0b1630',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(32)
      .setScale(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: banner, scale: 1, alpha: 1, duration: 500, ease: 'Back.out' });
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
    g.clear();

    // Grinčas: žalias liesas gyvis su raudona Kalėdų kepure, geltonomis akimis.
    g.fillStyle(0x4a8527).fillRect(14, 50, 7, 22).fillRect(27, 50, 7, 22); // kojos
    g.fillStyle(0x5c9e31).fillRoundedRect(10, 26, 28, 28, 8); // kūnas
    g.fillStyle(0x5c9e31).fillRect(2, 30, 9, 6).fillRect(37, 30, 9, 6); // rankos
    g.fillStyle(0xe8f4ff).fillTriangle(0, 30, 3, 36, 0, 38).fillTriangle(48, 30, 45, 36, 48, 38); // nagai
    g.fillStyle(0x5c9e31).fillEllipse(24, 18, 26, 20); // galva
    g.fillStyle(0xffe14d).fillEllipse(18, 16, 7, 5).fillEllipse(30, 16, 7, 5); // akys
    g.fillStyle(0x111111).fillRect(17, 15, 2, 3).fillRect(29, 15, 2, 3);
    g.lineStyle(2, 0x1f3d10).beginPath().moveTo(16, 22).lineTo(24, 25).lineTo(33, 20).strokePath(); // kreiva šypsena
    g.fillStyle(0xd62828).fillTriangle(10, 11, 38, 11, 42, 0); // kepurė
    g.fillStyle(0xffffff).fillRoundedRect(9, 8, 30, 5, 2).fillCircle(43, 3, 3);
    g.generateTexture('grinch', 48, 72);
    g.clear();

    // Anglis: tamsus gumulas su žėrinčiomis žarijomis.
    g.fillStyle(0x1b1b1f).fillCircle(9, 9, 8);
    g.fillStyle(0x34343c).fillCircle(6, 6, 3);
    g.fillStyle(0xff7b1c).fillCircle(12, 11, 1.6).fillCircle(7, 13, 1.2);
    g.generateTexture('coal', 18, 18);
    g.clear();

    g.fillStyle(0x222226).fillRect(0, 0, 5, 5);
    g.generateTexture('coalBit', 5, 5);
    g.clear();

    // Grinčo raštelis: sulankstytas popieriaus lapelis su kreivomis eilutėmis.
    g.fillStyle(0xf3e6c4).fillRect(0, 0, 22, 16);
    g.fillStyle(0xd9c79c).fillTriangle(15, 0, 22, 0, 22, 7);
    g.lineStyle(1, 0x6b4f2a).beginPath().moveTo(3, 5).lineTo(13, 4).moveTo(3, 9).lineTo(18, 10).moveTo(3, 13).lineTo(11, 12).strokePath();
    g.generateTexture('note', 22, 16);
    g.clear();

    // Ežero ledo plytelė ir įskilusi plytelė.
    g.fillStyle(0xbfe6ff).fillRect(0, 0, 48, 14);
    g.fillStyle(0xffffff, 0.7).fillRect(0, 0, 48, 3);
    g.lineStyle(1, 0x8cc7ef).strokeRect(0, 0, 48, 14);
    g.generateTexture('iceTile', 48, 14);
    g.lineStyle(2, 0x2a5d8a).beginPath().moveTo(6, 0).lineTo(16, 7).lineTo(12, 14).moveTo(16, 7).lineTo(30, 5).lineTo(38, 14).moveTo(30, 5).lineTo(44, 1).strokePath();
    g.generateTexture('iceCracked', 48, 14);
    g.clear();

    // Žalias Grinčo pėdsakas: dvi pėdos su trimis nagais.
    for (const [px, py] of [[10, 9], [28, 5]]) {
      g.fillStyle(0x7bd442, 0.35).fillEllipse(px, py, 16, 10);
      g.fillStyle(0x5fd12a).fillEllipse(px, py, 10, 6);
      g.fillCircle(px + 6, py - 3, 1.8).fillCircle(px + 7, py, 1.8).fillCircle(px + 6, py + 3, 1.8);
    }
    g.generateTexture('footprint', 40, 14);
    g.clear();

    g.fillStyle(0x9fd4ff).fillCircle(3, 3, 3);
    g.generateTexture('waterDrop', 6, 6);
    g.clear();

    // Rakto dalys (auksinės): kilpa, strypas, dantukai.
    g.lineStyle(4, 0xffc53d).strokeCircle(11, 11, 7);
    g.fillStyle(0xfff1b8).fillCircle(8, 8, 2);
    g.generateTexture('key-bow', 22, 22);
    g.clear();
    g.fillStyle(0xffc53d).fillRect(1, 8, 20, 6);
    g.fillStyle(0xfff1b8).fillRect(2, 9, 18, 2);
    g.generateTexture('key-shaft', 22, 22);
    g.clear();
    g.fillStyle(0xffc53d).fillRect(1, 5, 8, 6).fillRect(9, 5, 4, 14).fillRect(15, 5, 4, 10).fillRect(9, 5, 12, 5);
    g.generateTexture('key-bit', 22, 22);
    g.clear();

    // Mažas keturkampis žvaigždės spindulys blizgesiui.
    g.fillStyle(0xffffff).fillTriangle(4, 0, 5, 4, 3, 4).fillTriangle(4, 8, 5, 4, 3, 4).fillTriangle(0, 4, 4, 3, 4, 5).fillTriangle(8, 4, 4, 3, 4, 5);
    g.generateTexture('sparkle', 8, 8);
    g.clear();

    // Vartų virbai: geležiniai strypai su skersiniais ir smaigaliais.
    g.fillStyle(0x2b2f3a).fillRect(0, 0, 28, 6).fillRect(0, 110, 28, 6).fillRect(0, 234, 28, 6);
    g.fillStyle(0x4d5566).fillRect(2, 0, 5, 240).fillRect(11, 0, 5, 240).fillRect(20, 0, 5, 240);
    g.generateTexture('gate', 28, 240);
    g.clear();

    // Sniego kauburys: apvalus baltas kalnelis su melsvu šešėliu.
    g.fillStyle(0xb9d3ee).fillEllipse(48, 60, 96, 116);
    g.fillStyle(0xffffff).fillEllipse(44, 60, 86, 108);
    g.fillStyle(0xeaf4ff).fillEllipse(30, 22, 26, 12);
    g.generateTexture('mound', 96, 60);
    g.clear();

    // Dūmai: minkštas tamsus debesėlis.
    g.fillStyle(0x2a2a2e, 0.5).fillCircle(16, 16, 16);
    g.fillStyle(0x151518, 0.7).fillCircle(16, 16, 10);
    g.generateTexture('smoke', 32, 32);
    g.destroy();

    // Žibintuvėlio šviesa: radialinis gradientas, kuriuo „ištrinama“ tamsa.
    const d = LAMP_RADIUS * 2;
    const lamp = this.textures.createCanvas('lamp', d, d)!;
    const ctx = lamp.getContext();
    const grad = ctx.createRadialGradient(LAMP_RADIUS, LAMP_RADIUS, 0, LAMP_RADIUS, LAMP_RADIUS, LAMP_RADIUS);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, d, d);
    lamp.refresh();

    // Žibinto šviesa: didesnis ir šiltesnis ratas.
    const d2 = LANTERN_GLOW * 2;
    const glow = this.textures.createCanvas('lanternGlow', d2, d2)!;
    const c2 = glow.getContext();
    const g2 = c2.createRadialGradient(LANTERN_GLOW, LANTERN_GLOW, 0, LANTERN_GLOW, LANTERN_GLOW, LANTERN_GLOW);
    g2.addColorStop(0, 'rgba(255,255,255,1)');
    g2.addColorStop(0.6, 'rgba(255,255,255,0.8)');
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = g2;
    c2.fillRect(0, 0, d2, d2);
    glow.refresh();
  }
}
