"""Read-only, deterministic exports of a saved content plan."""
from datetime import date, datetime, timezone
from hashlib import sha256
from io import BytesIO
import json
import re
from pathlib import Path
from xml.sax.saxutils import escape


# Sheet name, timestamp label, columns, and row states.
XLSX_COPY = {
    "ru": ("Контент-план", "Выгружено", ("Дата", "Точка", "Площадка", "Тема", "Описание идеи", "Текст публикации", "Статус", "Источник / материалы"), ("Опубликовано", "На проверке", "Черновик", "Идея")),
    "en": ("Content plan", "Exported", ("Date", "Location", "Platform", "Topic", "Idea", "Post text", "Status", "Source / materials"), ("Published", "In review", "Draft", "Idea")),
    "es": ("Plan de contenidos", "Exportado", ("Fecha", "Sucursal", "Plataforma", "Tema", "Idea", "Texto de la publicación", "Estado", "Fuente / materiales"), ("Publicado", "En revisión", "Borrador", "Idea")),
    "fr": ("Calendrier éditorial", "Exporté", ("Date", "Établissement", "Plateforme", "Sujet", "Idée", "Texte de la publication", "Statut", "Source / supports"), ("Publié", "En cours de validation", "Brouillon", "Idée")),
    "de": ("Redaktionsplan", "Exportiert", ("Datum", "Standort", "Plattform", "Thema", "Idee", "Beitragstext", "Status", "Quelle / Materialien"), ("Veröffentlicht", "In Prüfung", "Entwurf", "Idee")),
    "el": ("Πλάνο περιεχομένου", "Εξαγωγή", ("Ημερομηνία", "Τοποθεσία", "Πλατφόρμα", "Θέμα", "Ιδέα", "Κείμενο δημοσίευσης", "Κατάσταση", "Πηγή / υλικό"), ("Δημοσιεύτηκε", "Σε έλεγχο", "Πρόχειρο", "Ιδέα")),
    "tr": ("İçerik planı", "Dışa aktarıldı", ("Tarih", "Konum", "Platform", "Konu", "Fikir", "Gönderi metni", "Durum", "Kaynak / materyaller"), ("Yayımlandı", "İncelemede", "Taslak", "Fikir")),
    "ar": ("خطة المحتوى", "تاريخ التصدير", ("التاريخ", "الفرع", "المنصة", "الموضوع", "الفكرة", "نص المنشور", "الحالة", "المصدر / المواد"), ("منشور", "قيد المراجعة", "مسودة", "فكرة")),
    "th": ("แผนเนื้อหา", "ส่งออกเมื่อ", ("วันที่", "สาขา", "แพลตฟอร์ม", "หัวข้อ", "แนวคิด", "ข้อความโพสต์", "สถานะ", "แหล่งข้อมูล / สื่อ"), ("เผยแพร่แล้ว", "รอตรวจสอบ", "ฉบับร่าง", "แนวคิด")),
    "hy": ("Բովանդակության պլան", "Արտահանվել է", ("Ամսաթիվ", "Մասնաճյուղ", "Հարթակ", "Թեմա", "Գաղափար", "Հրապարակման տեքստ", "Կարգավիճակ", "Աղբյուր / նյութեր"), ("Հրապարակված է", "Ստուգվում է", "Սևագիր", "Գաղափար")),
    "ha": ("Shirin abun ciki", "An fitar", ("Kwanan wata", "Wuri", "Dandamali", "Batu", "Ra’ayi", "Rubutun wallafa", "Matsayi", "Tushe / kayan aiki"), ("An wallafa", "Ana dubawa", "Daftari", "Ra’ayi")),
    "kk": ("Контент жоспары", "Экспортталған уақыт", ("Күні", "Филиал", "Платформа", "Тақырып", "Идея", "Жазба мәтіні", "Күйі", "Дереккөз / материалдар"), ("Жарияланды", "Тексеріліп жатыр", "Нобай", "Идея")),
}


def fingerprint(plan):
    return sha256(json.dumps(plan, sort_keys=True, default=str, ensure_ascii=False).encode()).hexdigest()


def display_date(value):
    if isinstance(value, (date, datetime)):
        return value.strftime("%d.%m.%Y")
    try:
        return datetime.fromisoformat(str(value)).strftime("%d.%m.%Y")
    except (ValueError, TypeError):
        return str(value or "Без даты")


def export_rows(plan, language="ru"):
    published, review, draft, idea = XLSX_COPY.get(language, XLSX_COPY["ru"])[3]
    rows = []
    for item in plan.get("items", []):
        status = item.get("status")
        label = published if status == "published" else review if status in {"review", "pending_review", "waiting_for_review"} else draft if item.get("draft_text") else idea
        meta = item.get("metadata_json") or {}
        platforms = meta.get("platforms") if isinstance(meta.get("platforms"), list) else []
        rows.append([item.get("scheduled_for"), item.get("location_label", ""),
                     str(meta.get("platform") or ", ".join(str(value) for value in platforms)), item.get("theme", ""),
                     item.get("goal", ""), item.get("draft_text", ""), label,
                     item.get("source_ref", "")])
    return rows


def _render_browser_pdf(language, title, context, exported, headers, rows):
    from playwright.sync_api import sync_playwright

    def plain_text(value):
        return escape(str(value if value is not None else ""))

    sections = []
    for row in rows:
        details = "".join(
            f"<div class='field'><dt>{plain_text(label)}</dt><dd dir='auto'>{plain_text(value)}</dd></div>"
            for index, (label, value) in enumerate(zip(headers, row))
            if index not in {0, 3} and value
        )
        sections.append(
            f"<section><h2><bdi>{plain_text(display_date(row[0]))}</bdi> · "
            f"<bdi>{plain_text(row[3])}</bdi></h2><dl>{details}</dl></section>"
        )
    timestamp = datetime.now(timezone.utc).strftime("%d.%m.%Y %H:%M UTC")
    direction = "rtl" if language == "ar" else "ltr"
    html = (
        f"<!doctype html><html lang='{language}' dir='{direction}'><meta charset='utf-8'>"
        "<meta http-equiv='Content-Security-Policy' content=\"default-src 'none'; style-src 'unsafe-inline'\">"
        "<style>@page{size:A4;margin:14mm}body{font:11pt Loma,'DejaVu Sans',sans-serif;color:#0f172a;line-height:1.55}"
        "h1{font-size:21pt}h2{font-size:14pt;break-after:avoid}"
        "dt{color:#475569;break-after:avoid}dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}"
        ".field{margin-bottom:3mm}section{margin-top:7mm}</style>"
        f"<h1 dir='auto'>{plain_text(title)}</h1><p dir='auto'>{plain_text(context)}</p>"
        f"<p>{plain_text(exported)} <bdi>{timestamp}</bdi></p>{''.join(sections)}</html>"
    )
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(headless=True, timeout=10000)
        try:
            page = browser.new_page(java_script_enabled=False)
            page.route("**/*", lambda route: route.abort())
            page.set_content(html, wait_until="load", timeout=10000)
            return BytesIO(page.pdf(prefer_css_page_size=True))
        finally:
            browser.close()


def render_export(plan, file_format, language=None):
    output = BytesIO()
    meta = (plan.get("generated_plan_json") or {}).get("meta") or {}
    language = language or str(meta.get("language") or "ru")
    sheet_title, exported, headers, _ = XLSX_COPY.get(language, XLSX_COPY["ru"])
    title = plan.get("title") or sheet_title
    context = f"{plan.get('scope_target_label') or ''} · {display_date(plan.get('period_start'))} — {display_date(plan.get('period_end'))}"
    rows = export_rows(plan, language)
    if file_format == "pdf" and language in {"ar", "th"}:
        return _render_browser_pdf(language, title, context, exported, headers, rows)
    if file_format == "xlsx":
        from openpyxl import Workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        from openpyxl.utils import get_column_letter
        book = Workbook()
        sheet = book.active
        sheet.title = sheet_title
        sheet.sheet_view.rightToLeft = language == "ar"
        for values in [[title], [context], [exported, datetime.now(timezone.utc).strftime("%d.%m.%Y %H:%M UTC")], headers, *rows]:
            clean = [re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", value) if isinstance(value, str) else value for value in values]
            pieces = max([1, *[(len(value) + 29999) // 30000 for value in clean if isinstance(value, str)]])
            for part in range(pieces):
                sheet.append([value[part * 30000:(part + 1) * 30000] if isinstance(value, str) and len(value) > 30000 else value if part == 0 or index in {0, 1, 2, 3, 6} else None for index, value in enumerate(clean)])
        for row in sheet:
            for cell in row:
                if isinstance(cell.value, str):
                    cell.data_type = "s"  # Never interpret customer content as a formula.
                if isinstance(cell.value, datetime):
                    cell.value = cell.value.replace(tzinfo=None)
                if isinstance(cell.value, (date, datetime)):
                    cell.number_format = "dd.mm.yyyy"
                cell.alignment = Alignment(wrap_text=True, vertical="top")
        for cell in sheet[4]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="334155")
        for index, width in enumerate([16, 28, 20, 40, 55, 90, 20, 45], 1):
            sheet.column_dimensions[get_column_letter(index)].width = width
        sheet.freeze_panes = "A5"
        sheet.auto_filter.ref = f"A4:H{max(4, sheet.max_row)}"
        book.save(output)
    elif file_format == "pdf":
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
        from reportlab.lib.styles import ParagraphStyle
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
        paths = [Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"), Path("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"), Path("/System/Library/Fonts/Supplemental/Arial.ttf")]
        if language != "ru":
            paths[:0] = [
                Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
                Path("/System/Library/Fonts/Supplemental/Arial Unicode.ttf"),
            ]
        font = next((path for path in paths if path.exists()), None)
        if not font:
            raise RuntimeError("Шрифт PDF недоступен")
        if "ContentExport" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("ContentExport", str(font)))
        style = ParagraphStyle("body", fontName="ContentExport", fontSize=10, leading=15, spaceAfter=8, splitLongWords=True)
        heading = ParagraphStyle("heading", parent=style, fontSize=16, leading=21, spaceAfter=12, keepWithNext=True)
        label_style = ParagraphStyle("label", parent=style, textColor="#475569", keepWithNext=True)
        paragraph = lambda value, chosen=style: Paragraph(escape(str(value or "")).replace("\n", "<br/>"), chosen)
        story = [paragraph(title, heading), paragraph(context), paragraph(f"{exported} {datetime.now(timezone.utc):%d.%m.%Y %H:%M UTC}")]
        for row in rows:
            story.extend([Spacer(1, 12), paragraph(f"{display_date(row[0])} · {row[3]}", heading)])
            for index, (label, value) in enumerate(zip(headers, row)):
                if index in {0, 3}:
                    continue
                if value:
                    # Small paragraphs allow arbitrary long posts to span pages safely.
                    story.append(paragraph(label, label_style))
                    story.extend(paragraph(str(value)[offset:offset + 2500]) for offset in range(0, len(str(value)), 2500))
        def footer(canvas, document):
            canvas.setFont("ContentExport", 9)
            canvas.drawRightString(document.pagesize[0] - 40, 20, str(document.page))
        SimpleDocTemplate(output, rightMargin=40, leftMargin=40, topMargin=36, bottomMargin=36).build(story, onFirstPage=footer, onLaterPages=footer)
    else:
        raise ValueError("Выберите Excel или PDF")
    output.seek(0)
    return output
