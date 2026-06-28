import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node20",
  platform: "node",
  clean: true,
  sourcemap: true,
  // Bunta in workspace-paketen (de distribueras som TS-källa) men låt
  // riktiga runtime-beroenden lösas från node_modules.
  noExternal: ["shared", "simulation"],
});
