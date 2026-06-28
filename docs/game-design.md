# Speldesign (MVP)

## Kärnloop

```
Skicka myror till mat → få mat → använd mat till fler myror & kammare
```

## Resurser

- **Mat** — den centrala resursen. Förbrukas av hela kolonin, krävs för att
  larver ska mogna och för att bygga kammare. Samlas via expeditioner.
- **Vatten** — finns med i datamodellen, används mer i senare versioner.

## Befolkning

| Enhet | Roll |
| --- | --- |
| Drottning | Lägger ägg (larver). Måste skyddas. Kan inte dö lätt offline. |
| Larver | Mognar till arbetare (kostar mat). |
| Arbetare | Samlar mat på ytan, bemannar kolonin. |
| Soldater | Eskorterar expeditioner, minskar förluster vid risk. |

Balanssiffror finns samlade i `packages/shared/src/constants.ts`.

## Underjord

Rutnätsbaserat (32px-rutor, 40×26). Spelaren bygger kammare (kostar mat,
byggs upp över tid) och gräver tunnlar. Kammartyper ger effekter:

- **Matförråd** höjer matkapaciteten.
- **Barnkammare** höjer både äggläggning och mognadshastighet samt larvtaket.

## Yta

En delad karta med resursnoder. Varje nod har resurstyp, mängd och en
**risknivå (0–4)**. Spelaren skickar en expedition (arbetare + ev. soldater).
Servern räknar efter en restid ut resultatet:

```
successChance = bas(risk) + eskort-bonus  (− om rival kontrollerar noden)
mat ≈ min(nodens mängd, arbetare × insamling/arbetare)
förluster ∝ risk × (1 − mitigering från eskort)
```

Lyckas expeditionen tar kolonin kontroll över noden (territorium).

## Offline

När spelaren loggar in simuleras tiden sedan `lastSimulatedAt` (kapad till
24 h) med skyddsgolv: drottningen och en kärna av arbetare överlever alltid.
En sammanfattning visas som "Medan du var borta …".
