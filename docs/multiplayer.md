# Multiplayer

Myrmark kombinerar två modeller:

## Delad yta

En enda global `SurfaceRoom` håller hela ytkartan och alla aktiva
expeditioner. Alla anslutna spelare ser samma noder och varandras
expeditioner i realtid (egna i amber, andras i grått). Konkurrens uppstår
genom att:

- flera kolonier tömmer samma matnoder,
- en lyckad expedition tar **kontroll** över en nod (territorium),
- en rival som tar en kontrollerad nod utlöser `TERRITORY_LOST` hos den
  tidigare ägaren.

Rummet är `autoDispose = false` och skapas vid serverstart, så världen lever
och expeditioner löses **även när inga spelare är online**.

## Egen underjord

Varje koloni har ett privat `ColonyRoom` (`filterBy(["colonyId"])`). Andra
spelare kan inte bygga i eller förstöra någons huvudkoloni — all konflikt sker
via ytan.

## Server-auktoritativt

Allt som påverkar progression avgörs av servern och valideras (zod) innan det
tillämpas. Klienten skickar bara avsikter:

```json
{ "type": "SEND_EXPEDITION", "payload": { "targetSurfaceNodeId": "...", "workers": 25, "soldiers": 5 } }
```

Servern kontrollerar lediga myror, räckvidd och nodens status innan
expeditionen skapas.
