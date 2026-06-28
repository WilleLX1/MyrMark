# Myrmark

**Myrmark** är ett webbaserat multiplayer colony-builder-spel där varje spelare bygger och utvecklar en egen myrkoloni under marken, samtidigt som alla spelare konkurrerar om resurser, territorium och överlevnad på en gemensam ytkarta.

Spelet kombinerar två lägen:

1. **Ytläge**
   En gemensam multiplayer-karta där kolonier letar mat, skapar myrstigar, konkurrerar om resurser och möter hot.

2. **Underjordsläge**
   Spelarens privata koloni där tunnlar grävs, kammare byggs, resurser lagras och kolonin utvecklas.

Spelet är designat för både realtidskänsla och asynkront spel. Det betyder att världen fortsätter leva även när spelare är offline, men på ett kontrollerat sätt så att offline-spelare inte blir totalt förstörda.

---

## Innehåll

* [Vision](#vision)
* [Kärnidé](#kärnidé)
* [Gameplay-loop](#gameplay-loop)
* [Spellägen](#spellägen)
* [Multiplayer-modell](#multiplayer-modell)
* [Offline-simulering](#offline-simulering)
* [Teknisk stack](#teknisk-stack)
* [Projektstruktur](#projektstruktur)
* [Kom igång](#kom-igång)
* [Miljövariabler](#miljövariabler)
* [Databas](#databas)
* [Spelarkitektur](#spelarkitektur)
* [MVP](#mvp)
* [Roadmap](#roadmap)
* [Kodstandard](#kodstandard)
* [Utvecklingsprinciper](#utvecklingsprinciper)
* [Framtida idéer](#framtida-idéer)
* [Licens](#licens)

---

## Vision

Målet är att skapa ett strategiskt, levande och interaktivt webbspel där spelaren känner att den bygger något eget över tid.

Spelet ska inte bara handla om att placera byggnader. Det ska handla om att forma en fungerande organism: en myrkoloni.

Spelaren ska kunna:

* gräva egna tunnlar
* bygga egna kammare
* organisera kolonins resurser
* skicka myror till ytan
* konkurrera med andra kolonier
* försvara sitt territorium
* utveckla kolonin över tid
* komma tillbaka efter några timmar och se vad som har hänt

Spelets långsiktiga känsla ska vara:

> “Min koloni lever även när jag inte tittar.”

---

## Kärnidé

Varje spelare styr en egen myrkoloni.

Under marken bygger spelaren sin bas. Ovan mark delar alla spelare samma värld. Där finns mat, hot, resurser, väder, andra kolonier och territorier.

Spelet ska vara lätt att förstå men ha djup strategi.

Exempel:

* En spelare bygger en effektiv koloni med korta tunnlar och många arbetare.
* En annan fokuserar på soldatmyror och territoriekontroll.
* En tredje spelar defensivt och bygger en djup, säker koloni.
* En fjärde maxar matproduktion och snabb expansion.

---

## Gameplay-loop

Grundloopen är:

```text
1. Logga in
2. Se vad som hänt sedan sist
3. Hantera kolonin under jord
4. Skicka myror till ytan
5. Samla mat och resurser
6. Försvara eller expandera territorium
7. Sätt order inför offline-perioden
8. Kolonin fortsätter arbeta
```

Spelet ska fungera både för korta sessioner och längre spelpass.

En spelare ska kunna logga in i fem minuter, sätta nya order och logga ut. Men det ska också finnas tillräckligt djup för att spela längre sessioner.

---

## Spellägen

### 1. Ytläge

Ytläget är den gemensamma multiplayer-världen.

Här kan spelaren:

* utforska kartan
* hitta mat
* skapa myrstigar
* skicka arbetare
* skicka soldater
* konkurrera med andra kolonier
* hitta riskområden
* upptäcka fiender
* försvara territorium

Exempel på resurser på ytan:

* brödsmulor
* socker
* frön
* löv
* döda insekter
* växtsaft
* svampmaterial
* vatten

Exempel på hot:

* spindlar
* skalbaggar
* fåglar
* regn
* människor
* andra myrkolonier
* översvämning
* torka

Ytan är inte bara en resurskarta. Den är multiplayer-arenan.

---

### 2. Underjordsläge

Underjordsläget är spelarens egna koloni.

Här kan spelaren:

* gräva tunnlar
* bygga kammare
* flytta resurser
* utveckla kolonin
* skydda drottningen
* producera fler myror
* bygga försvar
* optimera flöden

Exempel på kammare:

* drottningkammare
* barnkammare
* matförråd
* soldatkammare
* arbetarkammare
* svampodling
* vattenkammare
* avfallskammare
* försvarskammare
* ventilationskammare

Underjordsläget ska vara mycket customizable. Spelaren ska kunna bygga kolonin på olika sätt.

---

## Multiplayer-modell

Spelet kombinerar två multiplayer-modeller:

### Delad yta

Alla spelare finns i samma värld eller i samma serverområde.

Varje spelare har en egen koloni, men alla kolonier delar ytkartan.

Det betyder att spelare kan:

* konkurrera om samma matkälla
* skapa överlappande myrstigar
* blockera områden
* försvara territorium
* skicka soldater
* skapa temporära allianser
* raida yttre utposter

### Egen underjord

Varje spelare har sin egen underjordiska koloni.

Andra spelare ska inte fritt kunna bygga i eller förstöra spelarens huvudkoloni.

Konflikter mellan spelare sker främst via ytan, territorier, matstigar och utposter.

---

## Offline-simulering

Spelet ska fortsätta även när spelare är offline, men offline-simuleringen ska vara förenklad och balanserad.

När spelaren loggar in visas en händelselogg.

Exempel:

```text
Medan du var borta:

+ 86 mat samlades in
+ 12 nya arbetare föddes
- 18 mat förbrukades av kolonin
- 4 arbetare dog vid en riskzon
- En rivaliserande koloni tog över en matkälla
+ Barnkammaren blev färdigbyggd
```

### Viktiga regler

Offline-simuleringen får inte göra spelet orättvist.

Därför gäller:

* spelarens huvudkoloni ska inte kunna totalförstöras offline
* drottningen ska inte dö utan mycket tydlig varning
* raider ska kunna skada men inte radera spelarens progression
* offline-händelser ska vara logiska och läsbara
* spelaren ska kunna ställa in prioriteringar innan den loggar ut

### Offline-prioriteringar

Spelaren kan sätta en prioriteringslista.

Exempel:

```text
Offline-prioritering:

1. Samla mat
2. Mata larver
3. Bygg färdigt barnkammare
4. Undvik konflikter
5. Försvara yttre matstig
```

Servern använder dessa prioriteringar när kolonin simuleras offline.

---

## Teknisk stack

Projektet är tänkt som ett modernt TypeScript-baserat webbspel.

### Frontend

* **TypeScript**
* **Vite**
* **Phaser**
* **HTML/CSS**
* Eventuellt React för menyer, login och UI-paneler

### Backend

* **Node.js**
* **TypeScript**
* **Colyseus** för multiplayer-rum
* **Express** för API-routes
* **Prisma** för databasmodellering
* **PostgreSQL** som databas

### Realtid

* Colyseus Rooms
* Server-authoritative game state
* Tick-baserad simulering

### Databas

* PostgreSQL
* Prisma ORM
* Persistens för spelare, kolonier, resurser, kartor, byggnader och eventloggar

### Hosting

Möjliga alternativ:

* Railway
* Render
* Fly.io
* DigitalOcean
* egen VPS

---

## Projektstruktur

Föreslagen monorepo-struktur:

```text
myrmark/
├─ apps/
│  ├─ client/
│  │  ├─ src/
│  │  │  ├─ game/
│  │  │  │  ├─ scenes/
│  │  │  │  ├─ systems/
│  │  │  │  ├─ entities/
│  │  │  │  └─ assets/
│  │  │  ├─ ui/
│  │  │  ├─ networking/
│  │  │  └─ main.ts
│  │  ├─ public/
│  │  ├─ package.json
│  │  └─ vite.config.ts
│  │
│  └─ server/
│     ├─ src/
│     │  ├─ rooms/
│     │  ├─ simulation/
│     │  ├─ services/
│     │  ├─ routes/
│     │  ├─ jobs/
│     │  ├─ auth/
│     │  └─ index.ts
│     ├─ prisma/
│     │  └─ schema.prisma
│     ├─ package.json
│     └─ tsconfig.json
│
├─ packages/
│  ├─ shared/
│  │  ├─ src/
│  │  │  ├─ types/
│  │  │  ├─ constants/
│  │  │  └─ messages/
│  │  └─ package.json
│  │
│  └─ simulation/
│     ├─ src/
│     │  ├─ colony/
│     │  ├─ surface/
│     │  ├─ resources/
│     │  └─ combat/
│     └─ package.json
│
├─ docs/
│  ├─ game-design.md
│  ├─ architecture.md
│  ├─ multiplayer.md
│  └─ roadmap.md
│
├─ docker-compose.yml
├─ package.json
├─ pnpm-workspace.yaml
├─ README.md
└─ .env.example
```

---

## Kom igång

### Krav

Installera:

* Node.js 20+
* pnpm
* PostgreSQL
* Git

Kontrollera versioner:

```bash
node -v
pnpm -v
psql --version
```

---

### 1. Klona projektet

```bash
git clone https://github.com/your-username/myrmark.git
cd myrmark
```

---

### 2. Installera dependencies

```bash
pnpm install
```

---

### 3. Skapa miljöfil

Kopiera exempelmiljöfilen:

```bash
cp .env.example .env
```

Fyll i databas-URL och andra variabler.

---

### 4. Starta databas med Docker

```bash
docker compose up -d
```

---

### 5. Kör databasmigreringar

```bash
pnpm db:migrate
```

---

### 6. Starta utvecklingsserver

Starta både klient och server:

```bash
pnpm dev
```

Alternativt separat:

```bash
pnpm dev:client
pnpm dev:server
```

Klienten körs normalt på:

```text
http://localhost:5173
```

Servern körs normalt på:

```text
http://localhost:2567
```

---

## Miljövariabler

Exempel på `.env.example`:

```env
NODE_ENV=development

DATABASE_URL="postgresql://postgres:postgres@localhost:5432/myrmark"

SERVER_PORT=2567
CLIENT_URL="http://localhost:5173"

JWT_SECRET="replace-this-with-a-secure-secret"

TICK_RATE_MS=1000
OFFLINE_SIMULATION_INTERVAL_MINUTES=5
```

---

## Databas

Databasen sparar spelets permanenta tillstånd.

Exempel på centrala tabeller:

### User

Representerar ett konto.

```text
id
username
email
passwordHash
createdAt
updatedAt
```

### Colony

Representerar en spelares myrkoloni.

```text
id
userId
name
queenHealth
food
water
workers
soldiers
larvae
createdAt
updatedAt
lastSimulatedAt
```

### Chamber

Representerar en byggd kammare under jord.

```text
id
colonyId
type
x
y
width
height
level
buildProgress
createdAt
updatedAt
```

### Tunnel

Representerar en tunnel mellan positioner i kolonin.

```text
id
colonyId
fromX
fromY
toX
toY
createdAt
updatedAt
```

### SurfaceNode

Representerar en plats på ytkartan.

```text
id
name
x
y
resourceType
resourceAmount
riskLevel
controlledByColonyId
createdAt
updatedAt
```

### Expedition

Representerar en grupp myror som skickats till ytan.

```text
id
colonyId
targetSurfaceNodeId
workersSent
soldiersSent
status
startedAt
endsAt
result
```

### EventLog

Representerar saker som hänt spelaren.

```text
id
colonyId
type
message
metadata
createdAt
readAt
```

---

## Spelarkitektur

Spelet ska vara server-authoritative.

Det betyder:

* klienten visar spelet
* klienten skickar spelarens kommandon
* servern avgör vad som faktiskt händer
* databasen sparar långsiktig progression

Klienten får inte själv bestämma viktiga resultat som:

* hur mycket mat som samlas
* om en strid vinns
* om en byggnad är färdig
* om en expedition lyckas
* hur många myror som föds

Detta minskar risken för fusk och gör multiplayern stabilare.

---

## Realtidsflöde

När spelaren är online:

```text
1. Spelaren ansluter till ett Colyseus Room
2. Servern laddar spelarens koloni
3. Servern laddar relevant del av ytkartan
4. Klienten renderar kartan
5. Spelaren skickar kommandon
6. Servern validerar kommandon
7. Servern uppdaterar game state
8. Alla berörda klienter får uppdateringar
```

Exempel på kommando från klient till server:

```json
{
  "type": "SEND_EXPEDITION",
  "payload": {
    "targetSurfaceNodeId": "node_123",
    "workers": 20,
    "soldiers": 5
  }
}
```

Servern kontrollerar:

```text
Har kolonin 20 lediga arbetare?
Har kolonin 5 lediga soldater?
Är målet inom räckvidd?
Är målet aktivt?
Finns det redan en expedition dit?
```

Sedan skapar servern expeditionen.

---

## Tick-system

Spelet körs tick-baserat.

Första versionen kan använda:

```text
1 tick = 1 sekund
```

Varje tick kan servern:

* uppdatera aktiva expeditioner
* minska byggtider
* uppdatera resurser
* flytta visuella enheter
* beräkna konflikter
* skicka state updates till klienter

Offline-simulering behöver inte köras varje sekund. Den kan köras mer sällan.

Exempel:

```text
Online simulation: varje sekund
Offline simulation: var femte minut eller vid login
```

---

## Offline-simulering vid login

När en spelare loggar in jämför servern:

```text
nuvarande tid - lastSimulatedAt
```

Sedan räknas kolonins utveckling ut.

Exempel:

```text
Spelaren var offline i 3 timmar.

Servern räknar:
- matförbrukning
- matproduktion från aktiva expeditioner
- födslar
- byggprogress
- riskhändelser
- territoriella förändringar
```

Efter simuleringen uppdateras:

```text
colony.food
colony.workers
colony.soldiers
colony.larvae
colony.lastSimulatedAt
```

Och en eventlogg skapas.

---

## MVP

MVP står för Minimum Viable Product.

Första spelbara versionen ska vara liten men bevisa kärnidén.

### MVP-mål

MVP:n ska svara på frågan:

> Är det kul att bygga en egen myrkoloni och konkurrera med andra spelare om resurser på en gemensam karta?

### MVP ska innehålla

#### Konto och koloni

* skapa konto
* logga in
* skapa koloni
* namnge koloni

#### Underjordsläge

* visa enkel 2D/2.5D-koloni
* placera drottningkammare
* placera matförråd
* placera barnkammare
* gräva enkla tunnlar
* visa antal arbetare, soldater, larver och mat

#### Ytläge

* visa gemensam ytkarta
* visa matnoder
* visa risknivå
* skicka arbetare till matkälla
* få mat efter viss tid
* visa andra spelares kolonier eller närvaro

#### Multiplayer

* flera spelare kan vara online samtidigt
* spelare ser samma ytkarta
* matresurser delas mellan spelare
* om två spelare samlar från samma matkälla påverkar de varandra

#### Offline-progress

* kolonin fortsätter samla resurser
* enkel matförbrukning
* enkel födsel av nya arbetare
* eventlogg vid login

---

## Inte i MVP

Följande ska inte byggas i första versionen:

* full fri 3D-kamera
* avancerad strid
* allianser
* handel
* chatt
* ranking
* årstider
* komplex vädersimulering
* avancerade insektsfiender
* mobilapp
* kosmetiska skins
* premiumsystem

Dessa saker kan komma senare.

---

## Roadmap

### Version 0.1 — Teknisk grund

* Monorepo
* Phaser-klient
* Node/Colyseus-server
* PostgreSQL
* Prisma
* enkel login
* skapa koloni
* anslut till multiplayer-room

### Version 0.2 — Ytkarta

* rendera ytkarta
* matnoder
* skicka expedition
* samla mat
* visa expeditionens status
* servern avgör resultat

### Version 0.3 — Underjord

* enkel underjordskarta
* gräva tunnlar
* bygga kammare
* matförråd
* barnkammare
* drottningkammare

### Version 0.4 — Offline-progress

* lastSimulatedAt
* simulering vid login
* eventlogg
* offline-prioriteringar

### Version 0.5 — Multiplayer-konkurrens

* flera kolonier på samma ytkarta
* delade matresurser
* konkurrens om resurser
* enkel territoriell kontroll

### Version 0.6 — Risk och hot

* risknivåer
* slumpade händelser
* myror kan dö
* enkla fiender
* försvar med soldater

### Version 0.7 — Bättre UI

* kolonipanel
* resurspanel
* eventlogg
* expeditionpanel
* byggmeny
* tooltip-system

### Version 0.8 — Balans och spelkänsla

* bättre progression
* bättre ekonomi
* tydligare risk/reward
* enklare onboarding
* förbättrad grafik

---

## Resurssystem

Första versionen använder få resurser.

### Mat

Används för:

* mata kolonin
* producera larver
* föda upp arbetare
* föda upp soldater
* hålla drottningen vid liv

### Vatten

Kan införas senare.

Används för:

* larver
* svampodling
* överlevnad vid torka

### Biomassa

Kan införas senare.

Används för:

* byggmaterial
* kammaruppgraderingar
* specialenheter

---

## Myrtyper

### Drottning

Kolonins viktigaste enhet.

* producerar ägg
* måste skyddas
* påverkar kolonins tillväxt
* ska inte kunna dö enkelt offline

### Arbetare

Basen i kolonin.

* samlar mat
* gräver tunnlar
* bygger kammare
* matar larver
* transporterar resurser

### Soldater

Försvarar kolonin.

* skyddar expeditioner
* försvarar territorium
* minskar risk vid ytan
* används vid konflikter

### Scouter

Kan införas senare.

* upptäcker nya resurser
* minskar risk
* hittar andra kolonier
* utforskar snabbare

---

## Byggsystem

Byggsystemet ska börja enkelt.

Spelaren kan placera kammare på ett rutnät eller halvfritt system.

För MVP rekommenderas ett grid-baserat system.

Exempel:

```text
Tile size: 32x32 eller 64x64
Kammare placeras på grid
Tunnlar kopplar samman kammare
Myror följer tunnelgrafen
```

Senare kan systemet göras mer organiskt.

---

## Pathfinding

Första versionen behöver enkel pathfinding.

### Underjord

Underjorden kan använda en graf:

```text
Kammare = noder
Tunnlar = kanter
```

Myror behöver inte pathfinda pixel-perfect. De kan röra sig längs fördefinierade tunnlar.

### Ytan

Ytan kan också börja som en graf:

```text
Matplats A
Matplats B
Koloniingång C
Riskområde D
```

Senare kan ytan bli mer fri med A* pathfinding på grid.

---

## Stridssystem

Strid ska inte vara fokus i MVP.

Första versionen kan använda enkel beräkning.

Exempel:

```text
attackPower = soldiersSent * soldierAttack
defensePower = enemyThreat + riskLevel

if attackPower >= defensePower:
    expedition succeeds
else:
    expedition loses some ants
```

Senare kan strid bli mer avancerad.

---

## Riskmodell

Varje ytnod har en risknivå.

```text
0 = säker
1 = låg risk
2 = medelrisk
3 = hög risk
4 = extrem risk
```

Risk påverkar:

* chans att myror dör
* chans att expedition misslyckas
* mängd resurser som kan hämtas
* behov av soldateskort

Exempel:

```text
En brödsmula nära kolonin:
Risk 1
Mat 40

En död insekt nära spindelbo:
Risk 4
Mat 300
```

---

## Eventlogg

Eventloggen är viktig för offline-känslan.

Exempel på events:

```text
RESOURCE_GAINED
RESOURCE_CONSUMED
ANTS_BORN
ANTS_DIED
CHAMBER_COMPLETED
EXPEDITION_COMPLETED
EXPEDITION_FAILED
RIVAL_COLONY_ENCOUNTERED
TERRITORY_LOST
TERRITORY_GAINED
```

Eventloggen ska visas tydligt när spelaren loggar in.

---

## API-design

Exempel på routes:

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/me

GET  /api/colony
POST /api/colony

GET  /api/events
POST /api/events/read

GET  /api/surface
GET  /api/surface/:id

POST /api/expeditions
GET  /api/expeditions
```

Realtidskommunikation sker via Colyseus.

---

## Colyseus Rooms

Föreslagna rooms:

### SurfaceRoom

Hanterar den gemensamma ytan.

Ansvar:

* spelare joinar ytkartan
* visar aktiva ytnoder
* visar aktiva expeditioner
* hanterar konkurrens om resurser
* skickar uppdateringar till online-spelare

### ColonyRoom

Hanterar spelarens egen koloni.

Ansvar:

* visa underjord
* bygga kammare
* gräva tunnlar
* uppdatera resurser
* hantera kolonins interna state

---

## Exempel på klientmeddelanden

### Skicka expedition

```json
{
  "type": "SEND_EXPEDITION",
  "payload": {
    "targetSurfaceNodeId": "surface_node_1",
    "workers": 25,
    "soldiers": 5
  }
}
```

### Bygg kammare

```json
{
  "type": "BUILD_CHAMBER",
  "payload": {
    "type": "FOOD_STORAGE",
    "x": 12,
    "y": 8,
    "width": 3,
    "height": 2
  }
}
```

### Gräv tunnel

```json
{
  "type": "DIG_TUNNEL",
  "payload": {
    "fromX": 10,
    "fromY": 10,
    "toX": 15,
    "toY": 10
  }
}
```

---

## UI-principer

Spelet ska vara lätt att läsa.

### Viktiga UI-delar

* resurspanel
* antal myror
* kolonihälsa
* drottningstatus
* ytkarta
* underjordskarta
* byggmeny
* expeditionpanel
* eventlogg
* varningssystem

### Viktiga designmål

* spelaren ska alltid förstå vad som händer
* risk ska vara tydligt innan spelaren skickar myror
* offline-events ska vara enkla att läsa
* multiplayer-konflikter ska inte kännas slumpmässiga
* byggandet ska kännas direkt och responsivt

---

## Grafikstil

Första versionen bör prioritera tydlighet över realism.

Rekommenderad stil:

* 2D eller 2.5D
* isometrisk yta
* sidovy/genomskärning under jord
* enkla sprites
* tydliga färger
* stiliserade myror
* lättlästa ikoner

Målet är inte att göra realistiska myror. Målet är att göra ett tydligt strategispel med stark identitet.

---

## Utvecklingsprinciper

### 1. Bygg smått först

Börja med en liten spelbar loop.

Första målet:

```text
Skicka myror till mat → få mat → använd mat till fler myror
```

### 2. Servern bestämmer

Klienten får aldrig själv bestämma viktiga spelresultat.

### 3. Simulera grupper, inte varje myra

Servern ska inte simulera tusentals individuella myror hela tiden.

Servern bör räkna på grupper:

```text
25 arbetare
5 soldater
1 expedition
```

Klienten kan sedan visualisera detta som många små myror.

### 4. Offline ska vara kul, inte straffande

Spelaren ska vilja komma tillbaka, inte vara rädd för att logga ut.

### 5. Multiplayer ska skapa spänning, inte frustration

Andra spelare ska kunna påverka världen, men inte enkelt förstöra allt man byggt.

---

## Scripts

Föreslagna root-scripts:

```json
{
  "scripts": {
    "dev": "pnpm -r dev",
    "dev:client": "pnpm --filter client dev",
    "dev:server": "pnpm --filter server dev",
    "build": "pnpm -r build",
    "lint": "pnpm -r lint",
    "test": "pnpm -r test",
    "db:migrate": "pnpm --filter server prisma migrate dev",
    "db:generate": "pnpm --filter server prisma generate",
    "db:studio": "pnpm --filter server prisma studio"
  }
}
```

---

## Docker Compose

Exempel på `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: myrmark-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: myrmark
    ports:
      - "5432:5432"
    volumes:
      - myrmark_postgres_data:/var/lib/postgresql/data

volumes:
  myrmark_postgres_data:
```

---

## Testning

Projektet bör ha tester för serverlogik och simulering.

Prioriterade tester:

* resurser ökar korrekt
* mat förbrukas korrekt
* expeditioner slutförs korrekt
* offline-simulering fungerar
* spelare kan inte skicka fler myror än de har
* byggnader kostar rätt mängd resurser
* riskberäkning fungerar

Exempel:

```text
simulation/
├─ colony.test.ts
├─ expedition.test.ts
├─ offline.test.ts
└─ combat.test.ts
```

---

## Säkerhet

Eftersom spelet är multiplayer måste servern skydda mot fusk.

Viktiga regler:

* validera alla klientkommandon
* lita aldrig på klientens resurssiffror
* lita aldrig på klientens positioner
* använd rate limiting på API
* använd lösenordshashning
* skydda JWT_SECRET
* logga misstänkta kommandon
* undvik att skicka hemlig serverdata till klienten

---

## Deployment

Föreslagen deployment:

### Client

Klienten kan deployas på:

* Vercel
* Netlify
* Cloudflare Pages

### Server

Servern kan deployas på:

* Railway
* Render
* Fly.io
* DigitalOcean
* VPS

### Databas

PostgreSQL kan köras på:

* Railway Postgres
* Render Postgres
* Supabase
* Neon
* egen VPS

---

## Framtida idéer

### Fler myrarter

Olika arter med olika spelstil.

Exempel:

* aggressiva röda myror
* defensiva svarta myror
* lövskärarmyror
* eldmyror
* trämyror

### Territorium

Kolonier kan markera områden med feromoner.

Territorium kan påverka:

* samlingshastighet
* risknivå
* kontroll över resurser
* konflikter

### Väder

Väder kan påverka ytan.

Exempel:

* regn fyller tunnlar
* torka minskar resurser
* värme ökar vattenbehov
* storm kan förstöra stigar

### Säsonger

Årstider kan skapa variation.

Exempel:

* vår: snabb tillväxt
* sommar: mycket aktivitet
* höst: samla inför vinter
* vinter: överlevnad

### Allianser

Spelare kan samarbeta.

Exempel:

* dela resurser
* försvara områden
* gemensamma krig
* handelsavtal

### Utposter

Spelare kan bygga mindre ytkolonier eller resursstationer.

Dessa kan attackeras utan att huvudkolonin förstörs.

---

## Arbetsnamn

Projektets nuvarande arbetsnamn är:

```text
Myrmark
```

Andra möjliga namn:

* Pheromone Wars
* Colony Beneath
* Underhive
* Antdom
* The Colony Below
* Myrstacken
* Drottningens Rike

---

## Licens

Projektet är privat under tidig utveckling.

Föreslagen licens senare:

```text
MIT License
```

Alternativt kan projektet hållas stängt om målet är kommersiell lansering.

---

## Status

Projektstatus:

```text
Idéfas / tidig prototyp
```

Nästa konkreta steg:

1. skapa repository
2. sätt upp monorepo
3. skapa Phaser-klient
4. skapa Colyseus-server
5. skapa första ytkartan
6. skapa första expeditionen
7. spara koloni i databasen
8. bygga första spelbara loopen
