"""
06_build_presentation.py
Builds presentation/Praesentation_Waermeresilienz.pptx in a bespoke
Harald Dunnink / Momkai editorial design system using Newsreader 36pt
(serif display) and DM Sans (minimalist neo-grotesque body/labels),
uniform Regular weights, symmetrical hairline spacing, and full-step
larger projector-legible typography.
"""

from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "presentation" / "assets"
OUT_PPTX = ROOT / "presentation" / "Praesentation_Waermeresilienz.pptx"

# ---------------------------------------------------------------------------
# Color System (High-Contrast Print / Thermal Minimalism)
# ---------------------------------------------------------------------------
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
DARK = RGBColor(0x14, 0x14, 0x13)
DARK_INK = RGBColor(0xF5, 0xF4, 0xF0)
INK = RGBColor(0x14, 0x14, 0x13)
SLATE_TEXT = RGBColor(0x5C, 0x62, 0x6B)
TAKEAWAY_INK = RGBColor(0x3F, 0x42, 0x47)
MUTED_DARK = RGBColor(0x9C, 0x9A, 0x94)
SUBTLE_DARK = RGBColor(0xC2, 0xBF, 0xB8)
HAIRLINE = RGBColor(0xE2, 0xE0, 0xDA)
VERMILION = RGBColor(0xD9, 0x38, 0x1E)

FONT_SERIF = "Newsreader 36pt"
FONT_SANS = "Noto Sans"
FONT_SANS_MED = "Noto Sans Medium"


def set_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rule(slide, x, y, w, h_pt=0.75, color=HAIRLINE):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Pt(h_pt)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()
    shape.shadow.inherit = False
    spPr = shape._element.spPr
    for child in list(spPr):
        if child.tag.endswith("effectLst"):
            spPr.remove(child)
    spPr.append(parse_xml(f"<a:effectLst {nsdecls('a')}/>"))
    return shape


def add_textbox(
    slide,
    x,
    y,
    w,
    h,
    text,
    font_name=FONT_SANS,
    font_size=20,
    color=INK,
    italic=False,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing=1.18,
):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0

    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        run = p.add_run()
        run.text = line
        run.font.name = font_name
        run.font.size = Pt(font_size)
        run.font.color.rgb = color
        run.font.bold = False
        run.font.italic = italic
    return tb


def add_swiss_row_content(slide, x, y, w, h, headline, detail):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0

    p1 = tf.paragraphs[0]
    p1.alignment = PP_ALIGN.LEFT
    p1.line_spacing = 1.12
    p1.space_after = Pt(5)
    r1 = p1.add_run()
    r1.text = headline
    r1.font.name = FONT_SERIF
    r1.font.size = Pt(24)
    r1.font.color.rgb = INK
    r1.font.bold = False

    p2 = tf.add_paragraph()
    p2.alignment = PP_ALIGN.LEFT
    p2.line_spacing = 1.18
    r2 = p2.add_run()
    r2.text = detail
    r2.font.name = FONT_SANS
    r2.font.size = Pt(17)
    r2.font.color.rgb = SLATE_TEXT
    r2.font.bold = False
    return tb


def add_footer(slide, source_text, num_str, dark=False):
    col = MUTED_DARK if dark else SLATE_TEXT
    rule_col = RGBColor(0x2E, 0x2E, 0x2B) if dark else HAIRLINE
    add_rule(slide, 0.75, 6.80, 11.83, h_pt=0.5, color=rule_col)
    add_textbox(
        slide,
        0.75,
        6.90,
        9.8,
        0.38,
        source_text,
        font_name=FONT_SANS,
        font_size=12.5,
        color=col,
    )
    add_textbox(
        slide,
        11.58,
        6.90,
        1.0,
        0.38,
        num_str,
        font_name=FONT_SANS,
        font_size=12.5,
        color=col,
        align=PP_ALIGN.RIGHT,
    )


def add_chart_slide(prs, num_str, title, img_name, takeaway, source_text, title_size=34):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, WHITE)

    add_textbox(
        slide,
        0.75,
        0.38,
        11.83,
        0.66,
        title,
        font_name=FONT_SERIF,
        font_size=title_size,
        color=INK,
    )

    slide.shapes.add_picture(
        str(ASSETS / img_name),
        Inches(0.75),
        Inches(1.12),
        width=Inches(11.83),
        height=Inches(4.92),
    )

    add_textbox(
        slide,
        0.75,
        6.14,
        11.83,
        0.52,
        takeaway,
        font_name=FONT_SERIF,
        font_size=20.5,
        color=TAKEAWAY_INK,
        italic=True,
    )

    add_footer(slide, source_text, num_str, dark=False)
    return slide


def add_swiss_list_slide(prs, num_str, title_lines, subline, items, source_text):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, WHITE)

    add_textbox(
        slide,
        0.75,
        2.12,
        4.05,
        1.40,
        title_lines,
        font_name=FONT_SERIF,
        font_size=42,
        color=INK,
        line_spacing=1.10,
    )
    add_rule(slide, 0.75, 3.68, 0.90, h_pt=2.0, color=VERMILION)
    add_textbox(
        slide,
        0.75,
        3.90,
        4.05,
        1.05,
        subline,
        font_name=FONT_SANS,
        font_size=19,
        color=SLATE_TEXT,
        line_spacing=1.32,
    )

    y_start = 0.80
    row_step = 1.42
    for idx, (headline, detail) in enumerate(items):
        y = y_start + idx * row_step
        add_rule(slide, 5.15, y, 7.43, h_pt=0.75, color=HAIRLINE)
        add_textbox(
            slide,
            5.15,
            y + 0.34,
            0.52,
            0.40,
            f"0{idx + 1}",
            font_name=FONT_SANS,
            font_size=16,
            color=VERMILION,
        )
        add_swiss_row_content(slide, 5.75, y + 0.06, 6.83, row_step - 0.12, headline, detail)
    add_rule(slide, 5.15, y_start + len(items) * row_step, 7.43, h_pt=0.75, color=HAIRLINE)

    add_footer(slide, source_text, num_str, dark=False)
    return slide


def build_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # -----------------------------------------------------------------------
    # Slide 01 — Dark Cover (Vertically centered matching HTML)
    # -----------------------------------------------------------------------
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, DARK)
    add_rule(s1, 0.95, 2.38, 1.10, h_pt=2.0, color=VERMILION)
    add_textbox(
        s1,
        0.95,
        2.70,
        11.4,
        1.20,
        "Europäische Wärmeresilienz",
        font_name=FONT_SERIF,
        font_size=62,
        color=DARK_INK,
    )
    add_textbox(
        s1,
        0.95,
        3.96,
        10.8,
        0.80,
        "Fossile Preisschocks, erneuerbare Wärme und Energiearmut",
        font_name=FONT_SANS,
        font_size=26,
        color=MUTED_DARK,
    )
    add_rule(s1, 0.95, 6.38, 11.43, h_pt=0.5, color=RGBColor(0x2E, 0x2E, 0x2B))
    add_textbox(
        s1,
        0.95,
        6.52,
        9.8,
        0.4,
        "WU Wien  ·  Ökonomie des Klimaschutzes  ·  Projektgruppe  ·  17. Dezember 2026",
        font_name=FONT_SANS,
        font_size=13,
        color=MUTED_DARK,
    )
    add_textbox(
        s1,
        11.38,
        6.52,
        1.0,
        0.4,
        "01",
        font_name=FONT_SANS,
        font_size=13,
        color=MUTED_DARK,
        align=PP_ALIGN.RIGHT,
    )

    # -----------------------------------------------------------------------
    # Slide 02 — Der Schock von 2022 (Hero Stat Asymmetric Grid)
    # -----------------------------------------------------------------------
    s2 = prs.slides.add_slide(blank)
    set_bg(s2, WHITE)
    add_textbox(
        s2,
        0.75,
        0.42,
        11.83,
        0.70,
        "Der Schock von 2022",
        font_name=FONT_SERIF,
        font_size=36,
        color=INK,
    )

    add_textbox(
        s2,
        0.75,
        1.92,
        5.5,
        1.55,
        "+2.060 %",
        font_name=FONT_SERIF,
        font_size=96,
        color=VERMILION,
    )
    tb2_cap = s2.shapes.add_textbox(Inches(0.75), Inches(3.68), Inches(5.65), Inches(1.25))
    tf2_cap = tb2_cap.text_frame
    tf2_cap.word_wrap = True
    tf2_cap.margin_left = 0
    tf2_cap.margin_right = 0
    tf2_cap.margin_top = 0
    tf2_cap.margin_bottom = 0
    p2a = tf2_cap.paragraphs[0]
    p2a.space_after = Pt(6)
    r2a = p2a.add_run()
    r2a.text = "Europäischer Gaspreis (TTF, 2020–22)"
    r2a.font.name = FONT_SANS
    r2a.font.size = Pt(22)
    r2a.font.color.rgb = INK
    r2a.font.bold = False
    p2b = tf2_cap.add_paragraph()
    r2b = p2b.add_run()
    r2b.text = "Anstieg von 3,24 auf 70,04 USD je mmbtu"
    r2b.font.name = FONT_SANS
    r2b.font.size = Pt(18)
    r2b.font.color.rgb = SLATE_TEXT
    r2b.font.bold = False

    s2_points = [
        "+184 % Preisanstieg bei Rohöl (Brent)",
        "Heizen als Grundbedürfnis",
        "27 EU-Staaten · Zeitraum 2015–2025",
    ]
    y0 = 1.72
    step = 1.36
    for idx, txt in enumerate(s2_points):
        y = y0 + idx * step
        add_rule(s2, 6.55, y, 6.03, h_pt=0.75, color=HAIRLINE)
        add_textbox(
            s2,
            6.55,
            y + 0.08,
            6.03,
            step - 0.16,
            txt,
            font_name=FONT_SERIF,
            font_size=26,
            color=INK,
            valign=MSO_ANCHOR.MIDDLE,
            line_spacing=1.18,
        )
    add_rule(s2, 6.55, y0 + 3 * step, 6.03, h_pt=0.75, color=HAIRLINE)
    add_footer(s2, "Weltbank Pink Sheet (2026)", "02", dark=False)

    # -----------------------------------------------------------------------
    # Slide 03 — Dark Research Question Statement
    # -----------------------------------------------------------------------
    s3 = prs.slides.add_slide(blank)
    set_bg(s3, DARK)
    tb3 = s3.shapes.add_textbox(Inches(0.90), Inches(0.55), Inches(11.55), Inches(5.85))
    tf3 = tb3.text_frame
    tf3.word_wrap = True
    tf3.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf3.margin_left = 0
    tf3.margin_right = 0
    tf3.margin_top = 0
    tf3.margin_bottom = 0

    for idx, (line, col, ital) in enumerate([
        ("Schützt erneuerbare Wärme", DARK_INK, False),
        ("Haushalte vor fossilen Preisschocks —", DARK_INK, False),
        ("und wer friert zuletzt?", VERMILION, True),
    ]):
        p = tf3.paragraphs[0] if idx == 0 else tf3.add_paragraph()
        p.line_spacing = 1.24
        r = p.add_run()
        r.text = line
        r.font.name = FONT_SERIF
        r.font.size = Pt(49)
        r.font.color.rgb = col
        r.font.bold = False
        r.font.italic = ital

    add_footer(s3, "Zwischenstand  ·  Hickel (2020)  ·  Ökonometrische Empirie EU-27", "03", dark=True)

    # -----------------------------------------------------------------------
    # Slide 04 — Datenbasis & Identifikation
    # -----------------------------------------------------------------------
    add_swiss_list_slide(
        prs,
        "04",
        "Datenbasis &\nIdentifikation",
        "Ökonometrischer Zwischenstand\n27 EU-Staaten, 2015–2025",
        [
            ("12 verknüpfte Datensätze", "Eurostat & Weltbank Pink Sheet, monatlich und jährlich"),
            ("Shift-Share-Panel (3.240 Monate)", "Vorkrisen-Heizmix 2020 × europäischer Gaspreis (TTF)"),
            ("First-Differences für Energiearmut", "Kontrolle für BIP pro Kopf, Heizgradtage und Länder-FE"),
            ("Umfassende Robustheitstests", "Bevölkerungs-WLS, Cluster-SE, Jackknife und Placebo"),
        ],
        "Eurostat · Weltbank (2026)",
    )

    # -----------------------------------------------------------------------
    # Slide 05 — Chart 1: Austria Heating Fuels
    # -----------------------------------------------------------------------
    add_chart_slide(
        prs,
        "05",
        "Österreich: Auch „grüne“ Pellets folgen dem Gas",
        "slide_fig1_at_fuels.png",
        "Substitutionsdruck koppelt Biomasse (+125 %) direkt an Erdgas (+214 %)",
        "Eurostat (prc_hicp_midx)",
        title_size=34,
    )

    # -----------------------------------------------------------------------
    # Slide 06 — Chart 2: Gas Lock-In WLS
    # -----------------------------------------------------------------------
    add_chart_slide(
        prs,
        "06",
        "Gas-Abhängigkeit verstärkt den Preisschock",
        "slide_fig2_gas_wls.png",
        "Bevölkerungsgewichtet erklärt der Gasanteil 41 % der Varianz (p = 0,048)",
        "Eurostat (nrg_d_hhq, prc_hicp_midx, demo_pjan)",
        title_size=34,
    )

    # -----------------------------------------------------------------------
    # Slide 07 — Chart 3: Cross-Fuel Contagion
    # -----------------------------------------------------------------------
    add_chart_slide(
        prs,
        "07",
        "Brennstoff-Ansteckung über alle Wärmeträger",
        "slide_fig3_contagion.png",
        "Identische Gas-Ansteckung bei Pellets und Strom (Elastizität 0,116)",
        "Panel-FE 2016–2025 · ländergeclusterte Standardfehler",
        title_size=34,
    )

    # -----------------------------------------------------------------------
    # Slide 08 — Minimalist Booktabs Regression Table (Uniform Regular Weight)
    # -----------------------------------------------------------------------
    s8 = prs.slides.add_slide(blank)
    set_bg(s8, WHITE)
    add_textbox(
        s8,
        0.75,
        0.40,
        11.83,
        0.70,
        "Ökonometrische Kernbefunde",
        font_name=FONT_SERIF,
        font_size=36,
        color=INK,
    )

    cols = [
        ("MODELL", 0.75, 4.35, PP_ALIGN.LEFT),
        ("SCHÄTZWERT", 5.20, 1.75, PP_ALIGN.RIGHT),
        ("P-WERT", 7.05, 1.40, PP_ALIGN.RIGHT),
        ("EINORDNUNG", 8.85, 3.73, PP_ALIGN.LEFT),
    ]

    add_rule(s8, 0.75, 1.30, 11.83, h_pt=1.5, color=INK)
    for title_c, cx, cw, calign in cols:
        add_textbox(
            s8,
            cx,
            1.30,
            cw,
            0.54,
            title_c,
            font_name=FONT_SANS_MED,
            font_size=14.5,
            color=SLATE_TEXT,
            align=calign,
            valign=MSO_ANCHOR.MIDDLE,
        )
    add_rule(s8, 0.75, 1.84, 11.83, h_pt=0.75, color=INK)

    rows_t8 = [
        ("Gasanteil × TTF (TWFE, WLS)", "+0,0024", "0,007", "Robuster Gas-Lock-in", True),
        ("Placebo-Test (2016–2019)", "+0,0004", "0,536", "Sauberer Nullbefund", False),
        ("Merit-Order Strom (EE × TTF)", "+0,0005", "0,675", "Gaskraftwerk setzt Preis", False),
        ("Wärmeentbehrung <60 % (Lag t−1)", "+6,80 pp", "<0,001", "Starker verzögerter Anstieg", True),
        ("Zahlungsrückstände <60 % (Jahr t)", "−0,94 pp", "0,583", "Kein Zahlungsausfall", False),
    ]

    y_row = 1.84
    rh = 0.84
    for idx, (m_lbl, est_lbl, p_lbl, note_lbl, hl) in enumerate(rows_t8):
        if idx > 0:
            add_rule(s8, 0.75, y_row, 11.83, h_pt=0.5, color=HAIRLINE)
        row_ink = INK if hl else SLATE_TEXT
        add_textbox(
            s8, 0.75, y_row, 4.35, rh, m_lbl,
            font_name=FONT_SERIF, font_size=20.5, color=INK, valign=MSO_ANCHOR.MIDDLE,
        )
        add_textbox(
            s8, 5.20, y_row, 1.75, rh, est_lbl,
            font_name=FONT_SANS, font_size=20.5, color=row_ink,
            align=PP_ALIGN.RIGHT, valign=MSO_ANCHOR.MIDDLE,
        )
        add_textbox(
            s8, 7.05, y_row, 1.40, rh, p_lbl,
            font_name=FONT_SANS, font_size=20.5, color=VERMILION if hl else SLATE_TEXT,
            align=PP_ALIGN.RIGHT, valign=MSO_ANCHOR.MIDDLE,
        )
        add_textbox(
            s8, 8.85, y_row, 3.73, rh, note_lbl,
            font_name=FONT_SANS, font_size=19.5, color=row_ink, valign=MSO_ANCHOR.MIDDLE,
        )
        y_row += rh

    add_rule(s8, 0.75, y_row, 11.83, h_pt=1.5, color=INK)
    add_textbox(
        s8,
        0.75,
        y_row + 0.16,
        11.83,
        0.42,
        "Länder- und Zeit-FE  ·  ländergeclusterte Standardfehler  ·  N = 3.240 Monate  ·  N = 189 Jahre",
        font_name=FONT_SANS,
        font_size=15,
        color=SLATE_TEXT,
    )
    add_footer(s8, "Eigene Schätzungen · Eurostat & Weltbank", "08", dark=False)

    # -----------------------------------------------------------------------
    # Slide 09 — Chart 4: Energy Poverty Gap
    # -----------------------------------------------------------------------
    add_chart_slide(
        prs,
        "09",
        "Energiearmut trifft Einkommensarme doppelt so stark",
        "slide_fig4_epov_gap.png",
        "Verteilungslücke +2,1 pp (p = 0,012) — 2025 verharrt über Vorkrisenniveau",
        "Eurostat EU-SILC (ilc_mdes01)",
        title_size=33,
    )

    # -----------------------------------------------------------------------
    # Slide 10 — Chart 5: Hidden Thermal Rationing
    # -----------------------------------------------------------------------
    add_chart_slide(
        prs,
        "10",
        "Versteckte Rationierung statt Zahlungsausfall",
        "slide_fig5_rationing.png",
        "Heizungsverzicht statt unbezahlter Rechnungen bei ärmeren Haushalten",
        "FD-Panel 2017–2024 · Kontrolle für BIP & Heizgradtage",
        title_size=34,
    )

    # -----------------------------------------------------------------------
    # Slide 11 — Implikationen & Nächste Schritte
    # -----------------------------------------------------------------------
    add_swiss_list_slide(
        prs,
        "11",
        "Implikationen &\nNächste Schritte",
        "Ökologische Ökonomie\nAusblick bis zur Endabgabe",
        [
            ("Marktpreise koppeln grüne Wärme an Gas", "Spotmarktlogik bei Pellets & Strom begrenzt Schutz"),
            ("Dekommodifizierung statt Subvention", "Hickel (2020): Öffentliche Wärmeinfrastruktur als Basis"),
            ("Offene Limitationen im Blick", "Nationale Preisdeckel (MT, PT) sowie IT/NL-Sensitivität"),
            ("Arbeit bis zur Endabgabe", "Politik-Kontrollen ergänzen · Fallstudie Österreich"),
        ],
        "Hickel (2020, S. 178, 207–208) · Zwischenstand",
    )

    # -----------------------------------------------------------------------
    # Slide 12 — Dark Closing + Scannable QR Code
    # -----------------------------------------------------------------------
    s12 = prs.slides.add_slide(blank)
    set_bg(s12, DARK)

    add_rule(s12, 0.95, 1.22, 1.10, h_pt=2.0, color=VERMILION)
    add_textbox(
        s12,
        0.95,
        1.52,
        7.0,
        1.65,
        "Alle Daten & Modelle\nlive erkunden",
        font_name=FONT_SERIF,
        font_size=52,
        color=DARK_INK,
        line_spacing=1.14,
    )

    add_textbox(
        s12,
        0.95,
        3.52,
        6.8,
        1.75,
        "Interaktive Europakarte (2015–2025)\nEigenes Regressions-Labor im Browser\nVollständige Robustheitstabellen & R-Code",
        font_name=FONT_SANS,
        font_size=24,
        color=SUBTLE_DARK,
        line_spacing=1.42,
    )

    add_textbox(
        s12,
        0.95,
        5.68,
        7.4,
        0.48,
        "hidd123enna44me.github.io/european-heating-resilience",
        font_name=FONT_SANS,
        font_size=17,
        color=VERMILION,
    )

    s12.shapes.add_picture(
        str(ASSETS / "qr_webapp.png"),
        Inches(8.75),
        Inches(1.62),
        width=Inches(3.30),
        height=Inches(3.30),
    )
    add_textbox(
        s12,
        8.75,
        5.12,
        3.30,
        0.42,
        "QR-Code scannen",
        font_name=FONT_SANS,
        font_size=16,
        color=MUTED_DARK,
        align=PP_ALIGN.CENTER,
    )

    add_footer(s12, "Vielen Dank · Fragen & Diskussion", "12", dark=True)

    prs.save(str(OUT_PPTX))
    print(f"Presentation saved cleanly: {OUT_PPTX} ({len(prs.slides)} slides)")


if __name__ == "__main__":
    build_deck()
