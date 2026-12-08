# ==============================================================================
# 03_prepare_webapp_data.R
# Bereitet das einheitliche Datenbündel (app/data.js) auf Deutsch aus allen
# 12 Eurostat-Datensätzen, dem World Bank Pink Sheet und den R-Ökonometrie-
# Ergebnistabellen (output/table1–table5*.csv) für "Europäische Wärmeresilienz" auf.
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

eu14_geos <- c("AT", "BE", "DE", "DK", "EL", "ES", "FI", "FR", "IE", "IT", "LU", "NL", "PT", "SE")

# ------------------------------------------------------------------------------
# 1. Länder-Metadaten (Eurostat 2-Buchstaben-Code -> Deutscher Name, ISO3, EU-27)
# ------------------------------------------------------------------------------
country_lookup <- tibble::tribble(
  ~geo, ~name, ~iso3, ~is_eu27,
  "AT", "Österreich", "AUT", TRUE,
  "BE", "Belgien", "BEL", TRUE,
  "BG", "Bulgarien", "BGR", TRUE,
  "CY", "Zypern", "CYP", TRUE,
  "CZ", "Tschechien", "CZE", TRUE,
  "DE", "Deutschland", "DEU", TRUE,
  "DK", "Dänemark", "DNK", TRUE,
  "EE", "Estland", "EST", TRUE,
  "EL", "Griechenland", "GRC", TRUE,
  "ES", "Spanien", "ESP", TRUE,
  "FI", "Finnland", "FIN", TRUE,
  "FR", "Frankreich", "FRA", TRUE,
  "HR", "Kroatien", "HRV", TRUE,
  "HU", "Ungarn", "HUN", TRUE,
  "IE", "Irland", "IRL", TRUE,
  "IT", "Italien", "ITA", TRUE,
  "LT", "Litauen", "LTU", TRUE,
  "LU", "Luxemburg", "LUX", TRUE,
  "LV", "Lettland", "LVA", TRUE,
  "MT", "Malta", "MLT", TRUE,
  "NL", "Niederlande", "NLD", TRUE,
  "PL", "Polen", "POL", TRUE,
  "PT", "Portugal", "PRT", TRUE,
  "RO", "Rumänien", "ROU", TRUE,
  "SE", "Schweden", "SWE", TRUE,
  "SI", "Slowenien", "SVN", TRUE,
  "SK", "Slowakei", "SVK", TRUE,
  # Nicht-EU-Staaten Europas
  "NO", "Norwegen", "NOR", FALSE,
  "CH", "Schweiz", "CHE", FALSE,
  "IS", "Island", "ISL", FALSE,
  "UK", "Vereinigtes Königreich", "GBR", FALSE,
  "AL", "Albanien", "ALB", FALSE,
  "BA", "Bosnien und Herzegowina", "BIH", FALSE,
  "ME", "Montenegro", "MNE", FALSE,
  "MK", "Nordmazedonien", "MKD", FALSE,
  "RS", "Serbien", "SRB", FALSE,
  "TR", "Türkei", "TUR", FALSE,
  "XK", "Kosovo", "XKX", FALSE,
  "MD", "Moldau", "MDA", FALSE,
  "GE", "Georgien", "GEO", FALSE,
  "UA", "Ukraine", "UKR", FALSE
) %>%
  mutate(is_eu14 = geo %in% eu14_geos)

valid_geos <- country_lookup$geo

# ------------------------------------------------------------------------------
# 2. Jahrespanel (2015–2025)
# ------------------------------------------------------------------------------
ren_annual <- read_eurostat_gz("nrg_ind_ren.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025,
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
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025,
         siec %in% c("TOTAL", "G3000", "O4000XBIO")) %>%
  select(geo, year = TIME_PERIOD, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  rename(
    dep_total = TOTAL,
    dep_gas   = G3000,
    dep_oil   = O4000XBIO
  )

hhq_annual <- read_eurostat_gz("nrg_d_hhq.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025,
         nrg_bal == "FC_OTH_HH_E_SH", unit == "TJ",
         siec %in% c("G3000", "RA000", "O4000", "E7000", "H8000",
                     "SFF_P1000_S2000", "R5110-5150_W6000RI", "RA600", "RA410", "TOTAL")) %>%
  select(geo, year = TIME_PERIOD, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  mutate(
    sh_gas      = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * G3000 / TOTAL, NA_real_),
    sh_ren      = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * RA000 / TOTAL, NA_real_),
    sh_oil      = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * O4000 / TOTAL, NA_real_),
    sh_coal     = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * ifelse(is.na(SFF_P1000_S2000), 0, SFF_P1000_S2000) / TOTAL, NA_real_),
    sh_fossil   = sh_gas + sh_oil + sh_coal,
    sh_solidbio = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * ifelse(is.na(`R5110-5150_W6000RI`), 0, `R5110-5150_W6000RI`) / TOTAL, NA_real_),
    sh_hp_sol   = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * (ifelse(is.na(RA600), 0, RA600) + ifelse(is.na(RA410), 0, RA410)) / TOTAL, NA_real_),
    sh_elc      = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * E7000 / TOTAL, NA_real_),
    sh_dh       = ifelse(!is.na(TOTAL) & TOTAL > 0, 100 * ifelse(is.na(H8000), 0, H8000) / TOTAL, NA_real_)
  ) %>%
  select(geo, year, sh_gas, sh_ren, sh_oil, sh_coal, sh_fossil, sh_solidbio, sh_hp_sol, sh_elc, sh_dh)

epov_annual <- read_eurostat_gz("ilc_mdes01.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025,
         hhcomp == "TOTAL", unit == "PC", rskpovth %in% c("TOTAL", "B_60", "A_60")) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE) %>%
  rename(
    epov_total = TOTAL,
    epov_b60   = B_60,
    epov_a60   = A_60
  ) %>%
  mutate(epov_gap = epov_b60 - epov_a60)

arr_annual <- read_eurostat_gz("ilc_mdes07.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025,
         hhcomp == "TOTAL", unit == "PC", rskpovth %in% c("TOTAL", "B_60", "A_60")) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE) %>%
  rename(
    arr_total = TOTAL,
    arr_b60   = B_60,
    arr_a60   = A_60
  ) %>%
  mutate(arr_gap = arr_b60 - arr_a60)

pop_annual <- read_eurostat_gz("demo_pjan.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025) %>%
  select(geo, year = TIME_PERIOD, pop = OBS_VALUE) %>%
  mutate(pop_m = pop / 1e6)

gdp_annual <- read_eurostat_gz("nama_10_pc.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025, unit == "CLV10_EUR_HAB") %>%
  select(geo, year = TIME_PERIOD, gdp_pc = OBS_VALUE)

hdd_annual <- read_eurostat_gz("nrg_chdd_a.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025) %>%
  select(geo, year = TIME_PERIOD, hdd = OBS_VALUE)

inw_annual <- read_eurostat_gz("prc_hicp_inw.csv.gz") %>%
  filter(geo %in% valid_geos, TIME_PERIOD >= 2015, TIME_PERIOD <= 2025, coicop %in% c("CP045", "CP0452")) %>%
  select(geo, year = TIME_PERIOD, coicop, OBS_VALUE) %>%
  pivot_wider(names_from = coicop, values_from = OBS_VALUE) %>%
  mutate(w_cp045_pct = CP045 / 10, w_gas_pct = CP0452 / 10) %>%
  select(geo, year, w_cp045_pct, w_gas_pct)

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
  filter(geo %in% valid_geos, year >= 2015, year <= 2025,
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
  filter(geo %in% valid_geos, year >= 2015, year <= 2025,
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

grid_annual <- expand.grid(geo = valid_geos, year = 2015:2025, stringsAsFactors = FALSE) %>%
  as_tibble() %>%
  left_join(country_lookup, by = "geo") %>%
  left_join(ren_annual, by = c("geo", "year")) %>%
  left_join(id_annual, by = c("geo", "year")) %>%
  left_join(hhq_annual, by = c("geo", "year")) %>%
  left_join(epov_annual, by = c("geo", "year")) %>%
  left_join(arr_annual, by = c("geo", "year")) %>%
  left_join(pop_annual, by = c("geo", "year")) %>%
  left_join(gdp_annual, by = c("geo", "year")) %>%
  left_join(hdd_annual, by = c("geo", "year")) %>%
  left_join(inw_annual, by = c("geo", "year")) %>%
  left_join(hicp_annual_idx, by = c("geo", "year")) %>%
  left_join(hicp_annual_inf, by = c("geo", "year")) %>%
  mutate(across(where(is.numeric), ~ ifelse(is.nan(.x) | is.infinite(.x), NA_real_, round(.x, 3))))

# ------------------------------------------------------------------------------
# 3. Schock-Querschnitt (2021–2023 vs. Vorkrisen-Basis 2020/2021)
# ------------------------------------------------------------------------------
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
    geo, name, iso3, is_eu27, is_eu14,
    pop20          = pop,
    pop_m20        = pop_m,
    gdp_pc_2020    = gdp_pc,
    hdd_2020       = hdd,
    w_cp045_pct    = w_cp045_pct,
    ren_hc_2020    = ren_hc,
    ren_tot_2020   = ren_tot,
    ren_elc_2020   = ren_elc,
    dep_gas_2020   = dep_gas,
    dep_total_2020 = dep_total,
    sh_gas_2020    = sh_gas,
    sh_ren_2020    = sh_ren,
    sh_oil_2020    = sh_oil,
    sh_fossil_2020 = sh_fossil,
    sh_solidbio_2020 = sh_solidbio,
    sh_hp_sol_2020 = sh_hp_sol,
    sh_dh_2020     = sh_dh,
    epov_2020      = epov_total,
    epov_b60_2020  = epov_b60,
    epov_a60_2020  = epov_a60,
    arr_2020       = arr_total,
    arr_b60_2020   = arr_b60
  )

yr_2021 <- grid_annual %>%
  filter(year == 2021) %>%
  select(geo, epov_2021 = epov_total, epov_b60_2021 = epov_b60, epov_a60_2021 = epov_a60, epov_gap_2021 = epov_gap, arr_2021 = arr_total)

yr_2023 <- grid_annual %>%
  filter(year == 2023) %>%
  select(geo, epov_2023 = epov_total, epov_b60_2023 = epov_b60, epov_a60_2023 = epov_a60, epov_gap_2023 = epov_gap, arr_2023 = arr_total, arr_b60_2023 = arr_b60)

shock_df <- baseline_2020 %>%
  left_join(yr_2021, by = "geo") %>%
  left_join(yr_2023, by = "geo") %>%
  left_join(cp045_shock, by = "geo") %>%
  left_join(fuel_peaks, by = "geo") %>%
  mutate(
    col_shock             = (w_cp045_pct / 100) * cp045_avg_22_23_pct,
    epov_change_20_23     = epov_2023 - epov_2020,
    epov_b60_change_20_23 = epov_b60_2023 - epov_b60_2020,
    epov_change_21_23     = epov_2023 - epov_2021,
    epov_b60_change_21_23 = epov_b60_2023 - epov_b60_2021,
    epov_a60_change_21_23 = epov_a60_2023 - epov_a60_2021,
    epov_gap_change_21_23 = epov_gap_2023 - epov_gap_2021,
    arr_change_21_23      = arr_2023 - arr_2021
  ) %>%
  mutate(across(where(is.numeric), ~ ifelse(is.nan(.x) | is.infinite(.x), NA_real_, round(.x, 3))))

# ------------------------------------------------------------------------------
# 4. Monatsdaten (2016-01 bis aktuell) + World Bank Pink Sheet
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
# 5. Eingebettete Deep-Dive-Ökonometrie (aus output/table1–table5*.csv)
# ------------------------------------------------------------------------------
t1 <- read.csv("output/table1_cross_section_robustness.csv", stringsAsFactors = FALSE)
t2 <- read.csv("output/table2_fuel_passthrough.csv", stringsAsFactors = FALSE)
t3 <- read.csv("output/table3_twfe_shiftshare.csv", stringsAsFactors = FALSE)
t4 <- read.csv("output/table4_energy_poverty_fd.csv", stringsAsFactors = FALSE)
t5 <- read.csv("output/table5_jackknife_diagnostics.csv", stringsAsFactors = FALSE)

ep_traj <- grid_annual %>%
  filter(is_eu27, !is.na(epov_total)) %>%
  group_by(year) %>%
  summarise(
    total = round(mean(epov_total, na.rm = TRUE), 2),
    b60   = round(mean(epov_b60, na.rm = TRUE), 2),
    a60   = round(mean(epov_a60, na.rm = TRUE), 2),
    gap   = round(mean(epov_gap, na.rm = TRUE), 2),
    eu14_total = round(mean(epov_total[is_eu14], na.rm = TRUE), 2),
    eu14_b60   = round(mean(epov_b60[is_eu14], na.rm = TRUE), 2),
    eu13_total = round(mean(epov_total[!is_eu14], na.rm = TRUE), 2),
    eu13_b60   = round(mean(epov_b60[!is_eu14], na.rm = TRUE), 2),
    .groups = "drop"
  )

# ------------------------------------------------------------------------------
# 6. Deutsche Variablen-Metadaten für UI, Regressions-Labor & R-Code-Generator
# ------------------------------------------------------------------------------
variables_meta <- list(
  # Jährliche Indikatoren (2015–2025)
  list(key = "ren_hc", mode = "annual", group = "Erneuerbare Energien", label = "Erneuerbaren-Anteil Wärme & Kälte (%)", shortLabel = "Erneuerbare Wärme (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_tot", mode = "annual", group = "Erneuerbare Energien", label = "Erneuerbaren-Anteil Gesamtenergie (%)", shortLabel = "Erneuerbare Gesamt (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_elc", mode = "annual", group = "Erneuerbare Energien", label = "Erneuerbaren-Anteil Strom (%)", shortLabel = "Erneuerbare Strom (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "ren_tra", mode = "annual", group = "Erneuerbare Energien", label = "Erneuerbaren-Anteil Verkehr (%)", shortLabel = "Erneuerbare Verkehr (%)", unit = "%", source = "Eurostat nrg_ind_ren"),

  list(key = "sh_gas", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Erdgas-Anteil an Raumwärme (%)", shortLabel = "Raumwärme: Gas (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_fossil", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Fossiler Gesamtanteil an Raumwärme (%)", shortLabel = "Raumwärme: Fossil (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_solidbio", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Feste Biomasse & Pellets an Raumwärme (%)", shortLabel = "Raumwärme: Biomasse/Pellets (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_hp_sol", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Wärmepumpen & Solarthermie an Raumwärme (%)", shortLabel = "Raumwärme: Wärmepumpen/Solar (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_ren", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Erneuerbare gesamt an Raumwärme (%)", shortLabel = "Raumwärme: Erneuerbare (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_oil", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Heizöl-Anteil an Raumwärme (%)", shortLabel = "Raumwärme: Heizöl (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_dh", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Fernwärme-Anteil an Raumwärme (%)", shortLabel = "Raumwärme: Fernwärme (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_elc", mode = "annual", group = "Raumwärme-Energiemix (Haushalte)", label = "Strom-Anteil an Raumwärme (%)", shortLabel = "Raumwärme: Strom (%)", unit = "%", source = "Eurostat nrg_d_hhq"),

  list(key = "dep_gas", mode = "annual", group = "Importabhängigkeit", label = "Erdgas-Importabhängigkeit (%)", shortLabel = "Gas-Importabhängigkeit (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "dep_total", mode = "annual", group = "Importabhängigkeit", label = "Energie-Importabhängigkeit gesamt (%)", shortLabel = "Importabhängigkeit gesamt (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "dep_oil", mode = "annual", group = "Importabhängigkeit", label = "Erdöl-Importabhängigkeit (%)", shortLabel = "Öl-Importabhängigkeit (%)", unit = "%", source = "Eurostat nrg_ind_id"),

  list(key = "epov_total", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Wärmeentbehrung: Gesamtbevölkerung (%)", shortLabel = "Wärmeentbehrung Gesamt (%)", unit = "%", source = "Eurostat ilc_mdes01"),
  list(key = "epov_b60", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Wärmeentbehrung: Einkommensarm (<60 % Median, %)", shortLabel = "Wärmeentbehrung <60 % (%)", unit = "%", source = "Eurostat ilc_mdes01"),
  list(key = "epov_a60", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Wärmeentbehrung: Über 60 % Medianeinkommen (%)", shortLabel = "Wärmeentbehrung >60 % (%)", unit = "%", source = "Eurostat ilc_mdes01"),
  list(key = "epov_gap", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Verteilungslücke Wärmeentbehrung (<60 % minus >60 %, pp)", shortLabel = "Wärmelücke Arm–Reich (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "arr_total", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Zahlungsrückstände Versorgungsrechnungen: Gesamt (%)", shortLabel = "Zahlungsrückstände Gesamt (%)", unit = "%", source = "Eurostat ilc_mdes07"),
  list(key = "arr_b60", mode = "annual", group = "Energiearmut & Grundbedürfnis Wärme", label = "Zahlungsrückstände: Einkommensarm (<60 % Median, %)", shortLabel = "Zahlungsrückstände <60 % (%)", unit = "%", source = "Eurostat ilc_mdes07"),

  list(key = "inf_cp045", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Haushaltsenergie-Inflation (CP045, %)", shortLabel = "Inflation: Haushaltsenergie (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_gas", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Erdgas-Inflation (CP0452, %)", shortLabel = "Inflation: Erdgas (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_solid", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Feste Brennstoffe / Pellets-Inflation (CP0454, %)", shortLabel = "Inflation: Pellets/Holz (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_oil", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Heizöl-Inflation (CP0453, %)", shortLabel = "Inflation: Heizöl (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_dh", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Fernwärme-Inflation (CP0455, %)", shortLabel = "Inflation: Fernwärme (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "inf_elc", mode = "annual", group = "Heiz- & Energieinflation (Vorjahresrate %)", label = "Strom-Inflation (CP0451, %)", shortLabel = "Inflation: Strom (%)", unit = "%", source = "Eurostat prc_hicp_manr"),
  list(key = "hicp_cp045", mode = "annual", group = "Preisniveau-Index (2015 = 100)", label = "HVPI Haushaltsenergie (CP045, 2015 = 100)", shortLabel = "HVPI CP045 (2015=100)", unit = "Index", source = "Eurostat prc_hicp_midx"),

  list(key = "gdp_pc", mode = "annual", group = "Makro- & Klimakontrollen", label = "Reales BIP pro Kopf (EUR, Kettenindex 2010)", shortLabel = "Reales BIP/Kopf (€)", unit = "€", source = "Eurostat nama_10_pc"),
  list(key = "hdd", mode = "annual", group = "Makro- & Klimakontrollen", label = "Heizgradtage (HDD)", shortLabel = "Heizgradtage (HDD)", unit = "HDD", source = "Eurostat nrg_chdd_a"),
  list(key = "w_cp045_pct", mode = "annual", group = "Makro- & Klimakontrollen", label = "HVPI-Budgetgewicht Haushaltsenergie (%)", shortLabel = "Budgetanteil Energie (%)", unit = "%", source = "Eurostat prc_hicp_inw"),
  list(key = "pop_m", mode = "annual", group = "Makro- & Klimakontrollen", label = "Bevölkerung (Millionen)", shortLabel = "Bevölkerung (Mio.)", unit = "Mio.", source = "Eurostat demo_pjan"),

  # Schock-Querschnitt (2021–2023)
  list(key = "cp045_peak_pct", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Spitzenanstieg Haushaltsenergie vs. 2020 (%)", shortLabel = "Max. CP045-Anstieg (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "cp045_avg_22_23_pct", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Durchschn. Energieanstieg 2022–2023 vs. 2020 (%)", shortLabel = "Ø CP045 2022–23 (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "col_shock", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Realer Haushaltsbudget-Schock (2022–23, % Konsum)", shortLabel = "Budgetschock (% Konsum)", unit = "%", source = "Eurostat prc_hicp_inw + midx"),
  list(key = "cp045_sd_21_24", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Preisvolatilität Haushaltsenergie (SD 2021–2024)", shortLabel = "Volatilität CP045 (SD)", unit = "SD", source = "Eurostat prc_hicp_midx"),
  list(key = "epov_change_21_23", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Anstieg Wärmeentbehrung 2021 → 2023 (pp)", shortLabel = "Δ Wärmeentbehrung 21–23 (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "epov_b60_change_21_23", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Anstieg Wärmeentbehrung <60 % 2021 → 2023 (pp)", shortLabel = "Δ Wärmeentbehrung <60 % (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "epov_gap_change_21_23", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Ausweitung Verteilungslücke 2021 → 2023 (pp)", shortLabel = "Δ Arm-Reich-Lücke 21–23 (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "epov_change_20_23", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Veränderung Wärmeentbehrung 2020 → 2023 (pp)", shortLabel = "Δ Wärmeentbehrung 20–23 (pp)", unit = "pp", source = "Eurostat ilc_mdes01"),
  list(key = "arr_change_21_23", mode = "shock", group = "Schock-Folgen (2021–2023)", label = "Veränderung Zahlungsrückstände 2021 → 2023 (pp)", shortLabel = "Δ Zahlungsrückstände 21–23 (pp)", unit = "pp", source = "Eurostat ilc_mdes07"),

  list(key = "gas_peak_pct", mode = "shock", group = "Spitzenanstieg nach Brennstoff vs. 2019 (%)", label = "Spitzenanstieg Erdgas 2021–2023 vs. 2019 (%)", shortLabel = "Max. Erdgas (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "solid_peak_pct", mode = "shock", group = "Spitzenanstieg nach Brennstoff vs. 2019 (%)", label = "Spitzenanstieg Pellets/Holz 2021–2023 vs. 2019 (%)", shortLabel = "Max. Pellets/Holz (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "oil_peak_pct", mode = "shock", group = "Spitzenanstieg nach Brennstoff vs. 2019 (%)", label = "Spitzenanstieg Heizöl 2021–2023 vs. 2019 (%)", shortLabel = "Max. Heizöl (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "dh_peak_pct", mode = "shock", group = "Spitzenanstieg nach Brennstoff vs. 2019 (%)", label = "Spitzenanstieg Fernwärme 2021–2023 vs. 2019 (%)", shortLabel = "Max. Fernwärme (%)", unit = "%", source = "Eurostat prc_hicp_midx"),
  list(key = "elc_peak_pct", mode = "shock", group = "Spitzenanstieg nach Brennstoff vs. 2019 (%)", label = "Spitzenanstieg Strom 2021–2023 vs. 2019 (%)", shortLabel = "Max. Strom (%)", unit = "%", source = "Eurostat prc_hicp_midx"),

  list(key = "sh_gas_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Erdgas-Anteil an Raumwärme (%)", shortLabel = "2020 Raumwärme Gas (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_fossil_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Fossiler Anteil an Raumwärme (%)", shortLabel = "2020 Raumwärme Fossil (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "ren_hc_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Erneuerbaren-Anteil Wärme & Kälte (%)", shortLabel = "2020 Erneuerbare Wärme (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "sh_solidbio_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Feste Biomasse/Pellets Raumwärme (%)", shortLabel = "2020 Biomasse/Pellets (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_hp_sol_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Wärmepumpen & Solar Raumwärme (%)", shortLabel = "2020 Wärmepumpen/Solar (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "sh_dh_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Fernwärme Raumwärme (%)", shortLabel = "2020 Fernwärme (%)", unit = "%", source = "Eurostat nrg_d_hhq"),
  list(key = "ren_tot_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Erneuerbaren-Anteil Gesamtenergie (%)", shortLabel = "2020 Erneuerbare Gesamt (%)", unit = "%", source = "Eurostat nrg_ind_ren"),
  list(key = "dep_gas_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Erdgas-Importabhängigkeit (%)", shortLabel = "2020 Gas-Importabh. (%)", unit = "%", source = "Eurostat nrg_ind_id"),
  list(key = "epov_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Ausgangsniveau Wärmeentbehrung (%)", shortLabel = "2020 Wärmeentbehrung (%)", unit = "%", source = "Eurostat ilc_mdes01"),
  list(key = "epov_b60_2020", mode = "shock", group = "Vorkrisen-Struktur (2020)", label = "2020 Wärmeentbehrung <60 % Median (%)", shortLabel = "2020 Wärmeentbehrung <60 % (%)", unit = "%", source = "Eurostat ilc_mdes01")
)

payload <- list(
  meta = list(
    generated_at = format(Sys.time(), "%Y-%m-%d %H:%M"),
    years        = 2015:2025,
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
  ),
  research = list(
    table1_cross_section = t1,
    table2_passthrough   = t2,
    table3_twfe          = t3,
    table4_epov_fd       = t4,
    table5_jackknife     = t5,
    epov_trajectory      = ep_traj
  )
)

json_str <- toJSON(payload, auto_unbox = TRUE, na = "null", dataframe = "rows")
writeLines(paste0("window.EURO_HEAT_DATA = ", json_str, ";"), "app/data.js", useBytes = TRUE)

cat(sprintf("Generated German app/data.js (%s bytes) | Annual rows: %d | Shock countries: %d | Monthly dates: %d\n",
            format(file.info("app/data.js")$size, big.mark = ","),
            nrow(grid_annual), nrow(shock_df), length(dates_vec)))
