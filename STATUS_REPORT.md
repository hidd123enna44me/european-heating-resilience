# Status Report: Ecological Economics – Course 2 (Ökonomie des Klimaschutzes)

Last Updated: 2026-12-08 18:47

## Current Status

- **Phase:** Aligned PowerPoint (`Praesentation_Waermeresilienz_neu.pptx` saved cleanly alongside locked `Praesentation_Waermeresilienz.pptx`) and Reveal.js (`app/slides/index.html`) 1:1 — fixing the Slide 02 `+2.060 %` line break in HTML and vertically centering Slide 01 & Slide 03 in PowerPoint. Ready for GitHub Pages deployment.
- **Leading Project Direction:** Measuring EU-27 exposure to global fossil-fuel shocks, cross-fuel contagion (gas, pellets, electricity, district heating), and regressive thermal deprivation vs. utility arrears—grounded in Hickel (*Less is More*), ECB fossilflation, IMF pass-through, and Bruegel fiscal-shield literature (Group size: 6 students = 12-page essay target).
- **Live Deployments:**
  - **GitHub Repository:** `https://github.com/hidd123enna44me/european-heating-resilience`
  - **Live German Web App (GitHub Pages):** `https://hidd123enna44me.github.io/european-heating-resilience/`
  - **Live Presentation (Reveal.js):** `https://hidd123enna44me.github.io/european-heating-resilience/slides/`
  - **PowerPoint Deck:** [Praesentation_Waermeresilienz.pptx](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/presentation/Praesentation_Waermeresilienz.pptx)
- **Licensing & Copyright Compliance:**
  - Code (`scripts/`, `app/*.html`, `app/styles.css`, `app/stats.js`, `app/app.js`, `app/slides/index.html`) licensed under **CC BY-ND 4.0** (`LICENSE`).
  - Raw & derived data (`data/`, `app/data.js`) remains under **CC BY 4.0** (11 Eurostat datasets + World Bank Pink Sheet).
  - Copyrighted course/book PDFs (`*.pdf`) excluded via `.gitignore`.
- **Active Reminders & Next Steps:**
  - Optionally add the 6 group member names to Slide 1 of the PowerPoint/Reveal.js deck before next week's presentation (`17. Dezember 2026`).
  - **Presentation Reminder (Completed):** Scannable monochrome QR code linking to `https://hidd123enna44me.github.io/european-heating-resilience/` is embedded cleanly on Slide 12.
  - **End-of-Project Reminder:** Include the **Contribution Statement** of all 6 group members, per-person **Documentation of AI use**, and the **R-Script** in the Appendix of the 12-page essay.

## Project Baseline (Initial State)

When this project workspace was first opened (`2026-11-26`), the directory contained the three core course files for *Ökonomie des Klimaschutzes* (WU Vienna, Institute for Ecological Economics, Instructor: Linus Eckert, MSc):
- [Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf) (38 slides): Course structure, schedule (`19.11.2026` – `21.01.2027`), grading (`40%` Group Project Paper + R-Script, `30%` Group Project Presentation, `20%` Book Chapter Presentation, `10%` Oral Participation), and Planetary Boundaries.
- [Session_2_Ökonomie_des_Klimaschutzes.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Session_2_Ökonomie_des_Klimaschutzes.pdf) (79 slides): Neoclassical Environmental Economics vs. Ecological Economics, Green Growth/Decoupling vs. Degrowth, required paper structure (Introduction, Methodology, Results, Discussion, Conclusion, References, Appendix with R-Script, per-person AI Documentation, and Contribution Statement), plus methods and suggested data portals.
- [Jason Hickel - Less is More.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Jason%20Hickel%20-%20Less%20is%20More.pdf) (285 pages): Core course reading (*Less is More: How Degrowth Will Save the World*, 2020; Introduction + Chapters 1–6).

No code, R scripts, or project markdown files existed yet at baseline.

## Activity Log

### 2026-12-08 18:47
- **Summary:** Fixed HTML/PPTX alignment parity: (1) prevented `.hero-stat` (`+2.060 %`) from wrapping onto two lines on HTML Slide 02 (`white-space: nowrap`, `110px`, balanced `1fr 1fr` grid) and adjusted Slide 03 statement size (`64px`) and Slide 08 table cell size (`24px`) for Noto Sans width; (2) vertically centered Slide 01 cover (`bar y = 2.38"`, matching HTML) and Slide 03 (`MSO_ANCHOR.MIDDLE`) in `scripts/06_build_presentation.py` and visually verified `Folie1.PNG` & `Folie3.PNG` via PowerPoint COM export. Because `presentation/Praesentation_Waermeresilienz.pptx` is currently open/locked in PowerPoint, saved the updated embedded build safely to `presentation/Praesentation_Waermeresilienz_neu.pptx` (`1.58 MB`).
- **Files modified:** `scripts/06_build_presentation.py`, `presentation/Praesentation_Waermeresilienz_neu.pptx` (created alongside locked original), `app/slides/index.html`, [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md).
- **Outcome / Next steps:** Deploying alignment fixes to GitHub Pages; once user closes `Praesentation_Waermeresilienz.pptx`, they can rename `_neu.pptx` over it if desired.

### 2026-12-08 18:38
- **Summary:** Installed `Noto Sans` (Regular, Italic, Medium, Bold) static TrueType fonts locally on Windows via `scripts/00_install_fonts.py` and updated all sans-serif typography across Matplotlib charts (`scripts/05_generate_editorial_charts.py`), PowerPoint (`scripts/06_build_presentation.py` → `presentation/Praesentation_Waermeresilienz.pptx`, embedded `1.58 MB`, visually verified via PowerPoint COM PNG export), and the Reveal.js presentation (`app/slides/index.html`) to `Noto Sans`.
- **Files modified:** `scripts/00_install_fonts.py`, `scripts/05_generate_editorial_charts.py`, `scripts/06_build_presentation.py`, `presentation/Praesentation_Waermeresilienz.pptx`, `presentation/assets/slide_fig*.png`, `app/slides/index.html`, [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md).
- **Outcome / Next steps:** Deploying `Noto Sans` update to GitHub Pages.

### 2026-12-08 18:15
- **Summary:** Polished the Harald Dunnink editorial presentation across PowerPoint, Matplotlib charts, and Reveal.js: (1) downloaded and installed official SIL OFL static TrueType fonts (`Newsreader 36pt` + `DM Sans`) locally on Windows via `scripts/00_install_fonts.py` and embedded them directly into `presentation/Praesentation_Waermeresilienz.pptx` via PowerPoint COM (`1.40 MB`); (2) expanded the chart color palette to a high-contrast, projector-legible Dutch editorial system (`#D9381E` vermilion, `#1D4E89` cobalt, `#1F6E58` pine green, `#B86B11` raw ochre, `#47525E` dark slate, `#7D8792` steel, `#DCE5EE` bubble fill) eliminating washed-out grey curves; (3) removed patchy bold/regular mixing (uniform Regular weights across body copy, charts, and Booktabs table rows); (4) fixed vertical alignment & equal top/bottom hairline spacing on Slides `02`, `04`, `08`, and `11`; (5) stepped up all slide and chart font sizes by a full step with 12-slide PowerPoint COM visual verification; and (6) synchronized `app/slides/index.html` 1:1 (`Newsreader` + `DM Sans`, validated via `node --check`).
- **Files modified:** `scripts/00_install_fonts.py` (created), `scripts/05_generate_editorial_charts.py` (upgraded), `scripts/06_build_presentation.py` (upgraded), `presentation/Praesentation_Waermeresilienz.pptx` & `presentation/assets/*.png` (rebuilt with embedded fonts), `app/slides/index.html` (synced 1:1), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Deploying final polish to GitHub Pages and verifying `/slides/` live URL.

### 2026-12-08 17:52
- **Summary:** Performed a complete ground-up editorial redesign of the German presentation following user feedback and Harald Dunnink / Momkai (*Cultivating Calm* / *De Correspondent*) design principles. Eliminated all rounded cards, colored top strips, eyebrow kickers, bullet points, full sentences, trailing periods, speaker notes, and default `ggplot2` visuals. Built a cohesive high-contrast print & thermal restraint palette (`#FFFFFF`, `#141413`, `#F5F4F0`, `#6E6D69`, `#E2E0DA`, and single vermilion accent `#D9381E`) paired with `Georgia` (display/serif) and `Franklin Gothic Book`/`Medium` (sans) in PowerPoint, and `Newsreader` + `Libre Franklin` in Reveal.js. Replaced `scripts/05_generate_slide_charts.R` with bespoke 300 DPI Matplotlib charts (`scripts/05_generate_editorial_charts.py`, using `cov_type="HC3", use_t=True` and `table1_cross_section_robustness.csv` for exact R parity `p = 0,048` on Slide 06, clean non-overlapping right-margin direct labels, hairline zero-axes, zero legends) and monochrome `#141413`-on-`#FFFFFF` QR codes. Rebuilt `presentation/Praesentation_Waermeresilienz.pptx` (`scripts/06_build_presentation.py`, shadow-free vector hairlines, strict Booktabs regression table on Slide 08, 3–4 short fragments max on text slides, dark `#141413` statement breathers on Slides 01/03/12), visually verified all 12 exported PNGs via PowerPoint COM automation, and rebuilt `app/slides/index.html` to match 1:1 with interactive Plotly charts (syntax checked via `node --check`).
- **Files modified:** `scripts/05_generate_editorial_charts.py` (created), `scripts/05_generate_slide_charts.R` (removed), `scripts/06_build_presentation.py` (rebuilt), `presentation/Praesentation_Waermeresilienz.pptx` & `presentation/assets/*` (rebuilt), `app/slides/index.html` & `app/slides/qr_webapp.png` (rebuilt), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Deployed redesigned presentation to GitHub & GitHub Pages; ready for next week's progress presentation (`17.12.2026`).

### 2026-12-08 17:18
- **Summary:** Completely rebuilt the web application in German (`app/index.html`, `app/styles.css`, `app/stats.js`, `app/app.js`, `scripts/03_prepare_webapp_data.R` -> `app/data.js`) with a cohesive warm-editorial design, integrating all 12 Eurostat/World Bank datasets, a dedicated `Evidenz & Kanäle` research tab (pass-through elasticities, TWFE/placebo/merit-order table, OLS vs. Pop-WLS bubble plot, estimator robustness & leave-one-out jackknife, distributional energy poverty trajectory, and hidden rationing FD coefficients), and Population-Weighted WLS in the Regression Lab. Generated scannable QR codes (`qr_webapp.png`), 5 custom German presentation charts (`scripts/05_generate_slide_charts.R`), a 12-slide ultra-minimalist PowerPoint (`presentation/Praesentation_Waermeresilienz.pptx` via `scripts/06_build_presentation.py`, visually QA'd slide-by-slide via PowerPoint PNG export), and an interactive German Reveal.js deck (`app/slides/index.html`). Updated `LICENSE` and `README.md` and deployed everything to GitHub & GitHub Pages.
- **Files modified:** `app/*` (rebuilt in German), `app/slides/index.html` & `qr_webapp.png` (created), `presentation/Praesentation_Waermeresilienz.pptx` & `presentation/assets/*` (created), `scripts/03_prepare_webapp_data.R` (upgraded), `scripts/05_generate_slide_charts.R` & `scripts/06_build_presentation.py` (created), `LICENSE`, `README.md`, [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md).
- **Outcome / Next steps:** Group of 6 ready for next week's progress presentation (fill in group member names on Slide 1).

### 2026-12-08 15:45
- **Summary:** Conducted literature review (ECB fossilflation, IMF pass-through, Bruegel fiscal shields, Bioenergy Europe pellet substitution, EU-SILC energy poverty, and Hickel *Less is More* pp. 178, 207–208) and executed a 3-stage deep-dive econometric pipeline in R (`scripts/04_deep_dive_econometrics.R`). Downloaded 5 additional Eurostat datasets (`demo_pjan`, `nama_10_pc`, `nrg_chdd_a`, `prc_hicp_inw`, `ilc_mdes07`) via `scripts/01_download_data.R`. Produced 5 CSV tables (`output/table1`–`table5*.csv`), 4 PNG figures (`output/fig4`–`fig7*.png`), and a comprehensive scientific memo (`ANALYSIS_DEEP_DIVE.md`). Key findings: Pop-WLS & monthly TWFE shift-share confirm gas lock-in drives price shocks (passing a 2016–2019 placebo test, `p = 0.5364`), every heating fuel—including pellets (`p < 0.0001`), electricity (`p < 0.0001`), and district heating (`p = 0.0019`)—exhibits TTF gas contagion, and energy inflation causes >2x larger thermal deprivation increases for low-income households (`B_60`) than non-poor households (`A_60`) while utility bill arrears (`ilc_mdes07`) remain statistically flat (evidence of hidden thermal rationing).
- **Files modified:** `scripts/01_download_data.R` (updated), `scripts/04_deep_dive_econometrics.R` (created), `data/*` (5 new files downloaded), `output/table1–table5*.csv` (created), `output/fig4–fig7*.png` (created), [ANALYSIS_DEEP_DIVE.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/ANALYSIS_DEEP_DIVE.md) (created), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Ready for user review, clarifying questions, and potential GitHub/web-app sync.

### 2026-12-08 15:12
- **Summary:** Provided a brief project roundup covering the core research focus, work completed so far, and remaining deliverables/steps.
- **Files modified:** [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated)
- **Outcome / Next steps:** Ready to finalize group logistics, refine the R analysis, and draft the paper & presentation.

### 2026-12-08 15:10
- **Summary:** Renamed the web application and GitHub repository from `EuroHeat Shock Explorer` (`euroheat-shock-explorer`) to **European Heating Resilience** (`european-heating-resilience`), updated all references (`app/index.html`, `app/app.js`, `README.md`, `.github/workflows/pages.yml`, `scripts/03_prepare_webapp_data.R`, `HANDOFF.md`, `STATUS_REPORT.md`), renamed the remote GitHub repository via API, and redeployed GitHub Pages.
- **Files modified:** `app/index.html`, `app/app.js`, `README.md`, `.github/workflows/pages.yml`, `scripts/03_prepare_webapp_data.R`, [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md).
- **Outcome / Next steps:** Live at `https://hidd123enna44me.github.io/european-heating-resilience/`.

### 2026-12-08 15:06
- **Summary:** Initialized Git repository (`main`), verified data licensing (Eurostat CC BY 4.0 & World Bank Pink Sheet CC BY 4.0), excluded copyrighted course/book PDFs via `.gitignore`, added `LICENSE` (CC BY-ND 4.0 for original code + CC BY 4.0 data carve-out), `README.md`, `.github/workflows/pages.yml`, and attribution footer in `app/index.html`. Created public GitHub repository `https://github.com/hidd123enna44me/euroheat-shock-explorer` and deployed `app/` to GitHub Pages.
- **Files modified:** `.gitignore` (created), `LICENSE` (created), `README.md` (created), `.github/workflows/pages.yml` (created), `app/index.html` (updated footer), [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (updated), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Site published to GitHub & GitHub Pages (`https://hidd123enna44me.github.io/euroheat-shock-explorer/`).

### 2026-12-03 14:36
- **Summary:** Verified connected Netlify plugin via `netlify-project-services-reader` (`get-projects`) and recorded the live web app deployment details (`https://rainbow-blancmange-b33a16.netlify.app`, Site Name `rainbow-blancmange-b33a16`, Site ID `e7b4056f-aa28-4a86-8f2f-8049ea92cf20`, current deploy `6b08600d1182e3a63cc68b60` in `ready` state).
- **Files modified:** [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (updated), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated)
- **Outcome / Next steps:** Future web app updates can be pushed directly through the Netlify plugin; ready for subdomain rename, QR code generation, or paper/analysis work.

### 2026-11-26 18:06
- **Summary:** Recorded user's reminder to include a **QR code for the live web app** on the group presentation slides in both `HANDOFF.md` and `STATUS_REPORT.md`.
- **Files modified:** [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (updated), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated)
- **Outcome / Next steps:** Reminder tracked alongside the end-of-project Contribution Statement reminder.

### 2026-11-26 17:34
- **Summary:** Advised the user on the best ways to share the static `app/` web explorer with group members (Netlify Drop for an instant live URL, GitHub Pages for versioned updates, ZIP archive of `app/`, or bundling into a single self-contained `.html` file).
- **Files modified:** [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated)
- **Outcome / Next steps:** Ready to bundle into a single HTML file or assist with hosting if requested.

### 2026-11-26 17:22
- **Summary:** Built and verified the interactive web application **EuroHeat Shock Explorer** (`app/index.html`, `app/styles.css`, `app/stats.js`, `app/app.js`) powered by `scripts/03_prepare_webapp_data.R` -> `app/data.js` (`410` annual rows, `41` shock countries, `120` monthly dates). Features include: (1) interactive Europe choropleth map with 2015–2024 time slider + Play/Pause animation and clickable Country Inspector; (2) full Regression Lab supporting OLS, Polynomial (deg 2 & 3), Log-Linear, Log-Log, Huber Robust IRLS, and Panel Fixed Effects, plus VIFs, residual diagnostics, country outlier exclusion, and copyable R code; (3) Austria & Country Deep-Dive with World Bank gas price overlay and energy poverty distributional gap; (4) clickable Pearson/Spearman Correlation Heatmap; and (5) searchable CSV Data Explorer. Verified JS syntax and econometrics accuracy in Node.js against R (`OLS Gas->Shock`: `N = 27`, `R² = 0.1606`, `p = 0.0383`).
- **Files modified:** `scripts/03_prepare_webapp_data.R` (created), `app/data.js` (generated), `app/stats.js` (created), `app/styles.css` (created), `app/index.html` (created), `app/app.js` (created), [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (updated), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Ready for interactive exploration on PC and laptop (`app/index.html`).

### 2026-11-26 17:15
- **Summary:** Wrote and ran `scripts/01_download_data.R` to download 6 Eurostat SDMX-CSV datasets (`nrg_ind_ren`, `nrg_ind_id`, `nrg_d_hhq`, `prc_hicp_midx`, `prc_hicp_manr`, `ilc_mdes01`) and the World Bank Commodity Price Data Monthly Excel (`wb_pink_sheet_monthly.xlsx`) into `data/`. Wrote and ran `scripts/02_preliminary_analysis.R` to compute the EU-27 summary table (`output/eu27_preliminary_summary.csv`), Austria vs. EU-27 fuel-by-fuel price shocks, World Bank exogenous shock jumps, OLS correlations/regressions, and 3 exploratory PNG plots (`output/fig1_fuel_price_shocks_at_vs_eu.png`, `output/fig2_ren_heating_vs_price_shock.png`, `output/fig3_ren_heating_vs_energy_poverty.png`). Updated `HANDOFF.md` with the downloaded files and preliminary findings.
- **Files modified:** `scripts/01_download_data.R` (created), `scripts/02_preliminary_analysis.R` (created), `data/*` (7 files downloaded), `output/eu27_preliminary_summary.csv` (created), `output/fig1–fig3*.png` (3 plots created), [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (updated), [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (updated).
- **Outcome / Next steps:** Preliminary results confirm gas-heating share significantly increases peak household energy price shocks (`r = 0.401`, `p = 0.0383`), while renewable heating share alone did not insulate prices (`r = -0.044`, `p = 0.8267`), pointing toward fossil-coupled pricing & market-design mechanisms (Option C) as a key focus for the paper.

### 2026-11-26 13:55
- **Summary:** Formulated concrete working research question options (recommended EU-27 heating-sector shock & energy poverty question plus two alternatives covering fuel volatility and fossil-coupled market design) and initialized `STATUS_REPORT.md` with full baseline and session history.
- **Files modified:** [STATUS_REPORT.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/STATUS_REPORT.md) (created)
- **Outcome / Next steps:** User to choose/refine the working research question with the group and test Eurostat data pulls in R over the weekend.

### 2026-11-26 12:38
- **Summary:** Created a comprehensive weekend laptop handoff document (`HANDOFF.md`) capturing course rules, chronological decisions, verified Eurostat/World Bank/Austrian dataset codes and URLs, alternative datasets, next steps, and the mandatory end-of-project checklist (including the Contribution Statement reminder).
- **Files modified:** [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md) (created)
- **Outcome / Next steps:** Handoff ready for cross-device continuation.

### 2026-11-26 12:20–12:27
- **Summary:** Researched Austrian energy-source datasets (Statistik Austria *Energiebilanzen* & Mikrozensus *Energieeinsatz der Haushalte*, E-Control, Eurostat `nrg_bal_c`, APG Transparency Portal, `data.gv.at`, OWID), global fossil-shock & stabilization datasets (Eurostat `nrg_ind_id`, `nrg_ind_ren`, `prc_hicp_manr`, `ilc_mdes01`, World Bank Pink Sheet), and operationalized shock dependency via household heating costs (`nrg_d_hhq`, HICP COICOP `CP0451–CP0455`, `nrg_pc_202`/`204`).
- **Files modified:** None (discussion/research only)
- **Outcome / Next steps:** Heating-cost operationalization selected as the leading project direction.

### 2026-11-26 11:43–11:51
- **Summary:** Conducted browser-verified internet research across 8+ Ecological Economics datasets (SDI v2.0, University of Leeds Doughnut Economics, WID.world Carbon Inequality, UNEP-IRP Global Material Flows, EDGAR 2026 GHG, Eurostat `env_ac_mfa` & Statistik Austria MFA, Global Footprint Network, World Bank Carbon Pricing Dashboard, plus Happy Planet Index).
- **Files modified:** None (research only)
- **Outcome / Next steps:** Verified free, R-friendly download formats and URLs for backup and comparative options.

### 2026-11-26 11:38–11:42
- **Summary:** Extracted and analyzed all three course PDFs (`Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf`, `Session_2_Ökonomie_des_Klimaschutzes.pdf`, `Jason Hickel - Less is More.pdf`) and recorded user's explicit reminder to include the group **Contribution Statement** at the end of the project.
- **Files modified:** None (analysis/discussion only)
- **Outcome / Next steps:** Course requirements and structure established.
