from __future__ import annotations

import base64
import json
import math
import os
import re
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any

import pymupdf
from flask import Flask, jsonify, render_template, request, send_file
from pypdf import PdfReader, PdfWriter, Transformation
from pypdf.annotations import Link
from pypdf.errors import DependencyError
from pypdf.generic import Fit, RectangleObject
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas
from werkzeug.exceptions import RequestEntityTooLarge


app = Flask(__name__, template_folder="templates", static_folder="static")
app.config["MAX_CONTENT_LENGTH"] = int(os.environ.get("MAX_UPLOAD_MB", "300")) * 1024 * 1024

FORMATS = {
    "A4": (A4[0], A4[1]),
    "Letter": (LETTER[0], LETTER[1]),
}
FONT_MAP = {"Helvetica": "Helvetica", "Times": "Times-Roman", "Courier": "Courier"}


@dataclass
class Source:
    name: str
    title: str
    reader: PdfReader
    pages: int
    first_size: tuple[float, float]
    page_sizes: list[tuple[float, float]]
    data: bytes


class PDFInputError(Exception):
    def __init__(self, code: str, filename: str):
        super().__init__(code)
        self.code = code
        self.filename = filename


def _read_source(stream, filename: str, password: str = "") -> Source:
    name = Path(filename or "Dokument.pdf").name
    if not name.lower().endswith(".pdf"):
        raise PDFInputError("unsupported_file", name)
    data = stream.read()
    if not data.startswith(b"%PDF-"):
        raise PDFInputError("invalid_pdf", name)
    try:
        reader = PdfReader(BytesIO(data), strict=False)
        if reader.is_encrypted:
            decrypted = reader.decrypt(password or "")
            if not decrypted:
                raise PDFInputError("wrong_password" if password else "password_required", name)
        if not reader.pages:
            raise PDFInputError("empty_pdf", name)
        sizes = [(float(p.mediabox.width), float(p.mediabox.height)) for p in reader.pages]
    except PDFInputError:
        raise
    except ValueError:
        raise
    except Exception as exc:
        raise PDFInputError("unreadable_pdf", name) from exc
    title = Path(name).stem.strip() or "Dokument"
    return Source(name, title, reader, len(reader.pages), sizes[0], sizes, data)


def _format_name(size: tuple[float, float]) -> str:
    w, h = size
    for label, (fw, fh) in FORMATS.items():
        if min(abs(w - fw) + abs(h - fh), abs(w - fh) + abs(h - fw)) < 5:
            return label
    return f"{w / mm:.0f} × {h / mm:.0f} mm"


def _page_summary(sources: list[Source]) -> dict[str, Any]:
    sizes = [size for source in sources for size in source.page_sizes]
    same = bool(sizes) and all(abs(w - sizes[0][0]) < 1 and abs(h - sizes[0][1]) < 1 for w, h in sizes)
    return {
        "sameFormat": same,
        "detected": _format_name(sizes[0]) if same else "Gemischte Seitenformate",
        "recommendation": "keep" if same else "A4",
        "pages": sum(s.pages for s in sources),
    }


def _thumb(data: bytes, password: str = "") -> str:
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
        if doc.needs_pass:
            if not doc.authenticate(password or ""):
                raise PDFInputError("wrong_password" if password else "password_required", "")
        pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(0.8, 0.8), alpha=False)
        return "data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode("ascii")
    except PDFInputError:
        raise
    except Exception as exc:
        raise PDFInputError("preview_failed", "") from exc


def _optional_thumb(data: bytes, password: str = "") -> str | None:
    try:
        return _thumb(data, password)
    except PDFInputError:
        return None


def _toc_pdf(items: list[dict[str, Any]], offset: int, settings: dict[str, Any], page_size: tuple[float, float]):
    out = BytesIO()
    pdf = canvas.Canvas(out, pagesize=page_size, pageCompression=0)
    width, height = page_size
    left, right, top, bottom = 22 * mm, 22 * mm, 24 * mm, 22 * mm
    font = FONT_MAP.get(settings.get("font"), "Helvetica")
    size = 10
    title = str(settings.get("tocTitle") or "").strip()
    footer = (settings.get("tocFooter") or "").strip()
    line_color = colors.HexColor(settings.get("lineColor", "#cbd5e1"))
    show_lines = bool(settings.get("showLines", True))
    use_dots = bool(settings.get("useDots", False))
    heading_space = 20 * mm
    footer_space = 8 * mm if footer else 0
    start_y = height - top - heading_space
    row_height = 18
    rows_per_page = max(1, int((start_y - bottom - footer_space) // row_height))
    links = []
    pages = max(1, math.ceil(len(items) / rows_per_page))

    def draw_footer():
        if footer:
            pdf.setFont(font, 8)
            pdf.setFillColor(colors.HexColor("#64748b"))
            pdf.drawString(left, bottom - 4 * mm, footer[:180])

    for index, item in enumerate(items):
        page_index = index // rows_per_page
        row_index = index % rows_per_page
        if row_index == 0:
            if index:
                draw_footer()
                pdf.showPage()
            if title:
                pdf.setFont(font, 18)
                pdf.setFillColor(colors.HexColor("#172033"))
                pdf.drawString(left, height - top, title[:120])
            if pages > 1:
                pdf.setFont("Helvetica", 8)
                pdf.setFillColor(colors.HexColor("#64748b"))
                pdf.drawRightString(width - right, height - top + 1, f"{page_index + 1} / {pages}")

        row_top = start_y - row_index * row_height
        row_bottom = row_top - row_height
        page_text = str(int(item["startPage"]) + offset + 1)
        page_w = stringWidth(page_text, font, size)
        page_x = width - right - page_w
        max_title_width = max(10, page_x - left - 12)
        display = item["title"].strip() or "Unbenanntes Dokument"
        while display and stringWidth(display, font, size) > max_title_width:
            display = display[:-1]
        if display != item["title"].strip():
            display = display.rstrip(" .") + "…"
        text_w = stringWidth(display, font, size)
        pdf.setFont(font, size)
        pdf.setFillColor(colors.HexColor("#263247"))
        pdf.drawString(left, row_bottom + 5, display)
        if use_dots:
            gap_start = left + text_w + 8
            gap = page_x - gap_start - 7
            dot_w = stringWidth(".", font, size)
            if gap > dot_w:
                pdf.setFillColor(colors.HexColor("#94a3b8"))
                pdf.drawString(gap_start, row_bottom + 5, "." * max(1, int(gap / dot_w)))
        pdf.setFillColor(colors.HexColor("#172033"))
        pdf.drawRightString(width - right, row_bottom + 5, page_text)
        if show_lines:
            pdf.setStrokeColor(line_color)
            pdf.setLineWidth(0.55)
            pdf.line(left, row_bottom + 1, width - right, row_bottom + 1)
        links.append({"page": page_index, "rect": (left, row_bottom, width - right, row_top), "target": int(item["startPage"]) + offset})

    draw_footer()
    pdf.save()
    out.seek(0)
    return PdfReader(out), links


def _merge(sources: list[Source], settings: dict[str, Any]) -> BytesIO:
    if not sources:
        raise ValueError("Bitte mindestens eine PDF-Datei hinzufügen.")
    summary = _page_summary(sources)
    choice = settings.get("pageFormat", "auto")
    if choice == "auto":
        choice = "keep" if summary["sameFormat"] else "A4"
    if choice == "keep":
        output_size = sources[0].first_size
    else:
        output_size = FORMATS.get(choice)
        if not output_size:
            raise ValueError("Ungültiges Ausgabeformat.")

    toc_on = bool(settings.get("includeToc", True))
    marks_on = bool(settings.get("includeBookmarks", True))
    numbered = bool(settings.get("numbered", False))
    chapters = []
    counter = 0
    for index, source in enumerate(sources, 1):
        title = source.title
        if numbered:
            title = f"{index}. {title}"
        chapters.append({"title": title, "startPage": counter, "source": source})
        counter += source.pages

    toc_reader = None
    toc_links: list[dict[str, Any]] = []
    toc_pages = 0
    if toc_on:
        toc_size = output_size
        # For keep mode with deliberately mixed page sizes, use the first source's page size for the TOC.
        toc_reader, toc_links = _toc_pdf(chapters, 1, settings, toc_size)
        toc_pages = len(toc_reader.pages)
        for _ in range(8):
            new_reader, new_links = _toc_pdf(chapters, toc_pages, settings, toc_size)
            if len(new_reader.pages) == toc_pages:
                toc_reader, toc_links = new_reader, new_links
                break
            toc_reader, toc_links = new_reader, new_links
            toc_pages = len(new_reader.pages)

    writer = PdfWriter()
    if toc_reader:
        for page in toc_reader.pages:
            writer.add_page(page)

    for chapter in chapters:
        source = chapter["source"]
        for page in source.reader.pages:
            if choice != "keep":
                sw, sh = float(page.mediabox.width), float(page.mediabox.height)
                source_left, source_bottom = float(page.mediabox.left), float(page.mediabox.bottom)
                scale = min(output_size[0] / sw, output_size[1] / sh)
                tx = (output_size[0] - sw * scale) / 2
                ty = (output_size[1] - sh * scale) / 2
                page.add_transformation(Transformation().scale(scale).translate(tx - source_left * scale, ty - source_bottom * scale))
                box = RectangleObject((0, 0, output_size[0], output_size[1]))
                page.mediabox = box
                page.cropbox = box
            writer.add_page(page)
        if marks_on:
            writer.add_outline_item(chapter["title"], chapter["startPage"] + toc_pages)

    if toc_reader:
        for entry in toc_links:
            writer.add_annotation(
                page_number=entry["page"],
                annotation=Link(
                    rect=RectangleObject(entry["rect"]),
                    target_page_index=entry["target"],
                    border=[0, 0, 0],
                    fit=Fit.fit(),
                ),
            )
    result = BytesIO()
    writer.write(result)
    result.seek(0)
    return result


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/inspect")
def inspect():
    files = request.files.getlist("files")
    if not files:
        return jsonify(error="no_files"), 400
    records = []
    valid_sources = []
    for file in files:
        filename = Path(file.filename or "Dokument.pdf").name
        try:
            source = _read_source(file.stream, filename)
            thumbnail = _optional_thumb(source.data)
            source_record = {
                "status": "ready",
                "name": source.name,
                "title": source.title,
                "pages": source.pages,
                "format": _format_name(source.first_size),
                "size": source.first_size,
                "mixedPages": not all(abs(w - source.first_size[0]) < 1 and abs(h - source.first_size[1]) < 1 for w, h in source.page_sizes),
                "thumbnail": thumbnail,
            }
            records.append(source_record)
            valid_sources.append(source)
        except PDFInputError as exc:
            status = "locked" if exc.code in {"password_required", "wrong_password"} else "failed"
            records.append({"status": status, "name": exc.filename or filename, "title": Path(filename).stem, "error": exc.code})
        except Exception:
            app.logger.exception("PDF-Upload konnte nicht gelesen werden")
            records.append({"status": "failed", "name": filename, "title": Path(filename).stem, "error": "unreadable_pdf"})
    return jsonify(files=records, summary=_page_summary(valid_sources))


@app.post("/api/unlock")
def unlock():
    file = request.files.get("file")
    if not file:
        return jsonify(error="no_files"), 400
    filename = Path(file.filename or "Dokument.pdf").name
    password = request.form.get("password", "")
    try:
        source = _read_source(file.stream, filename, password)
        return jsonify({
            "status": "ready",
            "name": source.name,
            "title": source.title,
            "pages": source.pages,
            "format": _format_name(source.first_size),
            "size": source.first_size,
            "mixedPages": not all(abs(w - source.first_size[0]) < 1 and abs(h - source.first_size[1]) < 1 for w, h in source.page_sizes),
            "thumbnail": _optional_thumb(source.data, password),
        })
    except PDFInputError as exc:
        return jsonify(error=exc.code, filename=exc.filename or filename), 400
    except Exception:
        app.logger.exception("PDF konnte nicht entsperrt werden")
        return jsonify(error="unreadable_pdf", filename=filename), 400


@app.post("/api/preview")
def preview():
    try:
        payload = request.get_json(force=True)
        settings = payload.get("settings", {})
        docs = payload.get("items", [])
        if not docs:
            return jsonify(error="no_preview_items"), 400

        page_format = settings.get("pageFormat", "auto")
        same_format = bool(payload.get("sameFormat", True))
        if page_format == "auto":
            page_format = "keep" if same_format else "A4"
        if page_format == "keep":
            raw_size = payload.get("firstSize") or A4
            page_size = (float(raw_size[0]), float(raw_size[1]))
        else:
            page_size = FORMATS.get(page_format)
        if not page_size:
            raise ValueError("Invalid page format")

        items = []
        start_page = 0
        numbered = bool(settings.get("numbered", False))
        for index, doc in enumerate(docs, 1):
            title = str(doc.get("title") or "Unbenanntes Dokument").strip()
            items.append({"title": f"{index}. {title}" if numbered else title, "startPage": start_page})
            start_page += max(1, int(doc.get("pages", 1)))

        toc_reader, _links = _toc_pdf(items, 1, settings, page_size)
        toc_pages = len(toc_reader.pages)
        for _ in range(8):
            updated_reader, _links = _toc_pdf(items, toc_pages, settings, page_size)
            if len(updated_reader.pages) == toc_pages:
                toc_reader = updated_reader
                break
            toc_reader = updated_reader
            toc_pages = len(updated_reader.pages)

        toc_doc = pymupdf.open(stream=toc_reader.stream.getvalue(), filetype="pdf")
        pix = toc_doc[0].get_pixmap(matrix=pymupdf.Matrix(1.1, 1.1), alpha=False)
        return jsonify(image="data:image/png;base64," + base64.b64encode(pix.tobytes("png")).decode("ascii"), pages=toc_pages)
    except Exception:
        app.logger.exception("TOC-Vorschau konnte nicht erstellt werden")
        return jsonify(error="preview_failed"), 400


@app.post("/api/merge")
def merge():
    files = request.files.getlist("files")
    try:
        raw_settings = request.form.get("settings", "{}")
        settings = json.loads(raw_settings)
        if not isinstance(settings, dict):
            raise ValueError("Die Optionen sind ungültig.")
        passwords = settings.get("passwords", [])
        titles = settings.get("titles", [])
        passwords = passwords if isinstance(passwords, list) else []
        titles = titles if isinstance(titles, list) else []
        sources = []
        skipped = []
        for index, file in enumerate(files):
            filename = Path(file.filename or "Dokument.pdf").name
            password = passwords[index] if index < len(passwords) else ""
            try:
                source = _read_source(file.stream, filename, str(password or ""))
                source.title = str(titles[index]).strip() if index < len(titles) and str(titles[index]).strip() else source.title
                sources.append(source)
            except PDFInputError as exc:
                skipped.append({"name": filename, "error": exc.code})
            except Exception:
                app.logger.exception("Einzelne PDF-Datei wurde beim Merge ausgelassen")
                skipped.append({"name": filename, "error": "unreadable_pdf"})
        if not sources:
            return jsonify(error="all_skipped", skipped=skipped), 400
        result = _merge(sources, settings)
        filename = re.sub(r"[^\w.() -]", "", str(settings.get("outputName", "Zusammengefügt")), flags=re.UNICODE).strip(" .") or "Zusammengefügt"
        if not filename.lower().endswith(".pdf"):
            filename += ".pdf"
        response = send_file(result, mimetype="application/pdf", as_attachment=True, download_name=filename)
        if skipped:
            response.headers["X-PDF-Atelier-Skipped"] = base64.b64encode(json.dumps(skipped, ensure_ascii=False).encode("utf-8")).decode("ascii")
        return response
    except (ValueError, json.JSONDecodeError):
        return jsonify(error="merge_failed"), 400
    except DependencyError:
        app.logger.exception("AES-Entschlüsselung benötigt das Paket cryptography")
        return jsonify(error="missing_crypto"), 500
    except Exception:
        app.logger.exception("PDF konnte nicht erstellt werden")
        return jsonify(error="merge_failed"), 500


@app.errorhandler(RequestEntityTooLarge)
def too_large(_error):
    return jsonify(error="upload_too_large", maxMB=app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)), 413


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8765")), debug=False)
