# ==============================================================================
# 02_preliminary_analysis.R
# Preliminary empirical analysis for Ecological Economics group project:
# Fossil-fuel shock dependency & renewable stabilization via heating costs (EU-27 & AT)
# ==============================================================================

library(dplyr)
library(tidyr)
library(ggplot2)
library(readxl)

out_dir <- "output"
if (!dir.exists(out_dir)) {
  dir.create(out_dir, recursive = TRUE)
}

eu27 <- c(
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR",
  "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO",
  "SE", "SI", "SK"
)

read_eurostat_gz <- function(filename) {
  read.csv(gzfile(file.path("data", filename)), stringsAsFactors = FALSE)
}

# ------------------------------------------------------------------------------
# 1. Load & prepare EU-27 explanatory variables (pre-shock baseline = 2020)
# ------------------------------------------------------------------------------
nrg_ren <- read_eurostat_gz("nrg_ind_ren.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, nrg_bal %in% c("REN_HEAT_CL", "REN")) %>%
  select(geo, nrg_bal, OBS_VALUE) %>%
  pivot_wider(names_from = nrg_bal, values_from = OBS_VALUE) %>%
  rename(ren_hc_2020 = REN_HEAT_CL, ren_tot_2020 = REN)

nrg_id <- read_eurostat_gz("nrg_ind_id.csv.gz") %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, siec %in% c("G3000", "TOTAL")) %>%
  select(geo, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  rename(gas_dep_2020 = G3000, tot_dep_2020 = TOTAL)

nrg_hhq <- read_eurostat_gz("nrg_d_hhq.csv.gz") %>%
  filter(
    geo %in% eu27,
    TIME_PERIOD == 2020,
    nrg_bal == "FC_OTH_HH_E_SH",
    unit == "TJ",
    siec %in% c("G3000", "RA000", "TOTAL")
  ) %>%
  select(geo, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  mutate(
    space_heat_gas_2020 = 100 * G3000 / TOTAL,
    space_heat_ren_2020 = 100 * RA000 / TOTAL
  ) %>%
  select(geo, space_heat_gas_2020, space_heat_ren_2020)

# ------------------------------------------------------------------------------
# 2. Load & compute Heating-Cost Price Shock (HICP CP045: Electricity, gas & fuels)
# ------------------------------------------------------------------------------
hicp_midx <- read_eurostat_gz("prc_hicp_midx.csv.gz") %>%
  mutate(
    year  = as.integer(substr(TIME_PERIOD, 1, 4)),
    month = as.integer(substr(TIME_PERIOD, 6, 7)),
    date  = as.Date(paste0(TIME_PERIOD, "-01"))
  )

cp045_base2020 <- hicp_midx %>%
  filter(geo %in% eu27, coicop == "CP045", year == 2020) %>%
  group_by(geo) %>%
  summarise(base_2020 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

cp045_shock <- hicp_midx %>%
  filter(geo %in% eu27, coicop == "CP045", year >= 2020, year <= 2024) %>%
  left_join(cp045_base2020, by = "geo") %>%
  mutate(idx_2020 = 100 * OBS_VALUE / base_2020) %>%
  group_by(geo) %>%
  summarise(
    cp045_peak_pct        = max(idx_2020[year %in% 2021:2023], na.rm = TRUE) - 100,
    cp045_2022_23_avg_pct = mean(idx_2020[year %in% 2022:2023], na.rm = TRUE) - 100,
    cp045_sd              = sd(idx_2020[year %in% 2021:2024], na.rm = TRUE),
    .groups = "drop"
  )

# ------------------------------------------------------------------------------
# 3. Load & compute Energy Poverty Change (ilc_mdes01: 2020 -> 2023)
# ------------------------------------------------------------------------------
epov <- read_eurostat_gz("ilc_mdes01.csv.gz") %>%
  filter(
    geo %in% eu27,
    hhcomp == "TOTAL",
    rskpovth == "TOTAL",
    unit == "PC",
    TIME_PERIOD %in% c(2020, 2023)
  ) %>%
  select(geo, TIME_PERIOD, OBS_VALUE) %>%
  pivot_wider(names_from = TIME_PERIOD, values_from = OBS_VALUE, names_prefix = "epov_") %>%
  mutate(epov_change_20_23 = epov_2023 - epov_2020)

# Merge EU-27 summary dataset
eu27_summary <- tibble(geo = eu27) %>%
  left_join(nrg_ren, by = "geo") %>%
  left_join(nrg_id, by = "geo") %>%
  left_join(nrg_hhq, by = "geo") %>%
  left_join(cp045_shock, by = "geo") %>%
  left_join(epov, by = "geo") %>%
  mutate(is_at = ifelse(geo == "AT", "Austria (AT)", "Other EU-27"))

write.csv(eu27_summary, file.path(out_dir, "eu27_preliminary_summary.csv"), row.names = FALSE)
cat("\n=== EU-27 SUMMARY TABLE (N =", nrow(eu27_summary), ") ===\n")
print(as.data.frame(eu27_summary %>% mutate(across(where(is.numeric), ~ round(.x, 2)))))

# ------------------------------------------------------------------------------
# 4. Fuel-by-Fuel Price Shock Comparison: Austria (AT) vs. EU-27 (2019 = 100)
# ------------------------------------------------------------------------------
fuel_labels <- c(
  CP0451 = "Electricity",
  CP0452 = "Gas",
  CP0453 = "Heating Oil (Liquid Fuels)",
  CP0454 = "Solid Fuels (Pellets/Wood)",
  CP0455 = "District Heating (Heat Energy)"
)

fuel_base2019 <- hicp_midx %>%
  filter(geo %in% c("AT", "EU27_2020"), coicop %in% names(fuel_labels), year == 2019) %>%
  group_by(geo, coicop) %>%
  summarise(base_2019 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

fuel_series <- hicp_midx %>%
  filter(geo %in% c("AT", "EU27_2020"), coicop %in% names(fuel_labels), year >= 2019, year <= 2024) %>%
  left_join(fuel_base2019, by = c("geo", "coicop")) %>%
  mutate(
    idx_2019 = 100 * OBS_VALUE / base_2019,
    fuel_name = factor(fuel_labels[coicop], levels = unname(fuel_labels)),
    region = ifelse(geo == "AT", "Austria (AT)", "EU-27 Average")
  )

fuel_stats <- fuel_series %>%
  filter(year %in% 2021:2024) %>%
  group_by(region, coicop, fuel_name) %>%
  summarise(
    peak_pct_21_23 = max(idx_2019[year %in% 2021:2023], na.rm = TRUE) - 100,
    avg_22_23_pct  = mean(idx_2019[year %in% 2022:2023], na.rm = TRUE) - 100,
    sd_21_24       = sd(idx_2019, na.rm = TRUE),
    .groups = "drop"
  ) %>%
  arrange(region, desc(peak_pct_21_23))

cat("\n=== FUEL-BY-FUEL PRICE SHOCKS (2019 avg = 100) ===\n")
print(as.data.frame(fuel_stats %>% mutate(across(where(is.numeric), ~ round(.x, 2)))))

# ------------------------------------------------------------------------------
# 5. World Bank Pink Sheet: Exogenous Global Fossil Shock (2020 avg -> 2022 peak)
# ------------------------------------------------------------------------------
wb_raw <- read_excel("data/wb_pink_sheet_monthly.xlsx", sheet = "Monthly Prices", col_names = FALSE)
wb_headers <- as.character(unlist(wb_raw[5, ]))
gas_col <- which(grepl("Natural gas, Europe", wb_headers, fixed = TRUE))[1]
oil_col <- which(grepl("Crude oil, Brent", wb_headers, fixed = TRUE))[1]

wb_prices <- wb_raw[7:nrow(wb_raw), c(1, gas_col, oil_col)]
names(wb_prices) <- c("ym", "gas_eur", "brent_oil")
wb_prices <- wb_prices %>%
  filter(grepl("^[0-9]{4}M[0-9]{2}$", ym)) %>%
  mutate(
    year      = as.integer(substr(ym, 1, 4)),
    gas_eur   = suppressWarnings(as.numeric(gas_eur)),
    brent_oil = suppressWarnings(as.numeric(brent_oil))
  ) %>%
  filter(year >= 2020, year <= 2024)

gas_2020_avg <- mean(wb_prices$gas_eur[wb_prices$year == 2020], na.rm = TRUE)
gas_2022_pk  <- max(wb_prices$gas_eur[wb_prices$year == 2022], na.rm = TRUE)
oil_2020_avg <- mean(wb_prices$brent_oil[wb_prices$year == 2020], na.rm = TRUE)
oil_2022_pk  <- max(wb_prices$brent_oil[wb_prices$year == 2022], na.rm = TRUE)

cat("\n=== WORLD BANK EXOGENOUS GLOBAL SHOCK (2020 avg -> 2022 peak) ===\n")
cat(sprintf("Natural gas, Europe ($/mmbtu): 2020 avg = %.2f | 2022 peak = %.2f | Jump = +%.1f%%\n",
            gas_2020_avg, gas_2022_pk, 100 * (gas_2022_pk / gas_2020_avg - 1)))
cat(sprintf("Crude oil, Brent ($/bbl):       2020 avg = %.2f | 2022 peak = %.2f | Jump = +%.1f%%\n",
            oil_2020_avg, oil_2022_pk, 100 * (oil_2022_pk / oil_2020_avg - 1)))

# ------------------------------------------------------------------------------
# 6. Preliminary Correlations & OLS Regressions (EU-27)
# ------------------------------------------------------------------------------
print_cor_and_lm <- function(label, formula, x_var, y_var, data) {
  cat("\n---", label, "---\n")
  df_sub <- data %>% filter(!is.na(.data[[x_var]]), !is.na(.data[[y_var]]))
  ct <- cor.test(df_sub[[x_var]], df_sub[[y_var]])
  cat(sprintf("Pearson r = %.3f (p = %.4f, N = %d)\n", ct$estimate, ct$p.value, nrow(df_sub)))
  fit <- lm(formula, data = data)
  print(summary(fit))
}

cat("\n=== PRELIMINARY CORRELATIONS & OLS MODELS ===\n")
print_cor_and_lm("Model 1: cp045_peak_pct ~ ren_hc_2020",
                 cp045_peak_pct ~ ren_hc_2020, "ren_hc_2020", "cp045_peak_pct", eu27_summary)

print_cor_and_lm("Model 2: cp045_2022_23_avg_pct ~ ren_hc_2020",
                 cp045_2022_23_avg_pct ~ ren_hc_2020, "ren_hc_2020", "cp045_2022_23_avg_pct", eu27_summary)

print_cor_and_lm("Model 3: epov_change_20_23 ~ ren_hc_2020",
                 epov_change_20_23 ~ ren_hc_2020, "ren_hc_2020", "epov_change_20_23", eu27_summary)

print_cor_and_lm("Model 4a: cp045_peak_pct ~ space_heat_gas_2020",
                 cp045_peak_pct ~ space_heat_gas_2020, "space_heat_gas_2020", "cp045_peak_pct", eu27_summary)

print_cor_and_lm("Model 4b: epov_change_20_23 ~ space_heat_gas_2020",
                 epov_change_20_23 ~ space_heat_gas_2020, "space_heat_gas_2020", "epov_change_20_23", eu27_summary)

cat("\n--- Model 5a: epov_change_20_23 ~ ren_hc_2020 + epov_2020 ---\n")
print(summary(lm(epov_change_20_23 ~ ren_hc_2020 + epov_2020, data = eu27_summary)))

cat("\n--- Model 5b: cp045_peak_pct ~ ren_hc_2020 + gas_dep_2020 ---\n")
print(summary(lm(cp045_peak_pct ~ ren_hc_2020 + gas_dep_2020, data = eu27_summary)))

# ------------------------------------------------------------------------------
# 7. Save 3 Exploratory Visualizations
# ------------------------------------------------------------------------------
p1 <- ggplot(fuel_series, aes(x = date, y = idx_2019, color = fuel_name)) +
  geom_hline(yintercept = 100, linetype = "dashed", color = "grey60") +
  geom_line(linewidth = 0.9) +
  facet_wrap(~ region) +
  labs(
    title = "Heating & Household Energy Price Shocks by Fuel (2019–2024)",
    subtitle = "Eurostat HICP Monthly Index re-indexed to 2019 average = 100 (Austria vs. EU-27)",
    x = NULL,
    y = "Price Index (2019 avg = 100)",
    color = "Energy Carrier",
    caption = "Source: Eurostat (prc_hicp_midx)"
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")

ggsave(file.path(out_dir, "fig1_fuel_price_shocks_at_vs_eu.png"), p1, width = 10, height = 5.5, dpi = 300)

p2 <- ggplot(eu27_summary, aes(x = ren_hc_2020, y = cp045_peak_pct)) +
  geom_smooth(method = "lm", se = TRUE, color = "#2b5c8f", fill = "#cfe0f0") +
  geom_point(aes(color = is_at, size = is_at), alpha = 0.9) +
  geom_text(aes(label = geo, color = is_at), vjust = -0.8, size = 3.2, show.legend = FALSE) +
  scale_color_manual(values = c("Austria (AT)" = "#d62728", "Other EU-27" = "#333333")) +
  scale_size_manual(values = c("Austria (AT)" = 3.8, "Other EU-27" = 2.5)) +
  labs(
    title = "Renewable Heating Share (2020) vs. Peak Household Energy Price Shock (2021–2023)",
    subtitle = "EU-27 countries; peak % increase in HICP CP045 relative to 2020 average",
    x = "Renewable Share in Heating & Cooling, 2020 (%)",
    y = "Peak CP045 Price Increase 2021–2023 (%)",
    color = NULL, size = NULL,
    caption = "Sources: Eurostat (nrg_ind_ren, prc_hicp_midx)"
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")

ggsave(file.path(out_dir, "fig2_ren_heating_vs_price_shock.png"), p2, width = 8.5, height = 5.8, dpi = 300)

p3 <- ggplot(eu27_summary, aes(x = ren_hc_2020, y = epov_change_20_23)) +
  geom_hline(yintercept = 0, linetype = "dashed", color = "grey60") +
  geom_smooth(method = "lm", se = TRUE, color = "#2b5c8f", fill = "#cfe0f0") +
  geom_point(aes(color = is_at, size = is_at), alpha = 0.9) +
  geom_text(aes(label = geo, color = is_at), vjust = -0.8, size = 3.2, show.legend = FALSE) +
  scale_color_manual(values = c("Austria (AT)" = "#d62728", "Other EU-27" = "#333333")) +
  scale_size_manual(values = c("Austria (AT)" = 3.8, "Other EU-27" = 2.5)) +
  labs(
    title = "Renewable Heating Share (2020) vs. Change in Energy Poverty (2020–2023)",
    subtitle = "Change in % of population unable to keep home adequately warm (EU-27)",
    x = "Renewable Share in Heating & Cooling, 2020 (%)",
    y = "Change in Energy Poverty, 2020 to 2023 (pp)",
    color = NULL, size = NULL,
    caption = "Sources: Eurostat (nrg_ind_ren, ilc_mdes01)"
  ) +
  theme_minimal(base_size = 11) +
  theme(legend.position = "bottom")

ggsave(file.path(out_dir, "fig3_ren_heating_vs_energy_poverty.png"), p3, width = 8.5, height = 5.8, dpi = 300)

cat("\nPreliminary analysis complete. Outputs saved to output/.\n")
