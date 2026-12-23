# Super Rage of the Snowman II Turbo – Konzept

Nachfolger von *Rage of the Snowman* (Winter GenJam 2026). Gleicher Code, gleiche Regeln für den Humor
(`docs/DESIGN.md`, Abschnitt 2), Teil 1 steht in `docs/KONZEPT_TEIL1.md`.

> **Der Titel ist der Witz, das Spiel ist es nicht.** „Same game, new hats“ steht auf der Packung, drin ist ein
> richtiger Nachfolger.

## Idee in einem Satz

Es ist März. Der Winter ist gerettet – bis eben. Der Schneemann hat 30 Tage, um es bis zum letzten Gletscher zu
schaffen, und alle, die er in Teil 1 verprügelt hat, sind jetzt spielbar.

## Was aus Teil 1 schon da ist

Schnee ist Leben (Masse, Schneehaufen, Klauen durch Dash), Frost-Leiste (Parry, Perfect Parry, Powder Rush,
Snow Impact, Melt Reversal, Meltdown), Rage (Snowball Effect, Finisher), Baukasten mit 10 Waffen, Köpfen, Unterteilen
und Rucksäcken, Ruprechts Laden, Kohle, Geschenke pro Lauf, Rollback-Online über PeerJS, Combo-Schule, Training,
deterministische Simulation. Das alles bleibt und wird ausgebaut, nicht ersetzt.

## Die fünf Säulen

1. **Kader und Charakterauswahl** – die Bosse und Gegner aus Teil 1 werden spielbar
2. **Tauwetter** – die Bühne taut während des Kampfes, Schnee wird knapp
3. **Die Reise nach Norden** – Roguelite als Reise, die eigenen Abgase machen das Ende heißer
4. **Mehr Prügelspiel-Parodie** – Steuerungen, Ränge, Vorgarten-Tour, Wetterbericht als Kommentar
5. **Online 2.0** – Replays, Zuschauen, Touch-Steuerung

---

## 1. Kader

### Der Auswahl-Gag

Der Auswahlbildschirm zeigt 18 Plätze. 17 davon sind der Schneemann mit anderen Hüten, darüber steht
„18 Kämpfer!“. Nach zwei Sekunden bekommt der Bildschirm einen Sprung, zerspringt, und dahinter liegt die echte
Auswahl. Beim zweiten Besuch kommt der Gag nicht mehr (nur noch mit gedrückter Taste).

### Start-Kader (8)

Nur der Schneemann hat den Baukasten. Alle anderen haben feste Movesets, dafür jeweils ein eigenes System.
Tasten wie in Teil 1: `LA RA BA SP(+Richtung) TH IM PA RG`.

| Figur | Typ | Eigenes System | Specials | Rage Stufe 3 | Schwäche |
|---|---|---|---|---|---|
| **Schneemann** | Allrounder | der Baukasten | je nach Teilen | je nach Waffe | kann alles ein bisschen |
| **Bernd**, Beamter | Grappler | **Mittagspause**: einmal pro Runde stoppt die Uhr 3 s, beide frieren ein, Bernd bekommt 5 % zurück | → *Antrag* (Kommandowurf, Stempel), ↓ *Wiedervorlage* (fängt einen Schlag ab, der Schaden kommt 3 s später zurück), ← *Formular* (langsamer Papierflieger) | *Antrag abgelehnt* | springt wie ein Aktenschrank |
| **Karen Coldfront** | Zonerin | **Der Manager** als Helfer: kommt auf Befehl ins Bild, blockt oder schubst, lange Abklingzeit | ← *Ein-Stern-Bewertung* (Projektil in drei Höhen), → *Ich will Ihren Chef sprechen* (Helfer), ↓ *Gutschein* (stiehlt Frost) | *Bewertungslawine* | nah dran hilflos, Kreischen hat lange Erholung |
| **HODL Harry** | Glücksspiel | **Kurs-Chart** im HUD: schwankt jede Sekunde (aus dem Sim-Zufall, also gleich auf beiden Rechnern), Schaden ×0,6 bis ×1,6 | ↓ *HODL* (Haltung: Super-Rüstung, kann nicht laufen), → *Pump* (Dash-Schlag, Kurs steigt), ← *Airdrop* (Münze von oben) | *Rug Pull*: zieht dem Gegner einen echten Teppich weg, danach crasht sein eigener Kurs | der Kurs kann unten hängen bleiben |
| **frostine_official** | Fallenstellerin | **Follower**: Konter, Combos und Perfect Parrys bringen Follower und Schaden, Treffer kosten Follower | ↓ *Ringlicht* (Falle, blendet kurz), → *Selfie-Stick* (langer Stoß), ← *Story* (filmt sich 2 s, danach stärker) | *Collab*: ein Schwarm Fan-Schneemänner | ohne Follower schwach |
| **Gluey Klaus**, Aktivist | Festung | **Kleben**: festgeklebt kein Rückstoß, nicht werfbar, große Reichweite, aber keine Bewegung; gelöst langsam | ↓ kleben (20 Frames) / lösen (40 Frames, „Lösungsmittel“), → *Kleberpfütze* (wer reintritt, klebt 1 s), ← *Transparent* (Schild-Konter) | *Sitzblockade*: klebt den Gegner fest, fünf Kumpels setzen sich dazu | Sprungangriffe, Overheads |
| **Salty Steve** | Teleporter | **Tilt**: wer verliert, wird schneller, aber schlampiger | → *Lag-Switch* (Teleport, Bild ruckelt wirklich), ↓ *Salz streuen* (lässt Schneehaufen sofort schmelzen: der Gegner kann nicht nachtanken), ← *Rage Quit* (zieht den Stecker: Befreiung aus Combos) | *Report!*: der Gegner wird 5 s stummgeschaltet, keine Specials | Tilt |
| **Harald**, der Osterhase | Rushdown | **Saison**: im März (also im ganzen Spiel) jeden Kampf etwas stärker. Endboss der Reise | → *Karottenklau* (nimmt die Nase: keine Frost-Erholung, bis man sie zurückholt), ↓ *Eierlegen* (drei Eier, eins explodiert), ← *Goldfolie* (Rüstung) | *Ostern fällt aus*: Hohlkörper-Bombe | wenig Leben, kurze Reichweite |

### Freischaltbar

| Figur | Typ | Idee |
|---|---|---|
| **Santa**, CEO | großer Brocken | „You're fired“ als Wurf, Phase 2 als Install |
| **Glühwein-Günther** | Drunken Master | Taumeln ist Ausweichen, trinkt zum Heilen, wird dabei ungenauer |
| **Sunny** | Bühnenkontrolle | heizt die Bühne auf, alle schmelzen, er selbst am wenigsten |
| **Knecht Ruprecht** | Händler | kauft mitten im Kampf mit Kohle Items aus dem Katalog |
| **Der Kunstschnee-Mann** | der Pflicht-Klon | jedes Prügelspiel braucht den Klon der Hauptfigur: gleiche Moves, reich, aus dem Skigebiet, Feuer-Uppercut, bei dem er selbst schmilzt |
| **Matsch** (geheim, ✔ gebaut) | der böse Zwilling | grauer Streusalz-Schnee vom Straßenrand, gleiche Moves wie der Schneemann, nur dreckiger |

### Neue Gegner auf der Reise (nicht spielbar)

Après-Ski-Animateur (Mikrofon, Schlager-Projektile), Eismann (Kugel-Projektile, Waffeleisen), Heizpilz-Wirt
(Biergarten im März), Hausmeister mit Streusalz, Gletscher-Touristin (Selfie, Gletscherdecke), Schneekanonen-Betreiber,
Nachhaltigkeitsbeauftragter (Topfpflanze, Zertifikate), Lieferroboter.

### Technik dazu

Die Simulation behandelt beide Seiten gleich, Bosse und Kostüm-Gegner sind schon vollständige `FighterDef`s mit
Moves und Traits. Spielbar machen heißt: Steuerung auf ihre Slots legen, fehlende Moves ergänzen, Frame-Daten
für Menschen statt für die KI tunen, Balancing per `tools/duel.ts`.

---

## 2. Tauwetter (Schnee 2.0)

- **Die Bühne taut während der Runde:** Schnee → Pulver → Matsch → Rasen. Haufen schmelzen schneller, Matsch ist
  rutschig (längeres Nachrutschen, weiterer Rückstoß), auf Rasenflecken liegt nichts mehr zum Nachtanken.
  Klimawandel in 99 Sekunden.
- **Schneearten** als Haufen: Pulverschnee (schnell aufgenommen), Pappschnee (bessere Schneebälle), Kunstschnee
  (viel, schmilzt doppelt so schnell), gelber Schnee (nicht aufheben).
- **Kritische Masse** (neue Rage-Stufe 2): ein Schneeball rollt durch den Combo, wird mit jedem Treffer größer und
  endet als Lawine.
- **Wetter** pro Bühne: Föhn (Wind schiebt), Graupel (leichter Schaden für beide), Sonnenloch (ein Streifen der
  Bühne schmilzt schneller).

## 3. Die Reise nach Norden (Roguelite 2.0)

- Die Karte aus dem Werbefilm: Etappen von der Vorstadt bis zum letzten Gletscher. **30 Tage** sind das Budget.
- **Pro Etappe ein Verkehrsmittel:**
  - Flugzeug: 1 Tag, aber der CO₂-Zähler steigt, und die späteren Kämpfe werden wärmer
  - Zug: 3 Tage, Ereignisse wie Ausfall, Umleitung, Schienenersatzverkehr (Kampf im Bus)
  - zu Fuß: 5 Tage, mehr Kämpfe, mehr Kohle
- So wird aus „eine Runde wärmer“ in Teil 1 etwas, das der Spieler selbst verursacht.
- **Akte:** Vorstadt im März → Skigebiet ohne Schnee → (Abstecher per Flug: Skihalle in der Wüste) →
  Tiefkühl-Logistikzentrum → Gletscher → Finale am Osterfeuer gegen Harald.
- **Ereignisse:** Ruprechts fahrender Laden, Ablasshandel (CO₂-Zertifikate gegen Kohle kaufen), Eisdiele (heilt,
  aber gefährlich), Hitzewelle.
- Geschenke pro Lauf bleiben, dazu Reise-Gepäck mit Gewicht (mehr Gepäck = langsamer).

## 4. Mehr Prügelspiel-Parodie

- **Drei Steuerungen:** *Classic* (alle Tasten wie in Teil 1, „für Spieler mit Daumen“), *Modern*
  (Auto-Combo auf einer Taste, Specials mit Richtung + Taste) und *Schneemann* (eine Taste: tippen, halten, Richtung).
- **Ränge:** Matsch → Pulverschnee → Neuschnee → Firn → Gletscher → Permafrost. *Permafrost taut zum Ende jeder
  Saison ein Stück ab.*
- **Vorgarten-Tour:**
  - eigener Schneemann im Editor (drei Kugeln, Regler „Kugelgröße“)
  - offene Nachbarschaft, jeder kann herausgefordert werden
  - Meister bringen Moves bei: der alte Schneemann im Tiefkühlfach, der Hausmeister mit dem Streusalz
- **Lobby:** ein Ostermarkt. Dort steht ein Automat mit Teil 1 („Rage of the Snowman, 1991“).
- **Wetterbericht statt Kommentator:** ein Laufband, „örtlich Treffer, gegen Abend Konter“. Nur Text, keine
  synthetischen Stimmen.
- **Rivalen und Siegerzitate:** kurze Dialoge vor jedem Bosskampf, ein Zitat nach jedem Sieg (wie im Werbefilm).
- **Arcade-Enden:** für jede Figur ein Standbild mit Text.
- **Bonus-Stages:** Privatjet zerlegen (✔ gebaut), Heizpilz-Allee am Glühweinstand, die Laubbläser-Sammlung vom Nachbarn.
- **Menü:** Patch Notes („v1.01: Schneemann um 3 % geschmolzen, nicht beabsichtigt“), Season Pass („Enthält:
  Frühling. Nicht enthalten: Frühling verhindern.“), ein Schalter „Remastered“, der nichts ändert.

## 5. Online 2.0

- **Replays:** ein Kampf ist eine Liste von Eingaben, also eine kleine Datei zum Teilen
- **Zuschauen:** ein dritter Browser bekommt die Eingaben mit
- **Ränge:** ohne eigenen Server nur auf dem eigenen Rechner gespeichert, in der Lobby angezeigt. Ehrensache.
- **Touch-Steuerung** fürs Handy, auf Basis der Ein-Tasten-Steuerung

---

## Meilensteine

| | Inhalt |
|---|---|
| **M1** | Umbenennen, Titel „Super … II Turbo“, Charakterauswahl mit Hut-Gag, Versus (CPU und lokal) mit den ersten spielbaren Figuren |
| **M2** | Restlicher Start-Kader mit eigenen Systemen, Frame-Daten in `docs/MOVES.md`, Balancing per Simulation |
| **M3** | Tauwetter: Bühnen-Temperatur, Schneearten, Kritische Masse |
| **M4** | Die Reise: Karte, Verkehrsmittel, CO₂, Ereignisse |
| **M5** | Neue Bühnen: Vorstadt im März, Skigebiet, Gletscher, Osterfeuer |
| **M6** | Steuerungen (Modern, Schneemann), Touch |
| **M7** | Replays, Zuschauen, Ränge |
| **M8** | Musik (neue Suno-Runde, bwege2 wählt aus), Werbefilm, itch.io-Seite |

## Entschieden (22.12.2026)

- **Musik** kommt ganz am Ende: neue Suno-Runde, bwege2 wählt aus. Bis dahin laufen die Songs aus Teil 1.
- **Assets** (Bühnen, Körper, Requisiten) macht Claude selbst, alles steht in `docs/ASSET_AUTHORS.md`.
- **Ziel:** ein richtiger Knaller. Gearbeitet wird mindestens bis 23.12.2026, 13 Uhr.

## Fahrplan bis 23.12., 13 Uhr

Höchstens zwei Helfer arbeiten gleichzeitig, jeder an eigenen Dateien.

| Welle | Wann | Helfer 1 | Helfer 2 |
|---|---|---|---|
| 1 | Abend | M2 Kader mit eigenen Systemen ✔ | M5 Bühnen (Vorstadt im März, Skigebiet, Gletscher, Osterfeuer), Boden kann tauen ✔ |
| 2 | Nacht | M3 Tauwetter in der Simulation ✔ | M6 Steuerungen (Classic, Modern, Schneemann) und Touch ✔ |
| 3 | Nacht | M4 Die Reise nach Norden ✔ | M7 Replays, Ränge, Osterstand-Lobby, Zuschauen ✔; Skihalle und Tiefkühllager ✔ |
| 4 | Nacht | Vorspann „Was bisher geschah“ und Demo-Modus am Titelbild ✔ | Testlauf wie ein neuer Spieler mit Fehlerjagd ✔ |
| 5 | Nacht | Computer-KI nutzt Kritische Masse und die eigenen Systeme; eigene Bilder für Reise-Ereignisse und Enden ✔ | itch-Seite: Text, Titelbild, Bildschirmfotos ✔ |
| 6 | Nacht | Trophäen für Teil 2, Vogelgezwitscher und VHS-Geräusche, Bild für den Schienenersatzverkehr ✔ | Zweite Korrekturrunde: Reisekarte, Sprachwechsel im Kampf, Laptop-Tasten für Spieler 2, Farben im Spiegelduell ✔ |
| 7 | Nacht | Tipps für neue Spieler im Kampf, Lektion „Kritische Masse“ ✔; eigene Dialoge für jedes Paar aus Boss und Reisendem ✔ | Werbefilm-Trailer, auf den Takt gebaut, wartet auf die Musik ✔ |
| 8 | Nacht | Zweiter Testlauf auf dem fertig gebauten Spiel ✔, Feinschliff (Handy-Texte, Ultrabreit, Enden) ✔ | Bonus-Stage „Privatjet zerlegen“ auf der Reise und im Training ✔ |
| 9 | Nacht | Balancing des Kaders (Harald, frostine, Steve, Karen) ✔ | Geheimfigur Matsch: Herausforderer am Osterfeuer, danach freigespielt ✔ |
| 10 | Morgen | Leistungstest aller neuen Inhalte ✔ (Ruckler beim ersten Effekt, Speicher nach jedem Kampf, Flugplatz) | Korrekturlesen beider Sprachen ✔, Code-Review ✔, Trailer mit Bonus-Stage und Matsch-Andeutung ✔ |
| 11 | Morgen | Dritter Testlauf auf dem fertig gebauten Spiel ✔ (Bonus-Stage ohne Aussehen im Build, Pause-Knopf auf dem Handy, Steves Wiederholungen, Kommazahlen) | Feinschliff: Umlaut-Pünktchen in Überschriften, Abrechnung nicht mehr wegdrückbar, verlorenes „Fertig“ nach Kämpferwechsel, Sloppy gegen Sloppy ✔ |
| 12 | Vormittag | Handy: lesbare Menüs, Laden mit eigenem Aufbau ✔; Bilder für die itch-Seite ✔ | Spiegelkämpfe: Gerd, Karen, Günther, Santa und Sunny auf Seite 2 klar anders ✔; Reise-Bilder bleiben auf dem Handy im Bild ✔ |

Schon dazwischen erledigt:
- Patch Notes, Season Pass, Schalter „Remastered“
- Wetterbericht statt Kommentator, Schnee-TV im März
- README und itch-Text für Teil 2
- Musikvorschläge für Teil 2 in `docs/SUNO_PROMPTS_3.md` (noch nichts erzeugt)

Musik danach zusammen mit bwege2.
