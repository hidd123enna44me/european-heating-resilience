# ==============================================================================
# 06_build_presentation.py
# Erstellt die ultra-minimalistische deutsche Fortschrittspräsentation
# (16:9, ohne Sprechernotizen, keine ganzen Sätze, keine Schlusspunkte)
# ==============================================================================

import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

BG      = RGBColor(0xFA, 0xF8, 0xF5)
INK     = RGBColor(0x1C, 0x25, 0x2C)
MUTED   = RGBColor(0x5F, 0x6B, 0x73)
EMBER   = RGBColor(0xC8, 0x4B, 0x31)
TEAL    = RGBColor(0x2A, 0x6F, 0x68)
OCHRE   = RGBColor(0xD4, 0x8C, 0x28)
LINE    = RGBColor(0xE2, 0xDB, 0xD0)
CARD_BG = RGBColor(0xFF, 0xFF, 0xFF)
SOFT_EM = RGBColor(0xFA, 0xEB, 0xE7)
SOFT_TL = RGBColor(0xE4, 0xF0, 0xEE)

FONT_REG  = "Segoe UI"
FONT_LITE = "Segoe UI Light"

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
blank = prs.slide_layouts[6]


def set_bg(slide, color=BG):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_text(slide, x, y, w, h, text, size=20, bold=False, color=INK,
             font_name=FONT_REG, align=PP_ALIGN.LEFT, line_spacing=1.15):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    run = p.add_run()
    run.text = text
    run.font.name = font_name
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    return tb


def add_header(slide, eyebrow, title, slide_num):
    # Dezenter Terrakotta-Akzentbalken links oben
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.85), Inches(0.55), Inches(0.42), Inches(0.06))
    bar.fill.solid()
    bar.fill.fore_color.rgb = EMBER
    bar.line.fill.background()

    add_text(slide, 1.38, 0.44, 9.0, 0.3, eyebrow.upper(), size=11, bold=True, color=EMBER)
    add_text(slide, 0.85, 0.78, 11.4, 0.65, title, size=30, bold=True, color=INK)
    add_text(slide, 11.8, 0.44, 0.7, 0.3, f"{slide_num:02d}", size=12, bold=True, color=MUTED, align=PP_ALIGN.RIGHT)


def add_bullets(slide, x, y, w, h, items, size=20, color=INK, gap=14):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        p.line_spacing = 1.2
        r1 = p.add_run()
        r1.text = "—  "
        r1.font.name = FONT_REG
        r1.font.size = Pt(size)
        r1.font.bold = True
        r1.font.color.rgb = EMBER
        r2 = p.add_run()
        r2.text = item
        r2.font.name = FONT_REG
        r2.font.size = Pt(size)
        r2.font.color.rgb = color
    return tb


def add_card(slide, x, y, w, h, title, items, accent=TEAL, title_size=18, item_size=16):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    box.adjustments[0] = 0.04
    box.fill.solid()
    box.fill.fore_color.rgb = CARD_BG
    box.line.color.rgb = LINE
    box.line.width = Pt(1)

    top_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(0.08))
    top_bar.fill.solid()
    top_bar.fill.fore_color.rgb = accent
    top_bar.line.fill.background()

    add_text(slide, x + 0.32, y + 0.32, w - 0.64, 0.45, title, size=title_size, bold=True, color=accent)
    add_bullets(slide, x + 0.32, y + 0.92, w - 0.64, h - 1.1, items, size=item_size, color=INK, gap=12)


# ==============================================================================
# FOLIE 1: TITEL
# ==============================================================================
s1 = prs.slides.add_slide(blank)
set_bg(s1)
bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.9), Inches(1.85), Inches(0.9), Inches(0.08))
bar.fill.solid(); bar.fill.fore_color.rgb = EMBER; bar.line.fill.background()

add_text(s1, 0.9, 2.15, 11.5, 0.35, "ÖKONOMIE DES KLIMASCHUTZES · ZWISCHENSTAND", size=13, bold=True, color=EMBER)
add_text(s1, 0.9, 2.65, 11.4, 1.2, "Europäische Wärmeresilienz", size=54, bold=True, color=INK)
add_text(s1, 0.9, 3.85, 10.8, 0.9, "Fossile Preisschocks, erneuerbares Heizen & soziale Verwundbarkeit", size=24, color=MUTED, font_name=FONT_LITE)

line = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.9), Inches(5.35), Inches(11.5), Inches(0.02))
line.fill.solid(); line.fill.fore_color.rgb = LINE; line.line.fill.background()

add_text(s1, 0.9, 5.6, 7.5, 0.4, "Gruppe [Namen einfügen] · 6 Mitglieder", size=15, bold=True, color=INK)
add_text(s1, 0.9, 6.0, 7.5, 0.4, "WU Wien · Institute for Ecological Economics · Dez 2026", size=14, color=MUTED)

# ==============================================================================
# FOLIE 2: FORSCHUNGSFRAGE
# ==============================================================================
s2 = prs.slides.add_slide(blank); set_bg(s2)
add_header(s2, "Fokus & Leitfrage", "Zentrale Forschungsfrage", 2)

add_text(
    s2, 0.9, 2.05, 11.5, 1.9,
    "Warum schützte erneuerbares Heizen europäische Haushalte nicht vor dem fossilen Preisschock 2021–2023",
    size=36, bold=True, color=INK, line_spacing=1.22
)

pillars = [
    ("01  Fossile Pfadabhängigkeit", "Gas-Raumwärme als Schockverstärker", EMBER),
    ("02  Brennstoff-Ansteckung", "Pellets, Strom & Fernwärme gaskoppelt", OCHRE),
    ("03  Grundbedürfnis Wärme", "Einkommensungleiche Entbehrung in der EU-27", TEAL),
]
for i, (t, sub, col) in enumerate(pillars):
    px = 0.9 + i * 3.92
    add_card(s2, px, 4.65, 3.65, 1.85, t, [sub], accent=col, title_size=16, item_size=15)

# ==============================================================================
# FOLIE 3: THEORETISCHER RAHMEN
# ==============================================================================
s3 = prs.slides.add_slide(blank); set_bg(s3)
add_header(s3, "Theorie", "Zwei ökonomische Perspektiven auf Wärme", 3)

add_card(
    s3, 0.9, 1.85, 5.55, 4.75,
    "Neoklassik & Mainstream",
    [
        "Präferenzen unbegrenzt & gleichwertig",
        "Preissignale als optimale Allokation",
        "Merit-Order & Weltmarkt-Preisbildung",
        "Blind für fossile Macht- & Marktstruktur"
    ],
    accent=MUTED, title_size=21, item_size=19
)
add_card(
    s3, 6.85, 1.85, 5.55, 4.75,
    "Ökologische Ökonomie (Hickel)",
    [
        "Warmes Wohnen als Grundbedürfnis",
        "Markt erzeugt künstliche Knappheit",
        "Technologiewechsel ohne Preisentkopplung fragil",
        "Dekommodifizierung statt bloßer Hardware"
    ],
    accent=TEAL, title_size=21, item_size=19
)

# ==============================================================================
# FOLIE 4: DATEN & METHODIK
# ==============================================================================
s4 = prs.slides.add_slide(blank); set_bg(s4)
add_header(s4, "Empirisches Design", "Datenbasis & dreistufige Identifikation", 4)

add_card(
    s4, 0.9, 1.85, 3.65, 4.75,
    "Datenbasis (EU-27)",
    [
        "12 Eurostat-Datensätze (2015–2025)",
        "Weltbank Pink Sheet (TTF & Brent)",
        "Raumwärme-Mix, HVPI & EU-SILC",
        "Kontrollen: BIP, HDD & Bevölkerung"
    ],
    accent=TEAL, title_size=19, item_size=16
)
add_card(
    s4, 4.82, 1.85, 3.65, 4.75,
    "Ökonometrie",
    [
        "Querschnitt: OLS vs. Bev.-WLS",
        "Monatliches TWFE-Shift-Share (N = 3.240)",
        "Pass-Through über 5 Heizträger",
        "First-Difference-Panel (2017–2024)"
    ],
    accent=EMBER, title_size=19, item_size=16
)
add_card(
    s4, 8.75, 1.85, 3.65, 4.75,
    "Robustheit",
    [
        "HC3 & ländergeclusterte SE",
        "Huber-M & Median-Regression",
        "Leave-One-Out-Jackknife (27 Länder)",
        "Vorkrisen-Placebo 2016–2019"
    ],
    accent=OCHRE, title_size=19, item_size=16
)

# ==============================================================================
# FOLIE 5: ÖSTERREICH IM SCHOCK
# ==============================================================================
s5 = prs.slides.add_slide(blank); set_bg(s5)
add_header(s5, "Befund 1 · Österreich", "Auch nicht-fossile Heizkosten verdoppelten sich", 5)
s5.shapes.add_picture(r"presentation\assets\slide_fig1_at_fuels.png", Inches(0.85), Inches(1.5), width=Inches(11.6))
add_text(s5, 0.85, 6.85, 11.6, 0.4, "Erdgas (+214 %), Pellets (+125 %) & Fernwärme (+109 %) steigen parallel — nur Strom durch Preisbremse gedämpft", size=15, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 6: GAS-PFADABHÄNGIGKEIT
# ==============================================================================
s6 = prs.slides.add_slide(blank); set_bg(s6)
add_header(s6, "Befund 2 · Pfadabhängigkeit", "Gas-Raumwärme erklärt 41 % der Varianz", 6)
s6.shapes.add_picture(r"presentation\assets\slide_fig2_gas_wls.png", Inches(1.1), Inches(1.45), width=Inches(10.8))
add_text(s6, 0.85, 6.85, 11.6, 0.4, "Gewichtet & im Monats-Panel hochsignifikant (p = 0,0068) — Kleinstaaten wie Malta verzerren OLS", size=15, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 7: KOMMODIFIZIERUNGS-PARADOXON
# ==============================================================================
s7 = prs.slides.add_slide(blank); set_bg(s7)
add_header(s7, "Befund 3 · Brennstoff-Ansteckung", "Alle Heizträger reagieren signifikant auf Großhandelsgas", 7)
s7.shapes.add_picture(r"presentation\assets\slide_fig3_contagion.png", Inches(1.1), Inches(1.5), width=Inches(10.9))
add_text(s7, 0.85, 6.85, 11.6, 0.4, "Pellets (0,116) & Strom (0,116) zeigen identische Gas-Elastizität — Merit-Order & Substitution treiben Preise", size=15, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 8: ZENTRALE REGRESSIONSTABELLE (ULTRA-MINIMALISTISCH)
# ==============================================================================
s8 = prs.slides.add_slide(blank); set_bg(s8)
add_header(s8, "Befund 4 · Ökonometrische Kerntabelle", "Robuste Schätzer im Überblick", 8)

rows_data = [
    ["Modell / Kanal", "Koeffizient", "p-Wert", "Einordnung", True],
    ["Querschnitt: Gas-Raumwärme → Schock (Bev.-WLS)", "+2,090", "0,0475", "Signifikant (R² = 0,414)", True],
    ["Monats-TWFE: Gasanteil × TTF (N = 3.240)", "+0,00238", "0,0068", "Stabil mit Erneuerbaren", True],
    ["Vorkrisen-Placebo 2016–2019 (N = 1.296)", "+0,00039", "0,5364", "Null-Effekt vor Krise", False],
    ["Merit-Order-Test Strom: Erneuerbare × TTF", "+0,00047", "0,6752", "Kein Schutz unter Merit-Order", False],
    ["FD-Panel: Δ Energiepreis → Armut <60 % (t−1)", "+6,796 pp", "0,0008", "Über doppelt so stark wie >60 %", True],
]

tbl_shape = s8.shapes.add_table(len(rows_data), 4, Inches(0.85), Inches(1.85), Inches(11.6), Inches(4.35))
tbl = tbl_shape.table
col_widths = [Inches(5.35), Inches(1.75), Inches(1.35), Inches(3.15)]
for i, w in enumerate(col_widths):
    tbl.columns[i].width = w

for r_idx, row in enumerate(rows_data):
    is_hdr = (r_idx == 0)
    is_sig = row[4]
    for c_idx in range(4):
        cell = tbl.cell(r_idx, c_idx)
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        cell.fill.solid()
        cell.fill.fore_color.rgb = INK if is_hdr else (SOFT_EM if is_sig and r_idx in (1, 2, 5) else CARD_BG)
        tf = cell.text_frame
        tf.margin_left = Inches(0.16); tf.margin_right = Inches(0.16)
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.RIGHT if c_idx in (1, 2) else PP_ALIGN.LEFT
        run = p.add_run()
        run.text = row[c_idx]
        run.font.name = FONT_REG
        run.font.size = Pt(14 if is_hdr else 15)
        run.font.bold = is_hdr or (c_idx == 1 and is_sig)
        run.font.color.rgb = BG if is_hdr else (EMBER if c_idx == 2 and is_sig else INK)

add_text(s8, 0.85, 6.6, 11.6, 0.45, "Jackknife-Vorbehalt: Hochhebel-Länder (IT, NL bei Gas-WLS; MT+PT bei Wärmepumpen) prägen Einzel-Signifikanzen", size=14, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 9: SOZIALE VERTEILUNG
# ==============================================================================
s9 = prs.slides.add_slide(blank); set_bg(s9)
add_header(s9, "Befund 5 · Grundbedürfnis Wärme", "Die Krise traf Einkommensarme mehr als doppelt so hart", 9)
s9.shapes.add_picture(r"presentation\assets\slide_fig4_epov_gap.png", Inches(0.85), Inches(1.5), width=Inches(11.6))
add_text(s9, 0.85, 6.85, 11.6, 0.4, "2021 → 2023: <60 % Einkommen +3,91 pp vs. >60 % Einkommen +1,78 pp (p = 0,0116) · Hysterese bis 2025", size=15, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 10: VERSTECKTE RATIONIERUNG
# ==============================================================================
s10 = prs.slides.add_slide(blank); set_bg(s10)
add_header(s10, "Befund 6 · Versteckte Rationierung", "Schocks führen zu Heizverzicht statt Zahlungsverzug", 10)
s10.shapes.add_picture(r"presentation\assets\slide_fig5_rationing.png", Inches(1.0), Inches(1.5), width=Inches(11.0))
add_text(s10, 0.85, 6.85, 11.6, 0.4, "Mit BIP- & HDD-Kontrolle: Wärmeentbehrung steigt signifikant (+5,16 / +6,80 pp), Zahlungsrückstände bleiben null", size=15, bold=True, color=MUTED)

# ==============================================================================
# FOLIE 11: INTERAKTIVE WEB-APP & QR-CODE
# ==============================================================================
s11 = prs.slides.add_slide(blank); set_bg(s11)
add_header(s11, "Offene Plattform", "Interaktive Web-App live erkunden", 11)

# Linke Spalte: Großer QR-Code in weißer Karte
qr_card = s11.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.9), Inches(1.8), Inches(4.5), Inches(4.7))
qr_card.adjustments[0] = 0.04
qr_card.fill.solid(); qr_card.fill.fore_color.rgb = CARD_BG
qr_card.line.color.rgb = LINE; qr_card.line.width = Pt(1)
s11.shapes.add_picture(r"presentation\assets\qr_webapp.png", Inches(1.3), Inches(2.0), width=Inches(3.7))
add_text(s11, 1.0, 5.9, 4.3, 0.45, "hidd123enna44me.github.io/european-heating-resilience", size=11.5, bold=True, color=TEAL, align=PP_ALIGN.CENTER)

# Rechte Spalte: 3 ultrakurze Punkte
add_bullets(
    s11, 6.0, 2.35, 6.4, 3.8,
    [
        "Europakarte mit Zeitregler (2015–2025)",
        "Alle Schock- & Verteilungsdaten live filterbar",
        "Regressions-Labor (OLS, WLS, FE) + R-Export",
        "Code unter CC BY-ND 4.0 · Daten CC BY 4.0"
    ],
    size=21, color=INK, gap=22
)

# ==============================================================================
# FOLIE 12: ZWISCHENFAZIT & AUSBLICK
# ==============================================================================
s12 = prs.slides.add_slide(blank); set_bg(s12)
add_header(s12, "Ausblick", "Zwischenfazit & nächste Schritte bis zur Abgabe", 12)

add_card(
    s12, 0.9, 1.85, 5.55, 4.7,
    "Vorläufiges Fazit",
    [
        "Gas-Lock-in verstärkt Schocks deutlich",
        "Hardware allein schützt nicht vor Ansteckung",
        "Ohne Dekommodifizierung droht Heizverzicht"
    ],
    accent=EMBER, title_size=21, item_size=19
)
add_card(
    s12, 6.85, 1.85, 5.55, 4.7,
    "Nächste Arbeitsschritte",
    [
        "Einbindung Fiskal-Schutzschirme (Bruegel)",
        "Vertiefung Literatur (Hickel, IMF, EZB)",
        "Ausarbeitung 12-Seiten-Essay & R-Anhang"
    ],
    accent=TEAL, title_size=21, item_size=19
)

out_path = r"presentation\Praesentation_Waermeresilienz.pptx"
prs.save(out_path)
print("Saved PowerPoint:", out_path)
