# Unity-spelet: börja här

Den här filen är till dig som tar över i en ny Claude Code-chatt på användarens egen dator. Den gamla chatten kördes i molnet och kom inte åt datorn. Läs hela filen innan du gör något.

## Vad användaren vill

- Lämna det gamla webbläsarspelet och börja om i **Unity**.
- Ett **PvP-spel i förstaperson** som är **stylized**, för dator med tangentbord och mus. Inte mobil.
- Temat är **gangsters mot poliser i ett utsatt område**. Spelet ska inte vara svenskt.
- Vapen och animationer ska vi göra **själva: Magnific för modellerna, Blender för att laga dem och animera**. Vi köper inga färdiga paket om det inte visar sig omöjligt.
- Bilder längs vägen, så att det syns hur spelet växer.

## Så här jobbar du med användaren

- Svara på svenska, kort och utan fackord. Användaren är inte programmerare.
- Gör installationer och inställningar själv när det går. Be bara om det som kräver ett klick eller en inloggning, ett steg i taget och med exakt vad det står på knappen.
- Jobba i långa pass och skicka en bild vid varje milstolpe.
- Säg vad något kostar innan du köper det. Magnific drar krediter vid varje körning, även om planen säger obegränsat.

## Vad som är bestämt och vad som är förslag

Bestämt: Unity, förstaperson, PvP, stylized, gangsters mot poliser, egna vapen och animationer.

Förslag som användaren inte har svarat ja eller nej på än. Utgå från dem tills användaren säger något annat:

- Fem mot fem. Bottar fyller tomma platser, så att spelet går att spela från första dagen.
- En karta: höghuskvarteret i `docs/koncept/hoghusen.jpg`.
- Sex vapen och korta ronder.
- Engelska skyltar och namn, svenska menyer.
- Husbygge, odling, bilar och öppen värld väntar tills det känns bra att skjuta och röra sig.
- Arbetsnamn: **RAZZIA**. En sökning hittade inget Steam-spel med namnet, men varumärket är inte kontrollerat.

## Förslag på hur en rond går till

- Gänget har tre väskor med pengar i sitt gömställe. De ska få ut minst två till flyktbilen.
- Polisen ska stoppa dem: gripa eller skjuta gänget, eller ta väskorna i beslag.
- Först 20 sekunders förberedelse. Gänget spärrar dörrar och väljer var väskorna står. Polisen väljer ingång.
- Flyktbilen kommer efter en stund till en av tre platser. Båda lagen ser vilken strax innan.
- Ronden tar högst 2,5 minuter. Den som dör är ute till nästa rond. Först till fem ronder vinner, och lagen byter sida efter fyra.

Det här bygger på användarens första önskan om ett spel där man ska få ut bytet, men i kort form.

## Utseendet

Konceptbilderna ligger i `docs/koncept/`. De är målet för stil och färg.

| Bild | Visar |
|---|---|
| `huvudbild.jpg` | Lagen mot varandra, den bästa bilden för känslan |
| `hoghusen.jpg` | Första kartan |
| `ganget.jpg`, `poliserna.jpg` | Fem figurer per lag |
| `vapen-karbin.jpg` | Gängets karbin från vänster sida, klar att göra till 3D |
| `gomstallet.jpg`, `razzian.jpg` | Gömstället inifrån och en insats |
| `solsidan.jpg`, `tagbanan.jpg`, `kartan.jpg`, `bilarna.jpg` | Till senare kartor och bilar |

- Handmålad känsla: tjocka former, rundade kanter och målade ljus på kanterna. Inga fotografiska texturer.
- Orange är gängets färg och blått är polisens. De ska gå att skilja åt på långt håll.
- Skymning, varma lampor, våt asfalt, tegel och graffiti.
- Inga riktiga märken, företag, gäng eller platser. Folk med olika bakgrund på båda sidor, och de boende skildras med respekt.

## Teknik, förslag

- Unity 6 LTS med URP, Input System, Cinemachine och AI Navigation för bottarna.
- Nätspel med Photon Fusion 2. Det är gratis upp till 100 spelare samtidigt, även för ett släppt spel. Användaren behöver ett gratis konto hos Photon.
- Den som är värd avgör träffar, med tillbakaspolning för fördröjning. Klienten får aldrig bestäma skada själv.
- Lägg projektet i en egen mapp och ett eget privat repo med Git LFS. Fråga innan repot skapas.
- Steam blir aktuellt senare. Easy Anti-Cheat är gratis.

### Unity och Claude Code

Unity har ett eget tillägg för Claude Code. Det kräver Unity 6.

1. `/plugin marketplace add Unity-Technologies/unity-agent-plugin`
2. `/plugin install unity@unity-agent-plugin`
3. Installera Unity CLI och kör `unity pipeline install` i projektet. Kontrollera med `unity status` medan Unity är öppet.

Beskrivning: https://docs.unity.com/en-us/ai/unity-plugin/claude-code och https://docs.unity.com/en-us/unity-cli/replace-mcp-server-unity-cli

### Blender

- Användaren har Blender installerat. Kör det från kommandoraden: `blender --background --python skript.py`. Då behövs inget tillägg.
- Går det inte, fungerar `pip install bpy` med Python 3.13 (provat med version 5.3.1, Cycles på processorn).
- Magnific har också ett tillägg för Blender 5 och senare: https://www.magnific.com/plugins/blender. Med det och Magnifics "Local MCP" igång kan verktyget `plugin_status` se Blender. Det var inte kopplat när den här filen skrevs.

## Så görs ett vapen

1. **Ritning.** `images_generate`, modell `imagen-nano-banana-3`, 65 krediter. Rakt från vänster sida, pipan åt vänster, slät bakgrund.
2. **3D-modell.** `models3d_generate` med `meshy-t2`, 1 160 krediter, högst 15 000 trianglar. Den motorn ger delarna var för sig, vilket behövs för magasin, slutstycke och avtryckare. `models3d_segment` kan dela upp en modell som sitter ihop.
3. **Blender.** Rätta skala och riktning, dela upp det som sitter ihop, fyll hål, sätt vridpunkter för magasin, slutstycke, avtryckare och säkring, och baka om texturen.
4. **Händer.** Ett gemensamt par armar med fingrar för alla vapen, med ärmar i lagets färg.
5. **Animationer i Blender:** vila, dra fram, ladda om med och utan skott kvar, titta på vapnet, slå. Rekyl, gång och sikte görs i kod i Unity så att de känns direkta.
6. **Till Unity** som FBX med vapnets delar som egna ben.

Börja med karbinen i `docs/koncept/vapen-karbin.jpg` och gör den helt klar innan nästa.

## Så görs en figur

1. Ritning i T-pose framifrån, utifrån `ganget.jpg` eller `poliserna.jpg`.
2. 3D-modell som ovan.
3. `models3d_rig` med leverantören `meshy` och sedan `models3d_animate` för spring, gång, hukning, hopp och död. `models3d_motion_generate` gör en egen rörelse från text, 420 krediter för fyra sekunder. Priset för rigg och katalogrörelser går att se med `simulate_cost` först när en modell finns.
4. Rätta i Blender och ställ in som Humanoid i Unity. Händerna hålls på vapnet med IK.

## Siffror från det gamla spelet

De är balanserade mot 100 i hälsa och är en bra utgångspunkt.

| Vapen | Skada | Huvud | Skott/min | Magasin | Omladdning | Full skada till | Minsta skada från |
|---|---|---|---|---|---|---|---|
| Pistol | 24 | ×2,2 | 380 | 15 | 1,7 s | 22 m | 60 m (×0,5) |
| Revolver | 48 | ×2,2 | 145 | 6 | 2,6 s | 28 m | 75 m (×0,55) |
| Kulsprutepistol | 17 | ×1,9 | 760 | 30 | 2,2 s | 18 m | 50 m (×0,45) |
| Pumphagel | 9 hagel à 12 | ×1,5 | 72 | 8 | 0,55 s per skott | 13 m | 38 m (×0,2) |
| Karbin | 27 | ×2,1 | 600 | 30 | 2,4 s | 55 m | 140 m (×0,6) |
| Elpistol | 4, bedövar 3 s | – | 60 | 1 | 1,9 s | 8 m | – |

Rörelse: gång 4,3 m/s, spring 6,5, huka 2,1, med sikte 2,7. Hopphöjd 1 m. Spridning, rekyl och resten finns i `src/shared/data/items.ts` under `GUNS`.

Det gamla spelets kod går inte att använda i Unity, men reglerna, siffrorna, texterna och ljudrecepten i `src/client/audio/synth.ts` går att ta med.

## Kostnader

Priserna hämtades den 26 december 2026.

| Vad | Pris |
|---|---|
| Unity Personal | 0 kr under 200 000 dollar i intäkter per år |
| Photon Fusion | 0 kr till 100 spelare samtidigt, 125 dollar i månaden för 500 |
| Steam | 100 dollar en gång |
| Ritning i Magnific | 65 krediter |
| 3D-modell i Magnific | 700 från text, 1 160 från bild |
| Materialkartor | 80 krediter |
| Ljud, musik | 30 och 80 krediter |

Användaren har inte godkänt någon större budget. Gör klart ett vapen först, visa det och be sedan om ett ja till resten med antal och summa. Kontrollera Magnifics villkor för 3D-modeller innan spelet säljs. Hjälpsidorna nämner bara bilder och video.

## Ordning

Varje steg ska gå att spela innan nästa börjar.

1. **Installera.** Unity Hub, Unity 6 LTS, tillägget ovan. Klart när ett tomt projekt startar och du kan trycka Play och ta en skärmbild.
2. **Känslan.** En testbana av enkla block: röra sig, hoppa, huka, sikta, skjuta, rekyl, ljud och träffmarkering. Användaren ska prova och säga vad som känns fel.
3. **Första vapnet.** Karbinen med händer och omladdning.
4. **Bottar och ronder.** Fem mot fem mot bottar med väskorna.
5. **Nätspel.** Två datorer mot varandra, sedan tio.
6. **Kartan.** Höghuskvarteret i konceptbildernas stil.
7. **Figurerna, resten av vapnen, meny, ljud och musik.**
