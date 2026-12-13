# Owlstone Blocks – grafikspec (2026-12-13)

Grafiken är det som ska få spelet att sticka ut i en genre med enorm konkurrens (konceptets största risk). Hellre få
saker som är riktigt fina än många slarviga. **Helt egen grafik**: inga figurer, logotyper eller motiv från något
befintligt spel.

## Spelet

Ett lugnt blockpussel på iPhone, **stående skärm**. Klostret på Ugglekullen rasade i en storm, och den gamla
stenhuggarugglan **Abbot Hoo** (runda glasögon, stenhuggarförkläde) kan inte bära stenarna själv längre. Spelaren är
hans lärling, en ung uggla. Man drar huggna stenblock (former som I, L, T, 2×2, 3×3 …) från en hylla in i en
**8×8-ram av trä med järnbeslag**. Hela rader och kolumner smulas sönder och blir murbruk, och murbruket bygger upp
klostrets **12 rum** ett i taget: från grå ruin till färg och levande ljus. Nästa rum syns som en blyertsskiss.

**Känslan:** varm, lugn, mysig, guldtimme på en kulle. 16-bitarsstil (SNES-eran), mjuka former, varma färger.
Huggen gråblå sten med synliga mejselmärken och mossa i kanterna, trä, järn, pergament, guld och levande ljus.
Menyerna är stentavlor med gyllene initialer.

## Teknik (gäller alla)

- Spelet ritar i en canvas med **heltalsskala** (×5–×8), utan utjämning. Skärmen är ca **206–264 px bred och
  330–520 px hög** i spelpixlar (iPhone: ~216–235 × 470–510).
- **Rutan i ramen är 16 × 16 px** (8 × 16 = 128 px). Hyllans små block ritas med **8 × 8 px** per ruta.
- **PNG med alfakanal, rena pixlar.** Alfa är 0 eller 255, utom där specen uttryckligen säger «halvgenomskinlig»
  (ljussken, glöd, damm, skuggor).
- **Kontur:** mörk färgad kontur, aldrig ren svart: `ink` #2b2a3a på det mesta, `inkwarm` #3e2a22 på trä och
  ugglor, `inkstone` #2f3542 på sten. Inga konturer inuti stora ytor. **Ljuset kommer uppifrån vänster.**
- **Paletten** står i `tools/pix/common.py` (`P`, 85 färger kring konceptets #2b2a3a #6b7a8f #e8dcc0 #e0a43c
  #5f8f4e). Håll dig till den. Enstaka mellantoner får läggas till, inga gradienter utom där det står (himmel).
- **Skuggning:** 3–4 toner per yta ur palettens ramper, lite dithering där det passar, blänk uppe till vänster.
- Skriv **generatorskript i Python** (Pillow, Python 3.13) i din egen mapp `tools/pix/<a|b|c>/` med en `build.py`
  som gör om allt. `import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))`
  och `from common import *`. **Ändra inte `common.py`.**
- Allt hamnar under `D:\GamesProjects\owlstone-blocks\assets\<mapp>\`. Du skriver **din egen manifestfil**
  `assets/manifest-<a|b|c>.json` med `write_manifest` (format sist). Rör inte de andras mappar eller manifest, och
  rör inte `js/` (spelkoden skrivs av en annan session).
- **Animationer är vågräta remsor**: alla bildrutor lika breda, i en PNG. Manifestet säger `w` (en rutas bredd),
  `h`, `frames` och `anims`.
- **Granska ditt eget arbete:** spara översiktsbilder med `preview(...)` (förstorade ×4, i `assets/_preview/`) och
  **titta på dem med Read-verktyget**. Rätta det som ser fel ut (otydliga former, brus, trasiga konturer, ansikten
  som inte läses) och titta igen. Gör minst två granskningsvarv per grupp. För animationer: gör också en GIF
  (`assets/_preview/<namn>.gif`, ×4–×6) och kontrollera att rörelsen är mjuk och att figuren inte «hoppar» mellan
  rutorna (samma fotpunkt).
- Inga texter i bilderna (texten ritas av spelet), utom logotypen.

---

## A. Klostret och miljön – `tools/pix/a/`, `assets/manifest-a.json`, bilder i `assets/abbey/` och `assets/board/`

### A1. Kullen och himlen (startskärmens bakgrund)

| Namn | Storlek | Beskrivning |
|---|---|---|
| `bg_sky` | 264 × 300 | Kvällshimmel i guldtimme: lodrät övergång `k6` (topp) → `k5` → `k4` → `k3` → `k2` → `k1` (nära horisonten) med **ordnad dithering** mellan banden (inga mjuka gradienter). 3–4 mjuka pixelmoln i `k2`/`k1`/`c1`. Täcker hela bilden (ingen alfa). |
| `bg_sky_night` | 264 × 300 | Samma himmel på natten: `n4` → `n3` → `n2` → `n1`, små stjärnor (1 px `c1`, några 3 px kors i `y1`), en rund måne i `c1`/`c2` med två kratrar. |
| `bg_hills` | 264 × 110 | Bortre kullar i två lager (dimblå `k5`/`k4` längst bak, mörkare grönt `g6`/`g5` framför), en slingrande flod som blänker i `k1`, några små träddungar. Överkanten genomskinlig (himlen syns). Ritas längst ned på skärmen bakom klostret. |
| `hill` | 264 × 96 | Själva Ugglekullen i förgrunden: rundad grön topp (`g2`–`g5`, gräs med små tuvor och blommor i `y2`/`p1`/`c1`), en grusstig som slingrar upp i mitten (`c4`/`c5`), några stenar och en buske på var sida. Överkanten är genomskinlig. Klostret står på kullens platta topp, som är **ca 220 px bred, med ovankanten 14 px ned i bilden**. |

### A2. Klostret: 12 rum (byggnader)

Klostret är **en sammansatt bild på kullens topp**: 12 byggnader i en gemensam yta på **240 × 150 px** («klosterytan»).
Byggnaderna står i lätt 3/4-vy från framsidan, med gemensam markkant så att de ser ut att höra ihop (murar och gångar
mellan dem får ligga i byggnadernas egna bilder). Spelaren bygger dem i den här ordningen:

| # | id | Rum | Idé |
|---|---|---|---|
| 1 | `kapell` | Kapellet | Litet kapell med spetsbågsfönster (blyinfattat glas `w1`/`v1`/`p1`), rosettfönster, kors-fri spira (en enkel spira med en guldkula, **inga religiösa symboler**), mitt fram |
| 2 | `ortagard` | Örtagården | Inhägnad trädgård med odlingslådor, örter, ett litet vattenkar och en grind |
| 3 | `bibliotek` | Biblioteket | Hög smal byggnad med många små fönster, bokhyllor syns i fönstren, skorsten |
| 4 | `refektorium` | Matsalen | Långt lågt hus med stora bågfönster och skorsten som ryker lite |
| 5 | `skriptorium` | Skrivarstugan | Liten stuga med stort fönster mot ljuset, pergament på tork på en lina |
| 6 | `bageri` | Bageriet | Rund bakugn av sten med tegelkupol, liten bod, bröd på en hylla |
| 7 | `sovsal` | Sovsalen | Tvåvåningshus med takkupor och fönsterluckor |
| 8 | `korsgang` | Korsgången | Pelargång med rundbågar som binder ihop husen, en liten brunn i mitten |
| 9 | `bikupa` | Bigården | Halmkupor (skepps) på en hylla vid en mur, blommor, några bin (1 px `y2`) |
| 10 | `porthus` | Porthuset | Valv med port av trä och järn, två små torn, vimplar `r2` |
| 11 | `observatorium` | Uggletornet | Smalt runt torn med öppen kupol där ugglorna tittar på stjärnorna, kikare |
| 12 | `klocktorn` | Klocktornet | Klostrets högsta byggnad (minst 90 px hög), bakom de andra, med en stor bronsklocka (`y3`/`y4`) i en öppen klockvåning |

**Komposition:** klocktornet högst i mitten bak, kapellet mitt fram, porthuset fram till ett av hörnen, örtagården och
bigården fram åt sidorna, resten däremellan. Ingen byggnad får skymma en annan helt. Bredderna 28–70 px, höjderna 30–110 px.

För varje rum gör du **tre lika stora bilder** som ligger exakt på varandra:

| Namn | Beskrivning |
|---|---|
| `room_<id>` | Det färdiga rummet i full färg: sten i `st2`–`st5` (eller sandsten `sa*` där det passar), tak av rött tegel `r1`–`r4` eller skiffer `sl*`, trä, mossa, blommor. **Fönstren lyser varmt** av levande ljus (`l1`–`l3`). **2 bildrutor**: ljuset fladdrar lite (någon fönsterpixel byter mellan `l2` och `l3`), `anims: {"lit": [0, 2, 3]}`. |
| `room_<id>_ruin` | Samma byggnad som **grå ruin**: rasat tak, hål i murarna, stenar på marken, inga färger (bara `st3`–`st6`, `ink`, lite `g5`/`g6`-mossa), mörka fönsterhål. Konturen ungefär som den färdiga (rummet «fylls i» nerifrån och upp). |
| `room_<id>_sketch` | **Blyertsskiss** av den färdiga byggnaden: bara linjer (1 px) i `c5` och `c6` på genomskinligt, lite skrafferingar, som en arkitekts ritning. Visas för nästa rum som ännu inte är påbörjat. |

Spelet ritar ruinen och lägger sedan den färdiga bilden ovanpå **nerifrån och upp till så många procent som rummet
är klart** (rad för rad), med en byggnadsställning vid gränsen. När rummet är klart visas bara den färdiga bilden.

Positionerna skriver du i manifestets `rooms`, **i ritordning** (bakifrån och fram):
`"rooms": {"order": ["klocktorn", …], "area": [240, 150], "pos": {"kapell": [x, y], …}}` där x, y = byggnadens
övre vänstra hörn i klosterytan. Gör också **en sammansatt översikt** i `_preview/abbey_done.png`,
`_preview/abbey_ruin.png` och `_preview/abbey_half.png` (halva rummen klara, resten ruiner, ett halvbyggt) ovanpå
`hill` och `bg_sky`, och titta på dem: klostret ska se ut som en helhet och vara vackert färdigt.

### A3. Byggnadsställningen

| Namn | Storlek | Beskrivning |
|---|---|---|
| `scaffold` | 16 × 12 | En bit byggnadsställning av trä (två stolpar, en planka, rep) som spelet lägger i rad längs byggets överkant. Går att lägga sida vid sida (vågrätt sömlös). |
| `hoist` | 12 × 28 | Ett trähjul/blockhjul med rep och en korg med sten, hänger vid byggets kant. 2 bildrutor (korgen gungar), `anims: {"sway": [0, 2, 2]}`. |

### A4. Ramen och hyllan – `assets/board/`

Spelplanen är **8 × 8 rutor à 16 px = 128 × 128**, i en ram. Ramens utseende hör ihop med vald stensort (5 sorter).

| Namn | Storlek | Beskrivning |
|---|---|---|
| `frame_granit` | 40 × 40, `slice: 12` | 9-slice-ram (spelet drar ut den till 128 + 2 × 12 = 152 px): kraftig träram i ek (`e2`–`e5`) med **järnbeslag** i hörnen (`i1`–`i4`, nitar), inåtfasad innerkant så att rutorna ser försänkta ut. Innerkanten (12 px in) möter rutorna exakt. |
| `frame_sandsten` | samma | Ljusare ek med mässingsbeslag (`y3`/`y4`). |
| `frame_marmor` | samma | Valnöt (`e4`–`e6`) med förgyllda beslag (`y1`–`y4`), lite finare. |
| `frame_skiffer` | samma | Svärtad ek (`e5`/`e6`/`ink`) med silverbeslag (`i1`/`i2`). |
| `frame_mossgranit` | samma | Gammal mossig ek, mossa (`g3`–`g5`) i hörnen, järnbeslag med lite rost (`e3`). |
| `cell` | 16 × 16, 5 bildrutor | Tom ruta (bädd av murbruk/grus där stenen ska ligga): ljus kant uppe till vänster i fogen, mörkare försänkt botten. En bildruta per stensort i samma ordning som ovan (granit, sandsten, marmor, skiffer, mossgranit) så att bädden matchar ramen. Rutorna ska bilda ett tydligt men lugnt rutnät när 8 × 8 ligger bredvid varandra. |
| `shelf` | 32 × 24, `slice: 8` | Hyllan under ramen där de tre blocken ligger: en planka av trä med två järnkonsoler, 9-slice. |
| `slot_glow` | 16 × 16, halvgenomskinlig | Mjukt guldsken (`y2`, alfa ~90) som spelet lägger på rutor där ett block kan släppas, och på rader som blir hela. |

---

## B. Ugglorna, stenarna och effekterna – `tools/pix/b/`, `assets/manifest-b.json`, bilder i `assets/sprites/`

### B1. Stenblocken (det viktigaste i spelet: ses hela tiden)

Ett block består av rutor; varje ruta är en sten. **Varje stensort har 4 nyanser** (bildrutor 0–3) så att olika block
går att skilja åt. Nyanserna ska skilja sig i **ljushet och värme** (inte bara kulör) så att de går att skilja åt även
för färgblinda: 0 = ljus kall, 1 = mellan, 2 = varm, 3 = mörk.

| Namn | Storlek | Beskrivning |
|---|---|---|
| `stone_granit` | 16 × 16, 4 bildrutor | Huggen gråblå sten (`st1`–`st6`): fasad kant (ljus överkant och vänsterkant, mörk under- och högerkant), **synliga mejselmärken** (2–3 korta diagonala streck), lite **mossa** i ett nedre hörn (`g3`/`g4`, 2–4 px). Konturen `inkstone`. Läsbar som en kloss i en rad med andra. |
| `stone_sandsten` | samma | Varm sandsten (`sa1`–`sa5`), lite porös (enstaka prickar). |
| `stone_marmor` | samma | Vit marmor (`m1`–`m5`) med fina ådror i `mv`. |
| `stone_skiffer` | samma | Mörk skiffer (`sl1`–`sl5`) med vågräta skikt. |
| `stone_mossgranit` | samma | Granit med **mycket** mossa uppe och i kanterna (`g1`–`g5`). |
| `stone_<sort>_s` | 8 × 8, 4 bildrutor | Samma fem i liten storlek för hyllan (förenklade: fas, ett mejselmärke, mossprick). |
| `stone_gold` / `stone_gold_s` | 16 × 16 / 8 × 8, 2 bildrutor | **Guldådrad sten** för Dagens pussel (målstenarna): granit med tydliga guldådror (`y1`–`y4`) och ett blänk som flyttar sig i bildruta 2. Måste synas direkt bland vanliga stenar. |

### B2. Effekter

| Namn | Storlek | Beskrivning |
|---|---|---|
| `fx_dust` | 16 × 16, 6 bildrutor | En sten som smulas sönder: spricker (1), faller isär i bitar (2–3), blir småsten och damm (4–5), damm som skingras (6, halvgenomskinligt). Ett spel på `fps: 14`. |
| `fx_spark` | 9 × 9, 4 bildrutor | Gyllene gnista/stjärna som blinkar (`y1`–`y3`, `white`). |
| `fx_mortar` | 8 × 8, 2 bildrutor | En klick murbruk (`c3`/`c4`/`c5`) som flyger upp till mätaren. |
| `fx_feather` | 8 × 8, 4 bildrutor | En fjäder (`o2`/`o3`) som singlar. |
| `fx_glow` | 24 × 24, halvgenomskinlig | Runt varmt ljussken (`l2`/`l3`, alfa fallande utåt i 3–4 steg) bakom ett tänt fönster eller en belöning. |
| `fx_bell` | 16 × 16, 4 bildrutor | Liten bronsklocka som svänger (vid kombo). |

### B3. Ugglorna

Ugglorna är varma, runda och sympatiska, med stora ögon som läses tydligt i liten storlek. Fötterna står på samma
rad i alla bildrutor.

| Namn | Ruta | Animationer (`[start, antal, fps]`) | Beskrivning |
|---|---|---|---|
| `owl_hoo` | 32 × 40 | `idle` 4 @4 (andas, blinkar i ruta 3), `talk` 4 @8 (näbben öppnas, huvudet nickar), `cheer` 6 @8 (vingarna upp, hoppar), `think` 4 @4 (vingspets mot hakan, ögonen uppåt), `hoot` 4 @8 (huvudet bakåt, näbben vid ruta 2–3) | **Abbot Hoo**: gammal kattugglelik stenhuggaruggla, brun (`o2`–`o6`) med ljust grått skägg av bröstfjädrar (`m3`/`m4`), korta örontofsar, **runda guldglasögon** (`y3` båge, `c1`-blänk), **läderförkläde** (`e3`/`e4`) med en mejsel i fickan. Vänd snett mot höger (mot ramen). |
| `owl_larling` | 24 × 28 | `idle` 4 @4, `cheer` 4 @8 | Lärlingen (spelarens figur, start): ung, rundare, ljusbrun (`o1`–`o4`), dunig, en liten tygmössa i `g4`. |
| `owl_sno` | 24 × 28 | samma | Snöuggla (serien 3 dagar): vit (`m1`–`m3`) med svarta prickar (`st6`), gula ögon. |
| `owl_katt` | 24 × 28 | samma | Tornuggla (7 dagar): hjärtformat vitt ansikte, gyllenbrun rygg (`y3`/`o3`). |
| `owl_horn` | 24 × 28 | samma | Hornuggla (14 dagar): långa örontofsar, orange ögon, randig bröstfjäderdräkt. |
| `owl_sparv` | 24 × 28 | samma | Sparvuggla (30 dagar): liten, satt, brun med vita prickar, mindre i rutan (fötterna på samma rad). |
| `owl_mastare` | 24 × 28 | samma | Mästarmuraren (köpet Mästarmurarens kista): uggla i djupblå mantel (`n2`/`n1`) med guldkant och en liten guldhammare. |
| `owl_fly` | 20 × 16 | `fly` 6 @10 | En liten brun uggla som flyger (vingslag), för filmen när ett rum blir klart (ugglorna flyttar in). |

Gör också **ugglor i sidled för filmen** genom att spelet spegelvänder `owl_fly`; du behöver inte göra en egen.

---

## C. Gränssnittet, typsnitten och ikonerna – `tools/pix/c/`, `assets/manifest-c.json`, bilder i `assets/ui/`

### C1. Paneler och knappar (stentavlor, pergament, trä och guld)

| Namn | Storlek | Beskrivning |
|---|---|---|
| `panel_stone` | 32 × 32, `slice: 10` | **Stentavla**: huggen gråblå sten (`st2`–`st5`) med fasad kant, mejselstruktur i kanten och lite mossa i ett hörn. Mitten lugn (texten står där, mörk text `ink` ska läsas bra, alltså ljus mitt `st1`/`st2`). Huvudpanelen för alla rutor. |
| `panel_parch` | 32 × 32, `slice: 10`, `tile: true` | Pergament (`c1`–`c4`) med lätt rullade kanter, för listor och texter. Mönstret lagt sömlöst. |
| `panel_wood` | 32 × 24, `slice: 8` | Rubrikskylt av trä med två järnnitar (titeln ritas i ljus text på den). |
| `panel_dark` | 24 × 24, `slice: 8` | Mörk halvgenomskinlig tavla (`ink`, alfa ~220) för korta meddelanden längst ned. |
| `bubble` / `bubble_tail` | 24 × 24 `slice: 8` / 8 × 6 | Pratbubbla för Abbot Hoo: pergament med mjuk kontur; svansen pekar nedåt vänster. |
| `btn_stone`, `btn_gold`, `btn_moss`, `btn_parch`, `btn_slate` (+ `_down`) | 24 × 22, `slice: 8` | Knappar som huggna block: 4 px «tjocklek» nedtill (mörkare sida), `_down` = intryckt (tjockleken 2 px, ytan 2 px längre ned). `btn_gold` = förgylld (huvudknappen Spela/Köp, `y1`–`y5`), `btn_moss` = grön (`g2`–`g6`), `btn_stone` = grå sten, `btn_parch` = pergament, `btn_slate` = mörk skiffer (ljus text). |
| `btn_round`, `btn_round_down` | 24 × 24 | Rund knapp av sten med guldkant för ikoner (paus, inställningar, stäng). |
| `slot`, `slot_sel` | 20 × 20, `slice: 6` | Fack (för stenhyllan och hjälpmedlen): försänkt trä, `slot_sel` med guldkant. |
| `dot` | 7 × 7 | **Röd sigillack-prick** (`r2`/`r3`, blänk) för det som väntar. |
| `badge` | 12 × 9, `slice: 3` | Liten sigill-etikett för siffror. |
| `bar_bg`, `bar_fill`, `bar_fill_gold` | 16 × 10, `slice: 4` | Murbruksmätaren: tråg av trä (bg) med murbruk (`c3`/`c4`/`c2`-blänk) som fyllning; guldvarianten när rummet nästan är klart. |
| `card`, `card_today`, `card_taken` | 28 × 36, `slice: 8` | Dagens gåva-kort (sju i rad): stentavla, idag med guldram och glöd, taget = mörkare med bock. |
| `card_big` | 36 × 44, `slice: 10` | Dag 7-kortet, större och förgyllt. |
| `ribbon` | 40 × 14, `slice: 7` | Röd vimpel/banderoll (`r1`–`r4`) för «Nytt rekord» och liknande. |
| `tab`, `tab_sel` | 24 × 16, `slice: 6` | Flikar (i butiken och klostret). |
| `initial` | 22 × 22 | **Gyllene initialram**: kvadrat i `ink` med förgylld ram och små rankor, där spelet ritar rubrikens första bokstav i guld (medeltida initial). |

### C2. Ikoner – 16 × 16 (de flesta) med kontur

`chisel` (mejsel = rensa-ruta-kort), `swap` (två stenar med pilar = byt block), `mortar` (murbrukshink med slev),
`star`, `star_empty`, `lock`, `gear`, `close`, `back`, `play`, `pause`, `calendar`, `streak` (ljuslåga, serien),
`gift`, `friends` (två ugglehuvuden), `share`, `shop` (stånd med markis), `book`, `check`, `cross`, `music`, `sound`,
`bell`, `globe`, `restore`, `heart`, `clock`, `trophy`, `crown`, `snow` (frysskydd: snöflinga i is), `mail`, `plus`,
`home`, `info`, `more` (tre spelkort/fler spel), `abbey` (klostersiluett), `owl` (ugglehuvud), `scroll` (uppdrag),
`key`, `arrow_l`, `arrow_r`, `chest` (kista), `tools` (hammare och mejsel i kors), `x2` (dubbelt: «×2» som symbol
fungerar inte utan text – gör en hink med två pilar uppåt), `coin`, `shelf4` (fyra fack = fjärde blockfacket),
`trowel` (slev), `candle`.

### C3. Typsnitt (tre, alla med svenska och vanliga västeuropeiska tecken)

Bildremsa (en rad) med alla tecken; manifestet anger varje teckens x och bredd. Alla tecken ritas i **vitt**
(`#ffffff`) på genomskinligt: spelet färgar dem själv. Tecken: alla ASCII 32–126, `ÅÄÖåäöÉéÈèÊêËëÜüÖöÁáÀàÍíÓóÚúÑñÇçØøÆæß` och `•…–—«»’“”€£×★`.

| Namn | Versalhöjd | Stil |
|---|---|---|
| `font_small` | 5 px | Enkel, mycket läsbar (siffror och små etiketter). |
| `font_med` | 7 px | Brödtext: läsbar i första hand, med lätt **huggen/medeltida** känsla (lite kilformade serifer på versalerna). |
| `font_big` | 11 px | Rubriker: **huggen stenstil** med tydliga kilserifer, versaler och gemener. Ska se fin ut i guld (`y2`) med mörk skugga. |

Fältet i manifestet: `"fonts": {"font_med": {"file": "ui/font_med.png", "h": 12, "base": 9, "cap": 7, "lh": 10,
"space": 3, "glyphs": {"A": [x, bredd], …}}}` där `h` = bildens höjd, `base` = baslinjens rad (räknat uppifrån),
`cap` = versalhöjd, `lh` = radavstånd, `space` = mellanslagets bredd. Gemener med nedstaplar (g, j, p, q, y) går under
baslinjen; å, ä, ö, É går över versalhöjden (bilden måste ha plats).

### C4. Logotyp och appikon

| Namn | Storlek | Beskrivning |
|---|---|---|
| `logo` | ca 190 × 70 | «Owlstone» i stora huggna stenbokstäver (granit med mossa och mejselmärken, guldkant) och «Blocks» mindre under i guld, med Abbot Hoos huvud (glasögon) som tittar fram bakom ett av O:na eller sitter ovanpå. Läsbar på kvällshimlen. |
| `appicon` | `assets/ui/appicon.png`, **1024 × 1024, RGB utan alfa** | Rita i 64 × 64 och förstora ×16 (NEAREST). Abbot Hoos ansikte med de runda guldglasögonen, stort och tydligt, ovanför eller bakom ett huggen stenblock med mossa; mörk plommonbakgrund (`ink`/`k6`) med varmt ljussken. Inga bokstäver. Ska synas tydligt i 60 × 60 px på en hemskärm. Gör också `assets/_preview/appicon_small.png` (60 px och 120 px) och titta. |

---

## Manifestets format (alla tre)

```json
{
 "sprites": {
  "stone_granit": {"file": "sprites/stone_granit.png", "w": 16, "h": 16, "frames": 4},
  "owl_hoo": {"file": "sprites/owl_hoo.png", "w": 32, "h": 40, "frames": 22,
              "anims": {"idle": [0, 4, 4], "talk": [4, 4, 8], "cheer": [8, 6, 8], "think": [14, 4, 4], "hoot": [18, 4, 8]}},
  "panel_stone": {"file": "ui/panel_stone.png", "w": 32, "h": 32, "slice": 10},
  "panel_parch": {"file": "ui/panel_parch.png", "w": 32, "h": 32, "slice": 10, "tile": true}
 },
 "fonts": {},
 "rooms": {}
}
```

`file` är relativt `assets/`. `w`, `h` = en bildrutas storlek. `frames` saknas = 1. `fps` får anges som standard
för remsor utan `anims`.
