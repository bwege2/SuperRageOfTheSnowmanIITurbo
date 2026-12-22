# Rage of the Snowman – Grobkonzept

Beitrag zum Winter GenJam 2026, Thema **„snowball“**. 3D-Prügler mit Roguelite-Elementen im Browser.
Abgabe: 24.12.2026, voraussichtlich 16:00 Uhr deutscher Zeit (mit dem Countdown der Jam-Seite abgleichen).

## Idee in einem Satz

Du bist ein wütender Schneemann aus drei Schneebällen, schraubst dir Kettensäge, Räder und Laseraugen an
und prügelst dich die Arena hoch, bis du schmilzt.

## Themenbezug: Schnee ist dein Leben

- Der Körper besteht fest aus Schneebällen. Treffer schlagen sichtbar Schnee ab, der Schneemann schrumpft.
- Wer durch Schnee rollt, wächst wieder.
- Groß: mehr Wucht, aber langsam. Klein: flink, aber zerbrechlich.
- Jeder kann immer einen Schneeball werfen. Das kostet etwas eigene Masse.

## Spielablauf

1. **Werkstatt:** Schneemann aus gekauften Teilen zusammenbauen.
2. **Arena:** Kämpfe mit steigender Schwierigkeit, jeder fünfte ist ein Boss.
3. **Niederlage:** Der Lauf ist vorbei. Geld gibt es nach Fortschritt und Stil.
4. **Laden:** *Knecht Ruprechts Tools for Destruction*. Gekaufte Teile bleiben für immer.
5. Nächster Lauf.

## Baukasten

| Platz | Teile zum Start | Später, wenn Zeit ist |
|---|---|---|
| Linker / rechter Arm | Astarm, Baseballschläger, Schwert, Kettensäge | Boxhandschuh, Zuckerstangen-Hammer |
| Kopf | Karottennase, Laseraugen | Topfhelm, Karotten-Gatling |
| Unterbau | Schneekugel, Räder, Schneeketten | Sprungfeder |
| Rücken | leer, Raketenrucksack | Lichterketten-Tesla-Spule |

Jedes Teil ist ein Datensatz (Preis, Schaden, Tempo, Gewicht, Reichweite, Spezialangriff) plus ein 3D-Modell
aus Code. Neue Teile brauchen so keinen Umbau am Kampfsystem.

## Kampf

- Feste Kamera schräg von oben, beide Kämpfer immer im Bild.
- Bewegen, linker Arm, rechter Arm, Spezial (Kopf/Rücken), Ausweichrolle.
- Tastatur und Gamepad.
- Wucht durch kurzes Einfrieren bei Treffern, Kamerawackeln, Schneespritzer und abfallende Teile.

## Multiplayer

itch.io liefert nur Dateien aus und stellt keine Spielserver.

1. **Lokal 1 gegen 1** an einem Rechner: fest eingeplant.
2. **Online 1 gegen 1 per Raumcode** (WebRTC, direkt von Browser zu Browser): nur, wenn der Rest Spaß macht.
   Die Verbindung wird über einen fremden Dienst vermittelt und klappt nicht in jedem Netz.

Damit Stufe 2 möglich bleibt, bekommt der Kampf seine Eingaben immer als Daten, egal ob von Tastatur, KI oder Netz.

## Technik

- Three.js, TypeScript, Vite. Modelle, Effekte und Geräusche entstehen im Code.
- Spielstand im `localStorage`, mit Rückfall, falls der Browser ihn im itch.io-Fenster sperrt.
- Build mit relativen Pfaden, `index.html` oben im ZIP.

## Reihenfolge

| Schritt | Fertig, wenn … |
|---|---|
| 1. Ein Kampf | Schlagen, Treffer und Schrumpfen fühlen sich gut an |
| 2. Baukasten | alle Startteile sind ansteckbar und spielen sich verschieden |
| 3. Arena, Geld, Laden | ein kompletter Lauf mit Einkauf funktioniert |
| 4. Testupload | das Spiel läuft auf itch.io und ist beim Jam eingereicht |
| 5. Lokaler Multiplayer | zwei Leute können an einem Rechner kämpfen |
| 6. Online, Feinschliff | nur noch, was bis zur Abgabe sicher fertig wird |

Wird die Zeit knapp, fällt zuerst der Online-Modus weg, dann die Teile der Spalte „Später“.

## Arbeiten mit pylon

Regeln: kein Hintergrunddienst, kein globaler pylon-Skill, keine Änderung an Claude Code.

Pro Schritt:

1. Prompt an Claude, warten bis die Antwort fertig ist, Ergebnis ausprobieren.
2. In einem zweiten Terminal `tools/step.sh` starten, **vor dem nächsten Prompt**. Das Skript bereinigt die
   Sitzungen, zeigt, was für den Upload ansteht, und hält den Stand mit `pylon record` als Commit fest.

Während Claude arbeitet, zeichnet `pylon record` nichts auf. Eine ausgelassene Runde holt es nicht nach.

Nach jedem fertigen Baustein: `pylon push`. Erst das lädt Code und KI-Gespräche hoch.

Pylon liest über die Einstellung `projects_dir` nur die bereinigte Kopie (offline geprüft mit pylon 0.4.9).
Den Dienst (`pylon -detach`) nicht starten.
