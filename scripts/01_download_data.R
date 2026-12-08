# ==============================================================================
# 01_download_data.R
# Downloads Eurostat & World Bank datasets for the Ecological Economics group project:
# Measuring fossil-fuel shock dependency & renewable stabilization via heating costs.
# ==============================================================================

data_dir <- "data"
if (!dir.exists(data_dir)) {
  dir.create(data_dir, recursive = TRUE)
}

downloads <- list(
  list(
    name = "nrg_ind_ren.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nrg_ind_ren?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "nrg_ind_id.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nrg_ind_id?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "nrg_d_hhq.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nrg_d_hhq?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "prc_hicp_midx.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/prc_hicp_midx/M.I15.CP045+CP0451+CP0452+CP0453+CP0454+CP0455+NRG+CP00.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "prc_hicp_manr.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/prc_hicp_manr/M.RCH_A.CP045+CP0451+CP0452+CP0453+CP0454+CP0455+NRG+CP00.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "ilc_mdes01.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/ilc_mdes01?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "wb_pink_sheet_monthly.xlsx",
    url  = "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx"
  ),
  list(
    name = "demo_pjan.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/demo_pjan/A.NR.TOTAL.T.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "nama_10_pc.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nama_10_pc/A.CP_PPS_EU27_2020_HAB+CLV10_EUR_HAB.B1GQ.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "nrg_chdd_a.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/nrg_chdd_a/A.NR.HDD.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "prc_hicp_inw.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/prc_hicp_inw/A.CP045+CP0451+CP0452+CP0453+CP0454+CP0455.?format=SDMX-CSV&compressed=true&startPeriod=2015"
  ),
  list(
    name = "ilc_mdes07.csv.gz",
    url  = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/ilc_mdes07?format=SDMX-CSV&compressed=true&startPeriod=2015"
  )
)

for (item in downloads) {
  dest <- file.path(data_dir, item$name)
  cat(sprintf("Downloading %s ...\n", item$name))
  curl::curl_download(url = item$url, destfile = dest, quiet = FALSE)
  sz <- file.info(dest)$size
  cat(sprintf("  -> Saved %s (%s bytes)\n", dest, format(sz, big.mark = ",")))
}

cat("All downloads complete.\n")
