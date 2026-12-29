# Technik: Aufbau, Updates und Daten

[← Wiki](Home.md)

## Aufbau
Zwei statische Web-Apps (HTML, CSS, JavaScript, ohne Build-Schritt), veröffentlicht mit **GitHub Pages** (Branch `main`, Ordner `/`).

```
/            Trainingsplan 2027 (Timo)
  index.html, app.js, art.js, sw.js, manifest.webmanifest, icons/, anton.woff2
/mia/        Mias Weg nach Lausanne
  index.html, app.js, plan.js, yoga-art.js, sw.js, manifest.webmanifest, icons/, bricolage-800.woff2
/wiki/       dieses Wiki
```

| Datei | Inhalt |
|---|---|
| `app.js` | Logik der App (Ansichten, Timer, Speicherung) |
| `art.js` | Timo: Grafiken, Übungen, Jahresplan |
| `plan.js` | Mia: alle 42 Wochen mit Lauf-Abschnitten |
| `yoga-art.js` | Mia: Zeichnungen der Dehnübungen |
| `sw.js` | Offline-Betrieb (Service Worker) |

## Offline und Updates
- Der Service Worker lädt mit Internet immer zuerst die neuste Version und speichert sie. Ohne Internet nutzt er die gespeicherte.
- Nach einem Update die App einmal ganz schliessen und neu öffnen.
- Bei grösseren Änderungen in `sw.js` die Zeile `const CACHE = …` hochzählen (aktuell Timo `gymplan-v4`, Mia `mia-v3`).

## Daten
| App | Speicher | Schlüssel |
|---|---|---|
| Timo | localStorage | `gymplan-kb-v2` (Trainings, Kickboxen, Zyklus, Einstellungen), `gymplan-intro` |
| Mia | localStorage | `mia-v1` (erledigte Läufe, Dehnen, Einstellungen inkl. «Mein Plan», Einführung gesehen) |

Kein Konto, kein Server, keine Analyse. Die Daten verlassen das Gerät nicht.

## Schriften und Lizenzen
Anton und Bricolage Grotesque, beide unter der SIL Open Font License 1.1 (Lizenztexte im Repo).
