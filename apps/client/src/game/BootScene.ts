import Phaser from "phaser";
import { generateTextures } from "./graphics";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  create(): void {
    generateTextures(this);
    this.scene.launch("ColonyScene");
    this.scene.launch("SurfaceScene");
    this.scene.sleep("SurfaceScene");
  }
}
