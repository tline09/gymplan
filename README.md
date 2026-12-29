# Trainingspläne 2027 – Timo & Mia

Zwei Trainings-Apps für den **Halbmarathon Lausanne am Sonntag, 24. Oktober 2027**. Beide laufen im Browser, funktionieren offline und lassen sich auf dem iPhone wie eine App installieren.

| App | Für | Adresse |
|---|---|---|
| **Trainingsplan 2027** | Timo: Muskelaufbau im Gym, Kickboxen, Halbmarathon | https://tline09.github.io/gymplan/ |
| **Mias Weg nach Lausanne** | Mia: Laufplan vom Einstieg bis zum Halbmarathon | https://tline09.github.io/gymplan/mia/ |

Die beiden Apps sind unabhängig: Jede speichert ihre Daten nur auf dem eigenen Gerät, es gibt kein Konto und keinen Server.

---

## Trainingsplan 2027 (Timo)

**Wochenplan:** Mo Kickboxen (Sparring) · Di Gym A · Mi Kickboxen (Technik) · Do Laufen · Fr Gym B · Sa Kickboxen (optional) · So langer Lauf. Die Tage lassen sich im Tab «Verlauf» unter «Einstellungen» ändern.

**Tabs**
- **Heute:** Was heute dran ist, mit einem Start-Knopf. An Kickbox-Tagen trägst du das Training mit einem Tipp ein, an Lauftagen steht der Lauf des Monats.
- **Infos:** Aufwärmen, Grundregeln, 7-Wochen-Zyklus, Runden-Finisher, Ernährung, Begriffe und Abkürzungen.
- **Jahr:** Countdown, Phasen (Grundlage, Aufbau, Halbmarathon-Block, Tapering) und die Läufe pro Monat.
- **Verlauf:** Zyklus, Kickbox-Log, Fortschrittskurve pro Übung, alle Trainings, Einstellungen, Daten kopieren (für Excel).

**Fokus-Modus fürs Gym** (Knopf «Los geht's» auf «Heute»)
- Zuerst eine kurze Aufwärm-Liste, dann eine Übung pro Bildschirm.
- Gewicht und Wiederholungen sind vom letzten Mal vorausgefüllt. Ist eine Steigerung dran, steht das neue Gewicht schon drin. Anpassen mit + / − oder Antippen der Zahl.
- «Satz geschafft» startet die Pause automatisch: Der Bildschirm wird dunkel, ein Ring läuft ab, am Ende piepst und vibriert es.
- «Gerät besetzt?»: «Später machen» (Übung kommt am Schluss) oder die Alternative.
- «So geht's» zeigt die Technik-Punkte. Am Schluss: «Geschafft!» und wie es sich angefühlt hat.

**Trainingslogik**
- Zwei Ganzkörper-Einheiten (A und B) mit je 7 Übungen, meist 8–12 Wiederholungen.
- Doppelte Progression: erst die Wiederholungen bis zum oberen Ende steigern, dann mehr Gewicht.
- 7-Wochen-Zyklus: Woche 1–2 Einstieg, 3–6 Aufbau, 7 Deload (halbe Sätze).
- Ab dem Halbmarathon-Block (28.6.2027): Beinübungen mit 1 Satz weniger und gleichem Gewicht.
- Warnungen am Tag vor dem Sparring und vor dem langen Lauf.

## Mias Weg nach Lausanne (Mia)

**Idee:** 3 Läufe pro Woche, **ohne feste Tage**. Die App zeigt immer den nächsten offenen Lauf. Reicht die Zeit nur für 2 Läufe, sind der lange Lauf ★ und ein lockerer am wichtigsten.

**Tabs**
- **Heute:** Woche und Phase, Tage bis Lausanne, die 3 Läufe der Woche als Kacheln und der nächste Lauf mit «Lauf starten» oder «Schon gelaufen, nur abhaken».
- **Plan:** Alle 42 Wochen nach Phasen, mit Häkchen und Fortschritt.
- **Tipps:** Tempo, Familie und Job, Schmerzen, Ausrüstung, Renntag, Einstellungen (Sprachansage, Ton).

**Geführter Lauf:** Grosse Anzeige LAUFEN, GEHEN oder ZÜGIG mit Countdown. Bei jedem Wechsel gibt es eine Sprachansage, einen Ton und eine Vibration, das Handy kann also in der Tasche bleiben. Am Ende wird der Lauf automatisch abgehakt.

**Dehnen & Yoga:** 12 Übungen in etwa 8 Minuten, mit Ansage. Die App schlägt sie nach jedem Lauf vor.

**Der Plan (42 Wochen ab Mo 4.1.2027)**

| Phase | Zeitraum | Inhalt |
|---|---|---|
| Grundlage | 4.1.–28.3. | Von 6 × (3 min laufen, 1 min gehen) zu 40 min am Stück |
| Aufbau | 29.3.–27.6. | Langer Lauf von 5 auf 11 km, erste zügige Abschnitte |
| Halbmarathon-Block | 28.6.–3.10. | Lange Läufe bis 18 km (längster Lauf am 26.9.) |
| Tapering | 4.10.–24.10. | Weniger laufen, frisch an den Start |

Jede 4. Woche ist leichter. Die langen Sonntagsläufe sind ähnlich lang wie bei Timo, so könnt ihr sie zusammen laufen.

---

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen (Timo: `…/gymplan/`, Mia: `…/gymplan/mia/`).
2. Teilen-Symbol → **Zum Home-Bildschirm** → Hinzufügen.
3. Einmal mit Internet öffnen. Danach geht die App auch ohne Empfang.

Als installierte App bleibt der Bildschirm im Fokus-Modus und beim geführten Lauf an. Der Ton ist nur hörbar, wenn der Stumm-Schalter aus ist.

## Daten und Sicherung

- Die Einträge liegen im Browser-Speicher des Geräts. Wer die App löscht oder in Safari die Website-Daten löscht, verliert sie.
- Timo: Im Tab «Verlauf» mit «Verlauf kopieren» ab und zu eine Sicherung ablegen.
- Das Repository ist öffentlich, enthält aber nur die Pläne, keine persönlichen Trainingsdaten.

## Updates

- Geänderte Dateien hochladen. Mit Internet laden beide Apps automatisch die neuste Version.
- Erscheint eine neue Version nicht: App ganz schliessen und neu öffnen, wenn nötig zweimal.
- Bei grösseren Änderungen in der jeweiligen `sw.js` die Zeile `const CACHE = …` hochzählen (Timo: `gymplan-v3`, Mia: `mia-v1`).

## Dateien

```
/                       Trainingsplan 2027 (Timo)
├── index.html          Seite und Gestaltung
├── app.js              Logik: Heute, Fokus-Modus, Sätze, Timer, Verlauf, Tipps
├── art.js              Grafiken, Übungstexte und Jahresplan
├── sw.js               Offline-Betrieb
├── manifest.webmanifest, icons/   App-Name und Icons
├── anton.woff2, anton-OFL.txt     Schrift Anton und Lizenz
└── mia/                Mias Weg nach Lausanne (Mia)
    ├── index.html      Seite, Gestaltung, Tipps
    ├── app.js          Logik: Heute, geführter Lauf, Dehnen, Plan
    ├── plan.js         Die 42 Wochen mit allen Läufen
    ├── sw.js           Offline-Betrieb
    ├── manifest.webmanifest, icons/   App-Name und Icons
    └── bricolage-800.woff2, bricolage-OFL.txt   Schrift Bricolage Grotesque und Lizenz
```

GitHub Pages: **Settings → Pages**, Branch `main`, Ordner `/ (root)`.

## Hinweis

Die Pläne ersetzen keine Beratung durch Trainer, Ärztin oder Physiotherapie. Bei Schmerzen, die nach ein paar Tagen nicht weggehen, ärztlich abklären lassen. Training auf eigenes Risiko.

Schriften: Anton und Bricolage Grotesque, beide unter der SIL Open Font License 1.1.
