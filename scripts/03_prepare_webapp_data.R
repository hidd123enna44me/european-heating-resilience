# ==============================================================================
# 03_prepare_webapp_data.R
# Prepares unified JSON/JS data bundle (app/data.js) from Eurostat & World Bank
# # datasets for the European Heating Resilience web app.
# ==============================================================================

library(dplyr)
library(tidyr)
library(readxl)
library(jsonlite)

if (!dir.exists("app")) {
  dir.create("app", recursive = TRUE)
}

read_eurostat_gz <- function(filename) {
  read.csv(gzfile(file.path("data", filename)), stringsAsFactors = FALSE)
}

# ------------------------------------------------------------------------------
# 1. Country Metadata Lookup (Eurostat 2-letter geo -> Name, ISO3, EU-27 flag)
# ------------------------------------------------------------------------------
country_lookup <- tibble::tribble(
  ~geo, ~name, ~iso3, ~is_eu27,
  "AT", "Austria", "AUT", TRUE,
  "BE", "Belgium", "BEL", TRUE,
  "BG", "Bulgaria", "BGR", TRUE,
  "CY", "Cyprus", "CYP", TRUE,
  "CZ", "Czechia", "CZE", TRUE,
  "DE", "Germany", "DEU", TRUE,
  "DK", "Denmark", "DNK", TRUE,
  "EE", "Estonia", "EST", TRUE,
  "EL", "Greece", "GRC", TRUE,
  "ES", "Spain", "ESP", TRUE,
  "FI", "Finland", "FIN", TRUE,
  "FR", "France", "FRA", TRUE,
  "HR", "Croatia", "HRV", TRUE,
  "HU", "Hungary", "HUN", TRUE,
  "IE", "Ireland", "IRL", TRUE,
  "IT", "Italy", "ITA", TRUE,
  "LT", "Lithuania", "LTU", TRUE,
  "LU", "Luxembourg", "LUX", TRUE,
  "LV", "Latvia", "LVA", TRUE,
  "MT", "Malta", "MLT", TRUE,
  "NL", "Netherlands", "NLD", TRUE,
  "PL", "Poland", "POL", TRUE,
  "PT", "Portugal", "PRT", TRUE,
  "RO", "Romania", "ROU", TRUE,
  "SE", "Sweden", "SWE", TRUE,
  "SI", "Slovenia", "SVN", TRUE,
  "SK", "Slovakia", "SVK", TRUE,
  # Non-EU European countries present in Eurostat
  "NO", "Norway", "NOR", FALSE,
  "CH", "Switzerland", "CHE", FALSE,
  "IS", "Iceland", "ISL", FALSE,
  "UK", "United Kingdom", "GBR", FALSE,
  "AL", "Albania", "ALB", FALSE,
  "BA", "Bosnia & Herzegovina", "BIH", FALSE,
  "ME", "Montenegro", "MNE", FALSE,
  "MK", "North Macedonia", "MKD", FALSE,
  "RS", "Serbia", "SRB", FALSE,
  "TR", "Türkiye", "TUR", FALSE,
  "XK", "Kosovo", "XKX", FALSE,
  "MD", "Moldova", "MDA", FALSE,
  "GE", "Georgia", "GEO", FALSE,
  "UA", "Ukraine", "UKR", FALSE
)

valid_geos <- country_lookup$geo

# ------------------------------------------------------------------------------
# 2. Annual Panel Data (2015–2024)
# ------------------------------------------------------------------------------
ren_annual <- read_eurostat_gz("nrg_ind_ren.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2024,
         nrg_bal %in% c("REN", "REN_HEAT_CL", "REN_ELC", "REN_TRA")) %>%
  select(geo, year = TIME_PERIOD, nrg_bal, OBS_VALUE) %>%
  pivot_wider(names_from = nrg_bal, values_from = OBS_VALUE) %>%
  rename(
    ren_tot = REN,
    ren_hc  = REN_HEAT_CL,
    ren_elc = REN_ELC,
    ren_tra = REN_TRA
  )

id_annual <- read_eurostat_gz("nrg_ind_id.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2024,
         siec %in% c("TOTAL", "G3000", "O4000XBIO")) %>%
  select(geo, year = TIME_PERIOD, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  rename(
    dep_total = TOTAL,
    dep_gas   = G3000,
    dep_oil   = O4000XBIO
  )

hhq_annual <- read_eurostat_gz("nrg_d_hhq.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2024,
         nrg_bal == "FC_OTH_HH_E_SH", unit == "TJ",
         siec %in% c("G3000", "RA000", "O4000", "E7000", "H8000", "TOTAL")) %>%
  select(geo, year = TIME_PERIOD, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  mutate(
    sh_gas = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * G3000 / TOTAL, NA_real_),
    sh_ren = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * RA000 / TOTAL, NA_real_),
    sh_oil = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * O4000 / TOTAL, NA_real_),
    sh_elc = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * E7000 / TOTAL, NA_real_),
    sh_dh  = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * H8000 / TOTAL, NA_real_)
  ) %>%
  select(geo, year, sh_gas, sh_ren, sh_oil, sh_elc, sh_dh)

epov_annual <- read_eurostat_gz("ilc_mdes01.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2024,
         hhcomp == "TOTAL", unit == "PC", rskpovth %in% c("TOTAL", "B_60")) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE) %>%
  rename(
    epov_total = TOTAL,
    epov_b60   = B_60
  )

hicp_midx_raw <- read_eurostat_gz("prc_hicp_midx.csv.gz") %>%
  mutate(
    year  = as.integer(substr(TIME_PERIOD, 1, 4)),
    month = as.integer(substr(TIME_PERIOD, 6, 7))
  )

hicp_manr_raw <- read_eurostat_gz("prc_hicp_manr.csv.gz") %>%
  mutate(
    year  = as.integer(substr(TIME_PERIOD, 1, 4)),
    month = as.integer(substr(TIME_PERIOD, 6, 7))
  )

hicp_annual_idx <- hicp_midx_raw %>%
  filter(geo %in% valid_geos, year >= 2015, year <= 2024,
         coicop %in% c("CP045", "CP0451", "CP0452", "CP0453", "CP0454", "CP0455")) %>%
  group_by(geo, year, coicop) %>%
  summarise(val = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop") %>%
  pivot_wider(names_from = coicop, values_from = val) %>%
  rename(
    hicp_cp045 = CP045,
    hicp_elc   = CP0451,
    hicp_gas   = CP0452,
    hicp_oil   = CP0453,
    hicp_solid = CP0454,
    hicp_dh    = CP0455
  )

hicp_annual_inf <- hicp_manr_raw %>%
  filter(geo %in% valid_geos, year >= 2015, year <= 2024,
         coicop %in% c("CP00", "CP045", "CP0451", "CP0452", "CP0453", "CP0454", "CP0455")) %>%
  group_by(geo, year, coicop) %>%
  summarise(val = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop") %>%
  pivot_wider(names_from = coicop, values_from = val) %>%
  rename(
    inf_all   = CP00,
    inf_cp045 = CP045,
    inf_elc   = CP0451,
    inf_gas   = CP0452,
    inf_oil   = CP0453,
    inf_solid = CP0454,
    inf_dh    = CP0455
  )

grid_annual <- expand.grid(geo = valid_geos, year = 2015:2024, stringsAsFactors = FALSE) %>%
  as_tibble() %>%
  left_join(country_lookup, by = "geo") %>%
  left_join(ren_annual, by = c("geo", "year")) %>%
  left_join(id_annual, by = c("geo", "year")) %>%
  left_join(hhq_annual, by = c("geo", "year")) %>%
  left_join(epov_annual, by = c("geo", "year")) %>%
  left_join(hicp_annual_idx, by = c("geo", "year")) %>%
  left_join(hicp_annual_inf, by = c("geo", "year")) %>%
  mutate(across(where(is.numeric), ~ ifelse(is.nan(.x) | is.infinite(.x), NA_real_, round(.x, 3))))

# ------------------------------------------------------------------------------
# 3. Cross-Sectional 2021–2023 Shock Summary
# ------------------------------------------------------------------------------
# Re-index HICP monthly series to 2019 avg = 100 for fuel-level shock metrics,
# and 2020 avg = 100 for CP045 shock metrics (matching preliminary analysis).
base_2020 <- hicp_midx_raw %>%
  filter(geo %in% valid_geos, coicop == "CP045", year == 2020) %>%
  group_by(geo) %>%
  summarise(b20 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

cp045_shock <- hicp_midx_raw %>%
  filter(geo %in% valid_geos, coicop == "CP045", year >= 2020, year <= 2024) %>%
  left_join(base_2020, by = "geo") %>%
  mutate(idx = ifelse(!is.na(b20) & b20 > 0, 100 * OBS_VALUE / b20, NA_real_)) %>%
  group_by(geo) %>%
  summarise(
    cp045_peak_pct      = if (all(is.na(idx[year %in% 2021:2023]))) NA_real_ else max(idx[year %in% 2021:2023], na.rm = TRUE) - 100,
    cp045_avg_22_23_pct = if (all(is.na(idx[year %in% 2022:2023]))) NA_real_ else mean(idx[year %in% 2022:2023], na.rm = TRUE) - 100,
    cp045_sd_21_24      = if (sum(!is.na(idx[year %in% 2021:2024])) < 2) NA_real_ else sd(idx[year %in% 2021:2024], na.rm = TRUE),
    .groups = "drop"
  )

base_2019_fuel <- hicp_midx_raw %>%
  filter(geo %in% valid_geos, coicop %in% c("CP0451", "CP0452", "CP0453", "CP0454", "CP0455"), year == 2019) %>%
  group_by(geo, coicop) %>%
  summarise(b19 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

fuel_peaks <- hicp_midx_raw %>%
  filter(geo %in% valid_geos, coicop %in% c("CP0451", "CP0452", "CP0453", "CP0454", "CP0455"),
         year >= 2021, year <= 2023) %>%
  left_join(base_2019_fuel, by = c("geo", "coicop")) %>%
  mutate(idx = ifelse(!is.na(b19) & b19 > 0, 100 * OBS_VALUE / b19, NA_real_)) %>%
  group_by(geo, coicop) %>%
  summarise(
    peak = if (all(is.na(idx))) NA_real_ else max(idx, na.rm = TRUE) - 100,
    .groups = "drop"
  ) %>%
  pivot_wider(names_from = coicop, values_from = peak) %>%
  rename(
    elc_peak_pct   = CP0451,
    gas_peak_pct   = CP0452,
    oil_peak_pct   = CP0453,
    solid_peak_pct = CP0454,
    dh_peak_pct    = CP0455
  )

baseline_2020 <- grid_annual %>%
  filter(year == 2020) %>%
  select(
    geo, name, iso3, is_eu27,
    ren_hc_2020    = ren_hc,
    ren_tot_2020   = ren_tot,
    dep_gas_2020   = dep_gas,
    dep_total_2020 = dep_total,
    sh_gas_2020    = sh_gas,
    sh_ren_2020    = sh_ren,
    sh_oil_2020    = sh_oil,
    sh_dh_2020     = sh_dh,
    epov_2020      = epov_total,
    epov_b60_2020  = epov_b60
  )

epov_2023 <- grid_annual %>%
  filter(year == 2023) %>%
  select(geo, epov_2023 = epov_total, epov_b60_2023 = epov_b60)

shock_df <- baseline_2020 %>%
  left_join(epov_2023, by = "geo") %>%
  left_join(cp045_shock, by = "geo") %>%
  left_join(fuel_peaks, by = "geo") %>%
  mutate(
    epov_change_20_23     = epov_2023 - epov_2020,
    epov_b60_change_20_23 = epov_b60_2023 - epov_b60_2020
  ) %>%
  mutate(across(where(is.numeric), ~ ifelse(is.nan(.x) | is.infinite(.x), NA_real_, round(.x, 3))))

# ------------------------------------------------------------------------------
# 4. Monthly Time Series (2016-01 to latest) + World Bank Pink Sheet
# ------------------------------------------------------------------------------
monthly_geos <- c(valid_geos, "EU27_2020")
monthly_coicops <- c("CP00", "CP045", "CP0451", "CP0452", "CP0453", "CP0454", "CP0455")

dates_vec <- hicp_midx_raw %>%
  filter(TIME_PERIOD >= "2016-01") %>%
  pull(TIME_PERIOD) %>%
  unique() %>%
  sort()

base_2019_all <- hicp_midx_raw %>%
  filter(geo %in% monthly_geos, coicop %in% monthly_coicops, year == 2019) %>%
  group_by(geo, coicop) %>%
  summarise(b19 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

hicp_reidx <- hicp_midx_raw %>%
  filter(geo %in% monthly_geos, coicop %in% monthly_coicops, TIME_PERIOD >= "2016-01") %>%
  left_join(base_2019_all, by = c("geo", "coicop")) %>%
  mutate(val = ifelse(!is.na(b19) & b19 > 0, round(100 * OBS_VALUE / b19, 2), NA_real_))

hicp_monthly_list <- list()
date_skeleton <- tibble(TIME_PERIOD = dates_vec)

for (g in monthly_geos) {
  sub_g <- hicp_reidx %>% filter(geo == g)
  if (nrow(sub_g) == 0) next
  g_list <- list()
  for (cc in monthly_coicops) {
    sub_c <- sub_g %>% filter(coicop == cc) %>% select(TIME_PERIOD, val)
    merged <- date_skeleton %>% left_join(sub_c, by = "TIME_PERIOD")
    if (!all(is.na(merged$val))) {
      g_list[[cc]] <- merged$val
    }
  }
  if (length(g_list) > 0) {
    hicp_monthly_list[[g]] <- g_list
  }
}

# World Bank Monthly Prices aligned to dates_vec
wb_raw <- read_excel("data/wb_pink_sheet_monthly.xlsx", sheet = "Monthly Prices", col_names = FALSE)
wb_headers <- as.character(unlist(wb_raw[5, ]))
gas_col  <- which(grepl("Natural gas, Europe", wb_headers, fixed = TRUE))[1]
oil_col  <- which(grepl("Crude oil, Brent", wb_headers, fixed = TRUE))[1]
coal_col <- which(grepl("Coal, Australian", wb_headers, fixed = TRUE))[1]

wb_df <- wb_raw[7:nrow(wb_raw), c(1, gas_col, oil_col, coal_col)]
names(wb_df) <- c("ym", "gas_eur", "brent_oil", "coal_aus")
wb_df <- wb_df %>%
  filter(grepl("^[0-9]{4}M[0-9]{2}$", ym)) %>%
  mutate(
    TIME_PERIOD = paste0(substr(ym, 1, 4), "-", substr(ym, 6, 7)),
    gas_eur   = round(suppressWarnings(as.numeric(gas_eur)), 2),
    brent_oil = round(suppressWarnings(as.numeric(brent_oil)), 2),
    coal_aus  = round(suppressWarnings(as.numeric(coal_aus)), 2)
  ) %>%
  select(TIME_PERIOD, gas_eur, brent_oil, coal_aus)

wb_aligned <- date_skeleton %>% left_join(wb_df, by = "TIME_PERIOD")

# ------------------------------------------------------------------------------
# 5. Variable Metadata for UI Dropdowns & R Code Generator
# ------------------------------------------------------------------------------
variables_meta <- list(
  # Annual variables (2015–2024)
  list(key = "ren_hc", mode = "annual", group = "Renewable Energy", label = "Renewable Share in Heating & Cooling (%)", shortLabel = "Renewables H&C (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_tot", mode = "annual", group = "Renewable Energy", label = "Overall Renewable Energy Share (%)", shortLabel = "Renewables Total (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_elc", mode = "annual", group = "Renewable Energy", label = "Renewable Share in Electricity (%)", shortLabel = "Renewables Electricity (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_tra", mode = "annual", group = "Renewable Energy", label = "Renewable Share in Transport (%)", shortLabel = "Renewables Transport (%)", unit = "%", source = "Eurostat nrg_ind_ren"),

  list(key = "sh_gas", mode = "annual", group = "Space Heating Mix", label = "Natural Gas Share in Space Heating (%)", shortLabel = "Space Heat: Gas (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_ren", mode = "annual", group = "Space Heating Mix", label = "Renewables & Biofuels Share in Space Heating (%)", shortLabel = "Space Heat: Renewables (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_oil", mode = "annual", group = "Space Heating Mix", label = "Oil Share in Space Heating (%)", shortLabel = "Space Heat: Oil (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_dh", mode = "annual", group = "Space Heating Mix", label = "District Heating Share in Space Heating (%)", shortLabel = "Space Heat: District Heat (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_elc", mode = "annual", group = "Space Heating Mix", label = "Electricity Share in Space Heating (%)", shortLabel = "Space Heat: Electricity (%)", unit = "%", source = "Eurostat nrg_d_hhq"),

  list(key = "dep_gas", mode = "annual", group = "Import Dependency", label = "Natural Gas Import Dependency (%)", shortLabel = "Gas Import Dep. (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "dep_total", mode = "annual", group = "Import Dependency", label = "Total Energy Import Dependency (%)", shortLabel = "Total Import Dep. (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "dep_oil", mode = "annual", group = "Import Dependency", label = "Oil Import Dependency (%)", shortLabel = "Oil Import Dep. (%)", unit = "%", source = "Eurostat nrg_ind_id"),

  list(key = "epov_total", mode = "annual", group = "Energy Poverty (Basic Needs)", label = "Inability to Keep Home Warm — Total Pop. (%)", shortLabel = "Energy Poverty Total (%)", unit = "%", source = "Eurostat ilc_mdes01"),
  list(key = "epov_b60", mode = "annual", group = "Energy Poverty (Basic Needs)", label = "Inability to Keep Home Warm — Below 60% Median Income (%)", shortLabel = "Energy Poverty Low-Inc (%)", unit = "%", source = "Eurostat ilc_mdes01"),

  list(key = "inf_cp045", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "Household Energy Inflation (CP045, YoY %)", shortLabel = "Inflation: Household Energy (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_gas", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "Gas Inflation (CP0452, YoY %)", shortLabel = "Inflation: Gas (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_oil", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "Heating Oil Inflation (CP0453, YoY %)", shortLabel = "Inflation: Heating Oil (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_solid", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "Solid Fuels / Pellets Inflation (CP0454, YoY %)", shortLabel = "Inflation: Solid Fuels (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_dh", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "District Heating Inflation (CP0455, YoY %)", shortLabel = "Inflation: District Heat (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_elc", mode = "annual", group = "Heating & Energy Inflation (YoY %)", label = "Electricity Inflation (CP0451, YoY %)", shortLabel = "Inflation: Electricity (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "hicp_cp045", mode = "annual", group = "Price Level Index (2015 = 100)", label = "Household Energy Price Index (CP045, 2015=100)", shortLabel = "HICP CP045 (2015=100)", unit = "Index", source = "Eurostat prc_hicp_midx"),

  # Shock Cross-Section variables (2021–2023)
  list(key = "cp045_peak_pct", mode = "shock", group = "Shock Outcomes (2021–2023)", label = "Peak Household Energy Price Surge vs. 2020 (%)", shortLabel = "Peak CP045 Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "cp045_avg_22_23_pct", mode = "shock", group = "Shock Outcomes (2021–2023)", label = "2022–2023 Mean Household Energy Surge vs. 2020 (%)", shortLabel = "2022–23 Mean Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "cp045_sd_21_24", mode = "shock", group = "Shock Outcomes (2021–2023)", label = "Household Energy Price Volatility (SD 2021–2024)", shortLabel = "CP045 Volatility (SD)", unit = "SD", source = "Eurostat prc_hicp_midx"),
  list(key = "epov_change_20_23", mode = "shock", group = "Shock Outcomes (2021–2023)", label = "Energy Poverty Change 2020 → 2023 (pp)", shortLabel = "Energy Poverty Δ 20–23 (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "epov_b60_change_20_23", mode = "shock", group = "Shock Outcomes (2021–2023)", label = "Low-Income Energy Poverty Change 2020 → 2023 (pp)", shortLabel = "Low-Inc Energy Poverty Δ (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),

  list(key = "gas_peak_pct", mode = "shock", group = "Fuel Peak Surges vs. 2019 (%)", label = "Peak Gas Price Surge 2021–2023 vs. 2019 (%)", shortLabel = "Peak Gas Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "oil_peak_pct", mode = "shock", group = "Fuel Peak Surges vs. 2019 (%)", label = "Peak Heating Oil Surge 2021–2023 vs. 2019 (%)", shortLabel = "Peak Oil Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "solid_peak_pct", mode = "shock", group = "Fuel Peak Surges vs. 2019 (%)", label = "Peak Solid Fuels / Pellets Surge 2021–2023 vs. 2019 (%)", shortLabel = "Peak Solid Fuels Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "dh_peak_pct", mode = "shock", group = "Fuel Peak Surges vs. 2019 (%)", label = "Peak District Heating Surge 2021–2023 vs. 2019 (%)", shortLabel = "Peak District Heat Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "elc_peak_pct", mode = "shock", group = "Fuel Peak Surges vs. 2019 (%)", label = "Peak Electricity Surge 2021–2023 vs. 2019 (%)", shortLabel = "Peak Electricity Surge (%)", unit = "%", source = "Eurostat prc_hicp_midx"),

  list(key = "ren_hc_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Renewable Share in Heating & Cooling (%)", shortLabel = "2020 Renewables H&C (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_tot_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Overall Renewable Share (%)", shortLabel = "2020 Renewables Total (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "sh_gas_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Gas Share in Space Heating (%)", shortLabel = "2020 Space Heat Gas (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_ren_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Renewables Share in Space Heating (%)", shortLabel = "2020 Space Heat Ren. (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_oil_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Oil Share in Space Heating (%)", shortLabel = "2020 Space Heat Oil (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_dh_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 District Heating Share in Space Heating (%)", shortLabel = "2020 Space Heat DH (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "dep_gas_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Natural Gas Import Dependency (%)", shortLabel = "2020 Gas Import Dep. (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "dep_total_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Total Energy Import Dependency (%)", shortLabel = "2020 Total Import Dep. (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "epov_2020", mode = "shock", group = "Pre-Shock Baselines (2020)", label = "2020 Baseline Energy Poverty (%)", shortLabel = "2020 Energy Poverty (%)", unit = "%", source = "Eurostat ilc_mdes01")
)

payload <- list(
  meta = list(
    generated_at = format(Sys.time(), "%Y-%m-%d %H:%M"),
    years        = 2015:2024,
    countries    = country_lookup,
    variables    = variables_meta
  ),
  annual  = grid_annual,
  shock   = shock_df,
  monthly = list(
    dates = dates_vec,
    hicp  = hicp_monthly_list,
    wb    = list(
      gas_eur   = wb_aligned$gas_eur,
      brent_oil = wb_aligned$brent_oil,
      coal_aus  = wb_aligned$coal_aus
    )
  )
)

json_str <- toJSON(payload, auto_unbox = TRUE, na = "null", dataframe = "rows")
writeLines(paste0("window.EURO_HEAT_DATA = ", json_str, ";"), "app/data.js", useBytes = TRUE)

cat(sprintf("Generated app/data.js (%s bytes) | Annual rows: %d | Shock countries: %d | Monthly dates: %d\n",
            format(file.info("app/data.js")$size, big.mark = ","),
            nrow(grid_annual), nrow(shock_df), length(dates_vec)))
