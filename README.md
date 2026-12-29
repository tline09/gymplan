# Trainingsplan 2027 – Web-App für GitHub Pages

Muskelaufbau neben dem Kickboxen, mit Jahresplan zum Halbmarathon Lausanne 2027. Läuft offline und lässt sich auf dem iPhone wie eine App installieren.

- **Heute:** Die App zeigt beim Öffnen, was heute dran ist, mit einem grossen Start-Knopf.
- **Fokus-Modus fürs Gym:** eine Übung pro Bildschirm, Gewicht und Wiederholungen vom letzten Mal vorausgefüllt (mit + / −), ein Knopf «Satz geschafft», die Pause startet von selbst und piepst am Ende. «Gerät besetzt?» bietet «Später machen» oder die Alternative an. Das Handy kann dabei auf der Bank liegen, der Bildschirm bleibt an.
- **Jahr:** Phasen und Läufe pro Monat bis zum Halbmarathon.
- **Verlauf:** Trainings, Kickbox-Log, Fortschrittskurve, Einstellungen und Datensicherung.

## Online stellen (ca. 10 Minuten)

1. Auf github.com oben rechts **+ → New repository**.
   - Name zum Beispiel `gymplan`
   - **Public** wählen (GitHub Pages ist im Gratis-Konto nur für öffentliche Repositories verfügbar)
   - **Create repository**
2. Im neuen Repository auf **uploading an existing file** klicken.
3. Den **Inhalt** dieses Ordners hineinziehen (alle Dateien und den Ordner `icons`, nicht den äusseren Ordner selbst), dann **Commit changes**.
4. **Settings → Pages**: Bei *Source* «Deploy from a branch», Branch `main`, Ordner `/ (root)`, **Save**.
5. Nach 1–2 Minuten ist die App erreichbar unter
   `https://DEIN-GITHUB-NAME.github.io/gymplan/`

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen (nicht in Chrome).
2. Teilen-Symbol → **Zum Home-Bildschirm** → Hinzufügen.
3. Die App einmal mit Internet öffnen. Danach funktioniert sie auch ohne Empfang.

## Gut zu wissen

- **Speicherung:** Deine Trainings bleiben nur auf diesem Gerät (im Browser-Speicher der App). Kein Konto, kein Server, kein Abgleich zwischen Geräten.
- **Sichern:** Im Tab «Verlauf» → «Verlauf kopieren» ab und zu als Sicherung ablegen. Wer die App löscht oder die Website-Daten in Safari löscht, verliert die Einträge.
- **Öffentlich:** Das Repository und die Seite sind öffentlich, aber sie enthalten nur den Plan, keine persönlichen Daten.
- **Updates:** Geänderte Dateien einfach erneut hochladen. Die App lädt die neue Version im Hintergrund und zeigt sie beim nächsten Start. Bei grösseren Änderungen in `sw.js` die Zeile `const CACHE = 'gymplan-v3';` hochzählen (`v4`, `v5` …). Mit Internet lädt die App immer die neuste Version, ohne Internet die gespeicherte.
- **Ton:** Auf dem iPhone ertönt der Timer nur, wenn der Stumm-Schalter aus ist.
- **Hinweis:** Der Plan ersetzt keine Beratung durch Trainer oder Arzt. Training auf eigenes Risiko.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seite und Gestaltung |
| `app.js` | Logik: Heute, Fokus-Modus, Sätze, Timer, Verlauf, Tipps |
| `art.js` | Grafiken, Übungstexte und Jahresplan |
| `sw.js` | Offline-Betrieb |
| `manifest.webmanifest`, `icons/` | App-Name und Icons für den Home-Bildschirm |
| `anton.woff2`, `anton-OFL.txt` | Schrift Anton und ihre Lizenz (SIL Open Font License) |
