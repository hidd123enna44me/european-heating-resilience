# ==============================================================================
# 05_generate_slide_charts.R
# Erstellt 5 minimalistische, hochauflösende deutsche Präsentationsgrafiken
# im einheitlichen Alabaster/Terrakotta/Salbei-Design für PPTX (300 DPI).
# ==============================================================================

library(dplyr)
library(tidyr)
library(ggplot2)

assets_dir <- file.path("presentation", "assets")
if (!dir.exists(assets_dir)) {
  dir.create(assets_dir, recursive = TRUE)
}

bg_col      <- "#FAF8F5"
ink_col     <- "#1C252C"
muted_col   <- "#5F6B73"
grid_col    <- "#E8E2D9"
ember_col   <- "#C84B31"
teal_col    <- "#2A6F68"
ochre_col   <- "#D48C28"
plum_col    <- "#7B5EA7"
slate_col   <- "#3D5A80"

theme_slide <- function() {
  theme_minimal(base_size = 15) +
    theme(
      plot.background   = element_rect(fill = bg_col, color = NA),
      panel.background  = element_rect(fill = bg_col, color = NA),
      panel.grid.major  = element_line(color = grid_col, linewidth = 0.5),
      panel.grid.minor  = element_blank(),
      text              = element_text(color = ink_col),
      axis.text         = element_text(color = muted_col, size = 13),
      axis.title        = element_text(color = ink_col, size = 14, face = "bold"),
      legend.background = element_rect(fill = bg_col, color = NA),
      legend.key        = element_rect(fill = bg_col, color = NA),
      legend.text       = element_text(size = 13),
      plot.margin       = margin(12, 24, 12, 12)
    )
}

eu27 <- c(
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR",
  "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO",
  "SE", "SI", "SK"
)

# ------------------------------------------------------------------------------
# Fig 1: Österreichs Heizpreise nach Energieträger (2019 = 100, 2019–2024)
# ------------------------------------------------------------------------------
hicp <- read.csv(gzfile("data/prc_hicp_midx.csv.gz"), stringsAsFactors = FALSE) %>%
  mutate(year = as.integer(substr(TIME_PERIOD, 1, 4)), date = as.Date(paste0(TIME_PERIOD, "-01")))

fuel_de <- c(
  CP0452 = "Erdgas (+214 %)",
  CP0454 = "Pellets / Holz (+125 %)",
  CP0453 = "Heizöl (+112 %)",
  CP0455 = "Fernwärme (+109 %)",
  CP0451 = "Strom (+55 %)"
)

b19_at <- hicp %>%
  filter(geo == "AT", year == 2019, coicop %in% names(fuel_de)) %>%
  group_by(coicop) %>%
  summarise(b19 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

at_series <- hicp %>%
  filter(geo == "AT", year >= 2019, year <= 2024, coicop %in% names(fuel_de)) %>%
  left_join(b19_at, by = "coicop") %>%
  mutate(
    idx   = 100 * OBS_VALUE / b19,
    label = factor(fuel_de[coicop], levels = unname(fuel_de))
  )

at_ends <- at_series %>%
  filter(date == max(date)) %>%
  mutate(
    y_nudge = case_when(
      coicop == "CP0452" ~ idx + 4,
      coicop == "CP0455" ~ idx + 4,
      coicop == "CP0454" ~ idx + 11,
      coicop == "CP0453" ~ idx - 7,
      coicop == "CP0451" ~ idx - 4,
      TRUE               ~ idx
    )
  )

p1 <- ggplot(at_series, aes(x = date, y = idx, color = label)) +
  geom_hline(yintercept = 100, linetype = "dashed", color = "#B5ADA0", linewidth = 0.6) +
  geom_line(linewidth = 1.35) +
  geom_text(
    data = at_ends,
    aes(x = date + 35, y = y_nudge, label = label),
    hjust = 0, size = 4.4, fontface = "bold", show.legend = FALSE
  ) +
  scale_color_manual(values = c(
    "Erdgas (+214 %)"        = ember_col,
    "Pellets / Holz (+125 %)" = ochre_col,
    "Heizöl (+112 %)"        = muted_col,
    "Fernwärme (+109 %)"     = plum_col,
    "Strom (+55 %)"          = teal_col
  )) +
  scale_x_date(limits = c(as.Date("2019-01-01"), as.Date("2026-07-01")), date_breaks = "1 year", date_labels = "%Y") +
  labs(x = NULL, y = "Preisindex (2019 = 100)") +
  theme_slide() +
  theme(legend.position = "none")

ggsave(file.path(assets_dir, "slide_fig1_at_fuels.png"), p1, width = 11.2, height = 5.3, dpi = 300)

# ------------------------------------------------------------------------------
# Fig 2: Gas-Raumwärme vs. Preisschock (Ungewichtet OLS vs. Bevölkerungs-WLS)
# ------------------------------------------------------------------------------
pop20 <- read.csv(gzfile("data/demo_pjan.csv.gz"), stringsAsFactors = FALSE) %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020) %>%
  select(geo, pop20 = OBS_VALUE)

sh_gas <- read.csv(gzfile("data/nrg_d_hhq.csv.gz"), stringsAsFactors = FALSE) %>%
  filter(geo %in% eu27, TIME_PERIOD == 2020, nrg_bal == "FC_OTH_HH_E_SH", unit == "TJ", siec %in% c("G3000", "TOTAL")) %>%
  select(geo, siec, OBS_VALUE) %>%
  pivot_wider(names_from = siec, values_from = OBS_VALUE) %>%
  mutate(sh_gas = 100 * G3000 / TOTAL) %>%
  select(geo, sh_gas)

b20_cp045 <- hicp %>%
  filter(geo %in% eu27, coicop == "CP045", year == 2020) %>%
  group_by(geo) %>%
  summarise(m20 = mean(OBS_VALUE, na.rm = TRUE), .groups = "drop")

peak_cp045 <- hicp %>%
  filter(geo %in% eu27, coicop == "CP045", year %in% 2021:2023) %>%
  left_join(b20_cp045, by = "geo") %>%
  group_by(geo) %>%
  summarise(peak_pct = max(100 * OBS_VALUE / m20, na.rm = TRUE) - 100, .groups = "drop")

gas_df <- peak_cp045 %>%
  left_join(sh_gas, by = "geo") %>%
  left_join(pop20, by = "geo") %>%
  mutate(
    is_at = ifelse(geo == "AT", "Österreich (AT)", "EU-27"),
    pop_m = pop20 / 1e6
  )

p2 <- ggplot(gas_df, aes(x = sh_gas, y = peak_pct)) +
  geom_smooth(method = "lm", se = FALSE, color = muted_col, linetype = "dashed", linewidth = 1.0) +
  geom_smooth(aes(weight = pop20), method = "lm", se = TRUE, color = teal_col, fill = "#CBE0DD", linewidth = 1.4) +
  geom_point(aes(size = pop_m, color = is_at), alpha = 0.88) +
  geom_text(
    data = filter(gas_df, geo %in% c("AT", "DE", "IT", "NL", "FR", "EE", "MT", "SE", "HU")),
    aes(label = geo, color = is_at),
    vjust = -1.3, size = 4.1, fontface = "bold", show.legend = FALSE
  ) +
  scale_color_manual(values = c("Österreich (AT)" = ember_col, "EU-27" = teal_col)) +
  scale_size_continuous(range = c(3, 12.5), name = "Einwohner (Mio.)") +
  coord_cartesian(ylim = c(-15, 285)) +
  labs(
    x = "2020 Erdgas-Anteil an Raumwärme (%)",
    y = "Max. Energiepreisschock 2021–23 (%)",
    color = NULL
  ) +
  theme_slide() +
  theme(legend.position = "bottom")

ggsave(file.path(assets_dir, "slide_fig2_gas_wls.png"), p2, width = 10.6, height = 5.3, dpi = 300)

# ------------------------------------------------------------------------------
# Fig 3: Brennstoff-Ansteckung (TTF-Elastizitäten aus Tabelle 2)
# ------------------------------------------------------------------------------
t2 <- read.csv("output/table2_fuel_passthrough.csv", stringsAsFactors = FALSE)
fuel_t2 <- c(
  CP0452 = "Erdgas (CP0452)",
  CP0454 = "Pellets & Holz (CP0454)",
  CP0451 = "Strom (CP0451)",
  CP0453 = "Heizöl (CP0453)",
  CP0455 = "Fernwärme (CP0455)"
)
t2_plot <- t2 %>%
  filter(coicop %in% names(fuel_t2)) %>%
  mutate(
    label = factor(fuel_t2[coicop], levels = rev(unname(fuel_t2))),
    ci_lo = ttf_elast - 1.96 * ttf_se_cl,
    ci_hi = ttf_elast + 1.96 * ttf_se_cl,
    hl    = ifelse(coicop %in% c("CP0452", "CP0454", "CP0451"), "Hoch", "Mittel")
  )

p3 <- ggplot(t2_plot, aes(x = ttf_elast, y = label, color = hl)) +
  geom_vline(xintercept = 0, linetype = "dashed", color = "#B5ADA0") +
  geom_errorbar(aes(xmin = ci_lo, xmax = ci_hi), orientation = "y", width = 0.22, linewidth = 1.2) +
  geom_point(size = 4.5) +
  geom_text(aes(label = gsub("\\.", ",", sprintf("%.3f", ttf_elast))), vjust = -1.1, size = 4.3, fontface = "bold", show.legend = FALSE) +
  scale_color_manual(values = c("Hoch" = ember_col, "Mittel" = teal_col)) +
  scale_x_continuous(limits = c(0, 0.28)) +
  labs(x = "Elastizität auf europ. Großhandelsgas (TTF, 6M-Ø)", y = NULL) +
  theme_slide() +
  theme(legend.position = "none")

ggsave(file.path(assets_dir, "slide_fig3_contagion.png"), p3, width = 10.6, height = 5.1, dpi = 300)

# ------------------------------------------------------------------------------
# Fig 4: Verteilungslücke Wärmeentbehrung (2015–2025)
# ------------------------------------------------------------------------------
ep <- read.csv(gzfile("data/ilc_mdes01.csv.gz"), stringsAsFactors = FALSE) %>%
  filter(geo %in% eu27, hhcomp == "TOTAL", unit == "PC", TIME_PERIOD >= 2015, TIME_PERIOD <= 2025) %>%
  select(geo, year = TIME_PERIOD, rskpovth, OBS_VALUE) %>%
  pivot_wider(names_from = rskpovth, values_from = OBS_VALUE) %>%
  group_by(year) %>%
  summarise(
    `Einkommensarm (<60 %)` = mean(B_60, na.rm = TRUE),
    `Gesamtbevölkerung`     = mean(TOTAL, na.rm = TRUE),
    `Über 60 % Median`      = mean(A_60, na.rm = TRUE),
    .groups = "drop"
  ) %>%
  pivot_longer(-year, names_to = "gruppe", values_to = "pct")

ep_ends <- ep %>% filter(year == 2025)

p4 <- ggplot(ep, aes(x = year, y = pct, color = gruppe)) +
  annotate("rect", xmin = 2021, xmax = 2023, ymin = -Inf, ymax = Inf, fill = "#F6DFD9", alpha = 0.7) +
  geom_line(linewidth = 1.5) +
  geom_point(size = 3) +
  geom_text(
    data = ep_ends,
    aes(x = year + 0.18, y = pct, label = gsub("\\.", ",", sprintf("%s (%.1f %%)", gruppe, pct))),
    hjust = 0, size = 4.2, fontface = "bold", show.legend = FALSE
  ) +
  scale_color_manual(values = c(
    "Einkommensarm (<60 %)" = ember_col,
    "Gesamtbevölkerung"     = ink_col,
    "Über 60 % Median"      = teal_col
  )) +
  scale_x_continuous(breaks = 2015:2025, limits = c(2015, 2028.4)) +
  labs(x = NULL, y = "Wohnung nicht warm haltbar (%)") +
  theme_slide() +
  theme(legend.position = "none")

ggsave(file.path(assets_dir, "slide_fig4_epov_gap.png"), p4, width = 11.2, height = 5.2, dpi = 300)

# ------------------------------------------------------------------------------
# Fig 5: Versteckte Rationierung (Wärmeentbehrung vs. Zahlungsrückstände)
# ------------------------------------------------------------------------------
t4 <- read.csv("output/table4_energy_poverty_fd.csv", stringsAsFactors = FALSE)
t4_labels <- c(
  d_B60     = "Wärmeentbehrung: <60 % Einkommen",
  d_TOTAL   = "Wärmeentbehrung: Gesamt",
  d_A60     = "Wärmeentbehrung: >60 % Einkommen",
  d_arr_B60 = "Zahlungsrückstände: <60 % Einkommen",
  d_arr_TOT = "Zahlungsrückstände: Gesamt"
)
t4_plot <- t4 %>%
  filter(weighting == "Unweighted", outcome %in% names(t4_labels), term %in% c("d_ln_p", "d_ln_p1")) %>%
  mutate(
    label  = factor(t4_labels[outcome], levels = rev(unname(t4_labels))),
    timing = ifelse(term == "d_ln_p", "Gleichzeitig (t)", "1-Jahres-Lag (t−1)"),
    ci_lo  = est - 1.96 * se_cl,
    ci_hi  = est + 1.96 * se_cl
  )

p5 <- ggplot(t4_plot, aes(x = est, y = label, color = timing)) +
  geom_vline(xintercept = 0, linetype = "dashed", color = "#B5ADA0") +
  geom_errorbar(aes(xmin = ci_lo, xmax = ci_hi), orientation = "y", position = position_dodge(width = 0.45), width = 0.22, linewidth = 1.1) +
  geom_point(position = position_dodge(width = 0.45), size = 4) +
  scale_color_manual(values = c("Gleichzeitig (t)" = ink_col, "1-Jahres-Lag (t−1)" = ember_col)) +
  labs(x = "Prozentpunkte je Einheit Δ ln(CP045) (inkl. BIP & HDD)", y = NULL, color = NULL) +
  theme_slide() +
  theme(legend.position = "bottom")

ggsave(file.path(assets_dir, "slide_fig5_rationing.png"), p5, width = 10.8, height = 5.2, dpi = 300)

cat("Alle 5 Präsentationsgrafiken in presentation/assets/ erzeugt.\n")
