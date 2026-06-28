# Arkitektur

Myrmark är en pnpm-monorepo med fyra paket och en server-auktoritativ spelmodell.

```
packages/shared      → typer, konstanter (balans), meddelandeprotokoll
packages/simulation  → ren spel-logik (koloni, expedition, strid) + tester
apps/server          → Express (REST) + Colyseus (realtid) + Prisma (Postgres)
apps/client          → Vite + Phaser + HTML/CSS-UI
```

## Dataflöde

```
Klient (Phaser + HTML)
   │  REST: register/login/colony/surface/events
   │  WS:   Colyseus-rum (colony, surface)
   ▼
Server (Express + Colyseus)
   │  validerar kommandon (zod)
   │  kör simulering (packages/simulation)
   ▼
PostgreSQL (Prisma) = sanningskälla
```

Klienten visar bara spelet och skickar kommandon. Servern avgör allt som
påverkar progression (insamlad mat, strid, byggnader, födslar). Detta gör
multiplayern stabil och svår att fuska i.

## Rum (Colyseus)

- **ColonyRoom** — privat per koloni (`filterBy(["colonyId"])`). Kör
  underjords-simuleringen tick för tick medan spelaren är ansluten, hanterar
  `BUILD_CHAMBER`, `DIG_TUNNEL`, `SET_PRIORITIES` och kör offline-simulering
  när rummet skapas (vid inloggning).
- **SurfaceRoom** — en enda delad, alltid-aktiv instans (`autoDispose = false`,
  skapas vid serverstart). Äger ytnoderna och hela expeditionernas livscykel.
  Löser klara expeditioner varje tick — även för offline-spelare.

## Samtidighet

Den enda korsande skrivningen mot en koloni är när SurfaceRoom krediterar en
expeditions mat/myror samtidigt som ColonyRoom kör sin tick. Båda uttrycker
sina förändringar som **atomiska inkrement** (`{ increment: delta }`) så att
ingen uppdatering går förlorad. Fält med en enda skrivare (drottninghälsa,
byggprogress, ackumulatorer) sätts absolut.

## Simuleringspaketet

`packages/simulation` är helt rent (inga sidoeffekter, slump injiceras) och
delas mellan online-tick och offline-simulering. Det gör logiken enhetligt
testbar — se `*.test.ts`.
