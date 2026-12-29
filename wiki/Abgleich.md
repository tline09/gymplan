# Sichern, Zurücksetzen und Abgleich

[← Wiki](Home.md)

## Sicherungsdatei (beide Apps)
- **Timo:** Tab «Verlauf» → «Daten sichern». **Mia:** Tab «Tipps» → «Daten sichern».
- **Sicherung herunterladen** speichert eine `.json`-Datei (Dateien-App, Downloads oder per Teilen-Menü, z. B. als Mail an dich).
- **Sicherung laden** holt sie auf einem neuen Gerät oder in einem anderen Browser zurück. Bei Timo werden die Einträge zusammengeführt, bei Mia ersetzt die Sicherung die Einträge auf dem Gerät (mit Rückfrage).

## Vertippt? Zurücksetzen
- **Timo:** «Verlauf» → «Vertippt?» → **Heute zurücksetzen** oder **Diese Woche zurücksetzen** (Sätze, Gefühl, Notiz, Kickboxen).
- **Mia:** «Plan» → «Zurücksetzen» → **Heute** oder **Diese Woche** (Läufe und Dehnen). Einzelne Läufe gehen auf «Heute» mit «Doch nicht erledigt».
- Beide fragen vorher nach. Mit Abgleich wirkt das Zurücksetzen auch auf den anderen Geräten.

## Abgleich über GitHub (Test)
Die Daten liegen als Datei in einem **privaten** Repo. Jede Person gibt einmal pro Gerät ihren **eigenen Schlüssel** ein. Der Schlüssel bleibt auf dem Gerät und steht nie im Code (öffentliche Schlüssel würde GitHub sofort sperren).

**Einmalig einrichten (Timo)**
1. github.com → **+ → New repository** → Name `gymplan-daten`, **Private**, «Add a README file» anhaken → Create.
2. Profilbild → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:
   - Name: z. B. `gymplan-timo`, Ablauf: z. B. 1 Jahr
   - **Repository access:** *Only select repositories* → `gymplan-daten`
   - **Permissions → Repository permissions → Contents:** *Read and write*
   - Generate → den Schlüssel (`github_pat_…`) kopieren.
3. Für Mia einen **zweiten** Schlüssel gleich anlegen (z. B. `gymplan-mia`), damit man ihn einzeln sperren kann.

**In der App**
- **Timo** (GitHub-Version): «Verlauf» → «Abgleich über GitHub» → Repo `tline09/gymplan-daten`, Datei `timo.json`, Schlüssel einfügen → **Verbinden**.
- **Mia:** «Tipps» → «Abgleich zwischen Geräten» → Repo `tline09/gymplan-daten`, Datei `mia.json`, Schlüssel → **Verbinden**.
- Danach gleicht die App beim Öffnen und einige Sekunden nach jeder Änderung ab. «Jetzt abgleichen» geht auch von Hand.
- **Punkt neben dem Titel:** rot = nicht verbunden oder Fehler, gelb = gleicht gerade ab, grün = alles abgeglichen. Antippen führt zu den Abgleich-Einstellungen.

**Gut zu wissen**
- Jede Änderung wird ein Commit im Daten-Repo. Das ist so gewollt und dient gleich als Verlauf.
- Mias Schlüssel kann auch Timos Datei lesen (gleiches Repo). Für Trainingsdaten unkritisch.
- Schlüssel verloren oder Gerät weg: auf GitHub unter *Fine-grained tokens* den Schlüssel löschen und einen neuen anlegen.
- In Timos Version in Claude gibt es diesen Abgleich nicht, dort gleicht Claude selbst ab.
