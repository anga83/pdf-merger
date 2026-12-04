# PDF Merger

PDF Merger ist eine lokale Web-Anwendung zum Zusammenführen und Sortieren von PDF-Dateien. Optional erstellt sie ein klickbares Inhaltsverzeichnis und Kapitelmarken. PDF-Seiten werden beim Zusammenfügen nicht als Bild neu gerendert. Die Oberfläche unterstützt Deutsch und Englisch.

## Lokal starten

Voraussetzung: Python 3.10 oder neuer.

```bash
/opt/homebrew/bin/python3.14 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
env -u PYTHONHOME -u PYTHONPATH ./.venv/bin/python app.py
```

Öffne anschließend <http://localhost:8765>. Die Systemsprache bestimmt die Standardsprache (`de` für Deutsch, alle anderen Sprachen für Englisch); die Auswahl kann im Kopfbereich geändert werden. Das Upload-Limit beträgt standardmäßig 300 MB und lässt sich über `MAX_UPLOAD_MB` anpassen.

Bei einer bereits vorhandenen virtuellen Umgebung installiere neue Laufzeitabhängigkeiten erneut mit `./.venv/bin/python -m pip install -r requirements.txt` (bei einer Umgebung namens `test-venv` entsprechend `./test-venv/bin/python`). Starte die Anwendung immer mit dem Interpreter aus derselben Umgebung. Das Entfernen von `PYTHONHOME` und `PYTHONPATH` beim Start verhindert, dass fremde Python-Pfade die Präfix-Erkennung der venv verfälschen.

## Docker Compose

Image bauen und Stack starten:

```bash
./build-image.sh
docker compose up -d
```

Das Build-Skript erstellt `pdf-merger:latest` und `pdf-merger:v1.0.1`. Alternativ baut Compose das Image selbst: `docker compose up --build -d`. Die Anwendung ist standardmäßig unter <http://localhost:8765> erreichbar. Den Host-Port kannst du mit `MERGER_PORT=8080 docker compose up -d` ändern. `MAX_UPLOAD_MB` setzt das Upload-Limit.

## Funktionen

- Mehrfachauswahl und Drag-and-drop; Vorschaubild der ersten Seite
- Manuelles Sortieren sowie alphabetische Sortierung und Sortierung nach Dateidatum
- Änderbare Kapitelbezeichnungen, Kapitelnummerierung und PDF-Lesezeichen
- Optionales klickbares Inhaltsverzeichnis mit Live-Vorschau, Überschrift, Fußzeile, Schrift, Punkte als Füllzeichen und farbigen Trennlinien
- Live-Vorschau des Inhaltsverzeichnisses und vergrößerte Seitenvorschau
- PDFs mit leerem User-Passwort werden automatisch geöffnet. Open-Password-Dateien lassen sich direkt in der Dateiliste entsperren; nicht entsperrte oder fehlerhafte Dateien werden beim Zusammenführen ausgelassen und gemeldet.
- Automatische Format-Erkennung; bei gemischten Formaten wird DIN A4 empfohlen. Originalformate, A4 und Letter sind auswählbar.
- Uploads werden nur vorübergehend verarbeitet und nicht dauerhaft gespeichert.

Die PDF-Erzeugung nutzt Flask, pypdf und ReportLab; `cryptography` stellt pypdf die AES-Entschlüsselung bereit. PyMuPDF rendert die Vorschauen.
