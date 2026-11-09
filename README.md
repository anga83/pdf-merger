# PDF Atelier

PDF Atelier ist eine lokale Web-Anwendung zum Zusammenführen und Sortieren von PDF-Dateien. Optional erstellt sie ein klickbares Inhaltsverzeichnis und Kapitelmarken. PDF-Seiten werden beim Zusammenfügen nicht als Bild neu gerendert.

## Lokal starten

Voraussetzung: Python 3.10 oder neuer.

```bash
/opt/homebrew/bin/python3.14 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python app.py
```

Öffne anschließend <http://localhost:8765>. Das Upload-Limit beträgt standardmäßig 300 MB und lässt sich über `MAX_UPLOAD_MB` anpassen.

## Docker Compose

Image bauen und Stack starten:

```bash
./build-image.sh
docker compose up -d
```

Alternativ baut Compose das Image selbst: `docker compose up --build -d`. Die Anwendung ist standardmäßig unter <http://localhost:8765> erreichbar. Den Host-Port kannst du mit `PDF_ATELIER_PORT=8080 docker compose up -d` ändern. `MAX_UPLOAD_MB` setzt das Upload-Limit.

## Funktionen

- Mehrfachauswahl und Drag-and-drop; Vorschaubild der ersten Seite
- Manuelles Sortieren sowie alphabetische Sortierung und Sortierung nach Dateidatum
- Änderbare Kapitelbezeichnungen, Kapitelnummerierung und PDF-Lesezeichen
- Optionales klickbares Inhaltsverzeichnis mit Überschrift, Fußzeile, Schrift, Punktführern und farbigen Trennlinien
- Automatische Format-Erkennung; bei gemischten Formaten wird DIN A4 empfohlen. Originalformate, A4 und Letter sind auswählbar.
- Uploads werden nur vorübergehend verarbeitet und nicht dauerhaft gespeichert.

Die PDF-Erzeugung nutzt Flask, pypdf und ReportLab; PyMuPDF rendert die Vorschaubilder.
