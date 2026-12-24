# RAZZIA

**Kriminella mot polis i hamnstaden Norrhamn. Två mot två, på PC.**

![RAZZIA](docs/bilder/meny.jpg)

De kriminella bygger ett eget hus i skogen, odlar, minar krypto och bränner hemma, säljer till byarna,
rånar banken i stan och för ut pengarna med båt, tåg eller flyg. Polisen följer spåren, samlar bevis
och slår in dörren.

Saknas det spelare tar datorstyrda medspelare och motståndare deras plats, så det går lika bra att spela själv.

## Spela direkt

1. Klicka på den gröna knappen **Code** högst upp och välj **Download ZIP**.
2. Packa upp mappen.
3. Dubbelklicka på **RAZZIA.html**. Spelet öppnas i webbläsaren. Chrome eller Edge fungerar bäst.

Inget behöver installeras och spelet fungerar utan internet. Du behöver tangentbord och mus.

## Spela 2 mot 2

En av er är värd. Alla ska vara på samma nätverk, till exempel samma wifi.

**Du som är värd**

1. Installera [Node.js](https://nodejs.org/en/download). Det behövs bara en gång.
2. Dubbelklicka på **START-WINDOWS**. På Mac: högerklicka på **START-MAC.command** och välj Öppna.
3. Om Windows frågar om brandväggen: tillåt på privata nätverk.
4. Ett fönster visar adressen som de andra ska använda, till exempel `http://192.168.1.20:8080`.
5. I spelet: välj **Online**, skapa ett rum och ge koden till de andra.

**Ni andra**

1. Öppna adressen i webbläsaren.
2. Välj **Online** och skriv in koden.

Sitter ni på olika ställen behöver ni ett gemensamt nätverk, till exempel med
[Tailscale](https://tailscale.com), eller en server som alla når.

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

Allt går att ändra under **Inställningar**. Under **Så spelar du** förklaras resten.

## Så ser det ut

| | |
|---|---|
| ![Skapa din figur](docs/bilder/figur.jpg) | ![Stan på natten](docs/bilder/stan.jpg) |
| ![Eget hus](docs/bilder/huset.jpg) | ![Odling](docs/bilder/odling.jpg) |
| ![Kryptomining](docs/bilder/mining.jpg) | ![Razzia](docs/bilder/razzia.jpg) |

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
