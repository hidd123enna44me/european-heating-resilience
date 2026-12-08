# Deep-Dive Econometric Analysis: Fossil Lock-In, Cross-Fuel Contagion, and Regressive Heating Deprivation in the EU-27 (2015–2025)

> **Purpose:** Scientific methodology and empirical synthesis memo for the *Ökonomie des Klimaschutzes* (Ecological Economics – Course 2, WU Vienna) group project. All results below are generated directly from Eurostat and World Bank Pink Sheet micro-series via [scripts/04_deep_dive_econometrics.R](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/scripts/04_deep_dive_econometrics.R).

---

## 1. Theoretical & Literature Foundation

Our empirical strategy bridges mainstream crisis econometrics and **Ecological Economics**:

1. **Fossilflation & Pass-Through Asymmetry (ECB / Schnabel; IMF – Ari et al., 2022):** International fossil price shocks propagate unevenly across European households depending on structural fuel lock-in (`nrg_d_hhq` space-heating shares) and budget shares (`prc_hicp_inw`), with disproportionate real-income burdens on lower-income households.
2. **Fiscal Shields & Retail Attenuation (Bruegel – Sgaravatti et al., 2021–2023):** Over €650 billion in national price caps, VAT cuts, and universal subsidies blunted retail HICP pass-through in countries like Malta (`-0.16%` peak), Slovakia, and France—introducing strong cross-country policy heterogeneity that makes naive unweighted $N = 27$ OLS brittle.
3. **Marginal Pricing & Cross-Fuel Contagion (IMF; Bioenergy Europe, 2022):** In commodified European energy markets, electricity wholesale prices were set by gas-fired marginal plants (*merit-order* pricing), while residential pellet/biomass prices surged via **substitution hoarding and EU timber/pellet sanctions on Russia and Belarus**—meaning even nominally "renewable" heating fuels did not insulate consumers from fossil shocks.
4. **Basic Human Needs, Artificial Scarcity & Decommodification (Hickel, 2020, *Less is More*, pp. 178, 207–208; EU-SILC Literature):** Warm housing is a satiable *basic human need* (Session 2, Slides 16–18). Hickel argues that marketized provisioning creates artificial scarcity and regressive deprivation, requiring **public investment** (p. 178) and **decommodifying basic needs such as heating** (p. 207). Empirically, comparing EU-SILC **thermal deprivation** (`ilc_mdes01`: *inability to keep home adequately warm*) against **utility bill arrears** (`ilc_mdes07`) tests whether poor households suffer *hidden thermal rationing* (turning down heat rather than defaulting on bills).

---

## 2. Three-Stage Empirical Design & Methodological Rationale

Why upgrade beyond simple $N = 27$ cross-sections? Because $N = 27$ cross-country regressions suffer from low statistical power, small-state leverage (e.g., Malta), and omitted time-invariant institutions. We therefore use a **3-stage identification strategy** with **12 Eurostat datasets** + **World Bank Pink Sheet**:

- **Stage 1 — Cross-Sectional Robustness & Monthly TWFE Shift-Share (`2016–2025`, $N = 3{,}240$):**
  - *Cross-section ($N = 27$):* Compares Unweighted OLS (with `HC3` SEs), **Population-Weighted WLS** (`demo_pjan` 2020 population — reflecting the share of EU citizens actually exposed), **Huber M-Regression** (`MASS::rlm`), **Median Quantile Regression** (`tau = 0.5`), and excluding Malta (`MT`).
  - *Monthly Two-Way Fixed Effects (TWFE) Shift-Share:*
    $$\ln(P_{i,t}) = \beta \left(\text{Share}_{i,2020} \times \ln(\overline{\text{TTF}}_{t,6\text{m}})\right) + \alpha_i + \gamma_t + \varepsilon_{i,t}$$
    with country FE ($\alpha_i$), month FE ($\gamma_t$), and country-clustered SEs (`vcovCL`, $G = 27$). Includes a **Pre-Crisis Placebo Test (`2016–2019`)** and a **Merit-Order Test** (`REN_ELC × ln_TTF` on `CP0451`).
- **Stage 2 — Cross-Fuel Pass-Through Elasticities (`2016–2025`, Country FE + Linear Time Trend):**
  - Estimates $\ln(P_{i,t}^{(f)}) = \eta_{\text{TTF}}^{(f)} \ln(\overline{\text{TTF}}_{t,6\text{m}}) + \eta_{\text{Brent}}^{(f)} \ln(\overline{\text{Brent}}_{t,3\text{m}}) + \delta t + \alpha_i + \varepsilon_{i,t}$ separately for all 5 heating carriers (`CP0452` Gas, `CP0454` Solid Fuels/Pellets, `CP0451` Electricity, `CP0453` Heating Oil, `CP0455` District Heating) plus `CP045` and `CP00` (Headline CPI).
- **Stage 3 — First-Differenced Distributional Energy Poverty Panel (`2017–2024`, $N = 189$):**
  - First-differences remove country baselines and linear convergence trends:
    $$\Delta \text{Pov}_{i,t}^{(g)} = \theta_0 \Delta \ln(P_{i,t}^{\text{CP045}}) + \theta_1 \Delta \ln(P_{i,t-1}^{\text{CP045}}) + \phi_1 \Delta \ln(\text{GDPpc}_{i,t}) + \phi_2 \Delta \ln(\text{HDD}_{i,t}) + \alpha_i + \varepsilon_{i,t}$$
    estimated across **Low-Income (`B_60`, <60% median)**, **Non-Poor (`A_60`, >60% median)**, **Total (`TOTAL`)**, the **Distributional Gap (`B_60 - A_60`)**, and **Utility Bill Arrears (`ilc_mdes07`)**, both unweighted and population-weighted.

---

## 3. Core Empirical Findings (Exact Output)

### Finding 1: Gas Lock-In Drives Household Price Exposure—Once Population-Weighted & Tested in Monthly TWFE
- **Cross-Section (`output/table1_cross_section_robustness.csv`):**
  - `peak_pct ~ sh_gas`: Unweighted OLS gives $b = 1.0747$ (`HC3 p = 0.2033`, $R^2 = 0.161$), whereas **Population-Weighted WLS** gives **$b = 2.0902$ (`HC3 p = 0.0475`, $R^2 = 0.414$; `WLS excl. MT: p = 0.0489`)**. Aggregate `REN_HEAT_CL` shows no statistically robust cross-sectional protection (`OLS HC3 p = 0.8566`, `WLS HC3 p = 0.3301`), though `col_shock ~ REN_HEAT_CL` turns slightly negative under WLS ($b = -0.0342$, `p = 0.0374`)—not surviving Huber ($p = 0.8511$) or Median QR ($p = 0.8385$).
- **Monthly TWFE Shift-Share (`output/table3_twfe_shiftshare.csv`, $N = 3{,}240$):**
  - **Pop-Weighted `sh_gas × ln_ttf_ma6`:** $\hat{\beta} = 0.00238$ ($t = 2.94$, **$p = 0.0068$**); remains significant when jointly controlling for `REN_HEAT_CL × ln_ttf_ma6` ($\hat{\beta}_{\text{gas}} = 0.00301$, **$p = 0.0203$**; $\hat{\beta}_{\text{ren}} = +0.00152$, $p = 0.2867$).
  - **Pre-Crisis Placebo (`2016–2019`, $N = 1{,}296$):** $\hat{\beta} = 0.00039$ ($t = 0.63$, **$p = 0.5364$**) — clean null pre-trend!
  - **Merit-Order Test on Electricity (`CP0451`):** `REN_ELC × ln_ttf_ma6` yields $\hat{\beta} = +0.00047$ ($t = 0.42$, **$p = 0.6752$**) — confirming that higher renewable electricity shares did **not** insulate retail electricity prices under marginal gas pricing.
  - **Disaggregated Renewables Warning (Jackknife):** While `sh_hp_sol × ln_ttf_ma6` looks strongly protective across all 27 countries ($\hat{\beta} = -0.00605$, $p = 0.0002$), dropping just **Malta and Portugal** (`MT+PT`, `output/table5_jackknife_diagnostics.csv`) raises $p$ to **$0.2252$** (`-0.00415`). Similarly, the Pop-WLS cross-section `peak_pct ~ sh_gas` has $p \le 0.0689$ across 25 of 27 single-country drops, but rises to $p = 0.3917$ (dropping `IT`) and $p = 0.3756$ (dropping `NL`) because Italy and the Netherlands carry both large populations and extreme gas heating exposure.

### Finding 2: The Commodification / Contagion Paradox Across All Heating Fuels (`output/table2_fuel_passthrough.csv`)
Even controlling for a linear inflation trend and country FE (`2016–2025`), **every single retail heating carrier** shows a statistically significant positive pass-through elasticity to European wholesale natural gas (`ln_ttf_ma6`):
- **Natural Gas (`CP0452`):** $\eta_{\text{TTF}} = 0.2022$ ($t = 7.58$, $p < 0.0001$; Pop-WLS $0.1851$)
- **Solid Fuels / Pellets & Wood (`CP0454`):** $\eta_{\text{TTF}} = 0.1161$ ($t = 7.19$, $p < 0.0001$; Pop-WLS $0.1182$) — **nearly identical gas-shock contagion as electricity**
- **Electricity (`CP0451`):** $\eta_{\text{TTF}} = 0.1155$ ($t = 5.24$, $p < 0.0001$; Pop-WLS $0.1233$)
- **Heating Oil (`CP0453`):** $\eta_{\text{TTF}} = 0.0878$ ($t = 8.94$, $p < 0.0001$), alongside its direct **Brent crude oil** elasticity $\eta_{\text{Brent}} = 0.4043$ ($t = 9.33$, $p < 0.0001$)
- **District Heating (`CP0455`):** $\eta_{\text{TTF}} = 0.0778$ ($t = 3.61$, $p = 0.0019$; Pop-WLS $0.0687$)
- **Headline CPI (`CP00`):** $\eta_{\text{TTF}} = 0.0242$ ($t = 9.48$, $p < 0.0001$)

**Scientific Interpretation:** Because solid biomass (pellets), electricity (merit order), and district heating (gas-indexed tariffs/CHP) are embedded in commodified, fossil-coupled markets, *switching technology alone without decommodifying heating supply or reforming pricing rules does not eliminate shock exposure*.

### Finding 3: Regressive Thermal Deprivation & Hidden Rationing (`output/table4_energy_poverty_fd.csv`)
- **The `2021 → 2023` Shock & Distributional Asymmetry:**
  - EU-27 unweighted mean inability to keep home warm jumped from `7.37%` (2021 trough) to `9.48%` (2023 peak, **`+2.11 pp`**), and only partially recovered to `7.78%` in 2025 (**hysteresis**).
  - Low-income households (`<60%` median, `B_60`) jumped **`+3.91 pp`** (`16.37%` → `20.28%`), more than double non-poor households (`A_60`: **`+1.78 pp`**, `5.53%` → `7.31%`). Paired t-test of the gap widening: **`+2.13 pp` (`t = 2.72`, `p = 0.0116`)**.
  - **EU-14 vs. EU-13:** Old member states (`EU-14`) saw a **`+3.39 pp`** total surge (`+5.40 pp` for `B_60`), vs. **`+0.72 pp`** in `EU-13` (`+2.31 pp` for `B_60`).
- **First-Differenced Panel (`2017–2024`, $N = 189$, controlling for GDP/capita growth, HDD & Country FE):**
  - **Low-Income (`d_B60`):** $\Delta \ln(\text{CP045})_t = +5.160\text{ pp}$ (**$p = 0.0006$**), $\Delta \ln(\text{CP045})_{t-1} = +6.796\text{ pp}$ (**$p = 0.0008$**) — Pop-WLS lag reaches **`+7.310 pp` ($p = 0.0001$)**.
  - **Non-Poor (`d_A60`):** $\Delta \ln(\text{CP045})_t = +2.121\text{ pp}$ ($p = 0.0305$), lag $+3.185\text{ pp}$ ($p = 0.0002$).
  - **Distributional Gap (`d_gap = d_B60 - d_A60`):** $\Delta \ln(\text{CP045})_t = +3.039\text{ pp}$ (**$p = 0.0044$**), confirming energy inflation actively widens class-based thermal inequality.
  - **Hidden Thermal Rationing (`ilc_mdes07` Utility Bill Arrears):** Across the exact same specification, **utility bill arrears show zero significant response** (`d_arr_TOT`: $p = 0.1342$ / $0.1633$; `d_arr_B60`: $p = 0.5833$ / $0.6116$). Households—especially low-income ones—adjusted to fossilflation by **physically sacrificing warmth rather than falling behind on bills**.

---

## 4. Honest Limitations to State in the Paper
1. **Policy Shield Attenuation:** National price caps and subsidies (e.g., France, Slovakia, Malta) attenuate observed retail HICP (`prc_hicp_midx`), meaning our estimated pass-through elasticities capture *post-policy retail exposure* rather than pure pre-subsidy market exposure.
2. **Small-$N$ Leverage:** With $G = 27$ countries, cross-sectional and disaggregated technology interactions (especially heat pumps) are sensitive to high-leverage cases (`IT`, `NL`, `MT`, `PT`), which we explicitly document via leave-one-out jackknifes.
3. **Macro Ecological Inference:** Country-level panel data cannot isolate tenant vs. homeowner heterogeneity (the split-incentive *landlord-tenant trap* noted in EU-SILC microdata literature).

---

## 5. Recommended Final Research Question & Paper Structure

- **Recommended Research Question (synthesizing the strongest empirical findings + Hickel):**
  - **EN:** *"Why didn't renewable heating insulate European households from the 2021–2023 fossil-fuel shock? Empirical evidence on gas lock-in, cross-fuel contagion, and regressive thermal deprivation in the EU-27."*
  - **DE:** *„Warum schützte erneuerbares Heizen europäische Haushalte nicht vor dem fossilen Preisschock 2021–2023? Empirische Evidenz zu Gas-Pfadabhängigkeit, Brennstoff-Ansteckungseffekten und regressiver Wärmeentbehrung in der EU-27.“*

- **Output Files Generated in `output/`:**
  - Tables: [table1_cross_section_robustness.csv](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/table1_cross_section_robustness.csv), [table2_fuel_passthrough.csv](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/table2_fuel_passthrough.csv), [table3_twfe_shiftshare.csv](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/table3_twfe_shiftshare.csv), [table4_energy_poverty_fd.csv](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/table4_energy_poverty_fd.csv), [table5_jackknife_diagnostics.csv](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/table5_jackknife_diagnostics.csv)
  - Figures: [fig4_fuel_passthrough_elasticities.png](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/fig4_fuel_passthrough_elasticities.png), [fig5_gas_shock_unweighted_vs_weighted.png](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/fig5_gas_shock_unweighted_vs_weighted.png), [fig6_energy_poverty_distributional_gap.png](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/fig6_energy_poverty_distributional_gap.png), [fig7_epov_coefficients_poor_vs_nonpoor.png](file:///D:/Uni/3%20WUPOL/Ecological%20Economics/Course%202/output/fig7_epov_coefficients_poor_vs_nonpoor.png)
