import "./styles.css";
import type { ColonyStateDTO } from "shared";
import { api, ApiError } from "./api";
import { clearSession, hasToken, session } from "./session";
import { showAuth, showCreateColony } from "./ui/auth";
import { createGame } from "./game/game";
import { connectRooms } from "./net";
import { buildHud } from "./ui/hud";
import { showToast } from "./ui/toast";

async function start(): Promise<void> {
  if (!hasToken()) {
    showAuth(start);
    return;
  }

  try {
    const state = await api.getColony();
    session.colony = state.colony;
    await startGame(state);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      showCreateColony(start);
    } else if (err instanceof ApiError && err.status === 401) {
      clearSession();
      showAuth(start);
    } else {
      console.error(err);
      showAuth(start);
    }
  }
}

async function startGame(state: ColonyStateDTO): Promise<void> {
  const app = document.getElementById("app")!;
  app.innerHTML = `<div id="game-container"></div><div id="hud" class="hud"></div>`;

  createGame("game-container");
  buildHud(state);

  try {
    await connectRooms(state.colony.id);
  } catch (err) {
    console.error("Kunde inte ansluta till spelservern:", err);
    showToast("Kunde inte ansluta till spelservern. Är servern igång?", "error");
  }
}

void start();
