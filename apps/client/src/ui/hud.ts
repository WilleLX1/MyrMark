import {
  BUILDABLE_CHAMBER_TYPES,
  CHAMBER_SPECS,
  RISK_LABELS,
  type ChamberType,
  type ColonyStateDTO,
  type ErrorPayload,
  type EventsPayload,
  type ExpeditionResolvedPayload,
  type NewEventLike,
  type OfflineReportPayload,
} from "shared";
import { bus, sendExpedition } from "../net";
import { clearSession, session } from "../session";
import { setMode } from "../game/game";
import { interaction, resetTool, setTool } from "../game/store";
import { CHAMBER_ICONS, riskColorCss } from "../game/graphics";
import { showToast } from "./toast";

interface SelectedNode {
  id: string;
  name: string;
  resourceType: string;
  resourceAmount: number;
  maxResourceAmount: number;
  riskLevel: number;
  controlledByColonyId: string | null;
}

const GOOD = new Set([
  "ANTS_BORN",
  "CHAMBER_COMPLETED",
  "EXPEDITION_COMPLETED",
  "RESOURCE_GAINED",
  "TERRITORY_GAINED",
  "COLONY_CREATED",
]);
const BAD = new Set(["ANTS_DIED", "EXPEDITION_FAILED", "TERRITORY_LOST"]);

let latest = { food: 0, water: 0, workers: 0, soldiers: 0, larvae: 0, queenHealth: 100 };
let selectedNode: SelectedNode | null = null;

export function buildHud(initial: ColonyStateDTO): void {
  latest = {
    food: initial.colony.food,
    water: initial.colony.water,
    workers: initial.colony.workers,
    soldiers: initial.colony.soldiers,
    larvae: initial.colony.larvae,
    queenHealth: initial.colony.queenHealth,
  };

  const hud = document.getElementById("hud")!;
  hud.innerHTML = `
    <div class="topbar">
      <div class="brand">🐜 Myrmark</div>
      <div class="resources" id="resources"></div>
      <div class="queen-bar">👑 <div class="bar"><span id="queen-fill"></span></div><span id="queen-val"></span></div>
      <div class="spacer"></div>
      <div class="mode-tabs">
        <button data-mode="colony" class="active">⛏ Underjord</button>
        <button data-mode="surface">🌍 Yta</button>
      </div>
      <button class="icon-btn" id="logout">Logga ut</button>
    </div>

    <div class="build-menu" id="build-menu">
      <div class="panel-title">Byggmeny — ${escapeHtml(session.colony?.name ?? "Kolonin")}</div>
      <div class="tool-row">
        <button data-tool="build" class="active">Bygg</button>
        <button data-tool="dig">Gräv tunnel</button>
        <button data-tool="none">Flytta vy</button>
      </div>
      <div class="build-grid" id="build-grid"></div>
      <div class="hint" id="build-hint">Välj en kammare och klicka i kolonin för att bygga. Högerklick avbryter.</div>
    </div>

    <div class="side-panel hidden" id="expedition-panel"></div>

    <div class="event-log">
      <div class="panel-title">Händelselogg</div>
      <div class="event-list" id="event-list"></div>
    </div>

    <div class="scene-hint" id="scene-hint"></div>
  `;

  renderResources();
  renderBuildGrid();
  wireTopbar();
  wireToolRow();
  updateSceneHint();
  wireBus();
}

// --------------------------------------------------------------- Topbar
function wireTopbar(): void {
  document.querySelectorAll<HTMLButtonElement>(".mode-tabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-tabs button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.mode as "colony" | "surface";
      setMode(mode);
      document.getElementById("build-menu")!.style.display = mode === "colony" ? "block" : "none";
      if (mode === "colony") hideExpeditionPanel();
      updateSceneHint();
    });
  });

  document.getElementById("logout")!.addEventListener("click", () => {
    clearSession();
    location.reload();
  });
}

function renderResources(): void {
  const el = document.getElementById("resources");
  if (!el) return;
  el.innerHTML = `
    ${res("🌾", Math.round(latest.food), "Mat")}
    ${res("💧", Math.round(latest.water), "Vatten")}
    ${res("🐜", latest.workers, "Arbetare")}
    ${res("⚔", latest.soldiers, "Soldater")}
    ${res("🥚", latest.larvae, "Larver")}
  `;
  const fill = document.getElementById("queen-fill");
  const val = document.getElementById("queen-val");
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, latest.queenHealth))}%`;
  if (val) val.textContent = `${Math.round(latest.queenHealth)}%`;
}

function res(icon: string, value: number, label: string): string {
  return `<div class="res"><span class="icon">${icon}</span><div><div class="val">${value}</div><div class="label">${label}</div></div></div>`;
}

// ------------------------------------------------------------ Build menu
function renderBuildGrid(): void {
  const grid = document.getElementById("build-grid");
  if (!grid) return;
  grid.innerHTML = BUILDABLE_CHAMBER_TYPES.map((type) => {
    const spec = CHAMBER_SPECS[type];
    const affordable = latest.food >= spec.cost;
    return `<button class="build-item ${interaction.buildType === type ? "selected" : ""}" data-type="${type}" ${affordable ? "" : 'style="opacity:0.5"'}>
      <div class="name">${CHAMBER_ICONS[type] ?? "■"} ${escapeHtml(spec.label)}</div>
      <div class="cost">🌾 ${spec.cost} · ${spec.buildTimeSec}s</div>
    </button>`;
  }).join("");

  grid.querySelectorAll<HTMLButtonElement>(".build-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.type as ChamberType;
      setTool("build", type);
      activateTool("build");
      renderBuildGrid();
    });
  });
}

function wireToolRow(): void {
  document.querySelectorAll<HTMLButtonElement>(".tool-row button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tool = btn.dataset.tool as "build" | "dig" | "none";
      if (tool === "build") {
        setTool("build", BUILDABLE_CHAMBER_TYPES[0]);
      } else if (tool === "dig") {
        setTool("dig");
      } else {
        resetTool();
      }
      activateTool(tool);
      renderBuildGrid();
      updateSceneHint();
    });
  });
}

function activateTool(tool: string): void {
  document.querySelectorAll<HTMLButtonElement>(".tool-row button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tool === tool);
  });
}

function updateSceneHint(): void {
  const hint = document.getElementById("scene-hint");
  if (!hint) return;
  if (interaction.mode === "surface") {
    hint.textContent = "Klicka på en resursnod för att skicka en expedition. Dra för att panorera.";
  } else if (interaction.tool === "build") {
    hint.textContent = "Klicka i kolonin för att placera en kammare. Högerklick avbryter.";
  } else if (interaction.tool === "dig") {
    hint.textContent = "Klicka startpunkt och sedan slutpunkt för att gräva en tunnel.";
  } else {
    hint.textContent = "Dra för att panorera, scrolla för att zooma.";
  }
}

// ------------------------------------------------------- Expedition panel
function showExpeditionPanel(node: SelectedNode): void {
  selectedNode = node;
  const panel = document.getElementById("expedition-panel");
  if (!panel) return;
  panel.classList.remove("hidden");

  const mine = node.controlledByColonyId && node.controlledByColonyId === session.colony?.id;
  const controlText = node.controlledByColonyId
    ? mine
      ? '<span style="color:#ffc15e">Du kontrollerar denna nod</span>'
      : '<span style="color:#6db3e0">Kontrolleras av en rival</span>'
    : "Okontrollerad";

  panel.innerHTML = `
    <div class="panel-title">Expedition</div>
    <div class="node-title">${escapeHtml(node.name)}</div>
    <div class="node-sub">${controlText}</div>
    <div class="stat-row"><span>Resurs kvar</span><b>${Math.round(node.resourceAmount)}</b></div>
    <div class="stat-row"><span>Risk</span><span class="risk-chip" style="background:${riskColorCss(node.riskLevel)};color:#1a1208">${RISK_LABELS[node.riskLevel as 0 | 1 | 2 | 3 | 4]}</span></div>
    <div class="slider-row">
      <label>Arbetare <span id="w-val">0</span> / ${latest.workers}</label>
      <input type="range" id="w-range" min="0" max="${latest.workers}" value="${Math.min(10, latest.workers)}" />
    </div>
    <div class="slider-row">
      <label>Soldater <span id="s-val">0</span> / ${latest.soldiers}</label>
      <input type="range" id="s-range" min="0" max="${latest.soldiers}" value="${Math.min(2, latest.soldiers)}" />
    </div>
    <button class="btn-primary" id="send-exp">Skicka expedition</button>
    <button class="icon-btn" id="close-exp" style="width:100%;margin-top:8px">Stäng</button>
  `;

  const wRange = panel.querySelector<HTMLInputElement>("#w-range")!;
  const sRange = panel.querySelector<HTMLInputElement>("#s-range")!;
  const wVal = panel.querySelector<HTMLElement>("#w-val")!;
  const sVal = panel.querySelector<HTMLElement>("#s-val")!;
  const sync = () => {
    wVal.textContent = wRange.value;
    sVal.textContent = sRange.value;
  };
  wRange.addEventListener("input", sync);
  sRange.addEventListener("input", sync);
  sync();

  panel.querySelector("#send-exp")!.addEventListener("click", () => {
    const workers = Number(wRange.value);
    const soldiers = Number(sRange.value);
    if (workers < 1) {
      showToast("Skicka minst 1 arbetare.", "error");
      return;
    }
    sendExpedition({ targetSurfaceNodeId: node.id, workers, soldiers });
  });
  panel.querySelector("#close-exp")!.addEventListener("click", hideExpeditionPanel);
}

function hideExpeditionPanel(): void {
  selectedNode = null;
  interaction.selectedNodeId = null;
  document.getElementById("expedition-panel")?.classList.add("hidden");
}

// --------------------------------------------------------------- Events
function addEvent(type: string, message: string): void {
  const list = document.getElementById("event-list");
  if (!list) return;
  const item = document.createElement("div");
  item.className = `event-item ${GOOD.has(type) ? "good" : BAD.has(type) ? "bad" : ""}`;
  const time = new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
  item.innerHTML = `<span class="time">${time}</span> ${escapeHtml(message)}`;
  list.prepend(item);
  while (list.children.length > 40) list.lastChild?.remove();
}

function showOfflineModal(payload: OfflineReportPayload): void {
  if (!payload.events || payload.events.length === 0) return;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  const items = payload.events
    .map(
      (e) =>
        `<div class="event-item ${GOOD.has(e.type) ? "good" : BAD.has(e.type) ? "bad" : ""}">${escapeHtml(e.message)}</div>`,
    )
    .join("");
  overlay.innerHTML = `
    <div class="modal">
      <h2>👋 Välkommen tillbaka!</h2>
      ${items}
      <div class="modal-actions"><button class="btn-primary" id="close-modal" style="width:auto;padding:10px 24px">Fortsätt</button></div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector("#close-modal")!.addEventListener("click", () => overlay.remove());
}

// --------------------------------------------------------------- Bus
function wireBus(): void {
  bus.on("colonyState", (s: any) => {
    latest = {
      food: s.food ?? latest.food,
      water: s.water ?? latest.water,
      workers: s.workers ?? latest.workers,
      soldiers: s.soldiers ?? latest.soldiers,
      larvae: s.larvae ?? latest.larvae,
      queenHealth: s.queenHealth ?? latest.queenHealth,
    };
    renderResources();
    if (document.querySelector(".build-item")) renderBuildGrid();
    if (selectedNode) {
      // Uppdatera reglagens maxvärden mot aktuell befolkning.
      const w = document.querySelector<HTMLInputElement>("#w-range");
      const s2 = document.querySelector<HTMLInputElement>("#s-range");
      if (w) w.max = String(latest.workers);
      if (s2) s2.max = String(latest.soldiers);
    }
  });

  bus.on("offlineReport", (p) => showOfflineModal(p as OfflineReportPayload));

  bus.on("events", (p) => {
    const payload = p as EventsPayload;
    payload.events.forEach((e: NewEventLike) => addEvent(e.type, e.message));
  });

  bus.on("expeditionResolved", (p) => {
    const payload = p as ExpeditionResolvedPayload;
    const kind = payload.result.success ? "success" : "error";
    showToast(payload.result.message, kind);
    addEvent(payload.result.success ? "EXPEDITION_COMPLETED" : "EXPEDITION_FAILED", payload.result.message);
  });

  bus.on("error", (p) => showToast((p as ErrorPayload).message, "error"));

  bus.on("commandOk", () => {
    /* tyst kvittens */
  });

  bus.on("nodeSelected", (p) => showExpeditionPanel(p as SelectedNode));
  bus.on("nodeDeselected", () => hideExpeditionPanel());
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
