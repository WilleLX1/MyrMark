import Phaser from "phaser";
import { CHAMBER_SPECS, COLONY_GRID, TILE_SIZE, type ChamberType } from "shared";
import { bus, buildChamber, digTunnel } from "../net";
import { interaction, resetTool } from "./store";
import { CHAMBER_COLORS, CHAMBER_ICONS } from "./graphics";

interface AntSprite {
  sprite: Phaser.GameObjects.Image;
  tx: number;
  ty: number;
  speed: number;
}

const WORLD_W = COLONY_GRID.width * TILE_SIZE;
const WORLD_H = COLONY_GRID.height * TILE_SIZE;
const GROUND_ROWS = 3; // antal rader "ytjord" överst

export class ColonyScene extends Phaser.Scene {
  private state: any = null;
  private tunnelGfx!: Phaser.GameObjects.Graphics;
  private chamberLayer!: Phaser.GameObjects.Container;
  private ghost!: Phaser.GameObjects.Graphics;
  private workers: AntSprite[] = [];
  private soldiers: AntSprite[] = [];
  private larvae: Phaser.GameObjects.Image[] = [];
  private isDragging = false;
  private dragStart = { x: 0, y: 0, camX: 0, camY: 0 };

  constructor() {
    super("ColonyScene");
  }

  create(): void {
    // Bakgrund: ytjord överst, mörk jord nedåt.
    this.add.tileSprite(0, 0, WORLD_W, WORLD_H, "dirt").setOrigin(0).setDepth(-10);
    this.add
      .tileSprite(0, 0, WORLD_W, GROUND_ROWS * TILE_SIZE, "grass")
      .setOrigin(0)
      .setDepth(-9)
      .setAlpha(0.95);
    // Mörk gradient-känsla djupare ner
    const shade = this.add.graphics().setDepth(-8);
    shade.fillStyle(0x000000, 0.0);
    shade.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.35, 0.35);
    shade.fillRect(0, WORLD_H * 0.5, WORLD_W, WORLD_H * 0.5);

    this.tunnelGfx = this.add.graphics().setDepth(1);
    this.chamberLayer = this.add.container().setDepth(3);
    this.ghost = this.add.graphics().setDepth(8);

    this.cameras.main.setBounds(-200, -200, WORLD_W + 400, WORLD_H + 400);
    this.cameras.main.setBackgroundColor("#1a1208");
    this.fitCamera();
    this.cameras.main.centerOn(18 * TILE_SIZE, 6 * TILE_SIZE);

    this.setupInput();

    bus.on("colonyState", (s) => {
      this.state = s;
      this.redraw();
    });

    this.scale.on("resize", () => this.fitCamera());
  }

  private fitCamera(): void {
    const zoom = Math.min(this.scale.width / WORLD_W, this.scale.height / WORLD_H) * 1.15;
    this.cameras.main.setZoom(Phaser.Math.Clamp(zoom, 0.4, 2));
  }

  private setupInput(): void {
    this.input.on("wheel", (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.4, 2.5));
    });

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tx = Math.floor(world.x / TILE_SIZE);
      const ty = Math.floor(world.y / TILE_SIZE);

      if (interaction.tool === "build" && interaction.buildType) {
        buildChamber({ type: interaction.buildType, x: tx, y: ty });
        return;
      }
      if (interaction.tool === "dig") {
        if (!interaction.digFrom) {
          interaction.digFrom = { x: tx, y: ty };
        } else {
          digTunnel({
            fromX: interaction.digFrom.x,
            fromY: interaction.digFrom.y,
            toX: tx,
            toY: ty,
          });
          interaction.digFrom = null;
        }
        return;
      }

      // Annars: panorera
      this.isDragging = true;
      this.dragStart = {
        x: pointer.x,
        y: pointer.y,
        camX: this.cameras.main.scrollX,
        camY: this.cameras.main.scrollY,
      };
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging) {
        const cam = this.cameras.main;
        cam.scrollX = this.dragStart.camX - (pointer.x - this.dragStart.x) / cam.zoom;
        cam.scrollY = this.dragStart.camY - (pointer.y - this.dragStart.y) / cam.zoom;
      }
      this.drawGhost(pointer);
    });

    this.input.on("pointerup", () => {
      this.isDragging = false;
    });

    // Avbryt verktyg med högerklick / Esc
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (p.rightButtonDown()) resetTool();
    });
    this.input.keyboard?.on("keydown-ESC", () => resetTool());
  }

  private drawGhost(pointer: Phaser.Input.Pointer): void {
    this.ghost.clear();
    if (interaction.tool === "build" && interaction.buildType) {
      const spec = CHAMBER_SPECS[interaction.buildType];
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tx = Math.floor(world.x / TILE_SIZE);
      const ty = Math.floor(world.y / TILE_SIZE);
      const color = CHAMBER_COLORS[interaction.buildType] ?? 0xffffff;
      this.ghost.fillStyle(color, 0.35);
      this.ghost.lineStyle(2, color, 0.9);
      this.ghost.fillRoundedRect(tx * TILE_SIZE, ty * TILE_SIZE, spec.width * TILE_SIZE, spec.height * TILE_SIZE, 6);
      this.ghost.strokeRoundedRect(tx * TILE_SIZE, ty * TILE_SIZE, spec.width * TILE_SIZE, spec.height * TILE_SIZE, 6);
    } else if (interaction.tool === "dig" && interaction.digFrom) {
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.ghost.lineStyle(TILE_SIZE * 0.5, 0x4a3618, 0.6);
      this.ghost.beginPath();
      this.ghost.moveTo(interaction.digFrom.x * TILE_SIZE + TILE_SIZE / 2, interaction.digFrom.y * TILE_SIZE + TILE_SIZE / 2);
      this.ghost.lineTo(world.x, world.y);
      this.ghost.strokePath();
    }
  }

  private redraw(): void {
    if (!this.state) return;
    this.drawTunnels();
    this.drawChambers();
    this.syncAnts();
  }

  private drawTunnels(): void {
    this.tunnelGfx.clear();
    const tunnels = this.state.tunnels;
    if (!tunnels) return;
    tunnels.forEach((t: any) => {
      const x1 = t.fromX * TILE_SIZE + TILE_SIZE / 2;
      const y1 = t.fromY * TILE_SIZE + TILE_SIZE / 2;
      const x2 = t.toX * TILE_SIZE + TILE_SIZE / 2;
      const y2 = t.toY * TILE_SIZE + TILE_SIZE / 2;
      this.tunnelGfx.lineStyle(TILE_SIZE * 0.55, 0x2a1c0d, 1);
      this.tunnelGfx.beginPath();
      this.tunnelGfx.moveTo(x1, y1);
      this.tunnelGfx.lineTo(x2, y2);
      this.tunnelGfx.strokePath();
      this.tunnelGfx.lineStyle(TILE_SIZE * 0.32, 0x14100a, 1);
      this.tunnelGfx.beginPath();
      this.tunnelGfx.moveTo(x1, y1);
      this.tunnelGfx.lineTo(x2, y2);
      this.tunnelGfx.strokePath();
    });
  }

  private drawChambers(): void {
    this.chamberLayer.removeAll(true);
    const chambers = this.state.chambers;
    if (!chambers) return;
    chambers.forEach((c: any) => {
      const px = c.x * TILE_SIZE;
      const py = c.y * TILE_SIZE;
      const pw = c.width * TILE_SIZE;
      const ph = c.height * TILE_SIZE;
      const color = CHAMBER_COLORS[c.type] ?? 0x999999;
      const built = c.buildProgress >= 100;

      const g = this.add.graphics();
      g.fillStyle(0x14100a, 1);
      g.fillRoundedRect(px, py, pw, ph, 8);
      g.fillStyle(color, built ? 0.55 : 0.18);
      g.fillRoundedRect(px + 3, py + 3, pw - 6, ph - 6, 6);
      g.lineStyle(2, color, built ? 0.95 : 0.5);
      g.strokeRoundedRect(px, py, pw, ph, 8);
      this.chamberLayer.add(g);

      const icon = this.add
        .text(px + pw / 2, py + ph / 2 - 6, CHAMBER_ICONS[c.type] ?? "■", {
          fontSize: `${Math.min(pw, ph) * 0.5}px`,
        })
        .setOrigin(0.5);
      this.chamberLayer.add(icon);

      const label = this.add
        .text(px + pw / 2, py + ph - 9, CHAMBER_SPECS[c.type as ChamberType]?.label ?? c.type, {
          fontSize: "10px",
          color: "#f3e9d8",
        })
        .setOrigin(0.5);
      this.chamberLayer.add(label);

      if (!built) {
        // Byggprogress-stapel
        const bw = pw - 10;
        const bar = this.add.graphics();
        bar.fillStyle(0x000000, 0.5);
        bar.fillRect(px + 5, py + 5, bw, 5);
        bar.fillStyle(0xffc15e, 1);
        bar.fillRect(px + 5, py + 5, (bw * c.buildProgress) / 100, 5);
        this.chamberLayer.add(bar);
      }
    });
  }

  // --- Myror (dekorativa, antal styrs av kolonins befolkning) ---
  private syncAnts(): void {
    const workerCount = Math.min(this.state.workers ?? 0, 45);
    const soldierCount = Math.min(this.state.soldiers ?? 0, 14);
    const larvaCount = Math.min(this.state.larvae ?? 0, 22);

    this.ensureAnts(this.workers, workerCount, "ant-worker", 0.85);
    this.ensureAnts(this.soldiers, soldierCount, "ant-soldier", 0.9);

    // Larver placeras stilla i en kammare (barnkammare om den finns).
    while (this.larvae.length > larvaCount) {
      this.larvae.pop()?.destroy();
    }
    while (this.larvae.length < larvaCount) {
      const p = this.randomChamberPoint("NURSERY");
      const img = this.add.image(p.x, p.y, "larva").setDepth(3).setScale(0.9);
      this.larvae.push(img);
    }
  }

  private ensureAnts(arr: AntSprite[], count: number, texture: string, scale: number): void {
    while (arr.length > count) {
      arr.pop()?.sprite.destroy();
    }
    while (arr.length < count) {
      const p = this.randomChamberPoint();
      const sprite = this.add.image(p.x, p.y, texture).setDepth(4).setScale(scale);
      const target = this.randomChamberPoint();
      arr.push({ sprite, tx: target.x, ty: target.y, speed: 18 + Math.random() * 22 });
    }
  }

  private randomChamberPoint(preferType?: string): { x: number; y: number } {
    const chambers = this.state?.chambers;
    const list: any[] = chambers ? Array.from(chambers.values?.() ?? []) : [];
    let pool = list;
    if (preferType) {
      const filtered = list.filter((c) => c.type === preferType);
      if (filtered.length) pool = filtered;
    }
    if (!pool.length) {
      return { x: 19 * TILE_SIZE, y: 6 * TILE_SIZE };
    }
    const c = pool[Math.floor(Math.random() * pool.length)];
    return {
      x: (c.x + Math.random() * c.width) * TILE_SIZE,
      y: (c.y + Math.random() * c.height) * TILE_SIZE,
    };
  }

  override update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const move = (ant: AntSprite) => {
      const dx = ant.tx - ant.sprite.x;
      const dy = ant.ty - ant.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) {
        const p = this.randomChamberPoint();
        ant.tx = p.x;
        ant.ty = p.y;
        return;
      }
      ant.sprite.x += (dx / dist) * ant.speed * dt;
      ant.sprite.y += (dy / dist) * ant.speed * dt;
      ant.sprite.rotation = Math.atan2(dy, dx) + Math.PI / 2;
    };
    this.workers.forEach(move);
    this.soldiers.forEach(move);
  }
}
