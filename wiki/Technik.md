# Technik: Aufbau, Updates und Daten

[← Wiki](Home.md)

## Aufbau
Zwei statische Web-Apps (HTML, CSS, JavaScript, ohne Build-Schritt), veröffentlicht mit **GitHub Pages** (Branch `main`, Ordner `/`).

```
/            Trainingsplan 2027 (Timo)
  index.html, app.js, art.js, sw.js, manifest.webmanifest, icons/, anton.woff2
/mia/        Mias Weg nach Lausanne
  index.html, app.js, plan.js, yoga-art.js, sw.js, manifest.webmanifest, icons/, fraunces-600.woff2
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
- Bei grösseren Änderungen in `sw.js` die Zeile `const CACHE = …` hochzählen (aktuell Timo `gymplan-v10`, Mia `mia-v11`).

## Daten
| App | Speicher | Schlüssel |
|---|---|---|
| Timo | localStorage | `gymplan-kb-v2` (Trainings, Kickboxen, Zyklus, Einstellungen), `gymplan-intro`, `gymplan-gh` (Abgleich, nur auf dem Gerät) |
| Mia | localStorage | `mia-v1` (erledigte Läufe, Dehnen, Einstellungen inkl. «Mein Plan», Einführung gesehen), `mia-gh` (Abgleich, nur auf dem Gerät) |

Kein Konto, kein Server, keine Analyse. Die Daten verlassen das Gerät nur mit dem freiwilligen [Abgleich über GitHub](Abgleich.md) (privates Repo `gymplan-daten`, eigene Schlüssel).

## Schriften und Lizenzen
Anton (Timo) und Fraunces (Mia), beide unter der SIL Open Font License 1.1 (Lizenztexte im Repo).
