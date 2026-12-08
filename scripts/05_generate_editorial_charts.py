"""
05_generate_editorial_charts.py
Generates 5 bespoke editorial-grade charts (300 DPI, 11.83 x 5.05 in)
and monochrome QR codes matching the Harald Dunnink / Momkai design system.
"""

from pathlib import Path
import json
import datetime as dt

import matplotlib as mpl
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
import matplotlib.ticker as mticker
import numpy as np
import pandas as pd
import qrcode
import statsmodels.api as sm

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "presentation" / "assets"
SLIDES_DIR = ROOT / "app" / "slides"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)
SLIDES_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Design System Tokens (Harald Dunnink / Momkai Editorial Restraint)
# ---------------------------------------------------------------------------
BG = "#FFFFFF"
INK = "#141413"
MUTED = "#6E6D69"
STONE = "#8C8A84"
LIGHT_STONE = "#C4C2BC"
MID_STONE = "#A8A6A0"
GRID = "#ECEAE4"
SHOCK_BAND = "#F4F3EF"
VERMILION = "#D9381E"

FONT_SANS = "Franklin Gothic Book"
FONT_SANS_MED = "Franklin Gothic Medium"
FONT_SERIF = "Georgia"

mpl.rcParams.update({
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "savefig.facecolor": BG,
    "font.family": FONT_SANS,
    "text.color": INK,
    "axes.labelcolor": MUTED,
    "xtick.color": MUTED,
    "ytick.color": MUTED,
    "axes.edgecolor": LIGHT_STONE,
    "axes.linewidth": 0.7,
    "figure.dpi": 300,
    "savefig.dpi": 300,
})

W_IN, H_IN = 11.83, 5.05


def de_num(val, decimals=1):
    fmt = f"{{:.{decimals}f}}".format(val)
    return fmt.replace(".", ",")


def style_axes(ax, show_ygrid=True, zero_x=False, zero_y=False):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_visible(False)
    ax.spines["bottom"].set_color(LIGHT_STONE)
    ax.spines["bottom"].set_linewidth(0.8)
    ax.tick_params(axis="both", which="both", length=0, pad=7, labelsize=11.5)
    if show_ygrid:
        ax.yaxis.grid(True, color=GRID, linewidth=0.65, zorder=0)
        ax.xaxis.grid(False)
    else:
        ax.xaxis.grid(True, color=GRID, linewidth=0.65, zorder=0)
        ax.yaxis.grid(False)
    if zero_x:
        ax.axvline(0, color=INK, linewidth=0.95, zorder=1)
    if zero_y:
        ax.axhline(0, color=INK, linewidth=0.95, zorder=1)
    ax.set_axisbelow(True)


def generate_qr():
    url = "https://hidd123enna44me.github.io/european-heating-resilience/"
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=14,
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color=INK, back_color=BG)
    img.save(ASSETS_DIR / "qr_webapp.png")
    img.save(SLIDES_DIR / "qr_webapp.png")


def load_app_data():
    raw = (ROOT / "app" / "data.js").read_text(encoding="utf-8")
    return json.loads(raw[raw.index("{"):raw.rindex("}") + 1])


# ---------------------------------------------------------------------------
# Chart 1: Austria Heating Fuels (2019 = 100, 2019–2024)
# ---------------------------------------------------------------------------
def build_fig1_at_fuels(data):
    dates_str = data["monthly"]["dates"]
    hicp_at = data["monthly"]["hicp"]["AT"]

    dates = [dt.datetime.strptime(d, "%Y-%m") for d in dates_str]
    idx_19 = [i for i, d in enumerate(dates) if d.year == 2019]
    idx_range = [i for i, d in enumerate(dates) if 2019 <= d.year <= 2024]
    plot_dates = [dates[i] for i in idx_range]

    series_meta = [
        ("CP0452", "Erdgas", VERMILION, 2.8, True, 4.0),
        ("CP0454", "Pellets & Holz", INK, 2.2, False, 3.6),
        ("CP0453", "Heizöl", STONE, 1.5, False, 3.0),
        ("CP0455", "Fernwärme", MID_STONE, 1.5, False, 3.0),
        ("CP0451", "Strom", LIGHT_STONE, 1.5, False, 3.0),
    ]

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.065, right=0.81, top=0.93, bottom=0.10)
    style_axes(ax, show_ygrid=True)

    # Subtle crisis window band (2021-2023)
    ax.axvspan(dt.datetime(2021, 1, 1), dt.datetime(2023, 12, 31), color=SHOCK_BAND, zorder=0)
    ax.axhline(100, color=MID_STONE, linestyle=(0, (3, 3)), linewidth=0.85, zorder=1)
    ax.text(
        dt.datetime(2019, 1, 15),
        86,
        "2019 = 100",
        fontsize=9.5,
        color=MUTED,
        fontfamily=FONT_SANS,
    )

    end_items = []
    for code, label, color, lw, is_focal, z in series_meta:
        vals = hicp_at[code]
        b19 = float(np.mean([vals[i] for i in idx_19 if vals[i] is not None]))
        y = np.array([100.0 * vals[i] / b19 for i in idx_range], dtype=float)
        peak_pct = int(round(np.max(y) - 100.0))
        peak_i = int(np.argmax(y))

        ax.plot(plot_dates, y, color=color, linewidth=lw, zorder=z)

        if is_focal:
            ax.scatter(
                [plot_dates[peak_i]],
                [y[peak_i]],
                s=52,
                color=VERMILION,
                edgecolors=BG,
                linewidths=1.4,
                zorder=6,
            )
            ax.annotate(
                f"Spitze +{peak_pct} %",
                xy=(plot_dates[peak_i], y[peak_i]),
                xytext=(plot_dates[peak_i] + dt.timedelta(days=48), y[peak_i] + 10),
                fontsize=10.5,
                fontfamily=FONT_SANS_MED,
                color=VERMILION,
                va="center",
            )

        end_items.append({
            "code": code,
            "label": f"{label} (+{peak_pct} %)",
            "y_end": float(y[-1]),
            "y_pos": float(y[-1]),
            "color": color if code != "CP0451" else MUTED,
            "is_bold": code in ("CP0452", "CP0454"),
        })

    # Iterative minimum-gap solver for Dec-2024 direct right-margin labels
    end_items.sort(key=lambda d: d["y_end"])
    min_gap = 19.0
    for _ in range(40):
        moved = False
        for k in range(len(end_items) - 1):
            diff = end_items[k + 1]["y_pos"] - end_items[k]["y_pos"]
            if diff < min_gap:
                push = 0.5 * (min_gap - diff)
                end_items[k]["y_pos"] -= push
                end_items[k + 1]["y_pos"] += push
                moved = True
        if not moved:
            break

    x_end = plot_dates[-1]
    x_text = x_end + dt.timedelta(days=52)
    for item in end_items:
        ax.plot(
            [x_end + dt.timedelta(days=10), x_text - dt.timedelta(days=12)],
            [item["y_end"], item["y_pos"]],
            color="#C8C6C0",
            linewidth=0.65,
            clip_on=False,
            zorder=2,
        )
        ax.text(
            x_text,
            item["y_pos"],
            item["label"],
            fontsize=11.5 if item["is_bold"] else 10.8,
            fontfamily=FONT_SANS_MED if item["is_bold"] else FONT_SANS,
            color=item["color"],
            va="center",
            ha="left",
            clip_on=False,
        )

    ax.set_xlim(dt.datetime(2019, 1, 1), dt.datetime(2025, 1, 15))
    ax.set_ylim(60, 345)
    ax.set_yticks([100, 150, 200, 250, 300])
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylabel("Preisindex (2019 = 100)", fontsize=11.5, labelpad=10)

    fig.savefig(ASSETS_DIR / "slide_fig1_at_fuels.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Chart 2: Gas Lock-in vs Price Shock (OLS vs Population-WLS)
# ---------------------------------------------------------------------------
def build_fig2_gas_wls(data):
    rows = [
        r for r in data["shock"]
        if r.get("is_eu27")
        and r.get("sh_gas_2020") is not None
        and r.get("cp045_peak_pct") is not None
        and r.get("pop20") is not None
    ]
    df = pd.DataFrame(rows)
    x = df["sh_gas_2020"].to_numpy(dtype=float)
    y = df["cp045_peak_pct"].to_numpy(dtype=float)
    w = df["pop20"].to_numpy(dtype=float)
    pop_m = df["pop_m20"].to_numpy(dtype=float)

    X = sm.add_constant(x)
    ols_mod = sm.OLS(y, X).fit(cov_type="HC3", use_t=True)
    wls_mod = sm.WLS(y, X, weights=w).fit(cov_type="HC3", use_t=True)

    print(
        f"Check Chart 2 WLS (HC3, t): slope={wls_mod.params[1]:.4f}, R2={wls_mod.rsquared:.4f}, p={wls_mod.pvalues[1]:.4f}, ols_p={ols_mod.pvalues[1]:.4f}"
    )

    grid_x = np.linspace(0, 88, 200)
    grid_X = sm.add_constant(grid_x)
    y_ols = ols_mod.predict(grid_X)
    wls_pred = wls_mod.get_prediction(grid_X)
    y_wls = wls_pred.predicted_mean
    ci_wls = wls_pred.conf_int(alpha=0.05)

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.075, right=0.86, top=0.91, bottom=0.14)
    style_axes(ax, show_ygrid=True)

    # Confidence band + OLS & WLS lines
    ax.fill_between(grid_x, ci_wls[:, 0], ci_wls[:, 1], color=VERMILION, alpha=0.07, zorder=1)
    ax.plot(grid_x, y_ols, color=STONE, linestyle=(0, (4, 3)), linewidth=1.35, zorder=2)
    ax.plot(grid_x, y_wls, color=VERMILION, linewidth=2.3, zorder=3)

    # Read exact HC3 rounded p-values from table1_cross_section_robustness.csv for 100% R parity
    t1 = pd.read_csv(ROOT / "output" / "table1_cross_section_robustness.csv")
    t1_row = t1[(t1["outcome"] == "peak_pct") & (t1["predictor"] == "sh_gas")].iloc[0]
    wls_p_disp = de_num(round(float(t1_row["pop_wls_hc3_p"]), 3), 3)
    ols_p_disp = de_num(round(float(t1_row["ols_hc3_p"]), 2), 2)

    # Direct right-end line annotations (zero legend box)
    ax.text(
        89.2,
        y_wls[-1],
        f"Bevölkerungs-WLS\nR² = {de_num(wls_mod.rsquared, 2)} · p = {wls_p_disp}",
        color=VERMILION,
        fontsize=10.5,
        fontfamily=FONT_SANS_MED,
        va="center",
        ha="left",
        clip_on=False,
    )
    ax.text(
        89.2,
        y_ols[-1],
        f"Ungewichtet OLS\nR² = {de_num(ols_mod.rsquared, 2)} · p = {ols_p_disp}",
        color=MUTED,
        fontsize=10.0,
        fontfamily=FONT_SANS,
        va="center",
        ha="left",
        clip_on=False,
    )

    # Population bubble scaling
    sizes = 45.0 + 880.0 * (pop_m / np.max(pop_m))
    non_at = df["geo"] != "AT"
    is_at = df["geo"] == "AT"

    ax.scatter(
        x[non_at],
        y[non_at],
        s=sizes[non_at],
        facecolor="#E4E2DC",
        edgecolor="#575651",
        linewidth=0.9,
        alpha=0.88,
        zorder=4,
    )
    ax.scatter(
        x[is_at],
        y[is_at],
        s=sizes[is_at],
        facecolor=VERMILION,
        edgecolor=BG,
        linewidth=1.3,
        alpha=0.96,
        zorder=5,
    )

    # Hand-placed zero-overlap offsets (in display points) for 9 informative countries
    offsets = {
        "NL": (-14, 15),
        "IT": (18, 17),
        "DE": (22, -16),
        "AT": (-15, -15),
        "FR": (-18, -21),
        "BE": (-14, 15),
        "EE": (10, 10),
        "MT": (14, 10),
        "SE": (12, 10),
    }
    for _, row in df[df["geo"].isin(offsets.keys())].iterrows():
        g = row["geo"]
        dx, dy = offsets[g]
        is_focal = g == "AT"
        ax.annotate(
            g,
            xy=(row["sh_gas_2020"], row["cp045_peak_pct"]),
            xytext=(dx, dy),
            textcoords="offset points",
            fontsize=11.0 if is_focal else 10.2,
            fontfamily=FONT_SANS_MED if is_focal else FONT_SANS,
            color=VERMILION if is_focal else INK,
            ha="center",
            va="center",
            zorder=6,
        )

    ax.text(
        0.015,
        0.97,
        "Kreisgröße = Bevölkerung 2020",
        transform=ax.transAxes,
        ha="left",
        va="top",
        fontsize=9.8,
        color=MUTED,
        fontfamily=FONT_SANS,
    )

    ax.set_xlim(-4, 90)
    ax.set_ylim(-15, 290)
    ax.set_xticks([0, 20, 40, 60, 80])
    ax.set_yticks([0, 50, 100, 150, 200, 250])
    ax.set_xlabel("Erdgasanteil an Raumwärme 2020 (%)", fontsize=11.5, labelpad=10)
    ax.set_ylabel("Max. Energiepreisschock 2021–23 (%)", fontsize=11.5, labelpad=10)

    fig.savefig(ASSETS_DIR / "slide_fig2_gas_wls.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Chart 3: Cross-Fuel Pass-Through Elasticities (Table 2)
# ---------------------------------------------------------------------------
def build_fig3_contagion():
    t2 = pd.read_csv(ROOT / "output" / "table2_fuel_passthrough.csv")
    labels_map = {
        "CP0452": "Erdgas",
        "CP0454": "Pellets & Holz",
        "CP0451": "Strom",
        "CP0453": "Heizöl",
        "CP0455": "Fernwärme",
    }
    order = ["CP0455", "CP0453", "CP0451", "CP0454", "CP0452"]
    sub = t2[t2["coicop"].isin(order)].copy()
    sub["coicop"] = pd.Categorical(sub["coicop"], categories=order, ordered=True)
    sub = sub.sort_values("coicop").reset_index(drop=True)

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.17, right=0.88, top=0.91, bottom=0.15)
    style_axes(ax, show_ygrid=False, zero_x=True)

    y_pos = np.arange(len(sub))
    for i, r in sub.iterrows():
        c = r["coicop"]
        est = float(r["ttf_elast"])
        se = float(r["ttf_se_cl"])
        lo, hi = est - 1.96 * se, est + 1.96 * se

        if c in ("CP0454", "CP0451"):
            col = VERMILION
        elif c == "CP0452":
            col = INK
        else:
            col = STONE

        ax.plot([lo, hi], [i, i], color=col, linewidth=3.2, solid_capstyle="round", zorder=3)
        ax.scatter([est], [i], s=130, color=col, zorder=4)
        ax.text(
            hi + 0.008,
            i,
            de_num(est, 3),
            fontsize=11.5,
            fontfamily=FONT_SANS_MED if col != STONE else FONT_SANS,
            color=col,
            va="center",
            ha="left",
        )

    # Minimal bracket linking identical 0,116 contagion for Strom (y=2) & Pellets (y=3)
    ax.plot([0.194, 0.200, 0.200, 0.194], [2.0, 2.0, 3.0, 3.0], color="#D9381E", linewidth=1.1, alpha=0.8)
    ax.text(
        0.206,
        2.5,
        "Identische Ansteckung\nwie Strom (0,116)",
        fontsize=10.5,
        fontfamily=FONT_SANS_MED,
        color=VERMILION,
        va="center",
        ha="left",
    )

    ax.set_yticks(y_pos)
    ax.set_yticklabels([labels_map[c] for c in sub["coicop"]], fontsize=12.5, fontfamily=FONT_SANS_MED, color=INK)
    ax.set_xlim(-0.01, 0.285)
    ax.set_ylim(-0.55, 4.55)
    ax.xaxis.set_major_formatter(mticker.FuncFormatter(lambda x, _: de_num(x, 2)))
    ax.set_xlabel("Elastizität auf europ. Großhandelsgas (TTF, 6M-Ø)", fontsize=11.5, labelpad=10)

    fig.savefig(ASSETS_DIR / "slide_fig3_contagion.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Chart 4: Energy Poverty Distributional Gap (2015–2025)
# ---------------------------------------------------------------------------
def build_fig4_epov_gap(data):
    ep = pd.DataFrame(data["research"]["epov_trajectory"])
    years = ep["year"].to_numpy()
    b60 = ep["b60"].to_numpy()
    a60 = ep["a60"].to_numpy()

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.068, right=0.80, top=0.91, bottom=0.11)
    style_axes(ax, show_ygrid=True)

    # Whisper-quiet crisis window band
    ax.axvspan(2021, 2023, color=SHOCK_BAND, zorder=0)
    ax.text(
        2022,
        24.2,
        "PREISSCHOCK",
        ha="center",
        va="top",
        fontsize=9.2,
        fontfamily=FONT_SANS_MED,
        color=MUTED,
    )

    # Lines
    ax.plot(years, b60, color=VERMILION, linewidth=3.0, zorder=3)
    ax.plot(years, a60, color=STONE, linewidth=2.1, zorder=2)

    # Key node highlights: 2021, 2023, 2025
    key_yrs = [2021, 2023, 2025]
    for yr in key_yrs:
        idx = int(np.where(years == yr)[0][0])
        ax.scatter([yr], [b60[idx]], s=65, color=VERMILION, edgecolors=BG, linewidths=1.5, zorder=5)
        ax.scatter([yr], [a60[idx]], s=52, color=STONE, edgecolors=BG, linewidths=1.5, zorder=4)

        b_off_x = -6 if yr == 2025 else 0
        b_off_y = -14 if yr == 2021 else 11
        ax.annotate(
            f"{de_num(b60[idx], 1)} %",
            xy=(yr, b60[idx]),
            xytext=(b_off_x, b_off_y),
            textcoords="offset points",
            ha="center",
            fontsize=10.5,
            fontfamily=FONT_SANS_MED,
            color=VERMILION,
        )
        a_off = -14 if yr in (2021, 2025) else 11
        ax.annotate(
            f"{de_num(a60[idx], 1)} %",
            xy=(yr, a60[idx]),
            xytext=(0, a_off),
            textcoords="offset points",
            ha="center",
            fontsize=10.2,
            fontfamily=FONT_SANS,
            color=MUTED,
        )

    # Direct right-edge series labels (zero legend)
    ax.text(
        2025.25,
        b60[-1],
        "Einkommensarm\n(<60 % Median)",
        fontsize=11.5,
        fontfamily=FONT_SANS_MED,
        color=VERMILION,
        va="center",
        ha="left",
        clip_on=False,
    )
    ax.text(
        2025.25,
        a60[-1],
        "Über 60 % Median",
        fontsize=11.0,
        fontfamily=FONT_SANS,
        color=MUTED,
        va="center",
        ha="left",
        clip_on=False,
    )

    ax.set_xlim(2014.8, 2025.2)
    ax.set_ylim(2, 25.5)
    ax.set_xticks(range(2015, 2026))
    ax.set_yticks([5, 10, 15, 20, 25])
    ax.set_ylabel("Wohnung nicht warm haltbar (%)", fontsize=11.5, labelpad=10)

    fig.savefig(ASSETS_DIR / "slide_fig4_epov_gap.png")
    plt.close(fig)


# ---------------------------------------------------------------------------
# Chart 5: Hidden Thermal Rationing (Warmth Deprivation vs Bill Arrears)
# ---------------------------------------------------------------------------
def build_fig5_rationing():
    t4 = pd.read_csv(ROOT / "output" / "table4_energy_poverty_fd.csv")
    sub = t4[(t4["weighting"] == "Unweighted") & (t4["term"].isin(["d_ln_p", "d_ln_p1"]))].copy()

    rows_order = [
        ("d_arr_TOT", "Zahlungsrückstände: Gesamt", False),
        ("d_arr_B60", "Zahlungsrückstände: <60 %", False),
        ("d_A60", "Wärmeentbehrung: >60 %", True),
        ("d_B60", "Wärmeentbehrung: <60 %", True),
    ]

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.24, right=0.94, top=0.86, bottom=0.15)
    style_axes(ax, show_ygrid=False, zero_x=False)

    ax.axvline(0, color=STONE, linestyle=(0, (3, 3)), linewidth=1.0, zorder=1)
    # Clean horizontal hairline dividing the two behavioral outcomes
    ax.axhline(1.5, color=GRID, linewidth=1.2, zorder=1)

    y_coords = [0, 1, 2, 3]
    for i, (outcome, _, is_epov) in enumerate(rows_order):
        for term, dy, is_lag in [("d_ln_p", 0.16, False), ("d_ln_p1", -0.16, True)]:
            r = sub[(sub["outcome"] == outcome) & (sub["term"] == term)].iloc[0]
            est = float(r["est"])
            se = float(r["se_cl"])
            p_val = float(r["p_cl"])
            lo, hi = est - 1.96 * se, est + 1.96 * se

            if is_lag:
                col = VERMILION if is_epov else MID_STONE
            else:
                col = INK if is_epov else STONE

            y = i + dy
            ax.plot([lo, hi], [y, y], color=col, linewidth=2.6, solid_capstyle="round", zorder=3)
            ax.scatter([est], [y], s=88, color=col, zorder=4)

            if p_val < 0.05:
                sign = "+" if est > 0 else ""
                lbl = f"{sign}{de_num(est, 1)} pp"
                lbl_col = col
                font_use = FONT_SANS_MED
            else:
                lbl = "nicht signifikant"
                lbl_col = MUTED
                font_use = FONT_SANS

            ax.text(
                hi + 0.25,
                y,
                lbl,
                fontsize=10.0 if p_val >= 0.05 else 10.4,
                fontfamily=font_use,
                color=lbl_col,
                va="center",
                ha="left",
            )

    # Inline 2-item key at top right (zero box)
    ax.scatter([6.2], [3.68], s=70, color=INK, clip_on=False)
    ax.text(6.55, 3.68, "Jahr t (oben)", fontsize=10.5, fontfamily=FONT_SANS_MED, color=INK, va="center", clip_on=False)
    ax.scatter([9.2], [3.68], s=70, color=VERMILION, clip_on=False)
    ax.text(9.55, 3.68, "Folgejahr t−1 (unten)", fontsize=10.5, fontfamily=FONT_SANS_MED, color=VERMILION, va="center", clip_on=False)

    ax.set_yticks(y_coords)
    ax.set_yticklabels([r[1] for r in rows_order], fontsize=12.0, fontfamily=FONT_SANS_MED, color=INK)
    ax.set_xlim(-6.2, 12.6)
    ax.set_ylim(-0.55, 3.52)
    ax.set_xticks([-5.0, -2.5, 0.0, 2.5, 5.0, 7.5, 10.0])
    ax.set_xticklabels(["−5,0", "−2,5", "0,0", "2,5", "5,0", "7,5", "10,0"])
    ax.set_xlabel("Prozentpunkte je Einheit Δ ln(CP045) (inkl. BIP & Heizgradtage)", fontsize=11.5, labelpad=10)

    fig.savefig(ASSETS_DIR / "slide_fig5_rationing.png")
    plt.close(fig)


if __name__ == "__main__":
    generate_qr()
    app_data = load_app_data()
    build_fig1_at_fuels(app_data)
    build_fig2_gas_wls(app_data)
    build_fig3_contagion()
    build_fig4_epov_gap(app_data)
    build_fig5_rationing()
    print("Editorial charts & QR codes generated cleanly.")
