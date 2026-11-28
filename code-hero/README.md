# Code-Hero

Lernspiel im Stil von CodeCombat: Der Held wird mit JavaScript-Befehlen (`hero.right()` …) zum Diamanten gesteuert.
Zwei Welten: **Code-Hero** (Level 1–10) und **Super-Hero** (Level 11–20, für ältere Schüler).
Reine statische App (HTML, CSS, JS), kein Build-Schritt. Design im inpeek-Stil (Logo, Farben, Schrift Manrope).

## Lokal starten / editieren (VS Code)

`index.html` im Browser öffnen oder in VS Code die Erweiterung «Live Server» verwenden.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenstruktur (Hero-Wahl, Hauptmenü, Level, Urkunde, Pop-up) |
| `css/style.css` | Design (inpeek-Farben als Variablen ganz oben) |
| `fonts/Manrope-VF.woff2` | Schrift Manrope (Lizenz: `fonts/OFL-Manrope.txt`) |
| `assets/logos/` | inpeek-Logos (SVG aus dem Styleguide) |
| `js/levels.js` | **Level-Karten** – hier neue Level eintragen |
| `js/game.js` | Spiellogik, Animation, Zeichnen, Hero-Wahl, Menü, Passwort |
| `js/hero.js` | Zeichnet den Helden (Farbe von Kleidung und Haaren frei wählbar) |
| `js/cert.js` | Urkunde zeichnen und als PDF speichern (ohne Bibliothek) |
| `js/assets.js` | Logo für die Urkunde als eingebettetes Bild (damit PDF auch per Doppelklick-Start geht) |
| `js/egg.js` | Test-Hilfe: Lösungen aller 20 Level (Easter-Egg, siehe unten) |
| `js/storage.js` | Spielstand (aktuell `localStorage`, pro Browser) |
| `js/lib/` | Mitgelieferte Bibliotheken: CodeMirror (Editor) und acorn (Code-Prüfung), beide MIT-Lizenz |

## Neues Level

In `js/levels.js` ein Level mit `map` eintragen (`#` Wand, `.` Weg, `H` Held, `D` Diamant, `S` Spitzen, `F` Feuer)
und `commands`, `allowSteps`, `snippets`, `intro`, `hint` ergänzen. Neue Befehle in `CMD_INFO` (`game.js`) und im Worker-Code ergänzen.

## Held, Passwort, Urkunde

- **Hero-Wahl:** Beim ersten Start (und nach «Fortschritt zurücksetzen») wählt der Spieler Namen, Kleidung und Haarfarbe.
  Im Hauptmenü zeigt eine Karte den Helden, mit «Hero ändern» kann er jederzeit angepasst werden.
  Die Farbpaletten stehen in `js/hero.js` (`SHIRTS`, `HAIRS`).
- **Alle Level freischalten:** Im Hauptmenü unten, nach Eingabe des Passworts (`Zukunftstag@inpeek`, steht in `game.js` als `CODEWORD`, Gross-/Kleinschreibung egal).
  «Freischalten» schaltet nur die Level frei. «Freischalten inkl. Auszeichnungen» hakt zusätzlich alle Level ab und vergibt alle Auszeichnungen (Urkunde dann aktiv).
  (Das Passwort steht im Quelltext und ist damit kein echter Schutz.)
- **Urkunde:** Der Button im Hauptmenü ist immer sichtbar, aber inaktiv, bis mindestens 5 Level wirklich geschafft sind
  (`CERT_MIN` in `game.js`). Dann wird er aktiv (und nach dem 5. Level auch im Pop-up angeboten). Auf der Urkunde steht «X von 10 Levels». Die Urkunde (A4 quer) kann als PDF heruntergeladen werden. Texte, Farben und den Text «Zukunftstag» (mit dem Jahr darunter)
  oben rechts stehen in `js/cert.js` (`CONFIG`).

## Deployment auf Azure (über GitHub)

1. Repo auf GitHub anlegen und diesen Ordner pushen (Branch `main`).
2. Im Azure-Portal: **Static Web App** erstellen (Plan *Free*), Deployment source **Other**.
   Danach unter *Overview → Manage deployment token* das Token kopieren und im GitHub-Repo als Secret
   `AZURE_STATIC_WEB_APPS_API_TOKEN` anlegen (Settings → Secrets and variables → Actions).
3. Datei `.github/workflows/azure-static-web-apps.yml` im Repo anlegen (einmalig, gehört nicht zum Spiel-Ordner):

```yaml
name: Azure Static Web Apps CI/CD
on:
  push:
    branches: [main]
  pull_request:
    types: [opened, synchronize, reopened, closed]
    branches: [main]
jobs:
  build_and_deploy_job:
    if: github.event_name == 'push' || (github.event_name == 'pull_request' && github.event.action != 'closed')
    runs-on: ubuntu-latest
    name: Build and Deploy Job
    steps:
      - uses: actions/checkout@v4
      - name: Build And Deploy
        uses: Azure/static-web-apps-deploy@v1
        with:
          azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
          repo_token: ${{ secrets.GITHUB_TOKEN }}
          action: "upload"
          app_location: "/"
          api_location: ""
          output_location: ""
          skip_app_build: true
  close_pull_request_job:
    if: github.event_name == 'pull_request' && github.event.action == 'closed'
    runs-on: ubuntu-latest
    name: Close Pull Request Job
    steps:
      - uses: Azure/static-web-apps-deploy@v1
        with:
          azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
          action: "close"
```

4. Jeder Push auf `main` deployt automatisch.

## Spielstand

Der Spielstand (Level, Code, Auszeichnungen, Held, gewählte Welt) wird pro Browser im `localStorage` gespeichert (Schlüssel `codehero.progress.v1`).
Mehrere gleichzeitige User sind kein Problem, jeder hat seinen eigenen Stand. Geräte- und Browserwechsel behalten den Stand nicht.
`js/storage.js` ist bewusst async aufgebaut, damit später ein Login mit Server-Speicher ergänzt werden kann.

## Level-Überblick

| Level | Inhalt | Auszeichnung |
|---|---|---|
| 1 | Einzelschritte | – |
| 2 | längerer Weg | – |
| 3 | Feuer, Weg um Hindernisse | – |
| 4 | Mehrfachschritte `hero.right(3)` | Mehrfachschritte benutzt |
| 5 | `for`-Schleife | for-Schleife benutzt |
| 6 | freie Route, 3 Diamanten, Sackgassen | Mehrfachschritte benutzt |
| 7 | eine Variable | Variable benutzt |
| 8 | zwei Variablen | zwei Variablen benutzt |
| 9 | `for`-Schleife und Variable | for + Variable benutzt |
| 10 | eigene Funktion `stufe()` in einer for-Schleife aufrufen | Funktion benutzt |

Auszeichnungen sind freiwillig: Das Level gilt auch ohne sie als geschafft. Sie werden im Spielstand gespeichert
und im Hauptmenü auf der Kachel angezeigt (grau = noch nicht erreicht). Neue Auszeichnungen: `award` in `js/levels.js`,
neue Prüfregeln in `awardEarned()` (`game.js`).

## Code-Prüfung

Beim Klick auf «Ausführen» wird der Code zuerst geprüft (`analyze()` in `game.js`). Zeilen mit Fehlern werden gelb markiert,
und es wird nichts ausgeführt. Der Held steht danach immer wieder auf der Startposition.

## Ideen für später

Kampf (`hero.fight('right')`) gegen Gespenster/Krieger: neue Feldart in `levels.js`, neuer Befehl in `simulate()` und `CMD_INFO`.

## Handy und Tablet

Das Layout passt sich an (nur CSS in `css/style.css`, Abschnitt «Handy und Tablet», plus `resize()` in `game.js`):
Tablet hochkant und quer zeigen Spielfeld und Editor in zwei Bereichen, das Handy hochkant stapelt alles untereinander (Seite scrollt),
das Handy quer nutzt zwei Spalten. Auf Touch-Geräten sind die Schaltflächen grösser, die Schrift im Editor ist 16 px (kein Zoom auf iPhone).

## Super-Hero (Level 11–20)

Sind alle 10 Code-Hero-Level geschafft, erscheint im Hauptmenü der Button «Werde Super-Hero». Er wechselt in die grüne Welt mit den Leveln 11–20
(«← Zurück zu Code-Hero» wechselt zurück). Der Held bleibt derselbe. Alles (Fortschritt, Auszeichnungen, «Alle Level freischalten», Urkunde ab 5 geschafften Leveln) gilt pro Welt.
Level 11–13 sind sofort spielbar, 14–20 werden frei, sobald 11–13 geschafft sind.

Neue Karten-Zeichen: `B` Holzkiste, `G` Gespenst, `K` Schlüssel, `T` Tür. Neue Befehle: `hero.fight(richtung, anzahl)`, `hero.take()`, `hero.look(richtung)`, `hero.go(richtung, anzahl)`.

| Level | Inhalt | Auszeichnung |
|---|---|---|
| 11 | Schwertschlag `hero.fight()` (Kiste 1 Hieb, Gespenst 3 Hiebe) | – |
| 12 | Schlüssel und Tür `hero.take()` | – |
| 13 | Sensor `hero.look()` mit `for` und zwei `if` (Schau voraus) | – |
| 14 | `if` / `else if` | if / else |
| 15 | `for` + `if` + `hero.look()` (Vorausschauen, ohne while) | Vorausschauen |
| 16 | Zähler (`n = n + 1`) | Zähler |
| 17 | Spirale mit Zähler in einer `for`-Schleife | Spirale |
| 18 | Funktion mit Parametern | Parameter |
| 19 | `while` (hier neu erklärt) und `if` (Feuerhalle) | while + if |
| 20 | Abschlussprüfung (Funktion mit Parametern, Schleife und if) | Super-Programm |

Ab Level 14 gibt es neben dem Auftrag einen Spickzettel-Button 📖 (Text in `CHEAT_HTML` in `game.js`).
Fehlende Klammern werden in der Zeile markiert, in der die Klammer geöffnet wurde (`scanBrackets()` in `game.js`).

Neue Auszeichnungs-Prüfungen stehen in `awardEarned()` (`game.js`); die Level in `js/levels.js` (`world: 'super'`).

## Easter-Egg (Testhilfe)

Im Level 5× schnell auf das inpeek-Logo oben klicken/tippen : Die Lösung des Levels wird in den Editor eingefügt
(nicht ausgeführt). Die Lösungen stehen in `js/egg.js`. Zum Entfernen die Zeile `<script src="js/egg.js">` in `index.html` löschen.
Auf dem Handy hochkant ist das Logo ausgeblendet, dort funktioniert das Egg nicht.
