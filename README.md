# European Heating Resilience

Interactive web explorer and reproducible R pipeline investigating **fossil-fuel shock dependency, household heating costs, renewable energy stabilization, and energy poverty across Europe (2015–2024)** — developed for the *Ökonomie des Klimaschutzes* (Ecological Economics) group project at WU Vienna.

**Live App (GitHub Pages):** https://hidd123enna44me.github.io/european-heating-resilience/

---

## Features

1. **Europe Map Explorer:** Interactive choropleth map (`EU-27` or `All Europe`, 41 countries) with an animated `2015–2024` time slider, `2021–2023` shock summary mode, and a clickable **Country Inspector** (heating fuel mix + monthly price shock curve vs. EU-27).
2. **Regression Lab:** Pure-JS econometrics engine running **OLS** (simple/multiple), **Polynomial (Deg 2 & 3)**, **Log-Linear**, **Log-Log**, **Huber Robust Regression (IRLS)**, and **Panel Fixed Effects** with 95% confidence bands, VIFs, residual diagnostics, outlier exclusion toggles, 1-click starter models, and copyable **R code**.
3. **Austria & Country Deep-Dive:** Multi-country monthly heating-fuel HICP trajectories (`2016–present`) paired with **World Bank Europe Natural Gas (TTF)** prices, space-heating fuel mixes, and the **Energy Poverty Distributional Gap** (Total vs. `<60%` median income).
4. **Correlation Heatmap:** Interactive Pearson ($r$) & Spearman ($\rho$) matrix—click any cell to launch that $(X, Y)$ pair in the Regression Lab.
5. **Data Explorer & Export:** Searchable, sortable table with one-click CSV download.

---

## Repository Structure

```text
├── app/
│   ├── index.html          # Main web application (CC BY-ND 4.0)
│   ├── styles.css          # Stylesheet (CC BY-ND 4.0)
│   ├── stats.js            # Econometrics & R code generator (CC BY-ND 4.0)
│   ├── app.js              # UI & Plotly visualizations (CC BY-ND 4.0)
│   └── data.js             # Bundled Eurostat + World Bank data (CC BY 4.0)
├── scripts/
│   ├── 01_download_data.R          # Downloads raw Eurostat & World Bank files
│   ├── 02_preliminary_analysis.R   # Summary stats, OLS models & PNG figures
│   └── 03_prepare_webapp_data.R    # Builds app/data.js from data/
├── data/                   # Raw Eurostat (.csv.gz) & World Bank (.xlsx) files (CC BY 4.0)
├── output/                 # Preliminary summary CSV & PNG charts
├── .github/workflows/
│   └── pages.yml           # Deploys app/ to GitHub Pages
├── LICENSE
└── README.md
```

---

## Reproducing the Data Pipeline in R

Required R packages: `dplyr`, `tidyr`, `ggplot2`, `readxl`, `curl`, `jsonlite`.

```r
source("scripts/01_download_data.R")
source("scripts/02_preliminary_analysis.R")
source("scripts/03_prepare_webapp_data.R")
```

---

## Data Sources & Attributions (CC BY 4.0)

- **Eurostat (European Union):** Datasets `nrg_ind_ren`, `nrg_ind_id`, `nrg_d_hhq`, `prc_hicp_midx`, `prc_hicp_manr`, and `ilc_mdes01`, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (see [Eurostat Copyright Notice](https://ec.europa.eu/eurostat/web/main/help/copyright-notice)).
  - *Modifications:* Filtered to European countries (`2015–2024`), HICP monthly series re-indexed (`2019 = 100` and `2020 = 100`), household space-heating shares computed in `TJ`, and `2021–2023` peak/volatility metrics aggregated in R. Eurostat bears no responsibility for these derived calculations or interpretations.
- **The World Bank:** *World Bank Commodity Price Data (The Pink Sheet)*, Monthly Prices (`Natural gas, Europe`, `Crude oil, Brent`, `Coal, Australian`), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) subject to the [World Bank Open Data Terms of Use](https://www.worldbank.org/en/about/legal/terms-and-conditions).
  - *Modifications:* Extracted energy price series aligned to `2016-01` onward.

---

## License

- **Code (`scripts/`, `app/index.html`, `app/styles.css`, `app/stats.js`, `app/app.js`):** Licensed under **Creative Commons Attribution-NoDerivatives 4.0 International ([CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/))**.
- **Data (`data/`, `app/data.js`):** Remains under **CC BY 4.0** by Eurostat and the World Bank (see `LICENSE` for full details).
- **Plotly.js (`v2.35.2`):** MIT License (loaded via CDN).
