"""pdf_concat_with_chapters.py

Fügt alle PDF-Dateien in einem Verzeichnis zusammen, erzeugt Kapitel-Bookmarks
und optional ein Inhaltsverzeichnis als Deckblatt mit klickbaren Kapitel-Links.

Flags:
- -o / --output / --output-name: Name der Ausgabedatei
- --dotted: aktiviert Punktführer im Inhaltsverzeichnis und setzt implizit --no-lines
- --no-dots: deaktiviert Punktführer im Inhaltsverzeichnis (Default)
- --no-lines: deaktiviert Trennlinien zwischen den TOC-Zeilen
- --no-toc: setzt Kapitelmarker, lässt das Inhaltsverzeichnis-Deckblatt weg
"""

import argparse
import os
from io import BytesIO

from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link
from pypdf.generic import Fit, RectangleObject

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas as reportlab_canvas


def _truncate_text(text, font_name, font_size, max_width):
    ellipsis = "..."
    ellipsis_width = stringWidth(ellipsis, font_name, font_size)

    if stringWidth(text, font_name, font_size) <= max_width:
        return text

    while text and stringWidth(text, font_name, font_size) + ellipsis_width > max_width:
        text = text[:-1]

    return (text.rstrip() + ellipsis) if text else ellipsis


def create_toc_pdf(toc_items, page_offset, use_dots=False, show_lines=True):
    buffer = BytesIO()
    pdf = reportlab_canvas.Canvas(buffer, pagesize=letter)
    page_width, page_height = letter
    left_margin = 72
    right_margin = 72
    top_margin = 72
    bottom_margin = 72
    line_height = 16
    row_height = 18
    font_name = "Helvetica"
    font_size = 10
    start_y = page_height - top_margin
    usable_height = page_height - top_margin - bottom_margin
    rows_per_page = max(1, int(usable_height // row_height))

    toc_links = []

    for index, (title, page, destination_name) in enumerate(toc_items):
        page_index_on_toc = index // rows_per_page
        row_index = index % rows_per_page

        if index > 0 and row_index == 0:
            pdf.showPage()

        display_page = page + page_offset
        row_top = start_y - (row_index * row_height)
        row_bottom = row_top - row_height
        page_number_text = str(display_page)
        page_number_width = stringWidth(page_number_text, font_name, font_size)
        page_x = page_width - right_margin - page_number_width
        title_max_width = max(0, page_x - left_margin - 6)
        display_title = _truncate_text(title, font_name, font_size, title_max_width)
        title_width = stringWidth(display_title, font_name, font_size)

        pdf.setFont(font_name, font_size)
        pdf.drawString(left_margin, row_bottom + 4, display_title)

        if use_dots:
            leader_start = left_margin + title_width + 6
            leader_width = max(0, page_x - leader_start)
            dot_width = stringWidth(".", font_name, font_size)

            if leader_width > 0 and dot_width > 0:
                dot_count = max(1, int(leader_width / dot_width))
                dots = "." * dot_count
                dots_width = stringWidth(dots, font_name, font_size)
                extra_space = max(0, leader_width - dots_width)

                text = pdf.beginText(leader_start, row_bottom + 4)
                text.setFont(font_name, font_size)
                if dot_count > 1 and extra_space > 0:
                    text.setCharSpace(extra_space / (dot_count - 1))
                text.textOut(dots)
                pdf.drawText(text)

        pdf.drawString(page_x, row_bottom + 4, page_number_text)

        if show_lines:
            pdf.setStrokeColor(colors.grey)
            pdf.setLineWidth(0.2)
            pdf.line(left_margin, row_bottom + 1, page_width - right_margin, row_bottom + 1)

        toc_links.append({
            "toc_page_index": page_index_on_toc,
            "rect": (left_margin, row_bottom, page_width - right_margin, row_top),
            "target_page_index": display_page,
        })

    pdf.save()
    buffer.seek(0)
    return buffer.getvalue(), toc_links


def build_pdf(directory, output_file, use_dots=False, show_lines=True, numbered=False, include_toc=True):
    pdf_files = sorted([
        f for f in os.listdir(directory)
        if f.lower().endswith(".pdf")
    ])

    if not pdf_files:
        raise ValueError("Keine PDF-Dateien im Verzeichnis gefunden.")

    chapters = []
    page_counter = 0

    for idx, filename in enumerate(pdf_files, 1):
        path = os.path.join(directory, filename)
        reader = PdfReader(path)
        destination_name = f"chapter_{idx}"

        title = os.path.splitext(filename)[0]
        if numbered:
            title = f"{idx}. {title}"

        chapters.append({
            "title": title,
            "file": path,
            "pages": len(reader.pages),
            "start_page": page_counter,
            "destination_name": destination_name,
        })

        page_counter += len(reader.pages)

    toc_reader = None
    toc_pages = 0

    if include_toc:
        # --- TOC erzeugen (erstmal 1 Seite schätzen) ---
        def build_once(offset):
            toc_items = [(c["title"], c["start_page"], c["destination_name"]) for c in chapters]
            toc_pdf, toc_links = create_toc_pdf(
                toc_items,
                offset,
                use_dots=use_dots,
                show_lines=show_lines,
            )
            return PdfReader(BytesIO(toc_pdf)), toc_links

        toc_reader, toc_links = build_once(1)
        toc_pages = len(toc_reader.pages)

        # stabilisieren (falls TOC mehrere Seiten wird)
        while True:
            new_toc, new_links = build_once(toc_pages)
            if len(new_toc.pages) == toc_pages:
                toc_reader = new_toc
                toc_links = new_links
                break
            toc_pages = len(new_toc.pages)

    # --- finale PDF ---
    writer = PdfWriter()

    if include_toc and toc_reader is not None:
        # TOC einfügen
        for page in toc_reader.pages:
            writer.add_page(page)

    # Kapitel anhängen + Bookmarks
    for c in chapters:
        reader = PdfReader(c["file"])
        start_index = c["start_page"] + toc_pages

        writer.add_outline_item(c["title"], start_index)

        for page in reader.pages:
            writer.add_page(page)

    if include_toc and toc_reader is not None:
        for link_entry in toc_links:
            writer.add_annotation(
                page_number=link_entry["toc_page_index"],
                annotation=Link(
                    rect=RectangleObject(link_entry["rect"]),
                    target_page_index=link_entry["target_page_index"],
                    border=[0, 0, 0],
                    fit=Fit.fit(),
                ),
            )

    with open(output_file, "wb") as f:
        writer.write(f)

    print(f"Fertig: {output_file}")


def main():
    parser = argparse.ArgumentParser(
        description="Fügt PDFs zusammen, erzeugt TOC + Bookmarks"
    )

    parser.add_argument(
        "directory",
        help="Verzeichnis mit PDF-Dateien"
    )

    parser.add_argument(
        "-o", "--output", "--output-name",
        default="merged.pdf",
        help="Name der Ausgabedatei (Default: merged.pdf)"
    )

    dot_group = parser.add_mutually_exclusive_group()
    dot_group.add_argument(
        "--dotted",
        action="store_true",
        help="Aktiviert Punktführer im Inhaltsverzeichnis"
    )

    dot_group.add_argument(
        "--no-dots",
        action="store_true",
        help="Deaktiviert Punktführer im Inhaltsverzeichnis (Default)"
    )

    parser.add_argument(
        "--no-lines",
        action="store_true",
        help="Deaktiviert Trennlinien zwischen den TOC-Zeilen"
    )

    parser.add_argument(
        "--no-toc",
        action="store_true",
        help="Erzeugt nur die Kapitelmarker, aber kein Inhaltsverzeichnis-Deckblatt"
    )

    parser.add_argument(
        "--numbered",
        action="store_true",
        help="Fügt Kapitelnummern vor Dateinamen ein"
    )

    args = parser.parse_args()

    include_toc = not args.no_toc
    use_dots = args.dotted and include_toc
    show_lines = include_toc and (not args.no_lines) and (not args.dotted)

    build_pdf(
        args.directory,
        args.output,
        use_dots=use_dots,
        show_lines=show_lines,
        numbered=args.numbered,
        include_toc=include_toc,
    )


if __name__ == "__main__":
    main()