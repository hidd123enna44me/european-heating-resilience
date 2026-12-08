# Project Handoff: *Ökonomie des Klimaschutzes* (Ecological Economics – Course 2)

> **Purpose:** Weekend laptop handoff summarizing the course requirements, everything discussed and researched in the initial setup chat, the current leading group project direction, verified dataset links/codes, and open next steps. Designed so you can pick up seamlessly on another machine (with or without an AI assistant).

---

## 1. Files Already in This Directory

- `Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf` (38 slides): Course overview, structure, schedule, grading, required readings, and Planetary Boundaries.
- `Session_2_Ökonomie_des_Klimaschutzes.pdf` (79 slides): Neoclassical Environmental Economics vs. Ecological Economics, Green Growth / Decoupling vs. Degrowth, detailed Group Paper requirements, AI/plagiarism rules, Contribution Statement, research methods, and suggested datasets.
- `Jason Hickel - Less is More.pdf` (285 pages): Core course book (*Less is More: How Degrowth Will Save the World*, 2020; Introduction + Chapters 1–6).

---

## 2. Course & Group Project Requirements (from the Slides)

- **Course & Instructor:** *Ökonomie des Klimaschutzes* — Linus Eckert, MSc (`linus.eckert@wu.ac.at`), Institute for Ecological Economics, Department of Socioeconomics, WU Vienna.
- **Schedule & Key Dates:**
  - `19.11.2026` (12:30–14:00): Introduction
  - `26.11.2026` (10:00–13:00): Recap & History of Ecological Economics & Intro Methods / Group Project
  - `03.12.2026` (Online Video): Introduction to R *(focus on understanding the structure, not memorizing syntax; be ready to use RStudio on `10.12.`)*
  - `10.12.2026`, `17.12.2026`, `07.01.2027`, `14.01.2027`, `21.01.2027` (10:00–13:00): Book chapter presentations (*Less is More* Intro + Chapters 2–5), Group Project Presentations (Groups 1–5), and hands-on group work.
  - **Canvas Rule:** Register for both (1) Book Chapter Presentation and (2) Group Project, and **do not pick the same date/group number for both** (e.g., if you are Group 1 for the chapter presentation, pick a different group number for the project presentation).
- **Grading Breakdown:**
  - **40%** Group Project (**Essay: 2 pages per student** + **R-Script**)
  - **30%** Group Project Presentation (**12–15 min**: reflection + current progress or results depending on presentation date)
  - **20%** Book Chapter Presentation (**12–15 min**: core contents + your thoughts)
  - **10%** Oral Participation (discussion & reflection on book and group presentations)
  - *Grade Scale:* `1` (89–100), `2` (76–88), `3` (64–75), `4` (51–63), `5` (0–50).
- **Required Paper Structure (Session 2, Slides 32–40):**
  1. **Introduction:** Context / important real-world problem, specific knowledge gap, purpose of the essay & explicit Research Question.
  2. **Methodology:** Dataset selection and R-based empirical approach.
  3. **Results:** Empirical description and R visualizations (`ggplot2`, etc.).
  4. **Discussion:** Critical engagement with course literature & additional scholarly literature (Google Scholar / WU Library), embedding results in context, reflection.
  5. **Conclusion:** Summary, direct answer to the Research Question, placing findings in the broader context (avoid overclaiming or introducing brand-new topics).
  6. **References (*Quellenverzeichnis*):** Consistent citation style (e.g., APA or Chicago).
  7. **Appendix:**
     - **R-Script** (reproducible code)
     - **Documentation of AI use** *(mandatory **per person**! Undisclosed or unauthorized AI use is treated as academic dishonesty/cheating)*
     - **Contribution Statement** (who worked on which parts)
- **Core Theoretical Framing (Course Literature):**
  - Guiding question (Session 1, Slide 33): *"Wie können wir Strukturen schaffen, die ein gutes Leben für alle innerhalb der planetaren Grenzen ermöglichen?"*
  - Key concepts from Session 2: Human Needs / Basic Needs (Maslow, Max-Neef, Doyal & Gough) vs. insatiable neoclassical utility/preferences, sufficiency vs. luxury consumption, decoupling critique (Wiedmann et al., 2020 — no evidence of sufficient global absolute decoupling), Green Growth vs. Degrowth.
  - Readings: Hickel (2020) *Less is More*; further readings: Jackson (2009) *Prosperity without Growth*, Schmelzer (2016) *The Hegemony of Growth*, Raworth (2018) *Doughnut Economics*.

---

## 3. What Happened in This Chat (Chronological Log)

1. **Workspace Analysis:** Extracted and read all slides from Session 1 and Session 2 and inspected the TOC of Hickel's *Less is More*; compiled all course rules, grading weights, and structural requirements.
2. **Explicit User Reminder Set:** You asked to be reminded at the end of the project to include the **Contribution Statement** of all group members *(note: it is in fact shown on Session 2, Slides 34–40, with an example on Slide 40)*. See Section 7 below!
3. **Comprehensive Dataset Research (Browser-Verified):** Searched and verified free, R-friendly Ecological Economics datasets (SDI, Leeds Doughnut, WID.world, UNEP-IRP Material Flows, EDGAR, Eurostat `env_ac_mfa`, Global Footprint Network, World Bank Carbon Pricing Dashboard).
4. **Austria Energy-Source Exploration:** Investigated official Austrian energy datasets (Statistik Austria *Energiebilanzen*, E-Control, Eurostat `nrg_bal_c`, APG, `data.gv.at`, OWID) and identified two strong Ecological Economics angles for Austria:
   - *"Strom-Illusion" vs. Gesamtenergie:* Electricity looks very renewable in Austria, while total final energy (especially transport and industry) remains heavily fossil-dependent.
   - *Energy Addition vs. Energy Transition:* Checking whether renewables actually displaced fossil fuels in absolute terms or simply added onto total demand.
5. **Narrowed Research Angle — Shock Dependency & Renewable Stabilization:** Explored how to measure countries' exposure to global fossil-fuel shocks and the extent to which renewable energy stabilizes prices, inflation, and social outcomes.
6. **Current Leading Operationalization — Heating Costs (*Heizkosten*):** Refined the topic to measure fossil shock dependency and renewable stabilization specifically through **household heating costs and heating energy poverty**, connecting climate/energy data directly to **Human Basic Needs** (*warm housing*).

---

## 4. Current Leading Project Idea: Heating Costs, Fossil Shocks & Renewable Stabilization

### Draft Research Question
- **DE:** *„Inwieweit dämpft ein höherer Anteil erneuerbarer Energien im Wärmesektor die Heizkosten-Volatilität und den Anstieg von Energiearmut während globaler fossiler Preisschocks (2021–2023) in Europa?“*
- **EN:** *"To what extent does a higher share of renewable energy in the heating sector dampen heating-cost volatility and rising energy poverty during global fossil-fuel price shocks (2021–2023) in Europe?"*

### Why This Fits Ecological Economics & This Course
- **Basic Human Needs:** Space heating accounts for ~61–64% of EU household energy consumption and is a core physiological/social need (warm housing), directly contrasting with neoclassical "all consumption is equal utility" assumptions.
- **Fossil Lock-In vs. Resilience:** Highlights structural dependence on imported fossil fuels (natural gas, heating oil) vs. domestic renewable provisioning.
- **Clean R Workflow:** Almost all EU-27 variables come from **Eurostat** using the R package `eurostat` (`eurostat::get_eurostat(...)`) with consistent ISO/NUTS country codes (`geo`) and time dimensions.

### Verified Dataset Setup (EU-27 + Optional Austria Deep-Dive)

| Role in Analysis | Source / Code | What It Measures & Notes |
|---|---|---|
| **1. Heating Energy Mix** *(Exposure / Mitigation)* | Eurostat `nrg_d_hhq` | Annual household energy consumption by end-use (**space heating**) and fuel (gas, oil, renewables, district heating, electricity). |
| **2. Renewables in Heating & Cooling** | Eurostat `nrg_ind_ren` (indicator `REN_H_C`) | Share of renewable energy specifically in the **Heating & Cooling** sector by country & year. |
| **3. Fossil Import Dependency** | Eurostat `nrg_ind_id` | Net energy imports / gross available energy (%), broken down by **natural gas, oil, coal, and total energy**. |
| **4. Monthly Heating Inflation** *(Outcome 1)* | Eurostat `prc_hicp_manr` (annual rate) / `prc_hicp_midx` (index) | Monthly HICP sub-indices via COICOP codes:<br>• `CP0451`: Electricity (heat pumps / electric heating)<br>• `CP0452`: Gas<br>• `CP0453`: Liquid fuels (heating oil)<br>• `CP0454`: Solid fuels (wood, pellets, coal)<br>• `CP0455`: Heat energy (district heating)<br>• `NRG`: Total energy |
| **5. Absolute Household Prices** *(Outcome 2)* | Eurostat `nrg_pc_202` (Gas) & `nrg_pc_204` (Electricity) | Bi-annual household prices in €/kWh, split by energy cost vs. network charges vs. taxes/levies. |
| **6. Energy Poverty / Basic Needs** *(Outcome 3)* | Eurostat `ilc_mdes01` | EU-SILC indicator: *% of population unable to keep home adequately warm*. |
| **7. Exogenous Global Shock** | **World Bank Commodity Price Data ("Pink Sheet")** | [worldbank.org/en/research/commodity-markets](https://www.worldbank.org/en/research/commodity-markets) — Direct `.xlsx` (`CMO-Historical-Data-Monthly.xlsx` / `Annual.xlsx`): Brent crude oil, Europe natural gas (TTF), coal, 1960–present, no login. |

### Supplementary Austria-Specific Data Sources (If Adding an Austria Case Study)
- **Statistik Austria – *Energiebilanzen***: Annual national & federal-state balances (~80 energy carriers, `.ods` downloads & STATcube).
- **Statistik Austria – Mikrozensus *Energieeinsatz der Haushalte***: Biennial survey on household heating systems (gas, heating oil, district heating, pellets/wood, heat pumps) & energy use by federal state.
- **Statistik Austria – *Verbraucherpreisindex (VPI)***: Monthly Austrian consumer price indices for heating oil, natural gas, district heating, pellets/firewood, and electricity.
- **E-Control – *Elektrizitätsstatistik***: Gross electricity generation by source, consumption, imports/exports (`.csv` raw time series in yearly/monthly/hourly resolution & `.xlsx` reports).
- **APG (Austrian Power Grid) Transparency Portal**: High-frequency generation & grid data via portal (`https://transparency.apg.at`) and public REST API.
- **data.gv.at**: Open regional energy datasets across Austrian ministries, states, and cities.

### Planned R Analysis & Critical Discussion Twist
1. **Descriptive & Volatility Analysis:** Compare monthly price spikes and standard deviations across heating carriers (`CP0452` gas, `CP0453` oil vs. `CP0455` district heating, `CP0454` solid fuels, `CP0451` electricity) from 2019 to 2024/2025 alongside World Bank TTF/oil prices.
2. **EU-27 Regression / Quadrant Analysis:** Test whether pre-shock (2020) renewable heating share (`REN_H_C` / `nrg_d_hhq`) and lower gas import dependency (`nrg_ind_id`) are associated with smaller 2021–2023 increases in heating inflation (`prc_hicp_manr`) and energy poverty (`ilc_mdes01`).
3. **Ecological Economics Discussion Twist (High-Value Argument):** Even "local" or renewable-linked heating (district heating, pellets, electricity for heat pumps) experienced sharp price spikes in 2022–2023 due to **gas-indexed district heating tariffs, electricity merit-order pricing, and substitution demand**. Discussing *why* renewable technology alone does not guarantee price stability unless market pricing rules and ownership/provisioning structures are decoupled from fossil benchmarks ties directly into Session 2's critique of mainstream economics.

---

## 5. Alternative Verified Datasets (Backup Options from Browser Research)

If your group pivots away from heating costs, these datasets were already verified during the browser search (all freely downloadable without paywall/login for core data):

| Dataset | Focus / Ecological Economics Fit | Time Span | Format & Verified Portal |
|---|---|---|---|
| **Sustainable Development Index (SDI v2.0)** *(Jason Hickel)* | Beyond-GDP development vs. $\text{CO}_2$ & Material Footprint overshoot | 1990–2023 | Direct `.xlsx` (`SDI_and_Components1990-2023.xlsx`) — [sustainabledevelopmentindex.org/time-series](https://www.sustainabledevelopmentindex.org/time-series) |
| **A Good Life For All Within Planetary Boundaries** *(Univ. of Leeds)* | Doughnut Economics: 7 biophysical boundaries + 11 social thresholds | 1992–2015 | Direct `.xlsx` — [goodlife.leeds.ac.uk/download-data/](https://goodlife.leeds.ac.uk/download-data/) |
| **WID.world – Carbon Inequality** | Climate justice: personal carbon footprint across Top 1%, Top 10%, Middle 40%, Bottom 50% | Historical–recent | Custom CSV/XLSX & bulk ZIP — [wid.world/data/](https://wid.world/data/) |
| **UNEP-IRP Global Material Flows** | Green growth vs. degrowth test: Domestic Material Consumption (`DMC`) vs. Material Footprint (`MF`) | 1970–2024 | Direct export — [unep-irp-resourcepanel.resource-use.global/mfa](https://unep-irp-resourcepanel.resource-use.global/mfa) |
| **EDGAR (`EDGAR_2026_GHG`)** *(EU JRC)* | Sectoral GHG emissions (power, transport, buildings, industry, agriculture, waste) | 1970–2025 | Direct `.zip` (CSV/XLSX) — [edgar.jrc.ec.europa.eu/dataset_ghg2026](https://edgar.jrc.ec.europa.eu/dataset_ghg2026) |
| **Eurostat Material Flow Accounts (`env_ac_mfa`)** | EU/Austria `DMC` vs. `RMC` across 76 material categories | up to 2025 | `eurostat::get_eurostat("env_ac_mfa")` — [Eurostat Browser](https://ec.europa.eu/eurostat/databrowser/view/env_ac_mfa/default/table?lang=en) |
| **Global Footprint Network** | Ecological Footprint vs. Biocapacity, ecological deficit, Number of Earths | 1961–present | Direct CSV (*Country Trends*) / API — [data.footprintnetwork.org](https://data.footprintnetwork.org) |
| **World Bank Carbon Pricing Dashboard** | Carbon taxes, ETS coverage, price levels, revenues (121 instruments) | 1990–2026 | Direct `.xlsx` — [carbonpricingdashboard.worldbank.org/about-us#download-data](https://carbonpricingdashboard.worldbank.org/about-us#download-data) |

*(Additional well-known options noted for completeness: **Our World in Data** `owid/co2-data` & `owid/energy-data`, and the **Happy Planet Index**.)*

---

## 6. Open Decisions & Next Steps for the Weekend

1. **Group Logistics:**
   - Confirm total number of group members (`N`) → Paper length = **`2 × N` pages** (excluding references/appendix).
   - Confirm Canvas registration for both your **Book Chapter Presentation** and **Group Project Presentation** (on *different* dates!).
2. **Scope Decision:**
   - Lock in whether to do an **EU-27 comparative panel** (cleanest with Eurostat), **EU-27 + Austria deep-dive**, or **Austria-only** (Statistik Austria + E-Control).
   - Confirm the exact **Research Question** with your group.
3. **First R Test Script (RStudio):**
   - Install/load `eurostat`, `tidyverse`, `readxl`, `janitor`.
   - Pull `nrg_d_hhq`, `nrg_ind_ren`, `nrg_ind_id`, `prc_hicp_manr`, and `ilc_mdes01` in R to inspect available years, country coverage, and missing values for `2019–2024`.
   - Create 1–2 initial exploratory plots (e.g., World Bank gas price shock vs. EU heating HICP sub-indices; scatter of 2020 renewable heating share vs. 2021–2023 energy poverty change).
4. **Literature Search:**
   - Search Google Scholar / WU Library for peer-reviewed papers on *fossilflation*, *energy poverty & space heating*, *renewable energy price stabilization*, *merit-order / gas-indexed district heating*, alongside Hickel (2020), Jackson (2009), Raworth (2018), and Wiedmann et al. (2020).
5. **AI Log Habit:**
   - Start keeping a running log of every AI prompt/tool usage **per person** right away so the mandatory appendix is effortless at the end.

---

## 7. Mandatory End-of-Project Submission Checklist (DO NOT FORGET)

- [ ] **Contribution Statement** included in the Appendix *(explicitly requested reminder!)* — clearly state which group member did which part (e.g., R script, methodology, literature review, discussion, editing).
- [ ] **Documentation of AI Use** included in the Appendix **for every individual group member** (non-disclosure risks failing / disciplinary action).
- [ ] **R-Script** included/submitted cleanly and reproducibly alongside the essay.
- [ ] **Page Count** matches `2 pages × number of students`.
- [ ] **Consistent Citation Style** (APA / Chicago / etc.) and complete *Quellenverzeichnis*.
- [ ] **Presentation (12–15 min)** prepared for your assigned date (focus on reflection + current progress or results).
- [x] **QR Code for Live Web App** placed on the presentation slides *(added on Slide 11 of both `presentation/Praesentation_Waermeresilienz.pptx` and `app/slides/index.html` via `qr_webapp.png`, linking to `https://hidd123enna44me.github.io/european-heating-resilience/`)*!

---

## 8. Update (2026-11-26 17:15): Downloaded Datasets, Scripts & Preliminary Findings

- **Scripts Created:**
  - `scripts/01_download_data.R`: Downloads all 7 verified files into `data/` (`nrg_ind_ren.csv.gz`, `nrg_ind_id.csv.gz`, `nrg_d_hhq.csv.gz`, `prc_hicp_midx.csv.gz`, `prc_hicp_manr.csv.gz`, `ilc_mdes01.csv.gz`, `wb_pink_sheet_monthly.xlsx`).
  - `scripts/02_preliminary_analysis.R`: Builds `output/eu27_preliminary_summary.csv`, compares fuel-by-fuel price shocks (AT vs. EU-27), runs preliminary OLS regressions, and generates 3 charts (`output/fig1_fuel_price_shocks_at_vs_eu.png`, `output/fig2_ren_heating_vs_price_shock.png`, `output/fig3_ren_heating_vs_energy_poverty.png`).
  - *Note on R packages:* `eurostat` and `readr` are not installed on your PC; scripts use base R `read.csv(gzfile(...))`, `curl`, `dplyr`, `tidyr`, `ggplot2`, and `readxl` so they run out of the box.
- **Preliminary Results Summary:**
  - **Exogenous Shock (World Bank):** Natural gas Europe surged `+2060.1%` (2020 avg `$3.24` → 2022 peak `$70.04/mmbtu`); Brent oil `+183.9%`.
  - **Fuel Shocks in Austria (2019 = 100):** Gas (`CP0452`) peaked at `+213.96%` (`SD = 75.40`), Solid fuels/pellets (`CP0454`) `+124.76%`, Heating oil (`CP0453`) `+112.48%`, District heating (`CP0455`) `+109.49%`, Electricity (`CP0451`) `+55.47%`.
  - **EU-27 Regressions (`N = 27`):**
    - `space_heat_gas_2020` significantly predicts higher `cp045_peak_pct` (`r = 0.401`, `p = 0.0383`, `R² = 0.161`).
    - `ren_hc_2020` alone shows **no significant linear mitigation** of peak price shocks (`r = -0.044`, `p = 0.8267`) and only a weak negative correlation with energy poverty increases (`r = -0.243`, `p = 0.2214`).
  - **Strategic Takeaway:** The data strongly motivates combining **Option A + Option C**—showing that gas-dependent space heating drives price vulnerability, while renewable heating *alone* failed to fully insulate prices because district heating, biomass/pellets, and electricity markets remained coupled to fossil shocks (and Malta `MT` had price freezes at `-0.16%`, worth checking as an outlier/policy-intervention case).

---

## 9. Update (2026-11-26 17:22): Interactive Web App (`app/index.html`)

- **GitHub & GitHub Pages (Primary Live Hosting):**
  - **Repository:** `https://github.com/hidd123enna44me/european-heating-resilience`
  - **Live Web App (German):** `https://hidd123enna44me.github.io/european-heating-resilience/`
  - **Live Interactive Presentation (Reveal.js):** `https://hidd123enna44me.github.io/european-heating-resilience/slides/`
  - **Editable PowerPoint Deck:** `presentation/Praesentation_Waermeresilienz.pptx` (12 ultra-minimal German slides + QR code on Slide 11).
  - **Licensing:** Code licensed under **CC BY-ND 4.0** (`LICENSE`); bundled Eurostat & World Bank data remain under **CC BY 4.0**; copyrighted PDFs excluded via `.gitignore`.
- **Previous Netlify Deployment:**
  - **URL:** `https://rainbow-blancmange-b33a16.netlify.app` (Site Name: `rainbow-blancmange-b33a16`, Site ID: `e7b4056f-aa28-4a86-8f2f-8049ea92cf20`).
- **How to Open Locally (Works on Laptop Without Any Server):** Just double-click **`app/index.html`** in File Explorer (requires internet only for the Plotly.js CDN script; all Eurostat & World Bank data are bundled locally in `app/data.js` via `scripts/03_prepare_webapp_data.R`).
- **5 Built-in Modules:**
  1. **Europe Map Explorer:** Interactive Europe choropleth map (`EU-27` or `All Europe`), `2015–2024` time slider with **Play/Pause**, `2021–2023 Shock` mode, and clickable **Country Inspector** (fuel mix + monthly shock sparkline).
  2. **Regression Lab:** Run **OLS**, **Quadratic (Poly 2)**, **Cubic (Poly 3)**, **Log-Linear**, **Log-Log**, **Robust (Huber IRLS)**, or **Panel Fixed Effects** across single/multiple predictors with 95% CI bands, VIFs, residual diagnostics, country outlier exclusion chips (e.g. Malta `MT`), 1-click starter presets, and a **Copyable R Code** generator.
  3. **Austria & Country Deep-Dive:** Multi-country monthly fuel trajectories (`2016–present`) with **World Bank Europe Gas (TTF)** overlay, space heating fuel mix comparison, and energy poverty distributional gap (`Total` vs. `<60%` median income).
  4. **Correlation Heatmap:** Pearson $r$ & Spearman $\rho$ matrix—click any cell to jump straight into the Regression Lab with that $(X, Y)$ pair.
  5. **Data Explorer & Export:** Searchable, sortable table with one-click CSV download.
