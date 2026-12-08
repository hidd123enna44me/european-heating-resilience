# Europäische Wärmeresilienz (European Heating Resilience)

Deutschsprachige interaktive Forschungsplattform, reproduzierbare R-Ökonometrie-Pipeline und Fortschrittspräsentation zu **fossiler Pfadabhängigkeit, Brennstoff-Ansteckung, erneuerbarem Heizen und sozialer Verwundbarkeit in Europa (2015–2025)** — erstellt für *Ökonomie des Klimaschutzes* (Ecological Economics, WU Wien).

- **Live Web-App (GitHub Pages):** https://hidd123enna44me.github.io/european-heating-resilience/
- **Interaktive Präsentation (Reveal.js):** https://hidd123enna44me.github.io/european-heating-resilience/slides/
- **PowerPoint-Präsentation:** [`presentation/Praesentation_Waermeresilienz.pptx`](presentation/Praesentation_Waermeresilienz.pptx)

---

## Funktionen der Web-App (`app/`)

1. **Europakarte:** Interaktive Choroplethenkarte (`EU-27` / `Gesamteuropa`, 41 Länder) mit animiertem Jahresregler (`2015–2025`), `Schock-Bilanz (2021–2023)` und klickbarem **Länder-Inspektor** (aufgeschlüsselter Raumwärme-Mix + monatlicher Heizpreisschock).
2. **Evidenz & Kanäle:** Integrierte 3-stufige Forschungsevidenz:
   - *Brennstoff-Ansteckung:* TTF-Gas- & Brent-Elastizitäten über alle 5 Heizträger + monatliches **TWFE-Shift-Share ($N = 3.240$)**, Vorkrisen-Placebo (`2016–2019`) & Merit-Order-Test.
   - *Pfadabhängigkeit & Gewichtung:* Ungewichtetes OLS vs. **bevölkerungsgewichtetes WLS**, Schätzer-Robustheit (Huber, Median-QR, ohne Malta) & **Leave-One-Out-Jackknife**.
   - *Grundbedürfnis Wärme & Versteckte Rationierung:* Einkommensarme (`<60 %` Median) vs. Nicht-Arme (`>60 %`) im First-Difference-Panel (inkl. BIP/Kopf & Heizgradtage) vs. Zahlungsrückstände (`ilc_mdes07`).
3. **Regressions-Labor:** Eigenständige Ökonometrie-Engine (`stats.js`) für **OLS / Bev.-WLS**, **Polynom (Grad 2 & 3)**, **Log-Linear**, **Log-Log**, **Huber-Robust (IRLS)** und **Panel-Fixed-Effects** inkl. VIFs, Residuendiagnostik und kopierbarem **R-Code**.
4. **Ländervergleich & Korrelationen:** Monatlicher Energiepreisvergleich mit Weltbank-TTF-Overlay + klickbare Pearson-/Spearman-Korrelationsmatrix.
5. **Daten & Export:** Durchsuchbare Ansicht aller Datensätze & R-Ergebnistabellen (Tabellen 1–5) mit CSV-Download.

---

## Projektstruktur

```text
├── app/
│   ├── index.html          # Deutsche Web-App (CC BY-ND 4.0)
│   ├── styles.css          # Warm-Editoriales Design (CC BY-ND 4.0)
│   ├── stats.js            # Ökonometrie- & WLS-Engine (CC BY-ND 4.0)
│   ├── app.js              # UI & Plotly-Visualisierungen (CC BY-ND 4.0)
│   ├── data.js             # Gebündelte Eurostat- & Weltbank-Daten (CC BY 4.0)
│   └── slides/             # Interaktives Reveal.js-Deck + QR-Code (CC BY-ND 4.0)
├── presentation/
│   ├── Praesentation_Waermeresilienz.pptx
│   └── assets/             # 5 maßgeschneiderte R-Grafiken + QR-Code
├── scripts/
│   ├── 01_download_data.R          # Lädt 11 Eurostat- & 1 Weltbank-Datei
│   ├── 02_preliminary_analysis.R   # Erste Querschnitts-Exploration
│   ├── 03_prepare_webapp_data.R    # Baut app/data.js
│   ├── 04_deep_dive_econometrics.R # 3-stufige Ökonometrie + Tabellen & Grafiken
│   ├── 05_generate_slide_charts.R  # Erzeugt die 5 Präsentationsgrafiken
│   └── 06_build_presentation.py    # Baut das minimalistische PPTX-Deck
├── data/                   # Rohdaten Eurostat & Weltbank (CC BY 4.0)
├── output/                 # Ergebnistabellen (CSV) & Publikationsgrafiken (PNG)
├── ANALYSIS_DEEP_DIVE.md   # Wissenschaftliches Methoden- & Ergebnis-Memo
├── LICENSE
└── README.md
```

---

## Reproduktion in R

Benötigte R-Pakete: `dplyr`, `tidyr`, `ggplot2`, `readxl`, `curl`, `jsonlite`, `sandwich`, `MASS`, `quantreg`.

```r
source("scripts/01_download_data.R")
source("scripts/04_deep_dive_econometrics.R")
source("scripts/03_prepare_webapp_data.R")
source("scripts/05_generate_slide_charts.R")
```

---

## Datenquellen & Lizenzen

- **Code (`scripts/`, `app/index.html`, `app/styles.css`, `app/stats.js`, `app/app.js`, `app/slides/index.html`):** Lizenziert unter **[CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/)**.
- **Daten (`data/`, `app/data.js`):** Verbleiben unter **CC BY 4.0** bei **Eurostat (Europäische Union)** (`nrg_ind_ren`, `nrg_ind_id`, `nrg_d_hhq`, `prc_hicp_midx`, `prc_hicp_manr`, `prc_hicp_inw`, `ilc_mdes01`, `ilc_mdes07`, `demo_pjan`, `nama_10_pc`, `nrg_chdd_a`) und **The World Bank** (*Commodity Price Data – The Pink Sheet*). Siehe [LICENSE](LICENSE) für vollständige Hinweise und Disclaimer.
