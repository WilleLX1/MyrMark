import Phaser from "phaser";
import { SURFACE_COLONY_ENTRANCE, SURFACE_MAP } from "shared";
import { bus } from "../net";
import { session } from "../session";
import { interaction } from "./store";
import { RESOURCE_COLORS, RESOURCE_ICONS, RISK_COLORS } from "./graphics";

interface ExpMarker {
  container: Phaser.GameObjects.Container;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startedAt: number;
  endsAt: number;
  mine: boolean;
}

export class SurfaceScene extends Phaser.Scene {
  private state: any = null;
  private nodeLayer!: Phaser.GameObjects.Container;
  private expLayer!: Phaser.GameObjects.Container;
  private selectionGfx!: Phaser.GameObjects.Graphics;
  private expMarkers = new Map<string, ExpMarker>();
  private isDragging = false;
  private dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  private dragMoved = false;

  constructor() {
    super("SurfaceScene");
  }

  create(): void {
    this.add.tileSprite(0, 0, SURFACE_MAP.width, SURFACE_MAP.height, "grass").setOrigin(0).setDepth(-10);

    // Vinjett i kanterna
    const vignette = this.add.graphics().setDepth(-9);
    vignette.fillStyle(0x14240f, 0.0);

    this.selectionGfx = this.add.graphics().setDepth(1);
    this.expLayer = this.add.container().setDepth(4);
    this.nodeLayer = this.add.container().setDepth(3);

    this.drawEntrance();

    this.cameras.main.setBounds(-100, -100, SURFACE_MAP.width + 200, SURFACE_MAP.height + 200);
    this.cameras.main.setBackgroundColor("#2c401d");
    this.fitCamera();
    this.cameras.main.centerOn(SURFACE_COLONY_ENTRANCE.x, SURFACE_COLONY_ENTRANCE.y);

    this.setupInput();

    bus.on("surfaceState", (s) => {
      this.state = s;
      this.redraw();
    });

    this.scale.on("resize", () => this.fitCamera());
  }

  private fitCamera(): void {
    const zoom = Math.min(this.scale.width / SURFACE_MAP.width, this.scale.height / SURFACE_MAP.height) * 1.1;
    this.cameras.main.setZoom(Phaser.Math.Clamp(zoom, 0.3, 2));
  }

  private drawEntrance(): void {
    const { x, y } = SURFACE_COLONY_ENTRANCE;
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x4a3618, 1);
    g.fillEllipse(x, y + 6, 70, 34);
    g.fillStyle(0x2a1c0d, 1);
    g.fillEllipse(x, y, 30, 18);
    g.fillStyle(0x000000, 1);
    g.fillEllipse(x, y, 16, 9);
    this.add
      .text(x, y - 30, "🏰 Din koloni", { fontSize: "16px", color: "#ffc15e", fontStyle: "bold" })
      .setOrigin(0.5)
      .setDepth(2);
  }

  private setupInput(): void {
    this.input.on("wheel", (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.3, 2.5));
    });

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStart = {
        x: pointer.x,
        y: pointer.y,
        camX: this.cameras.main.scrollX,
        camY: this.cameras.main.scrollY,
      };
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging) return;
      if (Math.abs(pointer.x - this.dragStart.x) + Math.abs(pointer.y - this.dragStart.y) > 4) {
        this.dragMoved = true;
      }
      const cam = this.cameras.main;
      cam.scrollX = this.dragStart.camX - (pointer.x - this.dragStart.x) / cam.zoom;
      cam.scrollY = this.dragStart.camY - (pointer.y - this.dragStart.y) / cam.zoom;
    });

    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      this.isDragging = false;
      if (!this.dragMoved) this.handleClick(pointer);
    });
  }

  private handleClick(pointer: Phaser.Input.Pointer): void {
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const nodes = this.state?.nodes;
    if (!nodes) return;
    let hit: any = null;
    nodes.forEach((n: any) => {
      const r = this.nodeRadius(n);
      if (Phaser.Math.Distance.Between(world.x, world.y, n.x, n.y) <= r + 6) hit = n;
    });
    if (hit) {
      interaction.selectedNodeId = hit.id;
      bus.emit("nodeSelected", this.plainNode(hit));
      this.drawSelection();
    } else {
      interaction.selectedNodeId = null;
      bus.emit("nodeDeselected", null);
      this.selectionGfx.clear();
    }
  }

  private plainNode(n: any) {
    return {
      id: n.id,
      name: n.name,
      x: n.x,
      y: n.y,
      resourceType: n.resourceType,
      resourceAmount: n.resourceAmount,
      maxResourceAmount: n.maxResourceAmount,
      riskLevel: n.riskLevel,
      controlledByColonyId: n.controlledByColonyId || null,
    };
  }

  private nodeRadius(n: any): number {
    const ratio = n.maxResourceAmount > 0 ? n.resourceAmount / n.maxResourceAmount : 0;
    return 14 + Math.sqrt(n.maxResourceAmount) * 1.4 * (0.5 + 0.5 * ratio);
  }

  private redraw(): void {
    if (!this.state) return;
    this.drawNodes();
    this.syncExpeditions();
    this.drawSelection();
  }

  private drawNodes(): void {
    this.nodeLayer.removeAll(true);
    const nodes = this.state.nodes;
    if (!nodes) return;
    const myColony = session.colony?.id;
    nodes.forEach((n: any) => {
      const r = this.nodeRadius(n);
      const color = RESOURCE_COLORS[n.resourceType] ?? 0xffffff;
      const riskColor = RISK_COLORS[n.riskLevel] ?? 0xe0563f;

      const g = this.add.graphics();
      // Risk-ring
      g.lineStyle(3, riskColor, 0.9);
      g.strokeCircle(n.x, n.y, r + 4);
      // Resurs
      g.fillStyle(color, 0.9);
      g.fillCircle(n.x, n.y, r);
      g.lineStyle(2, 0x000000, 0.3);
      g.strokeCircle(n.x, n.y, r);
      // Tömningsindikator
      const ratio = n.maxResourceAmount > 0 ? n.resourceAmount / n.maxResourceAmount : 0;
      if (ratio < 1) {
        g.fillStyle(0x000000, 0.35);
        g.slice(n.x, n.y, r, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + (1 - ratio) * 360), true);
        g.fillPath();
      }
      // Egen kontroll
      if (n.controlledByColonyId && myColony && n.controlledByColonyId === myColony) {
        g.lineStyle(3, 0xffc15e, 1);
        g.strokeCircle(n.x, n.y, r + 9);
      } else if (n.controlledByColonyId) {
        g.lineStyle(2, 0x6db3e0, 0.9);
        g.strokeCircle(n.x, n.y, r + 9);
      }
      this.nodeLayer.add(g);

      const icon = this.add
        .text(n.x, n.y, RESOURCE_ICONS[n.resourceType] ?? "•", { fontSize: `${r * 0.9}px` })
        .setOrigin(0.5);
      this.nodeLayer.add(icon);

      const label = this.add
        .text(n.x, n.y + r + 12, `${n.name}`, {
          fontSize: "13px",
          color: "#f3e9d8",
          fontStyle: "bold",
        })
        .setOrigin(0.5, 0);
      this.nodeLayer.add(label);

      const amount = this.add
        .text(n.x, n.y + r + 28, `${Math.round(n.resourceAmount)} mat`, {
          fontSize: "11px",
          color: "#b8a585",
        })
        .setOrigin(0.5, 0);
      this.nodeLayer.add(amount);
    });
  }

  private drawSelection(): void {
    this.selectionGfx.clear();
    const id = interaction.selectedNodeId;
    if (!id || !this.state?.nodes) return;
    const n = this.state.nodes.get(id);
    if (!n) return;
    const r = this.nodeRadius(n);
    this.selectionGfx.lineStyle(3, 0xffffff, 0.9);
    this.selectionGfx.strokeCircle(n.x, n.y, r + 16);
  }

  private syncExpeditions(): void {
    const expeditions = this.state.expeditions;
    const seen = new Set<string>();
    const myColony = session.colony?.id;

    expeditions?.forEach((e: any) => {
      seen.add(e.id);
      if (this.expMarkers.has(e.id)) return;
      const node = this.state.nodes.get(e.targetSurfaceNodeId);
      if (!node) return;
      const mine = e.colonyId === myColony;

      const container = this.add.container(0, 0).setDepth(5);
      const dot = this.add.image(0, 0, "ant-worker").setScale(1).setTint(mine ? 0xffc15e : 0x9bb0c0);
      const label = this.add
        .text(0, -14, `${e.workersSent}🐜${e.soldiersSent > 0 ? ` ${e.soldiersSent}⚔` : ""}`, {
          fontSize: "11px",
          color: mine ? "#ffc15e" : "#9bb0c0",
        })
        .setOrigin(0.5);
      container.add([dot, label]);

      this.expMarkers.set(e.id, {
        container,
        fromX: SURFACE_COLONY_ENTRANCE.x,
        fromY: SURFACE_COLONY_ENTRANCE.y,
        toX: node.x,
        toY: node.y,
        startedAt: e.startedAt,
        endsAt: e.endsAt,
        mine,
      });
    });

    // Ta bort markörer för expeditioner som inte längre är aktiva.
    for (const [id, marker] of this.expMarkers.entries()) {
      if (!seen.has(id)) {
        marker.container.destroy();
        this.expMarkers.delete(id);
      }
    }
  }

  override update(): void {
    const now = Date.now();
    for (const marker of this.expMarkers.values()) {
      const total = marker.endsAt - marker.startedAt;
      const raw = total > 0 ? (now - marker.startedAt) / total : 1;
      // Fram och tillbaka (0 -> 1 -> 0)
      const t = Phaser.Math.Clamp(raw, 0, 1);
      const tri = t < 0.5 ? t * 2 : (1 - t) * 2;
      marker.container.x = Phaser.Math.Linear(marker.fromX, marker.toX, tri);
      marker.container.y = Phaser.Math.Linear(marker.fromY, marker.toY, tri);
    }
  }
}
