import Phaser from "phaser";

/**
 * Genererar allt grafiskt material proceduralt vid uppstart, så att spelet
 * inte behöver några externa bildfiler. Texturer: jord, gräs och myror.
 */
export function generateTextures(scene: Phaser.Scene): void {
  generateDirt(scene);
  generateGrass(scene);
  generateAnt(scene, "ant-worker", 0x9c6b3c, 1);
  generateAnt(scene, "ant-soldier", 0x8a2f22, 1.35);
  generateLarva(scene);
  generatePheromone(scene);
}

function generateDirt(scene: Phaser.Scene): void {
  const size = 64;
  const g = scene.add.graphics();
  g.fillStyle(0x3a2a14, 1);
  g.fillRect(0, 0, size, size);
  // Mörka jordfläckar
  for (let i = 0; i < 40; i++) {
    const shade = Phaser.Math.RND.pick([0x2e2010, 0x46331a, 0x281c0d]);
    g.fillStyle(shade, 0.6);
    g.fillCircle(Phaser.Math.Between(0, size), Phaser.Math.Between(0, size), Phaser.Math.Between(1, 3));
  }
  // Småstenar
  for (let i = 0; i < 6; i++) {
    g.fillStyle(0x6b5638, 0.7);
    g.fillCircle(Phaser.Math.Between(0, size), Phaser.Math.Between(0, size), Phaser.Math.Between(2, 4));
  }
  g.generateTexture("dirt", size, size);
  g.destroy();
}

function generateGrass(scene: Phaser.Scene): void {
  const size = 64;
  const g = scene.add.graphics();
  g.fillStyle(0x3f6a2f, 1);
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    const x = Phaser.Math.Between(0, size);
    const y = Phaser.Math.Between(0, size);
    const shade = Phaser.Math.RND.pick([0x4f7f38, 0x355b27, 0x5c8f40]);
    g.lineStyle(1, shade, 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Phaser.Math.Between(-2, 2), y - Phaser.Math.Between(2, 5));
    g.strokePath();
  }
  g.generateTexture("grass", size, size);
  g.destroy();
}

function generateAnt(scene: Phaser.Scene, key: string, color: number, scale: number): void {
  const w = Math.round(20 * scale);
  const h = Math.round(26 * scale);
  const g = scene.add.graphics();
  const cx = w / 2;
  const s = scale;

  // Ben och antenner (mörkare)
  g.lineStyle(1.4 * s, 0x2a1a0c, 1);
  const legY = [h * 0.45, h * 0.55, h * 0.65];
  for (const ly of legY) {
    g.beginPath();
    g.moveTo(cx, ly);
    g.lineTo(cx - 6 * s, ly - 3 * s);
    g.moveTo(cx, ly);
    g.lineTo(cx + 6 * s, ly - 3 * s);
    g.strokePath();
  }
  // Antenner
  g.beginPath();
  g.moveTo(cx - 1.5 * s, h * 0.22);
  g.lineTo(cx - 4 * s, h * 0.08);
  g.moveTo(cx + 1.5 * s, h * 0.22);
  g.lineTo(cx + 4 * s, h * 0.08);
  g.strokePath();

  // Kropp: bakkropp, mellankropp, huvud
  g.fillStyle(color, 1);
  g.fillEllipse(cx, h * 0.72, 9 * s, 12 * s); // abdomen
  g.fillEllipse(cx, h * 0.48, 6 * s, 7 * s); // thorax
  g.fillEllipse(cx, h * 0.26, 7 * s, 7 * s); // huvud

  // Liten highlight
  g.fillStyle(0xffffff, 0.18);
  g.fillEllipse(cx - 1.5 * s, h * 0.7, 3 * s, 5 * s);

  g.generateTexture(key, w, h);
  g.destroy();
}

function generateLarva(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xf2e6cf, 1);
  g.fillEllipse(8, 6, 12, 9);
  g.fillStyle(0xd9c4a0, 0.6);
  g.fillEllipse(8, 6, 7, 4);
  g.generateTexture("larva", 16, 12);
  g.destroy();
}

function generatePheromone(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.fillStyle(0xffc15e, 1);
  g.fillCircle(4, 4, 3);
  g.generateTexture("pheromone", 8, 8);
  g.destroy();
}

/** Färg per kammartyp för underjordsvyn. */
export const CHAMBER_COLORS: Record<string, number> = {
  QUEEN: 0xd98ae0,
  NURSERY: 0xe0b85a,
  FOOD_STORAGE: 0x8fbf5a,
  SOLDIER: 0xe0563f,
  WORKER: 0x6db3e0,
  FUNGUS: 0x9a7ad0,
  WATER: 0x4fa3d9,
  WASTE: 0x7a6a4a,
  DEFENSE: 0xd97a24,
  VENTILATION: 0xa0c0c0,
};

/** Kort symbol/ikon per kammartyp. */
export const CHAMBER_ICONS: Record<string, string> = {
  QUEEN: "♛",
  NURSERY: "🥚",
  FOOD_STORAGE: "🌾",
  SOLDIER: "⚔",
  WORKER: "⛏",
  FUNGUS: "🍄",
  WATER: "💧",
  WASTE: "♻",
  DEFENSE: "🛡",
  VENTILATION: "≋",
};

/** Färg per resurstyp på ytan. */
export const RESOURCE_COLORS: Record<string, number> = {
  BREAD_CRUMB: 0xd9b878,
  SUGAR: 0xf2f2f2,
  SEED: 0xb08850,
  LEAF: 0x7cbf5a,
  DEAD_INSECT: 0x9a6a4a,
  SAP: 0xe0a830,
  FUNGUS_MATERIAL: 0x9a7ad0,
  WATER: 0x4fa3d9,
};

export const RESOURCE_ICONS: Record<string, string> = {
  BREAD_CRUMB: "🍞",
  SUGAR: "🧂",
  SEED: "🌰",
  LEAF: "🍃",
  DEAD_INSECT: "🪲",
  SAP: "🍯",
  FUNGUS_MATERIAL: "🍄",
  WATER: "💧",
};

/** Färg per risknivå (0–4). */
export const RISK_COLORS: Record<number, number> = {
  0: 0x7cbf5a,
  1: 0xa8c75a,
  2: 0xe0b85a,
  3: 0xe0843f,
  4: 0xe0563f,
};

export function riskColorCss(level: number): string {
  return "#" + (RISK_COLORS[level] ?? 0xe0563f).toString(16).padStart(6, "0");
}
