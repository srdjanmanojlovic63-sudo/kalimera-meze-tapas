# RAZZIA – speldesign

> Stylized 2v2 extraction shooter för PC. Två kriminella mot två poliser i den nordiska
> hamnstaden **Norrhamn** och byarna runt omkring. Rust-byggande möter polisrazzia.

## 1. Vad vi gör bättre än förlagan

Rob Run (Kefir, nov 2026) har rätt fantasi men får blandade recensioner. Återkommande kritik
och vårt svar:

| Kritik mot Rob Run | RAZZIA |
|---|---|
| Fuskare (aimbot, wallhack) | Servern äger all logik. Fiender du varken ser eller hör skickas aldrig till din klient. |
| Solospelare körs över | Byggt för 2v2. Tomma platser fylls av bottar som faktiskt spelar hela loopen. |
| Timmar av arbete försvinner i en raid | Polisen måste samla bevis → husrannsakan → tidsbegränsad razzia. Bara kontraband beslagtas, huset står kvar, tvättade pengar är säkra för alltid. |
| Camping vid säljplatser | Fyra byar med egen efterfrågan och spejare som varnar. Extraktionen ringer du själv in, på en av tre platser. |
| Svårt att få polisplats, tunn polisroll | Fasta lag 2+2. Polisen har en egen lika djup loop: spaning, bevis, razzia, beslag. |

## 2. Kärnloop

**Kriminella** – `samla → bygg → odla/mina/bränn → sälj i byarna → (rån i stan) → extrahera → tvättade pengar = poäng`

* Svarta pengar är ett *föremål*. Dör du tappar du dem. Först vid **extraktion** blir de vita och permanenta.
* Allt du producerar lämnar spår: el, lukt, värme, tips från byborna.

**Polis** – `patrull/larm → bevis → husrannsakan → razzia → transportera beslag → polishuset = poäng`

* Beslag måste köras till beslagsrummet. De kan rånas på vägen.
* Att gripa ger mer än att döda. Att skjuta civila kostar.

Båda lagen har alltså en *cargo run* – det är där mötena uppstår.

## 3. Match

* Säsong = N spelardygn (12 min/dygn). Standard: 3 dygn. Sandlåda: oändligt, sparas.
* Först till 300 poäng, eller flest när säsongen är slut.
* 1 poäng = 1 000 kr tvättat (kriminella) eller beslagtaget värde (polis), plus bonusar för gripanden och lyckade razzior.

## 4. System

**Bygge (Rust-likt).** Fri placering med socklar: fyrkantiga och trekantiga fundament, väggar, dörr-,
fönster- och garageportar, bjälklag, trappor, tak. Trä → tegel → betong → stål. Strukturell stabilitet:
river du bäraren rasar det ovanför. Byggskåp ger byggrätt.

**El.** Källor (generator, sol, batteri, tjuvkoppling på elnätet) kopplas med kablar till förbrukare.
För lite effekt → brownout. Tjuvkoppling är gratis men syns hos polisen.

**Odling.** Krukor behöver vatten, ljus, gödsel. Sex sorters gener per frö; plantor bredvid varandra
korsbefruktas. Skörd → tork → packning → försäljning. Blommande växter luktar.

**Krypto.** Riggar med grafikkort. Värme måste kylas bort. Kursen rör sig. Sälj via dator (spårbart) eller
fysisk plånbok i en by (säkert men riskabelt).

**Hembränt.** Potatis + socker + värme → flaskor som byarna älskar.

**Rån.** Närlivs, mack, guldsmed, klubb, lager, bank, värdetransport. Larm, personal under pistolhot, valv, borr.

**Polisens spaning.** Bevis krymper en cirkel på spaningskartan. 60 % → husrannsakan → 5 minuters razzia.

**Karaktär.** Kön, kroppstyp, ansikte, hud, hår, skägg, smink, ärr, tatueringar (zoner, egen text), kläder, smycken.

## 5. Teknik

* `src/shared` – all spellogik i ren TypeScript. Samma kod körs på servern och offline i webbläsaren.
* `src/server` – Node + WebSocket. Auktoritativ, 30 Hz.
* `src/client` – Three.js/WebGL2 med egen stylized ljusmodell.
* Allt material (hus, karaktärer, vapen, texturer, ljud) genereras av kod. Inga inköpta tillgångar.
