import type { ChamberType } from "shared";

export type Mode = "colony" | "surface";
export type Tool = "none" | "build" | "dig";

/** Delad interaktions-state mellan HTML-UI och Phaser-scenerna. */
export const interaction = {
  mode: "colony" as Mode,
  tool: "none" as Tool,
  buildType: null as ChamberType | null,
  digFrom: null as { x: number; y: number } | null,
  selectedNodeId: null as string | null,
};

export function setTool(tool: Tool, buildType: ChamberType | null = null): void {
  interaction.tool = tool;
  interaction.buildType = buildType;
  interaction.digFrom = null;
}

export function resetTool(): void {
  interaction.tool = "none";
  interaction.buildType = null;
  interaction.digFrom = null;
}
