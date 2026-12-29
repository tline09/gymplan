# Mias Weg nach Lausanne

Laufplan für Mia zum Halbmarathon Lausanne am 24. Oktober 2027. Ziel: gut ankommen.

- **Heute:** zeigt den nächsten Lauf der Woche, mit einem Knopf «Lauf starten». Feste Tage gibt es nicht: 3 Läufe pro Woche, wann es passt.
- **Geführter Lauf:** Die App sagt an, wann du läufst, gehst oder zügig läufst (Sprache, Ton, Vibration). Das Handy kann in der Tasche bleiben.
- **Dehnen & Yoga:** 8 Minuten mit Ansage, nach dem Lauf oder an freien Tagen.
- **Plan:** 42 Wochen von Laufen-Gehen bis 18 km, jede 4. Woche leichter.
- **Tipps:** Tempo, Familie und Job, Schmerzen, Ausrüstung, Renntag.

Die Daten bleiben auf dem Gerät (kein Konto, kein Server).

## Online stellen

**Settings → Pages**: Source «Deploy from a branch», Branch `main`, Ordner `/ (root)`, **Save**. Nach 1–2 Minuten läuft die App unter `https://tline09.github.io/miasvorbereitungen/`.

## Auf dem iPhone installieren

Adresse in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**. Einmal mit Internet öffnen, danach geht sie auch offline. Als installierte App bleibt der Bildschirm während eines Laufs an.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seite, Gestaltung, Tipps |
| `app.js` | Logik: Heute, geführter Lauf, Dehnen, Plan |
| `plan.js` | Die 42 Wochen mit allen Läufen |
| `sw.js` | Offline-Betrieb (mit Internet immer die neuste Version) |
| `manifest.webmanifest`, `icons/` | App-Name und Icons |
| `bricolage-800.woff2`, `bricolage-OFL.txt` | Schrift Bricolage Grotesque und ihre Lizenz (SIL Open Font License) |

Der Plan ersetzt keine ärztliche Beratung.
