import Phaser from "phaser";
import { BootScene } from "./BootScene";
import { ColonyScene } from "./ColonyScene";
import { SurfaceScene } from "./SurfaceScene";
import { interaction, type Mode } from "./store";

let game: Phaser.Game | null = null;

export function createGame(parent: string): Phaser.Game {
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#1a1208",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: { antialias: true },
    scene: [BootScene, ColonyScene, SurfaceScene],
  });
  return game;
}

export function setMode(mode: Mode): void {
  if (!game) return;
  interaction.mode = mode;
  if (mode === "colony") {
    game.scene.sleep("SurfaceScene");
    game.scene.wake("ColonyScene");
    game.scene.bringToTop("ColonyScene");
  } else {
    game.scene.sleep("ColonyScene");
    game.scene.wake("SurfaceScene");
    game.scene.bringToTop("SurfaceScene");
  }
}
