# RAZZIA

**Kriminella mot polis i hamnstaden Norrhamn. Två mot två, på PC.**

![RAZZIA](docs/bilder/meny.jpg)

De kriminella bygger ett eget hus i skogen med mur, grind och flykttunnel, odlar, minar krypto och bränner hemma,
låter rör och en robotarm sköta skörd och packning, säljer till byarna eller genom en lucka i det egna fönstret, rånar
banken i stan, flyr över hustaken och för ut pengarna med båt, tåg eller flyg. Polisen följer spåren och kunderna, spanar med
drönare, samlar bevis och slår in dörren.

Saknas det spelare tar datorstyrda medspelare och motståndare deras plats, så det går lika bra att spela själv.

## Spela direkt

1. Klicka på den gröna knappen **Code** högst upp och välj **Download ZIP**.
2. Packa upp mappen.
3. Dubbelklicka på **RAZZIA.html**. Spelet öppnas i webbläsaren. Chrome eller Edge fungerar bäst.

Inget behöver installeras och spelet fungerar utan internet. Du behöver tangentbord och mus.

## Spela 2 mot 2

Alla behöver filen **RAZZIA.html**. En av er är värd, och spelet körs på värdens dator.

1. **Värden** väljer **Online → Skapa rum → Bjud in en kompis** och skickar koden, till exempel i Discord eller Messenger.
2. **Kompisen** väljer **Online**, klistrar in koden under *Gå med* och skickar tillbaka svaret som kommer upp.
3. **Värden** klistrar in svaret. Nu är ni i samma väntrum.

Varje kompis behöver en egen kod. Det går också att bjuda in mitt i en match, från menyn (Esc).
Koden innehåller datorns adress på nätet, så skicka den bara till någon du känner.

### Om datorerna inte hittar varandra

En del nätverk stoppar direktkontakt, till exempel på skolor och jobb. Pröva först att byta värd. Annars finns en egen server:

1. Installera [Node.js](https://nodejs.org/en/download). Det behövs bara en gång.
2. Dubbelklicka på **START-WINDOWS**. På Mac: högerklicka på **START-MAC.command** och välj Öppna.
3. Om Windows frågar om brandväggen: tillåt på privata nätverk.
4. Ett fönster visar adressen som alla på samma nätverk öppnar i webbläsaren, till exempel `http://192.168.1.20:8080`.
5. Skapa ett rum under **Online** och ge rumskoden till de andra.

Sitter ni på olika ställen kan [Tailscale](https://tailscale.com) ge er ett gemensamt nätverk.

## Kontroller

| Tangent | Gör | Tangent | Gör |
|---|---|---|---|
| W A S D | Gå, köra | Tab | Ryggsäck och tillverkning |
| Shift | Springa | Q | Bygga |
| C | Huka | M | Karta |
| Mellanslag | Hoppa, klättra | T | Skriva till laget |
| Mus | Sikta och skjuta | Z | Order till medspelaren |
| E | Använda, öppna, prata | B | Gester |
| R | Ladda om, vrida när du bygger | V | Byta axel |
| 1–6 | Välja föremål | F | Ficklampa |
| J | Läka | H | Upp med händerna |
| Y | Mask på och av | N | Tuta |

**När du flyger drönaren:** W A S D flyger, Mellanslag stiger, C sjunker, Shift ger full fart. Höger musknapp slår på
värmebilden, vänster markerar för laget, hjulet zoomar, F tänder sökljuset och E skickar hem den.

Allt går att ändra under **Inställningar**. Under **Så spelar du** förklaras resten.

## Så ser det ut

| | |
|---|---|
| ![Skapa din figur](docs/bilder/figur.jpg) | ![Stan på natten](docs/bilder/stan.jpg) |
| ![Eget hus](docs/bilder/huset.jpg) | ![Ett större hus med torn](docs/bilder/tornhuset.jpg) |
| ![Kaminen och vapenväggen](docs/bilder/kaminen.jpg) | ![Flykttunneln grävs](docs/bilder/tunneln.jpg) |
| ![Odling](docs/bilder/odling.jpg) | ![Kryptomining](docs/bilder/mining.jpg) |
| ![Razzia](docs/bilder/razzia.jpg) | ![Biljakt](docs/bilder/jakt.jpg) |
| ![Rakt genom staketet](docs/bilder/staket.jpg) | ![Polisens drönare över huset](docs/bilder/dronaren.jpg) |
| ![Värmebilden](docs/bilder/varmebild.jpg) | ![Drönaren skjuts ner](docs/bilder/dronaren-ner.jpg) |
| ![Löpande bandet](docs/bilder/bandet.jpg) | ![Porten öppnas på natten](docs/bilder/garaget.jpg) |
| ![Flykt över taken](docs/bilder/taken.jpg) | ![Skybaren på hotellets tak](docs/bilder/skybaren.jpg) |
| ![Larmskåpet på bankens tak](docs/bilder/larmskapet.jpg) | ![Kund vid säljluckan](docs/bilder/luckan.jpg) |

## Går det trögt?

Välj **Inställningar → Grafik → Låg**. Stäng andra flikar, och kolla att webbläsaren får använda datorns grafikkort.

## För dig som vill ändra i spelet

```
npm install
npm start          bygger och startar spelet på din dator
npm test           kör testerna
npm run release    bygger RAZZIA.html och spel/server.mjs på nytt
```

* `src/shared` – alla spelregler. Samma kod körs på servern och i webbläsaren.
* `src/server` – servern för spel med andra.
* `src/client` – grafik, ljud och menyer.
* [docs/DESIGN.md](docs/DESIGN.md) – hur spelet är tänkt.
* [docs/LICENSER.md](docs/LICENSER.md) – licenser för typsnitt och bibliotek.

Alla figurer, hus, bilar, texturer, ljud och all musik skapas av spelets egen kod.
