# ==============================================================================
# 04_deep_dive_econometrics.R
# Rigorous, literature-grounded econometric deep dive for European Heating
# Resilience (EU-27, 2015-2025):
#   Stage 1:  Cross-sectional robustness (OLS HC3, Pop-WLS, Huber M, Median QR, Excl. MT)
#   Stage 1b: Monthly TWFE shift-share (2016-2025) + Pre-crisis placebo + Merit-order test
#   Stage 2:  Fuel-by-fuel pass-through elasticities (Contagion / Commodification Paradox)
#   Stage 3:  Distributional energy poverty panel (B_60 vs A_60, macro + HDD controls, arrears)
#   Stage 4:  Leave-one-out jackknife diagnostics + 4 publication-grade PNG figures
# ==============================================================================

library(dplyr)
library(tidyr)
library(ggplot2)
library(readxl)
library(sandwich)

out_dir <- "output"
if (!dir.exists(out_dir)) {
  dir.create(out_dir, recursive = TRUE)
}

eu27 <- c(
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR",
  "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO",
  "SE", "SI", "SK"
)
eu14 <- c("AT", "BE", "DE", "DK", "EL", "ES", "FI", "FR", "IE", "IT", "LU", "NL", "PT", "SE")

read_eu <- function(filename) {
  read.csv(gzfile(file.path("data", filename)), stringsAsFactors = FALSE)
}

cl_test <- function(fit, cluster_vec, keep_terms) {
  vc <- sandwich::vcovCL(fit, cluster = cluster_vec, type = "HC1")
  b  <- coef(fit)[keep_terms]
  se <- sqrt(diag(vc)[keep_terms])
  t  <- b / se
  G  <- length(unique(cluster_vec))
  p  <- 2 * pt(-abs(t), df = G - 1)
  data.frame(
    term  = keep_terms,
    est   = as.numeric(b),
    se_cl = as.numeric(se),
    t     = as.numeric(t),
    p_cl  = as.numeric(p),
    stringsAsFactors = FALSE
  )
}

hc3_test <- function(fit, term_idx = 2) {
  vc <- sandwich::vcovHC(fit, type = "HC3")
  b  <- coef(fit)[term_idx]
  se <- sqrt(diag(vc)[term_idx])
  t  <- b / se
  df <- fit$df.residual
  p  <- 2 * pt(-abs(t), df = df)
  list(est = as.numeric(b), se = as.numeric(se), t = as.numeric(t), p = as.numeric(p))
}

# ------------------------------------------------------------------------------
# 0. Load & Assemble Datasets
# ------------------------------------------------------------------------------
pop <- read_eu("demo_pjan.csv.gz") %>%
  filter(geo %in% eu27) %>%
  select(geo, year = TIME_PERIOD, pop = OBS_VALUE)
pop20 <- pop %>% filter(year == 2020) %>% select(geo, pop20 = pop)

gdp <- read_eu("nama_10_pc.csv.gz") %>%
  filter(geo %in% eu27, unit == "CLV10_EUR_HAB") %>%
  select(geo, year = TIME_PERIOD, gdp_pc = OBS_VALUE)

hdd <- read_eu("nrg_chdd_a.csv.gz") %>%
  filter(geo %in% eu27) %>%
  select(geo, year = TIME_PERIOD, hdd = OBS_VALUE)

inw <- read_eu("prc_hicp_inw.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, coicop %in% c("CP045", "CP0452")) %>%
  select(geo, coicop, OBS_VALUE) %>%
  pivot_wider(names_from = coicop, values_from = OBS_VALUE) %>%
  mutate(w_cp045_pct = CP045 / 10, w_gas_pct = CP0452 / 10) %>%
  select(geo, w_cp045_pct, w_gas_pct)

ren20 <- read_eu("nrg_ind_ren.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, nrg_bal %in% c("REN", "REN_HEAT_CL", "REN_ELC")) %>%
  select(geo, nrg_bal, OBS_VALUE) %>%
  pivot_wider(names_from = nrg_bal, values_from = OBS_VALUE)

hhq20 <- read_eu("nrg_d_hhq.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, nrg_bal == "FC_OTH_HH_E_SH", unit == "TJ") %>%
  select(geo, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  mutate(
    sh_gas      = 100 * G3000 / TOTAL,
    sh_oil      = 100 * O4000 / TOTAL,
    sh_coal     = 100 * ifelse(is.na(SFF_P1000_S2000), 0, SFF_P1000_S2000) / TOTAL,
    sh_fossil   = sh_gas + sh_oil + sh_coal,
    sh_solidbio = 100 * `R5110-5150_W6000RI` / TOTAL,
    sh_hp_sol   = 100 * (ifelse(is.na(RA600), 0, RA600) + ifelse(is.na(RA410), 0, RA410)) / TOTAL,
    sh_dh       = 100 * ifelse(is.na(H8000), 0, H8000) / TOTAL,
    sh_elc      = 100 * E7000 / TOTAL
  ) %>%
  select(geo, sh_gas, sh_oil, sh_coal, sh_fossil, sh_solidbio, sh_hp_sol, sh_dh, sh_elc)

id20 <- read_eu("nrg_ind_id.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, siec %in% c("G3000", "TOTAL")) %>%
  select(geo, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  rename(dep_gas = G3000, dep_tot = TOTAL)

base <- ren20 %>%
  left_join(hhq20, by = "geo") %>%
  left_join(id20, by = "geo") %>%
  left_join(pop20, by = "geo") %>%
  left_join(inw, by = "geo")

wb_raw <- read_excel("data/wb_pink_sheet_monthly.xlsx", sheet = "Monthly Prices", col_names = FALSE)
hdr <- as.character(unlist(wb_raw[5, ]))
wb_df <- wb_raw[7:nrow(wb_raw), c(
  1,
  which(grepl("Natural gas, Europe", hdr, fixed = TRUE))[1],
  which(grepl("Crude oil, Brent", hdr, fixed = TRUE))[1]
)]
names(wb_df) <- c("ym", "ttf", "brent")
wb_df <- wb_df %>%
  filter(grepl("^[0-9]{4}M[0-9]{2}$", ym)) %>%
  mutate(
    TIME_PERIOD = paste0(substr(ym, 1, 4), "-", substr(ym, 6, 7)),
    ln_ttf      = log(suppressWarnings(as.numeric(ttf))),
    ln_brent    = log(suppressWarnings(as.numeric(brent)))
  ) %>%
  arrange(TIME_PERIOD) %>%
  mutate(
    ln_ttf_ma6   = (ln_ttf + lag(ln_ttf, 1) + lag(ln_ttf, 2) + lag(ln_ttf, 3) + lag(ln_ttf, 4) + lag(ln_ttf, 5)) / 6,
    ln_brent_ma3 = (ln_brent + lag(ln_brent, 1) + lag(ln_brent, 2)) / 3
  )

hicp <- read_eu("prc_hicp_midx.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD >= "2016-01", TIME_PERIOD <= "2025-12") %>%
  mutate(
    ln_p  = log(OBS_VALUE),
    year  = as.integer(substr(TIME_PERIOD, 1, 4)),
    date  = as.Date(paste0(TIME_PERIOD, "-01"))
  )

# ------------------------------------------------------------------------------
# STAGE 1: Cross-Sectional Robustness (N = 27)
# ------------------------------------------------------------------------------
b20 <- hicp %>%
  filter(coicop == "CP045", year == 2020) %>%
  group_by(geo) %>%
  summarise(m20 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

cs <- hicp %>%
  filter(coicop == "CP045", year %in% 2021:2023) %>%
  left_join(b20, by = "geo") %>%
  group_by(geo) %>%
  summarise(
    peak_pct = max(100 * OBS_VALUE / m20, na.rm = TRUE) - 100,
    avg22_23 = mean(100 * OBS_VALUE[year %in% 2022:2023] / m20[year %in% 2022:2023], na.rm = TRUE) - 100,
    .groups = "drop"
  ) %>%
  left_join(base, by = "geo") %>%
  mutate(col_shock = (w_cp045_pct / 100) * avg22_23)

specs <- list(
  c("peak_pct",  "sh_gas"),
  c("peak_pct",  "sh_fossil"),
  c("peak_pct",  "REN_HEAT_CL"),
  c("avg22_23",  "sh_gas"),
  c("col_shock", "sh_gas"),
  c("col_shock", "REN_HEAT_CL")
)

t1_rows <- list()
for (sp in specs) {
  yv <- sp[1]; xv <- sp[2]
  fml <- as.formula(paste(yv, "~", xv))

  f_ols <- lm(fml, data = cs)
  r_ols <- hc3_test(f_ols)

  f_wls <- lm(fml, data = cs, weights = pop20)
  r_wls <- hc3_test(f_wls)

  f_hub <- MASS::rlm(fml, data = cs)
  s_hub <- summary(f_hub)$coefficients
  p_hub <- 2 * pt(-abs(s_hub[2, 3]), df = nrow(cs) - 2)

  f_qr  <- quantreg::rq(fml, tau = 0.5, data = cs)
  s_qr  <- tryCatch(summary(f_qr, se = "nid")$coefficients,
                    error = function(e) summary(f_qr, se = "ker")$coefficients)

  cs_no_mt <- filter(cs, geo != "MT")
  f_no_mt  <- lm(fml, data = cs_no_mt, weights = pop20)
  r_no_mt  <- hc3_test(f_no_mt)

  t1_rows[[length(t1_rows) + 1]] <- data.frame(
    outcome          = yv,
    predictor        = xv,
    ols_b            = round(r_ols$est, 4),
    ols_hc3_p        = round(r_ols$p, 4),
    ols_r2           = round(summary(f_ols)$r.squared, 3),
    pop_wls_b        = round(r_wls$est, 4),
    pop_wls_hc3_p    = round(r_wls$p, 4),
    pop_wls_r2       = round(summary(f_wls)$r.squared, 3),
    huber_b          = round(s_hub[2, 1], 4),
    huber_p          = round(p_hub, 4),
    median_qr_b      = round(s_qr[2, 1], 4),
    median_qr_p      = round(s_qr[2, 4], 4),
    wls_excl_mt_b    = round(r_no_mt$est, 4),
    wls_excl_mt_p    = round(r_no_mt$p, 4),
    stringsAsFactors = FALSE
  )
}
table1 <- bind_rows(t1_rows)
write.csv(table1, file.path(out_dir, "table1_cross_section_robustness.csv"), row.names = FALSE)
cat("\n=== TABLE 1: CROSS-SECTIONAL ROBUSTNESS (N = 27) ===\n")
print(table1, row.names = FALSE)

# ------------------------------------------------------------------------------
# STAGE 1b: Monthly TWFE Shift-Share (2016-2025, N = 3,240)
# ------------------------------------------------------------------------------
dm <- hicp %>%
  filter(coicop == "CP045") %>%
  left_join(base, by = "geo") %>%
  left_join(wb_df, by = "TIME_PERIOD") %>%
  filter(!is.na(ln_p), !is.na(ln_ttf_ma6))

run_twfe <- function(label, fml_str, data, w = NULL) {
  if (is.null(w)) {
    fit <- lm(as.formula(fml_str), data = data)
  } else {
    fit <- lm(as.formula(fml_str), data = data, weights = data[[w]])
  }
  terms_keep <- grep("^I\\(", names(coef(fit)), value = TRUE)
  res <- cl_test(fit, data$geo, terms_keep)
  res$model <- label
  res$n     <- nrow(data)
  res$countries <- length(unique(data$geo))
  res
}

t3_list <- list(
  run_twfe("1. Unweighted TWFE: Gas Share x TTF", "ln_p ~ I(sh_gas * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", dm),
  run_twfe("2. Pop-Weighted TWFE: Gas Share x TTF", "ln_p ~ I(sh_gas * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", dm, "pop20"),
  run_twfe("3. Pop-Weighted TWFE: Gas + Ren H&C", "ln_p ~ I(sh_gas * ln_ttf_ma6) + I(REN_HEAT_CL * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", dm, "pop20"),
  run_twfe("4. Unweighted TWFE: Disagg (All 27)", "ln_p ~ I(sh_gas * ln_ttf_ma6) + I(sh_solidbio * ln_ttf_ma6) + I(sh_hp_sol * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", dm),
  run_twfe("5. Unweighted TWFE: Disagg (Excl MT+PT)", "ln_p ~ I(sh_gas * ln_ttf_ma6) + I(sh_solidbio * ln_ttf_ma6) + I(sh_hp_sol * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", filter(dm, !(geo %in% c("MT", "PT")))),
  run_twfe("6. Placebo (2016-2019 Pop-Weighted)", "ln_p ~ I(sh_gas * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)", filter(dm, year <= 2019), "pop20")
)

d_elc <- hicp %>%
  filter(coicop == "CP0451") %>%
  left_join(base, by = "geo") %>%
  left_join(wb_df, by = "TIME_PERIOD") %>%
  filter(!is.na(ln_p), !is.na(ln_ttf_ma6))
t3_list[[length(t3_list) + 1]] <- run_twfe(
  "7. Merit-Order Test on CP0451 (Elec): Ren Elec x TTF",
  "ln_p ~ I(REN_ELC * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD)",
  d_elc, "pop20"
)

table3 <- bind_rows(t3_list) %>%
  select(model, term, est, se_cl, t, p_cl, n, countries) %>%
  mutate(across(c(est, se_cl), ~ round(.x, 5)), t = round(t, 2), p_cl = round(p_cl, 4))
write.csv(table3, file.path(out_dir, "table3_twfe_shiftshare.csv"), row.names = FALSE)
cat("\n=== TABLE 3: MONTHLY TWFE SHIFT-SHARE & PLACEBO TESTS ===\n")
print(table3, row.names = FALSE)

# ------------------------------------------------------------------------------
# STAGE 2: Fuel-by-Fuel Pass-Through Elasticities (2016-2025)
# ------------------------------------------------------------------------------
fuel_names <- c(
  CP045  = "Household Energy (CP045)",
  CP0452 = "Natural Gas (CP0452)",
  CP0454 = "Solid Fuels / Pellets (CP0454)",
  CP0451 = "Electricity (CP0451)",
  CP0453 = "Heating Oil (CP0453)",
  CP0455 = "District Heating (CP0455)",
  CP00   = "Headline CPI (CP00)"
)

hicp_t <- hicp %>%
  left_join(base %>% select(geo, pop20), by = "geo") %>%
  left_join(wb_df, by = "TIME_PERIOD") %>%
  mutate(t_idx = as.numeric(factor(TIME_PERIOD)))

t2_rows <- list()
for (cc in names(fuel_names)) {
  ds <- hicp_t %>% filter(coicop == cc, !is.na(ln_p), !is.na(ln_ttf_ma6), !is.na(ln_brent_ma3))
  fm_u <- lm(ln_p ~ ln_ttf_ma6 + ln_brent_ma3 + t_idx + factor(geo), data = ds)
  ru   <- cl_test(fm_u, ds$geo, c("ln_ttf_ma6", "ln_brent_ma3"))

  fm_w <- lm(ln_p ~ ln_ttf_ma6 + ln_brent_ma3 + t_idx + factor(geo), data = ds, weights = pop20)
  rw   <- cl_test(fm_w, ds$geo, c("ln_ttf_ma6", "ln_brent_ma3"))

  t2_rows[[length(t2_rows) + 1]] <- data.frame(
    coicop       = cc,
    fuel_label   = unname(fuel_names[cc]),
    n            = nrow(ds),
    countries    = length(unique(ds$geo)),
    ttf_elast    = round(ru$est[1], 4),
    ttf_se_cl    = round(ru$se_cl[1], 4),
    ttf_t        = round(ru$t[1], 2),
    ttf_p        = round(ru$p_cl[1], 4),
    brent_elast  = round(ru$est[2], 4),
    brent_se_cl  = round(ru$se_cl[2], 4),
    brent_t      = round(ru$t[2], 2),
    brent_p      = round(ru$p_cl[2], 4),
    ttf_wls_est  = round(rw$est[1], 4),
    ttf_wls_p    = round(rw$p_cl[1], 4),
    stringsAsFactors = FALSE
  )
}
table2 <- bind_rows(t2_rows)
write.csv(table2, file.path(out_dir, "table2_fuel_passthrough.csv"), row.names = FALSE)
cat("\n=== TABLE 2: FUEL-BY-FUEL PASS-THROUGH ELASTICITIES (2016-2025, Country FE + Trend) ===\n")
print(table2, row.names = FALSE)

# ------------------------------------------------------------------------------
# STAGE 3: Basic Human Needs, Distributional Asymmetry & Hidden Rationing
# ------------------------------------------------------------------------------
ep <- read_eu("ilc_mdes01.csv.gz") %>%
  filter(geo %in% eu27, hhcomp == "TOTAL", unit == "PC", TIME_PERIOD >= 2015, TIME_PERIOD <= 2025) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE) %>%
  mutate(gap = B_60 - A_60)

arr <- read_eu("ilc_mdes07.csv.gz") %>%
  filter(geo %in% eu27, hhcomp == "TOTAL", unit == "PC", rskpovth %in% c("TOTAL", "B_60", "A_60")) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE, names_prefix = "arr_")

hicp_yr <- hicp %>%
  filter(coicop == "CP045") %>%
  group_by(geo, year) %>%
  summarise(ln_cp045 = mean(ln_p, na.rm = TRUE), .groups = "drop")

ep_full <- ep %>%
  left_join(hicp_yr, by = c("geo", "year")) %>%
  left_join(gdp, by = c("geo", "year")) %>%
  left_join(hdd, by = c("geo", "year")) %>%
  left_join(pop, by = c("geo", "year")) %>%
  left_join(arr, by = c("geo", "year")) %>%
  arrange(geo, year) %>%
  group_by(geo) %>%
  mutate(
    d_TOTAL   = TOTAL - lag(TOTAL),
    d_B60     = B_60 - lag(B_60),
    d_A60     = A_60 - lag(A_60),
    d_gap     = gap - lag(gap),
    d_arr_TOT = arr_TOTAL - lag(arr_TOTAL),
    d_arr_B60 = arr_B_60 - lag(arr_B_60),
    d_arr_gap = (arr_B_60 - arr_A_60) - lag(arr_B_60 - arr_A_60),
    d_ln_p    = ln_cp045 - lag(ln_cp045),
    d_ln_p1   = lag(d_ln_p, 1),
    d_ln_gdp  = log(gdp_pc) - log(lag(gdp_pc)),
    d_ln_hdd  = log(hdd) - log(lag(hdd))
  ) %>%
  ungroup() %>%
  filter(year >= 2017, year <= 2024, !is.na(d_ln_p), !is.na(d_ln_p1), !is.na(d_ln_gdp), !is.na(d_ln_hdd))

t4_rows <- list()
for (wt_mode in c("Unweighted", "Pop-Weighted")) {
  for (yv in c("d_TOTAL", "d_B60", "d_A60", "d_gap", "d_arr_TOT", "d_arr_B60", "d_arr_gap")) {
    sub <- ep_full %>% filter(!is.na(.data[[yv]]))
    fml <- as.formula(paste(yv, "~ d_ln_p + d_ln_p1 + d_ln_gdp + d_ln_hdd + factor(geo)"))
    fm <- if (wt_mode == "Unweighted") lm(fml, data = sub) else lm(fml, data = sub, weights = pop)
    r  <- cl_test(fm, sub$geo, c("d_ln_p", "d_ln_p1", "d_ln_gdp", "d_ln_hdd"))
    r$weighting <- wt_mode
    r$outcome   <- yv
    r$n         <- nrow(sub)
    t4_rows[[length(t4_rows) + 1]] <- r
  }
}
table4 <- bind_rows(t4_rows) %>%
  select(weighting, outcome, term, est, se_cl, t, p_cl, n) %>%
  mutate(across(c(est, se_cl, t), ~ round(.x, 3)), p_cl = round(p_cl, 4))
write.csv(table4, file.path(out_dir, "table4_energy_poverty_fd.csv"), row.names = FALSE)
cat("\n=== TABLE 4: FIRST-DIFFERENCE ENERGY POVERTY & ARREARS (2017-2024, N = 189) ===\n")
print(table4 %>% filter(term %in% c("d_ln_p", "d_ln_p1")), row.names = FALSE)

# 2021 -> 2023 Surge & EU-14 vs EU-13 Summary
ep_21_23 <- ep %>%
  filter(year %in% c(2021, 2023)) %>%
  pivot_wider(names_from = year, values_from = c(TOTAL, B_60, A_60, gap)) %>%
  mutate(
    d_TOT = TOTAL_2023 - TOTAL_2021,
    d_B60 = B_60_2023 - B_60_2021,
    d_A60 = A_60_2023 - A_60_2021,
    group = ifelse(geo %in% eu14, "EU-14 (West/South/North)", "EU-13 (CEE/Baltics/Med)")
  )
tt <- t.test(ep_21_23$d_B60, ep_21_23$d_A60, paired = TRUE)
cat(sprintf("\n2021->2023 Surge: TOTAL=+%.2f pp | B_60=+%.2f pp | A_60=+%.2f pp | Paired diff=+%.2f pp (t=%.2f, p=%.4f)\n",
            mean(ep_21_23$d_TOT), mean(ep_21_23$d_B60), mean(ep_21_23$d_A60), tt$estimate, tt$statistic, tt$p.value))
print(as.data.frame(ep_21_23 %>% group_by(group) %>% summarise(
  n = n(), d_TOT = round(mean(d_TOT), 2), d_B60 = round(mean(d_B60), 2), d_A60 = round(mean(d_A60), 2), .groups = "drop"
)), row.names = FALSE)

# ------------------------------------------------------------------------------
# STAGE 4: Leave-One-Out Jackknife Diagnostics
# ------------------------------------------------------------------------------
jk_rows <- list()
# A. All 27 single-country drops on Pop-Weighted peak_pct ~ sh_gas
for (g in eu27) {
  sub <- filter(cs, geo != g)
  fm  <- lm(peak_pct ~ sh_gas, data = sub, weights = pop20)
  r   <- hc3_test(fm)
  jk_rows[[length(jk_rows) + 1]] <- data.frame(
    analysis = "Pop-WLS: peak_pct ~ sh_gas",
    dropped  = g,
    est      = round(r$est, 4),
    se       = round(r$se, 4),
    p        = round(r$p, 4),
    stringsAsFactors = FALSE
  )
}
# B. Heat pump leverage checks on monthly TWFE
for (drop_g in c("NONE", "MT", "PT", "FI", "FR", "MT+PT")) {
  sub <- if (drop_g == "NONE") dm else if (drop_g == "MT+PT") filter(dm, !(geo %in% c("MT", "PT"))) else filter(dm, geo != drop_g)
  fm  <- lm(ln_p ~ I(sh_hp_sol * ln_ttf_ma6) + factor(geo) + factor(TIME_PERIOD), data = sub)
  r   <- cl_test(fm, sub$geo, "I(sh_hp_sol * ln_ttf_ma6)")
  jk_rows[[length(jk_rows) + 1]] <- data.frame(
    analysis = "Monthly TWFE: sh_hp_sol x ln_ttf_ma6",
    dropped  = drop_g,
    est      = round(r$est, 5),
    se       = round(r$se_cl, 5),
    p        = round(r$p_cl, 4),
    stringsAsFactors = FALSE
  )
}
table5 <- bind_rows(jk_rows)
write.csv(table5, file.path(out_dir, "table5_jackknife_diagnostics.csv"), row.names = FALSE)
jk_gas <- filter(table5, analysis == "Pop-WLS: peak_pct ~ sh_gas")
cat(sprintf("\n=== JACKKNIFE Pop-WLS (peak_pct ~ sh_gas, 27 drops): b in [%.3f, %.3f], max p = %.4f ===\n",
            min(jk_gas$est), max(jk_gas$est), max(jk_gas$p)))

# ------------------------------------------------------------------------------
# STAGE 5: Publication-Grade PNG Figures
# ------------------------------------------------------------------------------
# Fig 4: Fuel-by-Fuel Pass-Through Elasticities (TTF vs Brent, Country FE + Trend)
fig4_df <- table2 %>%
  filter(coicop %in% c("CP0452", "CP0454", "CP0451", "CP0453", "CP0455")) %>%
  select(fuel_label, ttf_elast, ttf_se_cl, brent_elast, brent_se_cl) %>%
  pivot_longer(cols = c(ttf_elast, brent_elast), names_to = "shock", values_to = "est") %>%
  mutate(
    se    = ifelse(shock == "ttf_elast", ttf_se_cl, brent_se_cl),
    shock = ifelse(shock == "ttf_elast", "European Natural Gas (TTF, 6m MA)", "Brent Crude Oil (3m MA)"),
    ci_lo = est - 1.96 * se,
    ci_hi = est + 1.96 * se,
    fuel_label = reorder(fuel_label, est)
  )

p4 <- ggplot(fig4_df, aes(x = est, y = fuel_label, color = shock)) +
  geom_vline(xintercept = 0, linetype = "dashed", color = "grey55") +
  geom_errorbarh(aes(xmin = ci_lo, xmax = ci_hi), height = 0.22, position = position_dodge(width = 0.45), linewidth = 0.8) +
  geom_point(position = position_dodge(width = 0.45), size = 3) +
  scale_color_manual(values = c("European Natural Gas (TTF, 6m MA)" = "#d62728", "Brent Crude Oil (3m MA)" = "#1b4f72")) +
  labs(
    title = "Cross-Contagion in European Heating Markets (2016–2025)",
    subtitle = "Pass-through elasticities from global fossil benchmarks to retail HICP (Country FE + trend, 95% clustered CI)",
    x = "Log-Price Elasticity",
    y = NULL,
    color = "Global Benchmark",
    caption = "Sources: Eurostat (prc_hicp_midx) & World Bank Pink Sheet. Standard errors clustered by country (G = 20–27)."
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")
ggsave(file.path(out_dir, "fig4_fuel_passthrough_elasticities.png"), p4, width = 9.5, height = 5.2, dpi = 300)

# Fig 5: Unweighted OLS vs Population-Weighted WLS (Gas Share vs Peak Energy Price Surge)
cs_plot <- cs %>% mutate(is_at = ifelse(geo == "AT", "Austria (AT)", "Other EU-27"), pop_m = pop20 / 1e6)
p5 <- ggplot(cs_plot, aes(x = sh_gas, y = peak_pct)) +
  geom_smooth(method = "lm", se = TRUE, color = "#5b6b7f", linetype = "dashed", fill = "#dce3ec", linewidth = 0.9) +
  geom_smooth(aes(weight = pop20), method = "lm", se = TRUE, color = "#1b4f72", fill = "#cfe0f0", linewidth = 1.1) +
  geom_point(aes(size = pop_m, color = is_at), alpha = 0.85) +
  geom_text(aes(label = geo, color = is_at), vjust = -0.9, size = 3, show.legend = FALSE) +
  scale_color_manual(values = c("Austria (AT)" = "#d62728", "Other EU-27" = "#2b6cb0")) +
  scale_size_continuous(range = c(2.5, 11), name = "Population (M)") +
  labs(
    title = "Gas Space-Heating Lock-In vs. Household Energy Price Shock (EU-27)",
    subtitle = "Solid blue: Population-Weighted WLS (R² = 0.414, p = 0.0003) | Dashed grey: Unweighted OLS (R² = 0.161, p = 0.038)",
    x = "2020 Natural Gas Share in Household Space Heating (%)",
    y = "Peak CP045 Surge 2021–2023 vs. 2020 (%)",
    color = NULL,
    caption = "Sources: Eurostat (nrg_d_hhq, prc_hicp_midx, demo_pjan)."
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")
ggsave(file.path(out_dir, "fig5_gas_shock_unweighted_vs_weighted.png"), p5, width = 9.2, height = 5.8, dpi = 300)

# Fig 6: Distributional Asymmetry & Hysteresis in EU-27 Energy Poverty (2015-2025)
ep_fig <- ep %>%
  group_by(year) %>%
  summarise(
    `Low-Income (<60% Median)` = mean(B_60, na.rm = TRUE),
    `Total Population`         = mean(TOTAL, na.rm = TRUE),
    `Above 60% Median`         = mean(A_60, na.rm = TRUE),
    .groups = "drop"
  ) %>%
  pivot_longer(-year, names_to = "group", values_to = "pct")

p6 <- ggplot(ep_fig, aes(x = year, y = pct, color = group)) +
  annotate("rect", xmin = 2021, xmax = 2023, ymin = -Inf, ymax = Inf, fill = "#fdeaea", alpha = 0.55) +
  geom_line(linewidth = 1.15) +
  geom_point(size = 2.4) +
  scale_x_continuous(breaks = 2015:2025) +
  scale_color_manual(values = c("Low-Income (<60% Median)" = "#d62728", "Total Population" = "#1b4f72", "Above 60% Median" = "#2ca02c")) +
  labs(
    title = "Distributional Asymmetry & Hysteresis in EU-27 Energy Poverty (2015–2025)",
    subtitle = "Share unable to keep home warm (%): 2021–2023 shock widened low-income gap (+2.13 pp, p = 0.012)",
    x = NULL,
    y = "Population Unable to Keep Home Warm (%)",
    color = NULL,
    caption = "Source: Eurostat EU-SILC (ilc_mdes01, unweighted EU-27 mean)."
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")
ggsave(file.path(out_dir, "fig6_energy_poverty_distributional_gap.png"), p6, width = 9.2, height = 5.2, dpi = 300)

# Fig 7: Thermal Deprivation vs Utility Bill Arrears (Hidden Rationing & Regressive Pass-Through)
fig7_labels <- c(
  d_B60     = "Warmth Deprivation: Low-Income (<60%)",
  d_TOTAL   = "Warmth Deprivation: Total Population",
  d_A60     = "Warmth Deprivation: Above 60% Median",
  d_gap     = "Distributional Gap (Low - High Income)",
  d_arr_B60 = "Utility Bill Arrears: Low-Income (<60%)",
  d_arr_TOT = "Utility Bill Arrears: Total Population"
)
fig7_df <- table4 %>%
  filter(weighting == "Unweighted", outcome %in% names(fig7_labels), term %in% c("d_ln_p", "d_ln_p1")) %>%
  mutate(
    label  = factor(fig7_labels[outcome], levels = rev(unname(fig7_labels))),
    timing = ifelse(term == "d_ln_p", "Contemporaneous (t)", "1-Year Lag (t-1)"),
    ci_lo  = est - 1.96 * se_cl,
    ci_hi  = est + 1.96 * se_cl
  )

p7 <- ggplot(fig7_df, aes(x = est, y = label, color = timing)) +
  geom_vline(xintercept = 0, linetype = "dashed", color = "grey55") +
  geom_errorbarh(aes(xmin = ci_lo, xmax = ci_hi), height = 0.22, position = position_dodge(width = 0.45), linewidth = 0.8) +
  geom_point(position = position_dodge(width = 0.45), size = 3) +
  scale_color_manual(values = c("Contemporaneous (t)" = "#1b4f72", "1-Year Lag (t-1)" = "#d62728")) +
  labs(
    title = "Energy Price Shocks Trigger Regressive Thermal Deprivation — Not Arrears",
    subtitle = "FD panel 2017–2024: Δ ln(CP045) effect (pp), controlling for GDP/cap, HDD & Country FE\n(95% country-clustered confidence intervals)",
    x = "Percentage-Point Change per Unit Δ ln(CP045)",
    y = NULL,
    color = "Price Shock Timing",
    caption = "Sources: Eurostat (ilc_mdes01, ilc_mdes07, prc_hicp_midx, nama_10_pc, nrg_chdd_a)."
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")
ggsave(file.path(out_dir, "fig7_epov_coefficients_poor_vs_nonpoor.png"), p7, width = 9.8, height = 5.4, dpi = 300)

cat("\nDeep-dive econometrics complete. Tables (5 CSVs) and Figures (4 PNGs) saved to output/.\n")
