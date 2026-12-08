"""
06_build_presentation.py
Builds presentation/Praesentation_Waermeresilienz.pptx in a bespoke
Harald Dunnink / Momkai editorial design system ("Cultivating Calm").
Zero cards, zero rounded boxes, zero eyebrows, zero speaker notes,
strict Swiss grid, Georgia + Franklin Gothic Book/Medium typography.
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
# Color System (Print / Thermal Minimalism)
# ---------------------------------------------------------------------------
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
DARK = RGBColor(0x14, 0x14, 0x13)
DARK_INK = RGBColor(0xF5, 0xF4, 0xF0)
INK = RGBColor(0x14, 0x14, 0x13)
MUTED = RGBColor(0x6E, 0x6D, 0x69)
MUTED_DARK = RGBColor(0x9C, 0x9A, 0x94)
SUBTLE_DARK = RGBColor(0xB8, 0xB5, 0xAE)
HAIRLINE = RGBColor(0xE2, 0xE0, 0xDA)
VERMILION = RGBColor(0xD9, 0x38, 0x1E)

FONT_SERIF = "Georgia"
FONT_SANS = "Franklin Gothic Book"
FONT_SANS_MED = "Franklin Gothic Medium"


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
    font_size=18,
    color=INK,
    bold=False,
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
        run.font.bold = bold
        run.font.italic = italic
    return tb


def add_footer(slide, source_text, num_str, dark=False):
    col = MUTED_DARK if dark else MUTED
    rule_col = RGBColor(0x2A, 0x2A, 0x27) if dark else HAIRLINE
    add_rule(slide, 0.75, 6.84, 11.83, h_pt=0.5, color=rule_col)
    add_textbox(
        slide,
        0.75,
        6.94,
        9.5,
        0.35,
        source_text,
        font_name=FONT_SANS,
        font_size=10.5,
        color=col,
    )
    add_textbox(
        slide,
        11.58,
        6.94,
        1.0,
        0.35,
        num_str,
        font_name=FONT_SANS_MED,
        font_size=10.5,
        color=col,
        align=PP_ALIGN.RIGHT,
    )


def add_chart_slide(prs, num_str, title, img_name, takeaway, source_text):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, WHITE)

    add_textbox(
        slide,
        0.75,
        0.46,
        11.83,
        0.65,
        title,
        font_name=FONT_SERIF,
        font_size=29,
        color=INK,
        bold=False,
    )

    slide.shapes.add_picture(
        str(ASSETS / img_name),
        Inches(0.75),
        Inches(1.16),
        width=Inches(11.83),
        height=Inches(5.05),
    )

    add_textbox(
        slide,
        0.75,
        6.28,
        11.83,
        0.48,
        takeaway,
        font_name=FONT_SERIF,
        font_size=17,
        color=RGBColor(0x45, 0x44, 0x40),
        italic=True,
    )

    add_footer(slide, source_text, num_str, dark=False)
    return slide


def add_swiss_list_slide(prs, num_str, title_lines, subline, items, source_text):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, WHITE)

    # Left column: Calm anchored editorial title
    add_textbox(
        slide,
        0.75,
        2.35,
        4.3,
        1.35,
        title_lines,
        font_name=FONT_SERIF,
        font_size=36,
        color=INK,
        line_spacing=1.12,
    )
    add_rule(slide, 0.75, 3.78, 0.85, h_pt=1.5, color=VERMILION)
    add_textbox(
        slide,
        0.75,
        3.98,
        4.3,
        0.95,
        subline,
        font_name=FONT_SANS,
        font_size=16,
        color=MUTED,
        line_spacing=1.3,
    )

    # Right column: 4 open hairline-separated rows (zero boxes, zero bullets)
    y_start = 1.15
    row_step = 1.32
    for idx, (headline, detail) in enumerate(items):
        y = y_start + idx * row_step
        add_rule(slide, 5.55, y, 7.03, h_pt=0.75, color=HAIRLINE)
        add_textbox(
            slide,
            5.55,
            y + 0.16,
            0.55,
            0.40,
            f"0{idx + 1}",
            font_name=FONT_SANS_MED,
            font_size=13,
            color=VERMILION,
        )
        add_textbox(
            slide,
            6.15,
            y + 0.12,
            6.43,
            0.46,
            headline,
            font_name=FONT_SERIF,
            font_size=21,
            color=INK,
        )
        add_textbox(
            slide,
            6.15,
            y + 0.62,
            6.43,
            0.52,
            detail,
            font_name=FONT_SANS,
            font_size=14.5,
            color=MUTED,
            line_spacing=1.22,
        )
    add_rule(slide, 5.55, y_start + len(items) * row_step, 7.03, h_pt=0.75, color=HAIRLINE)

    add_footer(slide, source_text, num_str, dark=False)
    return slide


def build_deck():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # -----------------------------------------------------------------------
    # Slide 01 — Dark Cover
    # -----------------------------------------------------------------------
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, DARK)
    add_rule(s1, 0.95, 2.05, 1.05, h_pt=2.0, color=VERMILION)
    add_textbox(
        s1,
        0.95,
        2.35,
        11.2,
        1.1,
        "Europäische Wärmeresilienz",
        font_name=FONT_SERIF,
        font_size=52,
        color=DARK_INK,
    )
    add_textbox(
        s1,
        0.95,
        3.45,
        10.5,
        0.75,
        "Fossile Preisschocks, erneuerbare Wärme und Energiearmut",
        font_name=FONT_SANS,
        font_size=22,
        color=MUTED_DARK,
    )
    add_rule(s1, 0.95, 6.42, 11.43, h_pt=0.5, color=RGBColor(0x2E, 0x2E, 0x2B))
    add_textbox(
        s1,
        0.95,
        6.56,
        9.5,
        0.4,
        "WU Wien  ·  Ökonomie des Klimaschutzes  ·  Projektgruppe  ·  17. Dezember 2026",
        font_name=FONT_SANS,
        font_size=12.5,
        color=MUTED_DARK,
    )
    add_textbox(
        s1,
        11.38,
        6.56,
        1.0,
        0.4,
        "01",
        font_name=FONT_SANS_MED,
        font_size=12.5,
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
        0.48,
        11.83,
        0.65,
        "Der Schock von 2022",
        font_name=FONT_SERIF,
        font_size=31,
        color=INK,
    )

    # Left Hero Number
    add_textbox(
        s2,
        0.75,
        2.10,
        5.6,
        1.45,
        "+2.060 %",
        font_name=FONT_SERIF,
        font_size=84,
        color=VERMILION,
    )
    add_textbox(
        s2,
        0.75,
        3.68,
        5.4,
        0.5,
        "Europäischer Gaspreis (TTF, 2020–2022)",
        font_name=FONT_SANS_MED,
        font_size=19,
        color=INK,
    )
    add_textbox(
        s2,
        0.75,
        4.15,
        5.4,
        0.45,
        "Anstieg von 3,24 auf 70,04 USD je mmbtu",
        font_name=FONT_SANS,
        font_size=15.5,
        color=MUTED,
    )

    # Right column: 3 calm hairline-separated facts
    s2_points = [
        "+184 % Preisanstieg bei Rohöl (Brent)",
        "Heizen als unelastisches Grundbedürfnis",
        "27 EU-Staaten · Zeitraum 2015–2025",
    ]
    y0 = 1.92
    step = 1.24
    for idx, txt in enumerate(s2_points):
        y = y0 + idx * step
        add_rule(s2, 6.75, y, 5.83, h_pt=0.75, color=HAIRLINE)
        add_textbox(
            s2,
            6.75,
            y + 0.08,
            5.83,
            step - 0.16,
            txt,
            font_name=FONT_SERIF,
            font_size=22,
            color=INK,
            valign=MSO_ANCHOR.MIDDLE,
            line_spacing=1.18,
        )
    add_rule(s2, 6.75, y0 + 3 * step, 5.83, h_pt=0.75, color=HAIRLINE)
    add_footer(s2, "Weltbank Pink Sheet (2026)", "02", dark=False)

    # -----------------------------------------------------------------------
    # Slide 03 — Dark Research Question Statement
    # -----------------------------------------------------------------------
    s3 = prs.slides.add_slide(blank)
    set_bg(s3, DARK)
    tb3 = s3.shapes.add_textbox(Inches(0.95), Inches(1.85), Inches(11.4), Inches(3.6))
    tf3 = tb3.text_frame
    tf3.word_wrap = True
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
        p.line_spacing = 1.25
        r = p.add_run()
        r.text = line
        r.font.name = FONT_SERIF
        r.font.size = Pt(45)
        r.font.color.rgb = col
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
            ("Umfassende Robustheitstests", "Bevölkerungs-WLS, Cluster-SE, Jackknife und Placebo 2016–2019"),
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
    )

    # -----------------------------------------------------------------------
    # Slide 08 — Minimalist Booktabs Regression Table
    # -----------------------------------------------------------------------
    s8 = prs.slides.add_slide(blank)
    set_bg(s8, WHITE)
    add_textbox(
        s8,
        0.75,
        0.48,
        11.83,
        0.65,
        "Ökonometrische Kernbefunde",
        font_name=FONT_SERIF,
        font_size=31,
        color=INK,
    )

    # Booktabs column coordinates
    cols = [
        ("MODELL", 0.75, 4.45, PP_ALIGN.LEFT),
        ("SCHÄTZWERT", 5.35, 1.85, PP_ALIGN.RIGHT),
        ("P-WERT", 7.45, 1.45, PP_ALIGN.RIGHT),
        ("EINORDNUNG", 9.35, 3.23, PP_ALIGN.LEFT),
    ]

    # Top heavy rule + column headers + mid rule
    add_rule(s8, 0.75, 1.42, 11.83, h_pt=1.5, color=INK)
    for title_c, cx, cw, calign in cols:
        add_textbox(
            s8,
            cx,
            1.56,
            cw,
            0.35,
            title_c,
            font_name=FONT_SANS_MED,
            font_size=12.5,
            color=MUTED,
            align=calign,
        )
    add_rule(s8, 0.75, 1.98, 11.83, h_pt=0.75, color=INK)

    rows_t8 = [
        ("Gasanteil × TTF (TWFE, WLS)", "+0,0024", "0,007", "Robuster Gas-Lock-in", True),
        ("Placebo-Test (2016–2019)", "+0,0004", "0,536", "Sauberer Nullbefund", False),
        ("Merit-Order Strom (EE × TTF)", "+0,0005", "0,675", "Gaskraftwerk setzt Preis", False),
        ("Wärmeentbehrung <60 % (Lag t−1)", "+6,80 pp", "<0,001", "Starker verzögerter Anstieg", True),
        ("Zahlungsrückstände <60 % (Jahr t)", "−0,94 pp", "0,583", "Kein Zahlungsausfall", False),
    ]

    y_row = 2.02
    rh = 0.78
    for idx, (m_lbl, est_lbl, p_lbl, note_lbl, hl) in enumerate(rows_t8):
        if idx > 0:
            add_rule(s8, 0.75, y_row, 11.83, h_pt=0.5, color=HAIRLINE)
        ry = y_row + 0.21
        add_textbox(s8, 0.75, ry, 4.45, 0.42, m_lbl, font_name=FONT_SERIF, font_size=17.5, color=INK)
        add_textbox(
            s8, 5.35, ry, 1.85, 0.42, est_lbl,
            font_name=FONT_SANS_MED if hl else FONT_SANS, font_size=17.5,
            color=INK if hl else MUTED, align=PP_ALIGN.RIGHT,
        )
        add_textbox(
            s8, 7.45, ry, 1.45, 0.42, p_lbl,
            font_name=FONT_SANS_MED if hl else FONT_SANS, font_size=17.5,
            color=VERMILION if hl else MUTED, align=PP_ALIGN.RIGHT,
        )
        add_textbox(
            s8, 9.35, ry, 3.23, 0.42, note_lbl,
            font_name=FONT_SANS_MED if hl else FONT_SANS, font_size=16.5,
            color=INK if hl else MUTED,
        )
        y_row += rh

    add_rule(s8, 0.75, y_row, 11.83, h_pt=1.5, color=INK)
    add_textbox(
        s8,
        0.75,
        y_row + 0.18,
        11.83,
        0.4,
        "Länder- und Zeit-FE  ·  ländergeclusterte Standardfehler  ·  N = 3.240 Monate  ·  N = 189 Jahre",
        font_name=FONT_SANS,
        font_size=13,
        color=MUTED,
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
            ("Marktpreise koppeln grüne Wärme an Gas", "Spotmarktlogik bei Pellets und Strom begrenzt den Schutz"),
            ("Dekommodifizierung statt bloßer Subvention", "Hickel (2020): Öffentliche Wärmeinfrastruktur für Grundbedürfnisse"),
            ("Offene Limitationen im Blick", "Nationale Preisdeckel (MT, PT) sowie Sensitivität bei IT und NL"),
            ("Arbeit bis zur Endabgabe", "Politik-Kontrollen integrieren und Fallstudie Österreich vertiefen"),
        ],
        "Hickel (2020, S. 178, 207–208) · Zwischenstand",
    )

    # -----------------------------------------------------------------------
    # Slide 12 — Dark Closing + Scannable QR Code
    # -----------------------------------------------------------------------
    s12 = prs.slides.add_slide(blank)
    set_bg(s12, DARK)

    add_rule(s12, 0.95, 1.48, 1.0, h_pt=2.0, color=VERMILION)
    add_textbox(
        s12,
        0.95,
        1.78,
        6.8,
        1.5,
        "Alle Daten & Modelle\nlive erkunden",
        font_name=FONT_SERIF,
        font_size=44,
        color=DARK_INK,
        line_spacing=1.15,
    )

    add_textbox(
        s12,
        0.95,
        3.68,
        6.6,
        1.55,
        "Interaktive Europakarte (2015–2025)\nEigenes Regressions-Labor im Browser\nVollständige Robustheitstabellen & R-Code",
        font_name=FONT_SANS,
        font_size=20,
        color=SUBTLE_DARK,
        line_spacing=1.45,
    )

    add_textbox(
        s12,
        0.95,
        5.56,
        7.2,
        0.45,
        "hidd123enna44me.github.io/european-heating-resilience",
        font_name=FONT_SANS_MED,
        font_size=14.5,
        color=VERMILION,
    )

    s12.shapes.add_picture(
        str(ASSETS / "qr_webapp.png"),
        Inches(8.85),
        Inches(1.80),
        width=Inches(3.20),
        height=Inches(3.20),
    )
    add_textbox(
        s12,
        8.85,
        5.16,
        3.20,
        0.4,
        "QR-Code scannen",
        font_name=FONT_SANS,
        font_size=13.5,
        color=MUTED_DARK,
        align=PP_ALIGN.CENTER,
    )

    add_footer(s12, "Vielen Dank · Fragen & Diskussion", "12", dark=True)

    prs.save(str(OUT_PPTX))
    print(f"Presentation saved cleanly: {OUT_PPTX} ({len(prs.slides)} slides)")


if __name__ == "__main__":
    build_deck()
