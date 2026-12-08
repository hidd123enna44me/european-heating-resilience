# Status Report: Ecological Economics – Course 2 (Ökonomie des Klimaschutzes)

Last Updated: 2026-12-08 15:10

## Current Status

- **Phase:** Published to GitHub & GitHub Pages (`hidd123enna44me/european-heating-resilience`), with full license compliance (`CC BY-ND 4.0` for code; `CC BY 4.0` preserved for Eurostat & World Bank data).
- **Leading Project Direction:** Measuring countries' exposure to global fossil-fuel shocks and the stabilizing effect of renewable energy via **household heating costs and energy poverty** (EU-27 & All Europe Eurostat panel + World Bank Pink Sheet).
- **Live Deployments:**
  - **GitHub Repository:** `https://github.com/hidd123enna44me/european-heating-resilience`
  - **GitHub Pages (Primary Live Site):** `https://hidd123enna44me.github.io/european-heating-resilience/`
  - **Netlify (Previous):** `https://rainbow-blancmange-b33a16.netlify.app` (`e7b4056f-aa28-4a86-8f2f-8049ea92cf20`)
- **Licensing & Copyright Compliance:**
  - Code (`scripts/`, `app/index.html`, `app/styles.css`, `app/stats.js`, `app/app.js`) licensed under **CC BY-ND 4.0** (`LICENSE`).
  - Raw & derived data (`data/`, `app/data.js`) remains under **CC BY 4.0** (Eurostat & World Bank Pink Sheet) with full attribution, modification notice, and disclaimer in `LICENSE`, `README.md`, and `app/index.html` footer.
  - Copyrighted course/book PDFs (`*.pdf`) excluded via `.gitignore`.
- **Deliverables Created:** [app/index.html](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/app/index.html), `scripts/01_download_data.R`–`03_prepare_webapp_data.R`, `data/*`, `output/*`, `README.md`, `LICENSE`, `.gitignore`, `.github/workflows/pages.yml`, [HANDOFF.md](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/HANDOFF.md).
- **Active Reminders & Next Steps:**
  - **Presentation Reminder:** Add a **QR code linking to the live GitHub Pages URL (`https://hidd123enna44me.github.io/european-heating-resilience/`)** onto the presentation slides.
  - **End-of-Project Reminder:** Include the **Contribution Statement** of all group members, per-person **Documentation of AI use**, and the **R-Script** in the Appendix.

## Project Baseline (Initial State)

When this project workspace was first opened (`2026-11-26`), the directory contained the three core course files for *Ökonomie des Klimaschutzes* (WU Vienna, Institute for Ecological Economics, Instructor: Linus Eckert, MSc):
- [Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Session_1_Ökonomie_des_Klimaschutzes_Eckert.pdf) (38 slides): Course structure, schedule (`19.11.2026` – `21.01.2027`), grading (`40%` Group Project Paper + R-Script, `30%` Group Project Presentation, `20%` Book Chapter Presentation, `10%` Oral Participation), and Planetary Boundaries.
- [Session_2_Ökonomie_des_Klimaschutzes.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Session_2_Ökonomie_des_Klimaschutzes.pdf) (79 slides): Neoclassical Environmental Economics vs. Ecological Economics, Green Growth/Decoupling vs. Degrowth, required paper structure (Introduction, Methodology, Results, Discussion, Conclusion, References, Appendix with R-Script, per-person AI Documentation, and Contribution Statement), plus methods and suggested data portals.
- [Jason Hickel - Less is More.pdf](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/Jason%20Hickel%20-%20Less%20is%20More.pdf) (285 pages): Core course reading (*Less is More: How Degrowth Will Save the World*, 2020; Introduction + Chapters 1–6).

No code, R scripts, or project markdown files existed yet at baseline.

## Activity Log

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
