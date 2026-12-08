"""
05_generate_editorial_charts.py
Generates 5 bespoke editorial-grade charts (300 DPI, 11.83 x 4.92 in)
and monochrome QR codes matching the upgraded Newsreader 36pt + DM Sans
projector-legible Harald Dunnink editorial design system.
"""

from pathlib import Path
import json
import os
import datetime as dt

import matplotlib as mpl
import matplotlib.font_manager as fm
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
# Explicitly load local static TTF fonts into Matplotlib
# ---------------------------------------------------------------------------
USER_FONTS_DIR = Path(os.environ["LOCALAPPDATA"]) / "Microsoft" / "Windows" / "Fonts"
for ttf_name in [
    "Newsreader36pt-Regular.ttf",
    "Newsreader36pt-Italic.ttf",
    "NotoSans-Regular.ttf",
    "NotoSans-Italic.ttf",
    "NotoSans-Medium.ttf",
    "NotoSans-Bold.ttf",
]:
    ttf_path = USER_FONTS_DIR / ttf_name
    if ttf_path.exists():
        fm.fontManager.addfont(str(ttf_path))

FONT_SANS = "Noto Sans"
FONT_SANS_MED = "Noto Sans Medium"
FONT_SERIF = "Newsreader 36pt"

# ---------------------------------------------------------------------------
# Design System Tokens (Expanded Dutch Editorial Projector-Ready Palette)
# ---------------------------------------------------------------------------
BG = "#FFFFFF"
INK = "#141413"
VERMILION = "#D9381E"
COBALT = "#1D4E89"
PINE = "#1F6E58"
OCHRE = "#B86B11"
SLATE = "#47525E"
STEEL = "#7D8792"
BUBBLE_FILL = "#DCE5EE"
GRID = "#E7E5DF"
AXIS_LINE = "#A6A8AC"
SHOCK_BAND = "#F1F0EC"

mpl.rcParams.update({
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "savefig.facecolor": BG,
    "font.family": FONT_SANS,
    "text.color": INK,
    "axes.labelcolor": INK,
    "xtick.color": SLATE,
    "ytick.color": SLATE,
    "axes.edgecolor": AXIS_LINE,
    "axes.linewidth": 0.8,
    "figure.dpi": 300,
    "savefig.dpi": 300,
})

W_IN, H_IN = 11.83, 4.92


def de_num(val, decimals=1):
    fmt = f"{{:.{decimals}f}}".format(val)
    return fmt.replace(".", ",")


def style_axes(ax, show_ygrid=True, zero_x=False, zero_y=False):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_visible(False)
    ax.spines["bottom"].set_color(AXIS_LINE)
    ax.spines["bottom"].set_linewidth(0.85)
    ax.tick_params(axis="both", which="both", length=0, pad=8, labelsize=13.5)
    if show_ygrid:
        ax.yaxis.grid(True, color=GRID, linewidth=0.75, zorder=0)
        ax.xaxis.grid(False)
    else:
        ax.xaxis.grid(True, color=GRID, linewidth=0.75, zorder=0)
        ax.yaxis.grid(False)
    if zero_x:
        ax.axvline(0, color=INK, linewidth=1.0, zorder=1)
    if zero_y:
        ax.axhline(0, color=INK, linewidth=1.0, zorder=1)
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
        ("CP0452", "Erdgas", VERMILION, 3.2, True, 5.0),
        ("CP0454", "Pellets & Holz", PINE, 2.6, False, 4.0),
        ("CP0455", "Fernwärme", COBALT, 2.1, False, 3.2),
        ("CP0453", "Heizöl", OCHRE, 2.0, False, 3.0),
        ("CP0451", "Strom", SLATE, 2.0, False, 2.8),
    ]

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.075, right=0.77, top=0.93, bottom=0.11)
    style_axes(ax, show_ygrid=True)

    ax.axvspan(dt.datetime(2021, 1, 1), dt.datetime(2023, 12, 31), color=SHOCK_BAND, zorder=0)
    ax.axhline(100, color=AXIS_LINE, linestyle=(0, (3, 3)), linewidth=0.9, zorder=1)
    ax.text(
        dt.datetime(2019, 1, 15),
        84,
        "2019 = 100",
        fontsize=12.0,
        color=SLATE,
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
                s=64,
                color=VERMILION,
                edgecolors=BG,
                linewidths=1.6,
                zorder=6,
            )
            ax.annotate(
                f"Spitze +{peak_pct} %",
                xy=(plot_dates[peak_i], y[peak_i]),
                xytext=(plot_dates[peak_i] + dt.timedelta(days=52), y[peak_i] + 12),
                fontsize=13.0,
                fontfamily=FONT_SANS,
                color=VERMILION,
                va="center",
            )

        end_items.append({
            "code": code,
            "label": f"{label} (+{peak_pct} %)",
            "y_end": float(y[-1]),
            "y_pos": float(y[-1]),
            "color": color,
        })

    # Iterative minimum-gap solver for Dec-2024 direct right-margin labels
    end_items.sort(key=lambda d: d["y_end"])
    min_gap = 22.5
    for _ in range(50):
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
    x_text = x_end + dt.timedelta(days=54)
    for item in end_items:
        ax.plot(
            [x_end + dt.timedelta(days=10), x_text - dt.timedelta(days=12)],
            [item["y_end"], item["y_pos"]],
            color="#C8C6C0",
            linewidth=0.75,
            clip_on=False,
            zorder=2,
        )
        ax.text(
            x_text,
            item["y_pos"],
            item["label"],
            fontsize=13.5,
            fontfamily=FONT_SANS,
            color=item["color"],
            va="center",
            ha="left",
            clip_on=False,
        )

    ax.set_xlim(dt.datetime(2019, 1, 1), dt.datetime(2025, 1, 15))
    ax.set_ylim(58, 348)
    ax.set_yticks([100, 150, 200, 250, 300])
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylabel("Preisindex (2019 = 100)", fontsize=14.5, labelpad=12)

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

    t1 = pd.read_csv(ROOT / "output" / "table1_cross_section_robustness.csv")
    t1_row = t1[(t1["outcome"] == "peak_pct") & (t1["predictor"] == "sh_gas")].iloc[0]
    wls_p_disp = de_num(round(float(t1_row["pop_wls_hc3_p"]), 3), 3)
    ols_p_disp = de_num(round(float(t1_row["ols_hc3_p"]), 2), 2)

    grid_x = np.linspace(0, 88, 200)
    grid_X = sm.add_constant(grid_x)
    y_ols = ols_mod.predict(grid_X)
    wls_pred = wls_mod.get_prediction(grid_X)
    y_wls = wls_pred.predicted_mean
    ci_wls = wls_pred.conf_int(alpha=0.05)

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.085, right=0.785, top=0.92, bottom=0.15)
    style_axes(ax, show_ygrid=True)

    ax.fill_between(grid_x, ci_wls[:, 0], ci_wls[:, 1], color=VERMILION, alpha=0.09, zorder=1)
    ax.plot(grid_x, y_ols, color=COBALT, linestyle=(0, (5, 3)), linewidth=1.7, zorder=2)
    ax.plot(grid_x, y_wls, color=VERMILION, linewidth=2.6, zorder=3)

    ax.text(
        89.2,
        y_wls[-1],
        f"Bevölkerungs-WLS\nR² = {de_num(wls_mod.rsquared, 2)} · p = {wls_p_disp}",
        color=VERMILION,
        fontsize=13.0,
        fontfamily=FONT_SANS,
        va="center",
        ha="left",
        clip_on=False,
    )
    ax.text(
        89.2,
        y_ols[-1],
        f"Ungewichtet OLS\nR² = {de_num(ols_mod.rsquared, 2)} · p = {ols_p_disp}",
        color=COBALT,
        fontsize=12.5,
        fontfamily=FONT_SANS,
        va="center",
        ha="left",
        clip_on=False,
    )

    sizes = 55.0 + 920.0 * (pop_m / np.max(pop_m))
    non_at = df["geo"] != "AT"
    is_at = df["geo"] == "AT"

    ax.scatter(
        x[non_at],
        y[non_at],
        s=sizes[non_at],
        facecolor=BUBBLE_FILL,
        edgecolor=COBALT,
        linewidth=1.1,
        alpha=0.88,
        zorder=4,
    )
    ax.scatter(
        x[is_at],
        y[is_at],
        s=sizes[is_at],
        facecolor=VERMILION,
        edgecolor=BG,
        linewidth=1.5,
        alpha=0.96,
        zorder=5,
    )

    offsets = {
        "NL": (-16, 17),
        "IT": (20, 19),
        "DE": (24, -18),
        "AT": (-16, -18),
        "FR": (-18, -24),
        "BE": (-16, 17),
        "EE": (13, 12),
        "MT": (16, 11),
        "SE": (16, 12),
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
            fontsize=13.0,
            fontfamily=FONT_SANS,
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
        fontsize=12.5,
        color=SLATE,
        fontfamily=FONT_SANS,
    )

    ax.set_xlim(-4, 90)
    ax.set_ylim(-16, 290)
    ax.set_xticks([0, 20, 40, 60, 80])
    ax.set_yticks([0, 50, 100, 150, 200, 250])
    ax.set_xlabel("Erdgasanteil an Raumwärme 2020 (%)", fontsize=14.5, labelpad=11)
    ax.set_ylabel("Max. Energiepreisschock 2021–23 (%)", fontsize=14.5, labelpad=11)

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
    color_map = {
        "CP0452": INK,
        "CP0454": VERMILION,
        "CP0451": VERMILION,
        "CP0453": OCHRE,
        "CP0455": COBALT,
    }
    order = ["CP0455", "CP0453", "CP0451", "CP0454", "CP0452"]
    sub = t2[t2["coicop"].isin(order)].copy()
    sub["coicop"] = pd.Categorical(sub["coicop"], categories=order, ordered=True)
    sub = sub.sort_values("coicop").reset_index(drop=True)

    fig, ax = plt.subplots(figsize=(W_IN, H_IN))
    fig.subplots_adjust(left=0.185, right=0.90, top=0.92, bottom=0.16)
    style_axes(ax, show_ygrid=False, zero_x=True)

    y_pos = np.arange(len(sub))
    for i, r in sub.iterrows():
        c = r["coicop"]
        est = float(r["ttf_elast"])
        se = float(r["ttf_se_cl"])
        lo, hi = est - 1.96 * se, est + 1.96 * se
        col = color_map[c]

        ax.plot([lo, hi], [i, i], color=col, linewidth=3.4, solid_capstyle="round", zorder=3)
        ax.scatter([est], [i], s=145, color=col, zorder=4)
        ax.text(
            hi + 0.008,
            i,
            de_num(est, 3),
            fontsize=14.0,
            fontfamily=FONT_SANS,
            color=col,
            va="center",
            ha="left",
        )

    ax.plot([0.197, 0.203, 0.203, 0.197], [2.0, 2.0, 3.0, 3.0], color=VERMILION, linewidth=1.25, alpha=0.85)
    ax.text(
        0.209,
        2.5,
        "Identische Ansteckung\nwie Strom (0,116)",
        fontsize=13.0,
        fontfamily=FONT_SANS,
        color=VERMILION,
        va="center",
        ha="left",
    )

    ax.set_yticks(y_pos)
    ax.set_yticklabels([labels_map[c] for c in sub["coicop"]], fontsize=15.0, fontfamily=FONT_SANS, color=INK)
    ax.set_xlim(-0.01, 0.295)
    ax.set_ylim(-0.55, 4.55)
    ax.xaxis.set_major_formatter(mticker.FuncFormatter(lambda x, _: de_num(x, 2)))
    ax.set_xlabel("Elastizität auf europ. Großhandelsgas (TTF, 6M-Ø)", fontsize=14.5, labelpad=11)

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
    fig.subplots_adjust(left=0.075, right=0.77, top=0.92, bottom=0.12)
    style_axes(ax, show_ygrid=True)

    ax.axvspan(2021, 2023, color=SHOCK_BAND, zorder=0)
    ax.text(
        2022,
        24.4,
        "PREISSCHOCK",
        ha="center",
        va="top",
        fontsize=11.5,
        fontfamily=FONT_SANS,
        color=SLATE,
    )

    ax.plot(years, b60, color=VERMILION, linewidth=3.4, zorder=3)
    ax.plot(years, a60, color=COBALT, linewidth=2.6, zorder=2)

    key_yrs = [2021, 2023, 2025]
    for yr in key_yrs:
        idx = int(np.where(years == yr)[0][0])
        ax.scatter([yr], [b60[idx]], s=78, color=VERMILION, edgecolors=BG, linewidths=1.6, zorder=5)
        ax.scatter([yr], [a60[idx]], s=66, color=COBALT, edgecolors=BG, linewidths=1.6, zorder=4)

        b_off_x = -8 if yr == 2025 else 0
        b_off_y = -17 if yr == 2021 else 13
        ax.annotate(
            f"{de_num(b60[idx], 1)} %",
            xy=(yr, b60[idx]),
            xytext=(b_off_x, b_off_y),
            textcoords="offset points",
            ha="center",
            fontsize=13.0,
            fontfamily=FONT_SANS,
            color=VERMILION,
        )
        a_off = -17 if yr in (2021, 2025) else 13
        ax.annotate(
            f"{de_num(a60[idx], 1)} %",
            xy=(yr, a60[idx]),
            xytext=(0, a_off),
            textcoords="offset points",
            ha="center",
            fontsize=13.0,
            fontfamily=FONT_SANS,
            color=COBALT,
        )

    ax.text(
        2025.25,
        b60[-1],
        "Einkommensarm\n(<60 % Median)",
        fontsize=14.0,
        fontfamily=FONT_SANS,
        color=VERMILION,
        va="center",
        ha="left",
        clip_on=False,
    )
    ax.text(
        2025.25,
        a60[-1],
        "Über 60 % Median",
        fontsize=14.0,
        fontfamily=FONT_SANS,
        color=COBALT,
        va="center",
        ha="left",
        clip_on=False,
    )

    ax.set_xlim(2014.8, 2025.2)
    ax.set_ylim(2, 25.5)
    ax.set_xticks(range(2015, 2026))
    ax.set_yticks([5, 10, 15, 20, 25])
    ax.set_ylabel("Wohnung nicht warm haltbar (%)", fontsize=14.5, labelpad=11)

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
    fig.subplots_adjust(left=0.275, right=0.95, top=0.86, bottom=0.16)
    style_axes(ax, show_ygrid=False, zero_x=False)

    ax.axvline(0, color=SLATE, linestyle=(0, (3, 3)), linewidth=1.1, zorder=1)
    ax.axhline(1.5, color=GRID, linewidth=1.4, zorder=1)

    y_coords = [0, 1, 2, 3]
    for i, (outcome, _, is_epov) in enumerate(rows_order):
        for term, dy, is_lag in [("d_ln_p", 0.16, False), ("d_ln_p1", -0.16, True)]:
            r = sub[(sub["outcome"] == outcome) & (sub["term"] == term)].iloc[0]
            est = float(r["est"])
            se = float(r["se_cl"])
            p_val = float(r["p_cl"])
            lo, hi = est - 1.96 * se, est + 1.96 * se

            if is_lag:
                col = VERMILION if is_epov else STEEL
            else:
                col = COBALT if is_epov else SLATE

            lw = 3.0 if is_epov else 2.6
            y = i + dy
            ax.plot([lo, hi], [y, y], color=col, linewidth=lw, solid_capstyle="round", zorder=3)
            ax.scatter([est], [y], s=102, color=col, zorder=4)

            if p_val < 0.05:
                sign = "+" if est > 0 else ""
                lbl = f"{sign}{de_num(est, 1)} pp"
                lbl_col = col
            else:
                lbl = "nicht signifikant"
                lbl_col = SLATE

            ax.text(
                hi + 0.28,
                y,
                lbl,
                fontsize=12.8,
                fontfamily=FONT_SANS,
                color=lbl_col,
                va="center",
                ha="left",
            )

    ax.scatter([5.3], [3.68], s=84, color=COBALT, clip_on=False)
    ax.text(5.7, 3.68, "Jahr t (oben)", fontsize=13.0, fontfamily=FONT_SANS, color=COBALT, va="center", clip_on=False)
    ax.scatter([8.9], [3.68], s=84, color=VERMILION, clip_on=False)
    ax.text(9.3, 3.68, "Folgejahr t−1 (unten)", fontsize=13.0, fontfamily=FONT_SANS, color=VERMILION, va="center", clip_on=False)

    ax.set_yticks(y_coords)
    ax.set_yticklabels([r[1] for r in rows_order], fontsize=14.5, fontfamily=FONT_SANS, color=INK)
    ax.set_xlim(-6.2, 13.0)
    ax.set_ylim(-0.55, 3.52)
    ax.set_xticks([-5.0, -2.5, 0.0, 2.5, 5.0, 7.5, 10.0])
    ax.set_xticklabels(["−5,0", "−2,5", "0,0", "2,5", "5,0", "7,5", "10,0"])
    ax.set_xlabel("Prozentpunkte je Einheit Veränderung ln(CP045) (inkl. BIP & HDD)", fontsize=14.0, labelpad=11)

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
    print("Editorial charts & QR codes regenerated cleanly (DM Sans + projector palette).")
