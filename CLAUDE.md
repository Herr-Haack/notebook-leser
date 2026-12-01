# Notebook-Leser

Web-App zum **Lesen von SMART-Notebook-Dateien (.notebook)** im Browser – vor allem auf iPad und Handy, wo es kein SMART-Notebook-Programm gibt. Nutzer: John David Haack (Lehrer, Mathe/Geschichte, Gauß-Gymnasium Schwedt). Sprache der Oberfläche: **Deutsch**.

Stand: 1. Dezember 2026 – funktionsfähiger Prototyp in **einer einzigen Datei `index.html`** (HTML + CSS + JS, keine Bibliotheken, kein Build-Schritt).

## Stand Veröffentlichung

- Repository: `Herr-Haack/notebook-leser` (öffentlich), Zweig `main`. GitHub Pages aus `main` / Wurzel: https://herr-haack.github.io/notebook-leser/
- PWA: `manifest.webmanifest`, `icons/` (per System.Drawing erzeugt), `sw.js` (App-Dateien network-first mit `cache: 'no-cache'`, Google Fonts cache-first). Bei Änderungen an der Dateiliste `VERSION` in `sw.js` erhöhen.
- Git/gh per winget installiert, gh angemeldet als Herr-Haack; Commits mit der noreply-Adresse.

## Ziele für Claude Code

1. Projekt in ein eigenes GitHub-Repository übernehmen (Vorschlag: `Herr-Haack/notebook-leser`).
2. Über **GitHub Pages** dauerhaft online stellen.
3. Als **PWA** installierbar machen (Web-App-Manifest, Icon, Service Worker für Offline-Nutzung), damit es auf dem iPad als App-Symbol auf dem Home-Bildschirm liegt.
4. Danach schrittweise weiterentwickeln (siehe „Offene Punkte“).

## Funktionen (alle umgesetzt und getestet)

- **Öffnen**: Dateiauswahl oder Drag & Drop. Die Datei wird nur lokal im Browser verarbeitet, nichts wird hochgeladen.
- **Anzeige**: Texte, Stiftspuren (polyline), Formen, Linien, Ellipsen, Tabellen, Bilder, Bildmasken (Zuschnitt), Text-Links (z. B. LearningApps). Lange Seiten (canvas_bounds-Höhe > 600) werden in Breite eingepasst und gescrollt.
- **Seitenübersicht** (Miniaturen) links, mit **Seitengruppen** als Überschriften; auf dem Handy als ausklappbare Leiste (☰).
- **Blättern**: Pfeil-Knöpfe, Pfeiltasten/Bild auf/ab/Pos1/Ende, Wischen auf Touch-Geräten.
- **Abdeckungen**: Zellenabdeckung in Tabellen und Bildschirmabdeckung erscheinen grau/farbig und lassen sich durch Antippen öffnen/schließen. Knopf „Abdeckungen“ blendet alle aus.
- **Fade-Out-Animation**: Objekte mit `animationType="Fade Out"` verschwinden beim Antippen (z. B. grüne Kisten über Lösungen).
- **Aufdecken (◎)**: löst alle Fade-Outs der Seite aus und öffnet alle Abdeckungen; danach „Zurücksetzen“.
- **Objekte verschieben**: Knopf mit Schloss, **standardmäßig aus**. Wenn an: Objekte der obersten Ebene per Ziehen verschiebbar (Gruppen als Ganzes), gesperrte Objekte nicht. Antippen löst weiterhin Fade-Out/Abdeckungen aus. Wischen zum Blättern ist dann deaktiviert. Positionen werden beim Seitenwechsel zurückgesetzt.
- **PDF-Export (⤓)**: Dialog mit
  - Variante: „Wie gespeichert“ / „Alles aufgedeckt“ / „Vorher und nachher“ (Standard). Bei „Vorher und nachher“ kommen **nur Seiten mit Abdeckungen oder Fade-Out-Objekten doppelt** ins PDF, alle anderen einfach.
  - Seiten: „Alle Seiten“ oder „Seitenbereich“ mit Eingabezeile (`1-3, 5, 7-9`, gemischt, auch „bis“ und Gedankenstrich) und antippbaren Miniaturen (Mehrfachauswahl). Eingabe und Miniaturen sind synchron; ungültige Angaben werden rot gemeldet.
  - Dateiname z. B. `Datei (S. 2-4) (vorher-nachher).pdf`.
  - Technik: Jede Seite wird als SVG mit eingebetteten Bildern (data:-URLs) auf ein Canvas (2000 px breit) gezeichnet, als JPEG (Qualität 0,9) in ein **selbst geschriebenes PDF** gelegt (DCTDecode, eine Seite pro Bild, Breite 842 pt, Höhe proportional). Text im PDF ist also nicht markierbar.
- **Startseite (⌂)**: setzt den Reader zurück.
- **Zuletzt geöffnet**: die letzten 8 Dateien werden in **IndexedDB** (`notebook-leser`, Store `recent`, Schlüssel `name|size`) samt Dateiinhalt gespeichert, inkl. zuletzt angesehener Seite. Öffnen per Tipp, Entfernen mit ✕. Nur pro Gerät/Browser.
- **Vollbild** (nur wo der Browser es unterstützt, auf dem Handy ausgeblendet).
- Responsive: unter 1180 px kein Titel, unter 1000 px nur Symbole in der Kopfleiste, unter 760 px Handy-Layout.

## Was im .notebook-Format steckt (selbst ermittelt)

- Die Datei ist ein **ZIP-Archiv** (Notebook 25, `smartnotebook:filesource="notebook_win=25.1…"`). Die App entpackt es selbst (Central Directory lesen, `DecompressionStream('deflate-raw')`), ohne Bibliothek.
- `imsmanifest.xml` (IMS Content Package):
  - `<resource identifier="pages">` listet die Seiten **in Reihenfolge** (`pageNN.svg`).
  - `<organization id="pagegroups">` → `<item>` mit `<title>` = Gruppenname, `identifierref` zeigt auf eine `<resource>` mit den Seiten dieser Gruppe.
- **Jede Seite ist eine SVG-Datei**, aber:
  - Wurzel-`<svg>` hat **kein `xmlns`** → vor dem Parsen `xmlns="http://www.w3.org/2000/svg"` (und ggf. `xmlns:xlink`) einfügen.
  - Seitengröße steht in `canvas_bounds="0,0,800,1250"` (nicht in width/height) → daraus `viewBox`.
  - `<title>` = Seitenname (in der Übersicht angezeigt, dann entfernt).
  - Objekte liegen in `<g class="foreground">`. Text: `<text>` mit `transform="translate(…)"` und verschachtelten `<tspan>` mit x/y/textLength.
  - Textfelder mit Hintergrund: `<g class="textshape">` mit `<path>` + `<text>`.
  - Gruppen: `<g class="group" xbk_transform=…>`.
  - **Tabellen**: `<g class="table">` mit `<st_tableset stroke=… st_cellfill=…>` und Zellen als **verschachtelte `<svg class="cell" x y width height st_cellshow="0|1">`** mit `<st_cellset st_cellfill="#…">`. Der Zellentext nutzt Seitenkoordinaten → Zellen-`svg` muss in `<g>` + `<rect>` umgebaut werden, sonst doppelter Versatz. `st_cellshow="0"` = **Zellenabdeckung aktiv**.
  - **Bildschirmabdeckung**: Attribute an der Wurzel: `shadetype` (≠ 0 = aktiv), `shadeleft/top/right/bottom`, `shadecolor`. Interpretiert als abgedecktes Rechteck.
  - **Bilder**: `<image xlink:href="images/…png">`; Bilddateien liegen im Ordner `images/`.
  - **Maske/Zuschnitt**: `<mask>` als **Kind** des `<image>` mit `<rect>` (Zuschnittbereich, eigene rotate-Transformation) → wird in `<clipPath>` umgewandelt. IDs werden pro Kopie eindeutig vergeben (Miniatur und Hauptansicht teilen sonst IDs).
  - **Widgets** (HTML5, z. B. Timer, Formeleditor): `<g class="html" xlink:href="html/…">` mit einem `<image>` als Standbild → nur das Standbild wird angezeigt.
  - **Animation**: Attribute am Objekt, z. B. `animationType="Fade Out" animationSpeed="1" animationOccurs="0" animationRepeats="0"`. Bisher nur „Fade Out“ umgesetzt.
  - **Sperre**: `locked="798"` gesehen (einziges Beispiel). Aktuell gilt: jedes `locked` ≠ "0" am Objekt oder einem Kind = nicht verschiebbar.
  - **Links**: `shortcut="https://…"` an `<text>` → in `<a>` eingepackt.
  - `visible="0"` → ausgeblendet. `fade-enable`/`fade-time` (Stift-Ausblenden) wird ignoriert.
- Sicherheit: `script`, `foreignObject`, `iframe`, `object`, `embed`, `animate`, `set` und alle `on…`-Attribute werden entfernt.
- Ältere `.xbk`-Dateien (vor Notebook 9.5) werden nicht unterstützt → Fehlermeldung.

## Anpassungen beim Umzug aus Claude-Artifact nach GitHub Pages

- Der PDF-Download nutzt im Artifact `window.claude.use('downloads')`. Ohne diese Schnittstelle greift bereits der Fallback über einen `<a download>`-Link – auf GitHub Pages funktioniert das direkt. Den `claude.use`-Teil kann man entfernen.
- Schrift: Google Font „Atkinson Hyperlegible“ (fonts.googleapis.com). Für Offline-Nutzung lokal einbinden.
- Farben/Gestaltung: „Schultafel“ – Tafelgrün `#1d3a32`, Kreideweiß `#eef3ee`, Kreidegelb `#f4d35e` als Akzent; Notebook-Seiten als weiße Blätter.

## Offene Punkte / Ideen

- Sperr-Werte genauer verstehen („Verschieben erlauben“, „Verschieben und Drehen erlauben“) – Testdatei vom Nutzer anfordern.
- Weitere Animationen (Fade In, Hineinfliegen, Drehen …) und `animationOccurs` (beim Klicken vs. beim Öffnen der Seite) – Testdatei mit beschrifteten Objekten anfordern.
- Weitere Notebook-Funktionen prüfen: Unendlicher Kloner, Radiergummi-Aufdecken, Klick-Aktionen (Objekt verstecken/zeigen), eingebettete Töne/Videos.
- PDF optional mit A4-Seitenaufteilung für den Druck; ggf. Vektor-PDF mit markierbarem Text.
- iPad: „Öffnen mit …“ aus der Dateien-App (PWA-File-Handling wird auf iOS nicht unterstützt; eventuell Share-Target prüfen).
- Testdateien des Nutzers: `2.1b_Zuordnungen_und_Funktionen.notebook`, `2.2c_Proportionale_Funktionen.notebook`, `2.6b_Modellierungsaufgaben.notebook` (nicht im Repo, auf Nachfrage vom Nutzer).

## Testen

Die bisherigen Tests liefen headless mit Playwright (Chromium): Datei per `set_input_files('#file', …)` laden, jede Seite per Miniatur anklicken und Screenshot von `#sheet` machen; PDF über `expect_download` prüfen (Seitenzahl mit `pypdf`).
