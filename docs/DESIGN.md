# RAZZIA – speldesign

> Stylized 2 mot 2 för PC. Två kriminella mot två poliser i den nordiska hamnstaden **Norrhamn**
> och byarna runt omkring. Rust-byggande möter polisrazzia.

## 1. Vad vi gör bättre än förlagan

Rob Run (Kefir) har rätt fantasi men får blandade omdömen. Återkommande kritik och vårt svar:

| Kritik mot Rob Run | RAZZIA |
|---|---|
| Fuskare (aimbot, wallhack) | Servern äger all logik. Fiender du varken ser eller hör skickas aldrig till din dator. |
| Den som spelar själv körs över | Byggt för 2 mot 2. Tomma platser fylls av bottar som spelar hela spelet på samma villkor. |
| Timmar av arbete försvinner på en gång | Polisen måste samla bevis, få en husrannsakan och hinna klart i tid. Huset står kvar och tvättade pengar är säkra för alltid. |
| Lurpassande vid säljplatser | Fyra byar med egen efterfrågan. Uthämtningen ringer du själv in, på en av tre platser. |
| Tunn polisroll | Fasta lag. Polisen har en egen lika djup loop: spaning, bevis, razzia, beslag. |

## 2. Kärnloop

**Kriminella** – `samla → bygg → odla, mina, bränn → sälj i byarna → råna i stan → för ut pengarna = poäng`

* Svarta pengar är ett *föremål*. Dör du tappar du dem. Först när de förts ut är de vita och säkra.
* Allt du gör lämnar spår: el, lukt, värme, ljud, tips.

**Polis** – `patrull och larm → bevis → husrannsakan → razzia → kör in beslagen = poäng`

* Beslag ska köras till beslagsrummet. De kan rånas på vägen.
* Att gripa ger mer än att skjuta. Att skada civila kostar.

Båda lagen kör alltså last genom kartan, och det är där mötena uppstår.

## 3. Match

| | Kort | Normal | Lång |
|---|---|---|---|
| Först till | 60 p | 150 p | 250 p |
| Högst | 1 dygn (12 min) | 3 dygn (36 min) | 5 dygn (60 min) |

**Fritt läge** har inget slut och sparas.

Poängen är avstämda med över 150 hela botmatcher. I de senaste 32 på normal nivå blev snittet 107–98 (kriminella–polisen), och de kriminella vann 18 av dem.
Svårighetsgraden gäller bara motståndarna, medspelarna är alltid normalbra. Så ofta vann laget som spelaren är med i:

| | Som kriminell | Som polis |
|---|---|---|
| Lugnt | 9 av 12 | 10 av 12 |
| Tufft | 4 av 12 | 3 av 12 |

På lugnt vilar motståndarna en stund mellan sina uppgifter. Strid, flykt och razzior väntar de inte med.
Ett ställe kan ge rånpoäng högst en gång var femte minut.

| Kriminella | | Polisen | |
|---|---|---|---|
| 1 000 kr ut ur stan | +1 | 1 000 kr i beslag inlämnat | +1 |
| 3 000 kr sålt i byarna eller luckan | +1 | Gripande | +4 |
| Rån: mack eller närlivs / lagret / guldsmed eller klubb / bank | +3 / +5 / +6 / +10 | Lyckad razzia | +7 |
| Bankens valv | +5 | Utryckning avklarad | +1 |
| Skakat av sig polisen efter en riktig jakt | +4 | Värdetransporten framme | +2 |
| Polisens drönare nerskjuten | +2 | De kriminellas drönare nerskjuten | +2 |
| | | Klippt larm lagat | +1 |
| Beslag stulet ur polishuset | polisen tappar poäng | | |
| | | Fel person gripen | −5 |
| | | Skjuten obeväpnad / skadad civil | −5 / −10 |

## 4. System

**Bygge.** Fri placering med socklar: fyrkantiga och trekantiga grunder, väggar, dörrar, fönster, garage,
bjälklag, trappor, golvluckor med stege, räcken och tak. Sex trekanter blir ett torn med spetstak. Stomme → trä → tegel →
betong → stål. Huset bär sin egen vikt: rivs det som håller uppe faller resten. Byggskåpet ger byggrätt.

**Tomten.** Högt plank eller betongmur med taggtråd hakar i varandra till en hel inhägnad, med en grind som bilen ryms
igenom (tuta så öppnas den). R vänder muren. Muren stoppar kulor, bilar och blickar, så polisen ser inte in, men lukt och
ljud går över. Lönndörren ser ut som en bokhylla: polisen måste leta efter den. Strålkastare tänds när det blir mörkt.
Byggskåpet lagar både hus och mur om det ligger material i. Polisen får bara röra muren med husrannsakan. Murbräckan går
igenom betong, batongen gör det inte, så den som saknar bräcka får hämta en på stationen.

**Flykttunneln.** Två luckor hör ihop, en i huset och en i skogen, 6 till 45 meter isär. Gången är utgrävd först när någon
har hackat sig igenom, från ena hållet eller båda. Under jord gäller samma regler som ovanför: man kan mötas, skjuta och bli
gripen där. Polisen ser inte luckorna. De hittar dem genom att se någon gå ner, söka på rätt ställe eller leta under
mattan vid en razzia. Luckan i huset är reglad mot tunneln tills det finns en husrannsakan. En lucka som slås sönder får
gången att rasa, och alla där nere tar sig ut på andra sidan. Bottarna gräver egna tunnlar och flyr genom dem.

**Löpande bandet.** Med rörtången drar man glasrör mellan maskiner och lådor, högst tolv meter långa, och en rörpump med ström
inom fjorton meter blåser varorna genom dem i kapslar som syns. Spelet vet själv vad varje maskin tar emot och skickar, så
knoppar går till torkställningen, torkad weed till packbordet och bensin till elverket. Rören hittar egen väg längs tak och
väggar, genom bjälklag och ut genom ytterväggen. Skördearmen i taket klipper mogna plantor inom två och en halv meter, sparar
de bästa fröna och sår om. Laströret fyller bagaget på en bil som backat fram. Dörröppnaren öppnar för laget och ingen annan.
Priset är ström, värme och ljud: allt det drar till sig polisen, och en razzia tar hela kedjan på en gång.

**Säljluckan.** Den sitter i ett fönster och ser utifrån ut som ett litet kafé. Den som fyller hyllan med weed, påsar eller
hembränt får kunder. De kommer gående från vägen, plingar på klockan, betalar i kassan och går hem med varan i handen. Tio
stamkunder med egna ansikten kommer tillbaka gång på gång. Ryktet växer med varje nöjd kund, och då kommer fler och betalar
upp till en fjärdedel mer. Tom hylla, stängd jalusi, rån och polis sänker det. En ny lucka ger runt 500 kr i minuten och en
känd runt 900, så byarna är fortfarande bäst för stora partier. Kunderna måste kunna gå hela vägen fram, så en mur utan
öppning stänger ute dem också. Priset är att varje kund är ett spår. Uniformer skrämmer dem, men en polis som håller sig
undan kan se köpet, följa efter någon hem, visitera den som bär på en påse eller handla själv i civila kläder utan väst och
vapen. Det ger bevis, högst 40 av 60. En razzia tömmer hyllan, men luckan sitter kvar. Bottarna har en lucka i sina egna hus,
och polisbottarna stoppar kunder som de möter.

**Vakt, knapp, kamin och vapenvägg.** Rörelsevakten är en strömbrytare som sluter sig själv: för alla, för främlingar, eller
tvärtom så att det slocknar när en främling kommer. Den fungerar med allt som går att koppla in. Panikknappen släcker
och stänger allt inom 25 meter och minns vad den släckte. Lukten försvinner inte, för filtret får gå vidare. Järnkaminen
behöver ved. Den läker, och den bränner upp gräs, pengar, frön, tyg och trä men inte metall. Gräs i elden ger grön rök som
luktar förbi alla filter, så det är sista utvägen. På vapenväggen hänger allt synligt på sex krokar. Man siktar på en krok och
tar eller hänger upp. Polisen ser vapnen genom fönstret, och det räknas som bevis.

**El.** Generator, solpanel, batteri eller tjuvkoppling från stolpen. Kablar dras för hand. Räcker inte strömmen
slocknar det. Tjuvkoppling är gratis men syns hos polisen.

**Ljuset i huset.** Lampornas sken stannar vid väggar, golv och stängda dörrar. På natten faller det ut på gräset genom fönster,
öppna dörrar och portar, så att den som går förbi ser att någon är hemma. Fönsterluckor håller det inne.

**Odling.** Plantor vill ha vatten och ljus. Sex sorters gener per frö (gro, skörd, härdig, doftfri, tom, törstig), och
plantor bredvid varandra korsas. Skörd → tork → packning. Blommande plantor luktar, filter hjälper.

**Krypto.** Riggar med grafikkort, router och kylning. Kursen rör sig. Sälj via dator, eller med plånbok i en by.

**Hembränt.** Potatis, socker och värme.

**Rån.** Närlivs, mack, guldsmed, klubb, lager, bank, värdetransport och beslagsrummet. Personalen lyder ett vapen,
larmet går, valvet ska borras.

**Taken.** Hela stan går att röra sig i en våning upp. Brandstegar och brandtrappor leder från gårdarna till taken, plankor och
gångbroar binder ihop husen, och på sex ställen åker man lina: E griper tag, Mellanslag släpper, och bara en i taget får plats.
Varje tak är plant, brant eller hopplöst brant på riktigt, så man kan gå längs en nock men glider av ett plåttak. Faller man
mer än fem meter gör det ont, och från de höga taken dör man. Hotellet har bar, biografen visar film, någon har duvor, och här och var
ligger en låda som bara den som klättrar hittar. Inget tak är en säker gömma: det finns alltid minst en väg upp, en
efterlyst syns mot himlen, och drönaren ser allt.

**Larmskåpen.** Bank, guldsmed, klubb, lager, närlivs och mack har varsitt skåp på taket. Klipper man det i förväg går inget
larm och personalen kan inte ringa. Det tar sex sekunder för hand och tre med kabelvinda. Efter 50 sekunder märker polisen
att något är fel, och 75 sekunder in i rånet går reservlarmet. En polis som klättrar upp och lagar skåpet får poäng och
pengar till budgeten, och skåpet går inte att klippa igen på två minuter.

**Bottarna på taken.** En jagad kriminell tar taket när försprånget räcker, byter tak, åker lina och gömmer sig bakom en
skorsten. En polis klättrar efter medan den andra ställer sig vid närmaste väg ner. De vet bara det de ser, hör eller får
höra i radion. Rånaren klipper ibland larmet först, och polisen lagar det. Provjakter med och utan tak slutar lika
ofta med ett gripande, så taken ger fler vägar men ingen genväg.

**Föra ut pengar.** Ring från en av tre platser: smugglarbåten, godståget eller skogsflyget. Den kommer efter
45 sekunder och stannar 55. Polisen får tips efter 25.

**Misstanke.** Brott räknas bara om någon ser dem. Mask gör att vittnen inte vet vem det var, men väcker
uppmärksamhet i stan. Efterlysningen klingar av när ingen ser dig.

**Sitta.** Bänkar, kaféstolar, soffor och egna möbler går att sitta på med E. Man läker och får tillbaka orken fortare.
En efterlyst utan mask som sitter bland folket känns inte igen på mer än nio meter, och efterlysningen klingar av
nästan dubbelt så fort. Bottarna gör likadant, så som polis lönar det sig att gå nära och titta.

**Byta om.** Polisen söker efter kläderna man har på sig, och signalementet läses upp i radion. Garderoben i gömstället, en
egen garderob och klädbutiken (400 kr) byter allt utom kropp, ansikte, hår, tatueringar och smycken. Efterlysningen
försvinner om ingen polis har sett en på tre sekunder och minst två plagg som syns på håll är nya. Butiken släpper inte in
maskerade eller beväpnade, låser när larmet går i närheten och tipsar polisen 25 sekunder efteråt. Poliser byter uniform
i skåpen, även till civil spanare. Då åker västen ner i väskan, och kunderna i säljluckorna fattar inga misstankar.

**Lösa saker.** Papperskorgar, tidningslådor, brandposter, parkeringsmätare, cyklar, skyltar, staket, bikupor och
mycket annat står bara löst. En bil i fart kör omkull dem och tappar lite av farten, mer för tunga saker än för lätta.
Staketen går av i bitar, en brandpost sprutar i 24 sekunder. Servern håller bara reda på vad som inte står kvar, så alla
ser samma sak, men bitarnas flykt räknas ut i varje spelares dator. Efter två och en halv minut ställs saken tillbaka när
ingen är i närheten. En kriminell som kör ner tre saker inom tolv sekunder inför vittnen blir efterlyst.

**Gripande.** Elpistol, batong eller vapenhot, sedan handfängsel. Den gripne sitter inne 45 sekunder och mer för
varje stjärna. Olagliga saker blir bevis, verktyg och material får man behålla.

**Bevis och razzia.** Spår krymper en cirkel på spaningskartan. Vid 60 bevis kan polisen begära husrannsakan. Sedan har
de 5 minuter på sig. Det finns ett tak för hur mycket som får beslagtas, och huset är fredat efteråt.

**Drönaren.** Polisen köper den i vapenförrådet, kriminella på svarta marknaden i Östervik. Man klickar med den i handen under
öppen himmel och ser sedan genom kameran medan kroppen står kvar, oskyddad. Den når 170 meter, flyger i två och en halv minut
och laddas medan man bär den. Värmebilden visar odlingslampor, torkar, riggar och elverk genom taket, men filmen räcker aldrig
till en husrannsakan på egen hand: högst 40 av 60 bevis. Kameran pekar bara ut folk som ser misstänkta ut (mask, vapen,
efterlysta eller nära ett misstänkt hus). Svaren: den hörs, den som är i närheten får en varning, den tål två tre skott,
störsändaren bryter signalen så att den flyger hem, och ett kylaggregat gör att värmen bara syns på nära håll. En drönare som
har landat går att ta. Bottarna gör samma saker: polisen spanar mot hus och letar efter folk som kommit undan, de kriminella skjuter.

**Order.** Håll Z för att be en medspelare följa, vakta, samla material eller bygga vidare. Bottar lyder.

**Figuren.** Tolv färdiga stilar att utgå från. Kön, kroppsbyggnad, tolv reglage för ansiktet, tolv hudtoner, 18 frisyrer, skägg, smink, ärr, tatueringar på 16 ställen
(även egen text), kläder med sömmar, fickor och veck, smycken, rånarmask och polisuniform.

## 5. Teknik

* `src/shared` – all spellogik i ren TypeScript. Samma kod körs på servern och i webbläsaren.
* `src/server` – Node och WebSocket. Servern bestämmer, 30 gånger i sekunden.
* Värd utan server: spelvärlden körs i en arbetstråd hos värden, med samma rum och samma kontroller som på servern.
  Kompisarna kopplar upp sig direkt med WebRTC. Handskakningen packas till en kod på ungefär 120–200 tecken
  (`src/client/game/p2p.ts`), så ingen mellanhand behövs. Två publika STUN-tjänster används bara för att ta reda på den egna adressen.
* `src/client` – Three.js/WebGL2 med egen stylized ljusmodell.
* Ateljén: figurer, klädernas sömmar och alla ljud görs i egna arbetstrådar (`src/client/char/atelje.ts`), så att bilden aldrig
  stannar när folk dyker upp eller när man drar i ett reglage. Går det inte att starta trådar görs samma sak på sidan.
* Allt material (hus, figurer, vapen, texturer, ljud, musik) skapas av kod. Inga inköpta tillgångar.
