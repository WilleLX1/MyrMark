import { prisma } from "../src/db";
import { ensureSurfaceSeeded, getAllSurfaceNodes } from "../src/services/surface-service";

async function main(): Promise<void> {
  await ensureSurfaceSeeded();
  const nodes = await getAllSurfaceNodes();
  console.log(`🌱 Seed klar. Ytkartan har ${nodes.length} resursnoder.`);
}

main()
  .catch((err) => {
    console.error("Seed misslyckades:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
