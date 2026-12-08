// =============================================================================
// app.js — Europäische Wärmeresilienz (Deutsche interaktive Forschungsplattform)
// =============================================================================

(function () {
  "use strict";

  const DATA = window.EURO_HEAT_DATA;
  const STATS = window.EcoStats;

  if (!DATA || !STATS) {
    document.body.innerHTML = "<p style='padding:24px;color:#C84B31;'>Fehler beim Laden von data.js oder stats.js.</p>";
    return;
  }

  const VAR_MAP = {};
  DATA.meta.variables.forEach(v => { VAR_MAP[v.key] = v; });

  const COUNTRY_MAP = {};
  DATA.meta.countries.forEach(c => { COUNTRY_MAP[c.geo] = c; });

  const PALETTE = [
    "#C84B31", "#2A6F68", "#D48C28", "#4A5D6E", "#7B5EA7",
    "#8C564B", "#2E86AB", "#6A994E", "#BC4749", "#3D5A80"
  ];

  const state = {
    activeTab: "tab-map",
    mapMode: "annual",
    mapVar: "inf_cp045",
    mapScope: "eu27",
    mapColor: "YlOrRd",
    mapYear: 2022,
    mapPlaying: false,
    playTimer: null,
    selectedGeo: "AT",

    evPtWeight: "unw",
    evRobView: "estimators",
    evEpovReg: "eu27",
    evFdWeight: "Unweighted",

    regDataMode: "shock",
    regYear: 2022,
    regType: "ols",
    regWeighted: true,
    regY: "cp045_peak_pct",
    regX: ["sh_gas_2020"],
    regScope: "eu27",
    regExcluded: new Set(),

    compareGeos: new Set(["AT", "DE", "NL", "SE", "EU27_2020"]),
    compareFuel: "CP0452",
    compareWb: true,

    corrMethod: "pearson",
    corrScope: "eu27",
    corrMode: "shock",

    dataMode: "shock",
    dataQuery: "",
    sortCol: "geo",
    sortAsc: true
  };

  function fmt(val, dec = 2) {
    if (val === null || val === undefined || !Number.isFinite(val)) return "—";
    return Number(val).toLocaleString("de-DE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function fmtP(p) {
    if (!Number.isFinite(p)) return "—";
    if (p < 0.0001) return "< 0,0001";
    return Number(p).toLocaleString("de-DE", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  function varsForMode(mode) {
    return DATA.meta.variables.filter(v => v.mode === mode);
  }

  function populateGroupedSelect(selectEl, vars, currentVal) {
    selectEl.innerHTML = "";
    const groups = {};
    vars.forEach(v => {
      if (!groups[v.group]) groups[v.group] = [];
      groups[v.group].push(v);
    });
    Object.keys(groups).forEach(gName => {
      const og = document.createElement("optgroup");
      og.label = gName;
      groups[gName].forEach(v => {
        const opt = document.createElement("option");
        opt.value = v.key;
        opt.textContent = v.label;
        og.appendChild(opt);
      });
      selectEl.appendChild(og);
    });
    if (vars.some(v => v.key === currentVal)) selectEl.value = currentVal;
    else if (vars.length > 0) selectEl.value = vars[0].key;
  }

  function setSegmentedActive(container, attr, val) {
    container.querySelectorAll("button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset[attr] === val);
    });
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll(".tab-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach(p => {
      p.classList.toggle("active", p.id === tabId);
    });

    setTimeout(() => {
      if (tabId === "tab-map") renderMapTab();
      if (tabId === "tab-evidence") renderEvidenceTab();
      if (tabId === "tab-reg") renderRegressionTab();
      if (tabId === "tab-compare") renderCompareTab();
      if (tabId === "tab-data") renderDataTable();
    }, 20);
  }

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ---------------------------------------------------------------------------
  // TAB 1: EUROPAKARTE
  // ---------------------------------------------------------------------------
  const mapModeSeg = document.getElementById("mapModeSeg");
  const mapVarSelect = document.getElementById("mapVarSelect");
  const mapScopeSeg = document.getElementById("mapScopeSeg");
  const mapColorSelect = document.getElementById("mapColorSelect");
  const mapSliderBar = document.getElementById("mapSliderBar");
  const mapYearSlider = document.getElementById("mapYearSlider");
  const mapYearLabel = document.getElementById("mapYearLabel");
  const playYearBtn = document.getElementById("playYearBtn");
  const inspectorGeoSelect = document.getElementById("inspectorGeoSelect");

  function initMapTabControls() {
    document.getElementById("dataTimestamp").textContent =
      `Datenstand ${DATA.meta.generated_at} · Eurostat + World Bank`;

    populateGroupedSelect(mapVarSelect, varsForMode("annual"), state.mapVar);

    DATA.meta.countries.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.geo;
      opt.textContent = `${c.name} (${c.geo})`;
      inspectorGeoSelect.appendChild(opt);
    });
    inspectorGeoSelect.value = state.selectedGeo;

    mapModeSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      stopMapAnimation();
      state.mapMode = btn.dataset.mode;
      setSegmentedActive(mapModeSeg, "mode", state.mapMode);
      const vars = varsForMode(state.mapMode);
      state.mapVar = state.mapMode === "annual" ? "inf_cp045" : "cp045_peak_pct";
      populateGroupedSelect(mapVarSelect, vars, state.mapVar);
      mapSliderBar.style.display = state.mapMode === "annual" ? "flex" : "none";
      renderMapTab();
    });

    mapVarSelect.addEventListener("change", () => {
      state.mapVar = mapVarSelect.value;
      renderMapTab();
    });

    mapScopeSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.mapScope = btn.dataset.scope;
      setSegmentedActive(mapScopeSeg, "scope", state.mapScope);
      renderMapTab();
    });

    mapColorSelect.addEventListener("change", () => {
      state.mapColor = mapColorSelect.value;
      renderMapTab();
    });

    mapYearSlider.addEventListener("input", () => {
      state.mapYear = Number(mapYearSlider.value);
      mapYearLabel.textContent = state.mapYear;
      renderMapTab();
    });

    playYearBtn.addEventListener("click", () => {
      if (state.mapPlaying) stopMapAnimation();
      else startMapAnimation();
    });

    inspectorGeoSelect.addEventListener("change", () => {
      state.selectedGeo = inspectorGeoSelect.value;
      renderCountryInspector();
    });

    document.getElementById("sendMapVarToRegBtn").addEventListener("click", () => {
      if (state.mapMode === "shock") {
        state.regDataMode = "shock";
        state.regY = state.mapVar;
        if (state.regX[0] === state.regY) state.regX = ["ren_hc_2020"];
      } else {
        state.regDataMode = "annual_year";
        state.regYear = state.mapYear;
        state.regY = state.mapVar;
        if (state.regX[0] === state.regY) state.regX = ["ren_hc"];
      }
      syncRegControlsFromState();
      switchTab("tab-reg");
    });
  }

  function startMapAnimation() {
    state.mapPlaying = true;
    playYearBtn.textContent = "Pause";
    state.playTimer = setInterval(() => {
      let next = state.mapYear + 1;
      if (next > 2025) next = 2015;
      state.mapYear = next;
      mapYearSlider.value = next;
      mapYearLabel.textContent = next;
      renderMapTab();
    }, 950);
  }

  function stopMapAnimation() {
    state.mapPlaying = false;
    playYearBtn.textContent = "Abspielen";
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
  }

  function getActiveMapRows() {
    let rows = state.mapMode === "annual"
      ? DATA.annual.filter(r => r.year === state.mapYear)
      : DATA.shock;
    if (state.mapScope === "eu27") rows = rows.filter(r => r.is_eu27);
    return rows;
  }

  function renderMapTab() {
    const vMeta = VAR_MAP[state.mapVar] || {};
    document.getElementById("mapSourceBadge").textContent = `Quelle: ${vMeta.source || "Eurostat"}`;
    const rows = getActiveMapRows();
    const validRows = rows.filter(r => Number.isFinite(r[state.mapVar]));

    const titlePeriod = state.mapMode === "annual" ? `(${state.mapYear})` : "(Schock 2021–2023)";
    document.getElementById("mapChartTitle").textContent = `${vMeta.label || state.mapVar} ${titlePeriod}`;
    document.getElementById("mapChartSub").textContent =
      `${validRows.length} Länder angezeigt (${state.mapScope === "eu27" ? "EU-27" : "Gesamteuropa"}). Klicken Sie auf ein Land für den Detail-Inspektor.`;

    const reversescale = state.mapColor === "YlGnBu" || state.mapColor === "RdBu";
    const trace = {
      type: "choropleth",
      locationmode: "ISO-3",
      locations: validRows.map(r => r.iso3),
      z: validRows.map(r => r[state.mapVar]),
      text: validRows.map(r => r.name),
      customdata: validRows.map(r => r.geo),
      hovertemplate: "<b>%{text} (%{customdata})</b><br>" +
        `${vMeta.shortLabel || state.mapVar}: <b>%{z:.2f} ${vMeta.unit || ""}</b><extra></extra>`,
      colorscale: state.mapColor,
      reversescale,
      marker: { line: { color: "#FFFFFF", width: 0.9 } },
      colorbar: { title: { text: vMeta.unit || "", side: "right" }, thickness: 14, len: 0.78 }
    };

    Plotly.react("europeMapPlot", [trace], {
      margin: { t: 10, b: 10, l: 10, r: 10 },
      geo: {
        scope: "europe",
        resolution: 50,
        showframe: false,
        showcoastlines: true,
        coastlinecolor: "#CFC7BB",
        showland: true,
        landcolor: "#F0ECE4",
        showcountries: true,
        countrycolor: "#D8D0C4",
        projection: { type: "natural earth" },
        lonaxis: { range: [-13, 36] },
        lataxis: { range: [34, 71] }
      },
      paper_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const mapDiv = document.getElementById("europeMapPlot");
    if (!mapDiv._hasClickBound) {
      mapDiv._hasClickBound = true;
      mapDiv.on("plotly_click", ev => {
        if (ev && ev.points && ev.points[0] && ev.points[0].customdata) {
          state.selectedGeo = ev.points[0].customdata;
          inspectorGeoSelect.value = state.selectedGeo;
          renderCountryInspector();
        }
      });
    }

    const vals = validRows.map(r => r[state.mapVar]);
    const popKey = state.mapMode === "annual" ? "pop" : "pop20";
    const wMean = STATS.weightedMean(vals, validRows.map(r => r[popKey]));
    const atRow = rows.find(r => r.geo === "AT");
    const sorted = [...validRows].sort((a, b) => b[state.mapVar] - a[state.mapVar]);
    const top1 = sorted[0];
    const bot1 = sorted[sorted.length - 1];

    document.getElementById("mapKpiGrid").innerHTML = vals.length > 0 ? `
      <div class="kpi-box">
        <div class="kpi-label">Ungew. Ø / Bev.-gew. Ø</div>
        <div class="kpi-value">${fmt(STATS.mean(vals))} <span class="muted">${vMeta.unit || ""}</span></div>
        <div class="kpi-sub">Bev.-gewichtet: ${fmt(wMean)} (N=${vals.length})</div>
      </div>
      <div class="kpi-box highlight-at">
        <div class="kpi-label">Österreich (AT)</div>
        <div class="kpi-value">${atRow ? fmt(atRow[state.mapVar]) : "—"} <span class="muted">${vMeta.unit || ""}</span></div>
        <div class="kpi-sub">Rang ${sorted.findIndex(r => r.geo === "AT") + 1 || "—"} von ${sorted.length}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Höchstwert</div>
        <div class="kpi-value">${top1 ? fmt(top1[state.mapVar]) : "—"}</div>
        <div class="kpi-sub">${top1 ? `${top1.name} (${top1.geo})` : ""}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Tiefstwert</div>
        <div class="kpi-value">${bot1 ? fmt(bot1[state.mapVar]) : "—"}</div>
        <div class="kpi-sub">${bot1 ? `${bot1.name} (${bot1.geo})` : ""}</div>
      </div>
    ` : `<div class="alert-warn">Keine Beobachtungen für ${vMeta.label} im Jahr ${state.mapYear} verfügbar.</div>`;

    const extremeRows = sorted.length > 12 ? [...sorted.slice(0, 6), ...sorted.slice(-6)] : sorted;
    const revExt = [...extremeRows].reverse();

    Plotly.react("mapRankPlot", [{
      type: "bar",
      orientation: "h",
      x: revExt.map(r => r[state.mapVar]),
      y: revExt.map(r => `${r.name} (${r.geo})`),
      marker: { color: revExt.map(r => r.geo === "AT" ? "#C84B31" : "#2A6F68") },
      hovertemplate: "%{y}: <b>%{x:.2f}</b><extra></extra>"
    }], {
      title: { text: "Länder-Ranking (Höchste & Niedrigste)", font: { size: 13 } },
      margin: { t: 32, b: 30, l: 145, r: 20 },
      xaxis: { title: vMeta.unit || "" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    renderCountryInspector();
  }

  function renderCountryInspector() {
    const geo = state.selectedGeo;
    const cInfo = COUNTRY_MAP[geo] || { name: geo, geo };
    document.getElementById("inspectorTitle").textContent = `Länder-Inspektor: ${cInfo.name} (${geo})`;

    const shockRow = DATA.shock.find(r => r.geo === geo) || {};
    const ann2023 = DATA.annual.find(r => r.geo === geo && r.year === 2023) || {};
    const ann2020 = DATA.annual.find(r => r.geo === geo && r.year === 2020) || {};

    document.getElementById("inspectorKpis").innerHTML = `
      <div class="kpi-box ${geo === "AT" ? "highlight-at" : ""}">
        <div class="kpi-label">Max. Energieschock</div>
        <div class="kpi-value">${fmt(shockRow.cp045_peak_pct, 1)} %</div>
        <div class="kpi-sub">2021–23 vs. 2020</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Erneuerbare Wärme</div>
        <div class="kpi-value">${fmt(shockRow.ren_hc_2020, 1)} %</div>
        <div class="kpi-sub">2023: ${fmt(ann2023.ren_hc, 1)} %</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Gas-Raumwärme (2020)</div>
        <div class="kpi-value">${fmt(shockRow.sh_gas_2020, 1)} %</div>
        <div class="kpi-sub">Importabh.: ${fmt(shockRow.dep_gas_2020, 1)} %</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Wärmeentbehrung Δ</div>
        <div class="kpi-value">${Number.isFinite(shockRow.epov_change_21_23) ? (shockRow.epov_change_21_23 >= 0 ? "+" : "") + fmt(shockRow.epov_change_21_23, 1) + " pp" : "—"}</div>
        <div class="kpi-sub">2021→23 (${fmt(shockRow.epov_2021, 1)}%→${fmt(shockRow.epov_2023, 1)}%)</div>
      </div>
    `;

    const mixFuels = [
      { key: "sh_gas", label: "Erdgas", color: "#C84B31" },
      { key: "sh_solidbio", label: "Pellets/Biomasse", color: "#D48C28" },
      { key: "sh_hp_sol", label: "Wärmepumpe/Solar", color: "#2A6F68" },
      { key: "sh_oil", label: "Heizöl", color: "#5F6B73" },
      { key: "sh_dh", label: "Fernwärme", color: "#7B5EA7" },
      { key: "sh_elc", label: "Strom", color: "#3D5A80" }
    ];
    Plotly.react("inspectorMixPlot", mixFuels.map(f => ({
      type: "bar", name: f.label,
      x: ["2020", "2023"],
      y: [ann2020[f.key], ann2023[f.key]],
      marker: { color: f.color }
    })), {
      barmode: "stack",
      margin: { t: 10, b: 30, l: 40, r: 10 },
      yaxis: { title: "%", range: [0, 105] },
      legend: { orientation: "h", y: -0.25, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const startIdx = DATA.monthly.dates.findIndex(d => d >= "2019-01");
    const dates = DATA.monthly.dates.slice(startIdx);
    const cSeries = DATA.monthly.hicp[geo] || {};
    const euSeries = DATA.monthly.hicp["EU27_2020"] || {};

    const sparkTraces = [];
    if (cSeries.CP045) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: `${geo} Haushaltsenergie`,
        x: dates, y: cSeries.CP045.slice(startIdx),
        line: { color: geo === "AT" ? "#C84B31" : "#1C252C", width: 2.5 }
      });
    }
    if (cSeries.CP0452) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: `${geo} Erdgas`,
        x: dates, y: cSeries.CP0452.slice(startIdx),
        line: { color: "#D48C28", width: 1.8, dash: "dot" }
      });
    }
    if (euSeries.CP045) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: "EU-27 Ø Energie",
        x: dates, y: euSeries.CP045.slice(startIdx),
        line: { color: "#2A6F68", width: 1.8, dash: "dash" }
      });
    }

    Plotly.react("inspectorShockPlot", sparkTraces, {
      margin: { t: 10, b: 30, l: 42, r: 10 },
      yaxis: { title: "2019 = 100" },
      legend: { orientation: "h", y: -0.25, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 2: EVIDENZ & KANÄLE (Integrierte Deep-Dive-Ergebnisse)
  // ---------------------------------------------------------------------------
  function initEvidenceTabControls() {
    const evPtWeightSeg = document.getElementById("evPtWeightSeg");
    const evRobViewSeg = document.getElementById("evRobViewSeg");
    const evEpovRegionSeg = document.getElementById("evEpovRegionSeg");
    const evFdWeightSeg = document.getElementById("evFdWeightSeg");

    evPtWeightSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.evPtWeight = btn.dataset.wt;
      setSegmentedActive(evPtWeightSeg, "wt", state.evPtWeight);
      renderEvidencePassthrough();
    });

    evRobViewSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.evRobView = btn.dataset.view;
      setSegmentedActive(evRobViewSeg, "view", state.evRobView);
      renderEvidenceRobTable();
    });

    evEpovRegionSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.evEpovReg = btn.dataset.reg;
      setSegmentedActive(evEpovRegionSeg, "reg", state.evEpovReg);
      renderEvidenceEpovTraj();
    });

    evFdWeightSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.evFdWeight = btn.dataset.wt;
      setSegmentedActive(evFdWeightSeg, "wt", state.evFdWeight);
      renderEvidenceFdCoefs();
    });
  }

  function renderEvidenceTab() {
    renderEvidencePassthrough();
    renderEvidenceTwfeTable();
    renderEvidenceGasBubble();
    renderEvidenceRobTable();
    renderEvidenceEpovTraj();
    renderEvidenceFdCoefs();
  }

  function renderEvidencePassthrough() {
    const fuelLabelsDe = {
      CP0452: "Erdgas (CP0452)",
      CP0454: "Pellets & Holz (CP0454)",
      CP0451: "Strom (CP0451)",
      CP0453: "Heizöl (CP0453)",
      CP0455: "Fernwärme (CP0455)"
    };
    const rows = DATA.research.table2_passthrough
      .filter(r => fuelLabelsDe[r.coicop])
      .sort((a, b) => a.ttf_elast - b.ttf_elast);

    const isWls = state.evPtWeight === "wls";
    const ttfVals = rows.map(r => isWls ? r.ttf_wls_est : r.ttf_elast);
    const ttfErrs = rows.map(r => 1.96 * r.ttf_se_cl);

    const traces = [
      {
        type: "scatter", mode: "markers",
        name: "Europ. Erdgas (TTF, 6M-Ø)",
        x: ttfVals,
        y: rows.map(r => fuelLabelsDe[r.coicop]),
        error_x: isWls ? undefined : { type: "data", array: ttfErrs, visible: true, color: "#C84B31", thickness: 2 },
        marker: { color: "#C84B31", size: 10 },
        hovertemplate: "%{y}<br>TTF-Elastizität: <b>%{x:.4f}</b><extra></extra>"
      }
    ];
    if (!isWls) {
      traces.push({
        type: "scatter", mode: "markers",
        name: "Brent-Rohöl (3M-Ø)",
        x: rows.map(r => r.brent_elast),
        y: rows.map(r => fuelLabelsDe[r.coicop]),
        error_x: { type: "data", array: rows.map(r => 1.96 * r.brent_se_cl), visible: true, color: "#2A6F68", thickness: 2 },
        marker: { color: "#2A6F68", size: 9, symbol: "diamond" },
        hovertemplate: "%{y}<br>Brent-Elastizität: <b>%{x:.4f}</b><extra></extra>"
      });
    }

    Plotly.react("evPassthroughPlot", traces, {
      shapes: [{ type: "line", x0: 0, x1: 0, y0: -0.5, y1: 4.5, line: { dash: "dash", color: "#8C8478" } }],
      margin: { t: 10, b: 42, l: 170, r: 20 },
      xaxis: { title: "Log-Preiselastizität (Länder-FE + Trend)" },
      legend: { orientation: "h", y: -0.2 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  function renderEvidenceTwfeTable() {
    const modelLabelsDe = {
      "1. Unweighted TWFE: Gas Share x TTF": "1. Ungewichtet: Gasanteil × TTF",
      "2. Pop-Weighted TWFE: Gas Share x TTF": "2. Bev.-gewichtet: Gasanteil × TTF",
      "3. Pop-Weighted TWFE: Gas + Ren H&C": "3. Bev.-gewichtet: Gas + Erneuerbare Wärme",
      "4. Unweighted TWFE: Disagg (All 27)": "4. Aufgeschlüsselt (alle 27 Länder)",
      "5. Unweighted TWFE: Disagg (Excl MT+PT)": "5. Aufgeschlüsselt (ohne MT + PT)",
      "6. Placebo (2016-2019 Pop-Weighted)": "6. Vorkrisen-Placebo (2016–2019)",
      "7. Merit-Order Test on CP0451 (Elec): Ren Elec x TTF": "7. Merit-Order-Test Strom (CP0451)"
    };
    const tbody = document.querySelector("#evTwfeTable tbody");
    tbody.innerHTML = DATA.research.table3_twfe.map(r => `
      <tr>
        <td>${modelLabelsDe[r.model] || r.model}</td>
        <td><code>${r.term.replace("I(", "").replace(")", "")}</code></td>
        <td class="num">${fmt(r.est, 5)}</td>
        <td class="num">${fmt(r.t, 2)}</td>
        <td class="num">${r.p_cl < 0.05 ? `<span class="sig-badge">${fmtP(r.p_cl)}</span>` : fmtP(r.p_cl)}</td>
      </tr>
    `).join("");
  }

  function renderEvidenceGasBubble() {
    const eu = DATA.shock.filter(r => r.is_eu27 && Number.isFinite(r.sh_gas_2020) && Number.isFinite(r.cp045_peak_pct));
    const xs = eu.map(r => r.sh_gas_2020);
    const ys = eu.map(r => r.cp045_peak_pct);

    const olsFit = STATS.runRegression({ rows: eu, yKey: "cp045_peak_pct", xKeys: ["sh_gas_2020"], modelType: "ols" });
    const wlsFit = STATS.runRegression({ rows: eu, yKey: "cp045_peak_pct", xKeys: ["sh_gas_2020"], modelType: "ols", weightKey: "pop20" });

    const atIdx = eu.findIndex(r => r.geo === "AT");
    const oth = eu.filter(r => r.geo !== "AT");

    const traces = [
      {
        type: "scatter", mode: "lines", name: `Ungewichtet OLS (R²=${fmt(olsFit.r2, 3)})`,
        x: olsFit.curve.x, y: olsFit.curve.y,
        line: { color: "#5F6B73", width: 2, dash: "dash" }
      },
      {
        type: "scatter", mode: "lines", name: `Bev.-gewichtet WLS (R²=${fmt(wlsFit.r2, 3)}, p=0,048)`,
        x: wlsFit.curve.x, y: wlsFit.curve.y,
        line: { color: "#2A6F68", width: 3 }
      },
      {
        type: "scatter", mode: "markers+text", name: "EU-27",
        x: oth.map(r => r.sh_gas_2020), y: oth.map(r => r.cp045_peak_pct),
        text: oth.map(r => r.geo), textposition: "top center", textfont: { size: 9.5, color: "#4A5D6E" },
        marker: {
          size: oth.map(r => Math.max(7, Math.sqrt(r.pop_m20) * 4.2)),
          color: "rgba(42, 111, 104, 0.72)", line: { color: "#FFF", width: 1 }
        },
        hovertemplate: "<b>%{text}</b><br>Gas-Raumwärme: %{x:.1f}%<br>Preisschock: %{y:.1f}%<extra></extra>"
      }
    ];
    if (atIdx >= 0) {
      const at = eu[atIdx];
      traces.push({
        type: "scatter", mode: "markers+text", name: "Österreich (AT)",
        x: [at.sh_gas_2020], y: [at.cp045_peak_pct],
        text: ["AT"], textposition: "top center", textfont: { size: 11, color: "#C84B31" },
        marker: { size: Math.max(10, Math.sqrt(at.pop_m20) * 4.2), color: "#C84B31", line: { color: "#FFF", width: 1.5 } }
      });
    }

    Plotly.react("evGasBubblePlot", traces, {
      margin: { t: 15, b: 45, l: 55, r: 15 },
      xaxis: { title: "2020 Erdgas-Anteil an Raumwärme (%)" },
      yaxis: { title: "Spitzenanstieg CP045 2021–23 (%)" },
      legend: { orientation: "h", y: -0.22, font: { size: 11 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  function renderEvidenceRobTable() {
    const thead = document.querySelector("#evRobTable thead");
    const tbody = document.querySelector("#evRobTable tbody");

    if (state.evRobView === "estimators") {
      thead.innerHTML = `<tr>
        <th>Modell (Y ~ X)</th><th class="num">OLS b (HC3 p)</th><th class="num">Bev.-WLS b (HC3 p)</th>
        <th class="num">Huber b (p)</th><th class="num">Median-QR b (p)</th><th class="num">WLS ohne MT</th>
      </tr>`;
      const labelsDe = {
        "peak_pct~sh_gas": "Max. Schock ~ Gas-Raumwärme",
        "peak_pct~sh_fossil": "Max. Schock ~ Fossil gesamt",
        "peak_pct~REN_HEAT_CL": "Max. Schock ~ Erneuerbare Wärme",
        "avg22_23~sh_gas": "Ø 2022–23 ~ Gas-Raumwärme",
        "col_shock~sh_gas": "Budgetschock ~ Gas-Raumwärme",
        "col_shock~REN_HEAT_CL": "Budgetschock ~ Erneuerbare Wärme"
      };
      tbody.innerHTML = DATA.research.table1_cross_section.map(r => `
        <tr>
          <td>${labelsDe[`${r.outcome}~${r.predictor}`] || `${r.outcome} ~ ${r.predictor}`}</td>
          <td class="num">${fmt(r.ols_b, 3)} (${fmtP(r.ols_hc3_p)})</td>
          <td class="num">${fmt(r.pop_wls_b, 3)} (${r.pop_wls_hc3_p < 0.05 ? `<span class="sig-badge">${fmtP(r.pop_wls_hc3_p)}</span>` : fmtP(r.pop_wls_hc3_p)})</td>
          <td class="num">${fmt(r.huber_b, 3)} (${fmtP(r.huber_p)})</td>
          <td class="num">${fmt(r.median_qr_b, 3)} (${fmtP(r.median_qr_p)})</td>
          <td class="num">${fmt(r.wls_excl_mt_b, 3)} (${fmtP(r.wls_excl_mt_p)})</td>
        </tr>
      `).join("");
    } else {
      thead.innerHTML = `<tr>
        <th>Analyse</th><th>Ausgeschlossen</th><th class="num">Schätzer</th><th class="num">Std.-Fehler</th><th class="num">p-Wert</th>
      </tr>`;
      tbody.innerHTML = DATA.research.table5_jackknife.map(r => `
        <tr class="${r.p > 0.1 ? "row-at" : ""}">
          <td>${r.analysis}</td>
          <td><b>${r.dropped}</b></td>
          <td class="num">${fmt(r.est, 4)}</td>
          <td class="num">${fmt(r.se, 4)}</td>
          <td class="num">${r.p > 0.1 ? `<span class="sig-badge warn">${fmtP(r.p)}</span>` : fmtP(r.p)}</td>
        </tr>
      `).join("");
    }
  }

  function renderEvidenceEpovTraj() {
    const tr = DATA.research.epov_trajectory;
    const traces = [];
    if (state.evEpovReg === "eu27") {
      traces.push(
        { type: "scatter", mode: "lines+markers", name: "Einkommensarm (<60 % Median)", x: tr.map(r => r.year), y: tr.map(r => r.b60), line: { color: "#C84B31", width: 3 } },
        { type: "scatter", mode: "lines+markers", name: "Gesamtbevölkerung", x: tr.map(r => r.year), y: tr.map(r => r.total), line: { color: "#1C252C", width: 2.5 } },
        { type: "scatter", mode: "lines+markers", name: "Über 60 % Median", x: tr.map(r => r.year), y: tr.map(r => r.a60), line: { color: "#2A6F68", width: 2.3 } }
      );
    } else if (state.evEpovReg === "eu14") {
      traces.push(
        { type: "scatter", mode: "lines+markers", name: "EU-14 Einkommensarm (<60 %)", x: tr.map(r => r.year), y: tr.map(r => r.eu14_b60), line: { color: "#C84B31", width: 3 } },
        { type: "scatter", mode: "lines+markers", name: "EU-14 Gesamt", x: tr.map(r => r.year), y: tr.map(r => r.eu14_total), line: { color: "#1C252C", width: 2.5 } }
      );
    } else {
      traces.push(
        { type: "scatter", mode: "lines+markers", name: "EU-13 Einkommensarm (<60 %)", x: tr.map(r => r.year), y: tr.map(r => r.eu13_b60), line: { color: "#C84B31", width: 3 } },
        { type: "scatter", mode: "lines+markers", name: "EU-13 Gesamt", x: tr.map(r => r.year), y: tr.map(r => r.eu13_total), line: { color: "#1C252C", width: 2.5 } }
      );
    }

    Plotly.react("evEpovTrajPlot", traces, {
      shapes: [{ type: "rect", x0: 2021, x1: 2023, y0: 0, y1: 1, yref: "paper", fillcolor: "rgba(200,75,49,0.10)", line: { width: 0 } }],
      margin: { t: 10, b: 35, l: 48, r: 15 },
      xaxis: { dtick: 1 },
      yaxis: { title: "Wärmeentbehrung (%)" },
      legend: { orientation: "h", y: -0.2 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  function renderEvidenceFdCoefs() {
    const labelsDe = {
      d_B60: "Wärmeentbehrung: <60 % Einkommen",
      d_TOTAL: "Wärmeentbehrung: Gesamt",
      d_A60: "Wärmeentbehrung: >60 % Einkommen",
      d_gap: "Verteilungslücke (Arm − Reich)",
      d_arr_B60: "Zahlungsrückstände: <60 % Einkommen",
      d_arr_TOT: "Zahlungsrückstände: Gesamt"
    };
    const sub = DATA.research.table4_epov_fd.filter(
      r => r.weighting === state.evFdWeight && labelsDe[r.outcome] && (r.term === "d_ln_p" || r.term === "d_ln_p1")
    );
    const order = Object.values(labelsDe).reverse();

    const tNow = sub.filter(r => r.term === "d_ln_p");
    const tLag = sub.filter(r => r.term === "d_ln_p1");

    Plotly.react("evFdCoefPlot", [
      {
        type: "scatter", mode: "markers", name: "Gleichzeitig (Jahr t)",
        x: tNow.map(r => r.est), y: tNow.map(r => labelsDe[r.outcome]),
        error_x: { type: "data", array: tNow.map(r => 1.96 * r.se_cl), visible: true, color: "#1C252C", thickness: 2 },
        marker: { color: "#1C252C", size: 9 }
      },
      {
        type: "scatter", mode: "markers", name: "1-Jahres-Lag (t−1)",
        x: tLag.map(r => r.est), y: tLag.map(r => labelsDe[r.outcome]),
        error_x: { type: "data", array: tLag.map(r => 1.96 * r.se_cl), visible: true, color: "#C84B31", thickness: 2 },
        marker: { color: "#C84B31", size: 9, symbol: "diamond" }
      }
    ], {
      shapes: [{ type: "line", x0: 0, x1: 0, y0: -0.5, y1: 5.5, line: { dash: "dash", color: "#8C8478" } }],
      margin: { t: 10, b: 42, l: 215, r: 15 },
      xaxis: { title: "Prozentpunkte je Einheit Δ ln(CP045)" },
      yaxis: { categoryorder: "array", categoryarray: order },
      legend: { orientation: "h", y: -0.22 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 3: REGRESSIONS-LABOR
  // ---------------------------------------------------------------------------
  const regDataMode = document.getElementById("regDataMode");
  const regYearWrap = document.getElementById("regYearWrap");
  const regYearSelect = document.getElementById("regYearSelect");
  const regTypeSelect = document.getElementById("regTypeSelect");
  const regWeightedCheck = document.getElementById("regWeightedCheck");
  const regYSelect = document.getElementById("regYSelect");
  const regXChecklist = document.getElementById("regXChecklist");
  const regScopeSeg = document.getElementById("regScopeSeg");
  const regExcludeChips = document.getElementById("regExcludeChips");

  function initRegTabControls() {
    DATA.meta.years.forEach(yr => {
      const opt = document.createElement("option");
      opt.value = yr;
      opt.textContent = yr;
      regYearSelect.appendChild(opt);
    });
    regYearSelect.value = state.regYear;

    DATA.meta.countries.forEach(c => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "geo-chip";
      btn.dataset.geo = c.geo;
      btn.textContent = c.geo;
      btn.title = c.name;
      btn.addEventListener("click", () => {
        if (state.regExcluded.has(c.geo)) state.regExcluded.delete(c.geo);
        else state.regExcluded.add(c.geo);
        btn.classList.toggle("excluded", state.regExcluded.has(c.geo));
        renderRegressionTab();
      });
      regExcludeChips.appendChild(btn);
    });

    document.getElementById("clearExcludedBtn").addEventListener("click", () => {
      state.regExcluded.clear();
      regExcludeChips.querySelectorAll(".geo-chip").forEach(b => b.classList.remove("excluded"));
      renderRegressionTab();
    });

    document.getElementById("toggleMtBtn").addEventListener("click", () => {
      if (state.regExcluded.has("MT")) state.regExcluded.delete("MT");
      else state.regExcluded.add("MT");
      const mtChip = regExcludeChips.querySelector('[data-geo="MT"]');
      if (mtChip) mtChip.classList.toggle("excluded", state.regExcluded.has("MT"));
      renderRegressionTab();
    });

    regDataMode.addEventListener("change", () => {
      state.regDataMode = regDataMode.value;
      const modeVars = state.regDataMode === "shock" ? "shock" : "annual";
      if (!varsForMode(modeVars).some(v => v.key === state.regY)) {
        state.regY = modeVars === "shock" ? "cp045_peak_pct" : "epov_b60";
        state.regX = modeVars === "shock" ? ["sh_gas_2020"] : ["ren_hc"];
      }
      if (state.regDataMode !== "panel" && state.regType === "panel_fe") state.regType = "ols";
      syncRegControlsFromState();
      renderRegressionTab();
    });

    regYearSelect.addEventListener("change", () => {
      state.regYear = Number(regYearSelect.value);
      renderRegressionTab();
    });

    regTypeSelect.addEventListener("change", () => {
      state.regType = regTypeSelect.value;
      if (state.regType === "panel_fe" && state.regDataMode !== "panel") {
        state.regDataMode = "panel";
        const annVars = varsForMode("annual");
        if (!annVars.some(v => v.key === state.regY)) {
          state.regY = "epov_b60";
          state.regX = ["ren_hc", "inf_cp045"];
        }
        syncRegControlsFromState();
      }
      renderRegressionTab();
    });

    regWeightedCheck.addEventListener("change", () => {
      state.regWeighted = regWeightedCheck.checked;
      renderRegressionTab();
    });

    regYSelect.addEventListener("change", () => {
      state.regY = regYSelect.value;
      renderRegressionTab();
    });

    regScopeSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.regScope = btn.dataset.scope;
      setSegmentedActive(regScopeSeg, "scope", state.regScope);
      renderRegressionTab();
    });

    document.getElementById("copyRCodeBtn").addEventListener("click", () => {
      navigator.clipboard.writeText(document.getElementById("regRCode").textContent).then(() => {
        const b = document.getElementById("copyRCodeBtn");
        b.textContent = "Kopiert!";
        setTimeout(() => { b.textContent = "R-Code kopieren"; }, 1400);
      });
    });

    document.getElementById("regPresets").addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const p = btn.dataset.preset;
      state.regExcluded.clear();
      if (p === "gas_shock_wls") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regWeighted = true; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020"];
      } else if (p === "ren_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regWeighted = false; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["ren_hc_2020"];
      } else if (p === "epov_b60_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regWeighted = true; state.regScope = "eu27";
        state.regY = "epov_b60_change_21_23"; state.regX = ["cp045_peak_pct", "epov_b60_2020"];
      } else if (p === "multi_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regWeighted = true; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020", "ren_hc_2020", "dep_gas_2020"];
      } else if (p === "robust_huber") {
        state.regDataMode = "shock"; state.regType = "robust"; state.regWeighted = false; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020", "ren_hc_2020"];
      } else if (p === "panel_fe") {
        state.regDataMode = "panel"; state.regType = "panel_fe"; state.regWeighted = true; state.regScope = "eu27";
        state.regY = "epov_b60"; state.regX = ["ren_hc", "inf_cp045"];
      }
      syncRegControlsFromState();
      renderRegressionTab();
    });

    syncRegControlsFromState();
  }

  function syncRegControlsFromState() {
    regDataMode.value = state.regDataMode;
    regYearWrap.style.display = state.regDataMode === "annual_year" ? "flex" : "none";
    regYearSelect.value = state.regYear;
    regTypeSelect.value = state.regType;
    regWeightedCheck.checked = state.regWeighted;
    setSegmentedActive(regScopeSeg, "scope", state.regScope);

    regExcludeChips.querySelectorAll(".geo-chip").forEach(b => {
      b.classList.toggle("excluded", state.regExcluded.has(b.dataset.geo));
    });

    const vars = varsForMode(state.regDataMode === "shock" ? "shock" : "annual");
    populateGroupedSelect(regYSelect, vars, state.regY);
    state.regY = regYSelect.value;

    regXChecklist.innerHTML = "";
    vars.forEach(v => {
      const lbl = document.createElement("label");
      lbl.className = "check-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = v.key;
      cb.checked = state.regX.includes(v.key);
      cb.addEventListener("change", () => {
        state.regX = Array.from(regXChecklist.querySelectorAll("input:checked")).map(i => i.value);
        renderRegressionTab();
      });
      const span = document.createElement("span");
      span.textContent = v.shortLabel;
      lbl.appendChild(cb);
      lbl.appendChild(span);
      regXChecklist.appendChild(lbl);
    });
  }

  function getRegRows() {
    let rows;
    if (state.regDataMode === "shock") rows = DATA.shock;
    else if (state.regDataMode === "annual_year") rows = DATA.annual.filter(r => r.year === state.regYear);
    else rows = DATA.annual;

    if (state.regScope === "eu27") rows = rows.filter(r => r.is_eu27);
    if (state.regExcluded.size > 0) rows = rows.filter(r => !state.regExcluded.has(r.geo));
    return rows;
  }

  function renderRegressionTab() {
    const rows = getRegRows();
    const wKey = state.regWeighted ? (state.regDataMode === "shock" ? "pop20" : "pop") : null;
    const res = STATS.runRegression({
      rows, yKey: state.regY, xKeys: state.regX, modelType: state.regType, weightKey: wKey
    });

    document.getElementById("regRCode").textContent = STATS.generateRCode({
      dataMode: state.regDataMode,
      selectedYear: state.regYear,
      scope: state.regScope,
      excluded: Array.from(state.regExcluded),
      yKey: state.regY,
      xKeys: state.regX,
      modelType: state.regType,
      weighted: state.regWeighted
    });

    const alertBox = document.getElementById("regAlertBox");
    if (res.error) {
      alertBox.innerHTML = `<div class="alert-warn">${res.error}</div>`;
      Plotly.purge("regMainPlot");
      Plotly.purge("regResidPlot");
      Plotly.purge("regHistPlot");
      document.getElementById("regFitKpis").innerHTML = "";
      document.querySelector("#regCoefTable tbody").innerHTML = "";
      return;
    }

    const notices = [];
    if (res.weighted) notices.push("Bevölkerungsgewichtet (WLS): Länder gehen proportional zur Einwohnerzahl ein.");
    if (res.droppedLog > 0) notices.push(`${res.droppedLog} Beobachtung(en) mit Werten ≤ 0 für Log-Transformation ausgeschlossen.`);
    if (state.regType === "panel_fe") notices.push(`Länder-Fixed-Effects über ${res.groupCount} Länder (R² misst Within-Variation).`);
    if (state.regType === "robust") notices.push("Huber-IRLS-Regression gewichtet Ausreißer mit großen Residuen automatisch herunter.");
    alertBox.innerHTML = notices.length ? `<div class="alert-info">${notices.join(" ")}</div>` : "";

    const yMeta = VAR_MAP[state.regY] || { shortLabel: state.regY, label: state.regY };
    const xMeta0 = VAR_MAP[state.regX[0]] || { shortLabel: state.regX[0], label: state.regX[0] };

    document.getElementById("regFitKpis").innerHTML = `
      <div class="kpi-box"><div class="kpi-label">R² / Korr. R²</div><div class="kpi-value">${fmt(res.r2, 3)}</div><div class="kpi-sub">Korr. R²: ${fmt(res.adjR2, 3)}</div></div>
      <div class="kpi-box"><div class="kpi-label">F-Statistik</div><div class="kpi-value">${fmt(res.fStat, 2)}</div><div class="kpi-sub">p = ${fmtP(res.fP)}</div></div>
      <div class="kpi-box"><div class="kpi-label">Beobachtungen (N)</div><div class="kpi-value">${res.n}</div><div class="kpi-sub">Freiheitsgrade df = ${res.df}</div></div>
      <div class="kpi-box"><div class="kpi-label">RMSE</div><div class="kpi-value">${fmt(res.rmse, 3)}</div><div class="kpi-sub">AIC: ${fmt(res.aic, 1)} · BIC: ${fmt(res.bic, 1)}</div></div>
    `;

    document.querySelector("#regCoefTable tbody").innerHTML = res.coefficients.map(c => `
      <tr>
        <td><code>${c.name}</code></td>
        <td class="num">${fmt(c.estimate, 4)}</td>
        <td class="num">${fmt(c.se, 4)}</td>
        <td class="num">${fmt(c.t, 3)}</td>
        <td class="num">${fmtP(c.p)}</td>
        <td class="num">${c.stars ? `<span class="sig-badge">${c.stars}</span>` : ""}</td>
        <td class="num">${c.vif === null ? "—" : (Number.isFinite(c.vif) ? fmt(c.vif, 2) : "∞")}</td>
      </tr>
    `).join("");

    const obs = res.obsUsed;
    const isSimpleCurve = Boolean(res.curve);
    const xVals = isSimpleCurve ? obs.map(r => r[state.regX[0]]) : res.fittedPlot;
    const yVals = res.actualYPlot;

    const atIdx = [], othIdx = [];
    obs.forEach((r, i) => (r.geo === "AT" ? atIdx : othIdx).push(i));

    const traces = [];
    if (isSimpleCurve) {
      traces.push({
        type: "scatter", mode: "lines", name: "95 %-KI oben",
        x: res.curve.x, y: res.curve.high, line: { width: 0 }, showlegend: false, hoverinfo: "skip"
      });
      traces.push({
        type: "scatter", mode: "lines", name: "95 %-Konfidenzband",
        x: res.curve.x, y: res.curve.low,
        fill: "tonexty", fillcolor: "rgba(42, 111, 104, 0.16)",
        line: { width: 0 }, hoverinfo: "skip"
      });
      traces.push({
        type: "scatter", mode: "lines", name: res.weighted ? "WLS-Schätzlinie" : "Modell-Anpassung",
        x: res.curve.x, y: res.curve.y,
        line: { color: "#2A6F68", width: 2.8 }
      });
    } else {
      const minV = Math.min(...xVals, ...yVals);
      const maxV = Math.max(...xVals, ...yVals);
      traces.push({
        type: "scatter", mode: "lines", name: "45°-Linie (perfekte Anpassung)",
        x: [minV, maxV], y: [minV, maxV],
        line: { color: "#8C8478", dash: "dash", width: 1.6 }
      });
    }

    const labelText = i => obs[i].year ? `${obs[i].geo}-${String(obs[i].year).slice(2)}` : obs[i].geo;
    const showTextMode = obs.length <= 45 ? "markers+text" : "markers";
    const sizeFn = i => res.weighted && obs[i].pop_m20
      ? Math.max(7, Math.sqrt(obs[i].pop_m20) * 3.8)
      : (res.weighted && obs[i].pop_m ? Math.max(6, Math.sqrt(obs[i].pop_m) * 3.2) : 8.5);

    traces.push({
      type: "scatter", mode: showTextMode, name: "Länder",
      x: othIdx.map(i => xVals[i]), y: othIdx.map(i => yVals[i]),
      text: othIdx.map(labelText), textposition: "top center", textfont: { size: 10, color: "#1C252C" },
      marker: { color: "#2A6F68", size: othIdx.map(sizeFn), opacity: 0.82 },
      hovertemplate: "<b>%{text}</b><br>X: %{x:.2f}<br>Y: %{y:.2f}<extra></extra>"
    });

    if (atIdx.length > 0) {
      traces.push({
        type: "scatter", mode: showTextMode, name: "Österreich (AT)",
        x: atIdx.map(i => xVals[i]), y: atIdx.map(i => yVals[i]),
        text: atIdx.map(labelText), textposition: "top center", textfont: { size: 11, color: "#C84B31" },
        marker: { color: "#C84B31", size: atIdx.map(i => sizeFn(i) + 2), line: { color: "#FFF", width: 1.2 } }
      });
    }

    document.getElementById("regChartTitle").textContent = isSimpleCurve
      ? `${yMeta.shortLabel} vs. ${xMeta0.shortLabel} (${state.regType.toUpperCase()}${res.weighted ? ", Bev.-WLS" : ""})`
      : `Beobachtet vs. Vorhergesagt: ${yMeta.shortLabel} (${state.regX.length} Prädiktoren)`;

    Plotly.react("regMainPlot", traces, {
      margin: { t: 20, b: 50, l: 60, r: 20 },
      xaxis: { title: isSimpleCurve ? xMeta0.label : `Vorhergesagt: ${yMeta.shortLabel}` },
      yaxis: { title: yMeta.label },
      legend: { orientation: "h", y: -0.18 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    Plotly.react("regResidPlot", [{
      type: "scatter", mode: "markers",
      x: res.fitted, y: res.residuals, text: obs.map(labelText),
      marker: { color: obs.map(r => r.geo === "AT" ? "#C84B31" : "#2A6F68"), size: 7.5, opacity: 0.85 },
      hovertemplate: "<b>%{text}</b><br>Geschätzt: %{x:.2f}<br>Residuum: %{y:.2f}<extra></extra>"
    }], {
      shapes: [{ type: "line", x0: Math.min(...res.fitted), x1: Math.max(...res.fitted), y0: 0, y1: 0, line: { dash: "dash", color: "#888" } }],
      margin: { t: 10, b: 40, l: 50, r: 15 },
      xaxis: { title: "Angepasste Werte" },
      yaxis: { title: "Residuen" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    Plotly.react("regHistPlot", [{
      type: "histogram", x: res.residuals,
      nbinsx: Math.min(18, Math.max(6, Math.round(Math.sqrt(res.n) * 1.4))),
      marker: { color: "#1C252C", line: { color: "#FAF8F5", width: 1 } }
    }], {
      margin: { t: 10, b: 40, l: 45, r: 15 },
      xaxis: { title: "Residuum" },
      yaxis: { title: "Häufigkeit" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 4: LÄNDERVERGLEICH & KORRELATIONEN
  // ---------------------------------------------------------------------------
  const compareCountryChips = document.getElementById("compareCountryChips");
  const compareFuelSelect = document.getElementById("compareFuelSelect");
  const compareWbOverlay = document.getElementById("compareWbOverlay");

  function initCompareTabControls() {
    [{ geo: "EU27_2020", name: "EU-27 Durchschnitt" }, ...DATA.meta.countries].forEach(c => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "geo-chip" + (state.compareGeos.has(c.geo) ? " selected-multi" : "");
      btn.dataset.geo = c.geo;
      btn.textContent = c.geo === "EU27_2020" ? "EU-27" : c.geo;
      btn.title = c.name;
      btn.addEventListener("click", () => {
        if (state.compareGeos.has(c.geo)) {
          if (state.compareGeos.size > 1) state.compareGeos.delete(c.geo);
        } else {
          state.compareGeos.add(c.geo);
        }
        btn.classList.toggle("selected-multi", state.compareGeos.has(c.geo));
        renderComparePlots();
      });
      compareCountryChips.appendChild(btn);
    });

    compareFuelSelect.addEventListener("change", () => {
      state.compareFuel = compareFuelSelect.value;
      renderComparePlots();
    });

    compareWbOverlay.addEventListener("change", () => {
      state.compareWb = compareWbOverlay.checked;
      renderComparePlots();
    });

    const corrMethodSeg = document.getElementById("corrMethodSeg");
    const corrScopeSeg = document.getElementById("corrScopeSeg");
    const corrModeSelect = document.getElementById("corrModeSelect");

    corrMethodSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.corrMethod = btn.dataset.method;
      setSegmentedActive(corrMethodSeg, "method", state.corrMethod);
      renderCorrHeatmap();
    });

    corrScopeSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.corrScope = btn.dataset.scope;
      setSegmentedActive(corrScopeSeg, "scope", state.corrScope);
      renderCorrHeatmap();
    });

    corrModeSelect.addEventListener("change", () => {
      state.corrMode = corrModeSelect.value;
      renderCorrHeatmap();
    });
  }

  function renderCompareTab() {
    renderComparePlots();
    renderCorrHeatmap();
  }

  function renderComparePlots() {
    const geos = Array.from(state.compareGeos);
    const dates = DATA.monthly.dates;
    const fuelCode = state.compareFuel;

    const traces1 = [];
    geos.forEach((g, idx) => {
      const seriesObj = DATA.monthly.hicp[g];
      if (!seriesObj || !seriesObj[fuelCode]) return;
      const isAt = g === "AT";
      const isEu = g === "EU27_2020";
      traces1.push({
        type: "scatter", mode: "lines",
        name: isEu ? "EU-27 Ø" : `${(COUNTRY_MAP[g] || {}).name || g} (${g})`,
        x: dates, y: seriesObj[fuelCode],
        line: {
          color: isAt ? "#C84B31" : (isEu ? "#1C252C" : PALETTE[(idx + 1) % PALETTE.length]),
          width: isAt ? 3 : (isEu ? 2.4 : 2),
          dash: isEu ? "dash" : "solid"
        }
      });
    });

    if (state.compareWb) {
      traces1.push({
        type: "scatter", mode: "lines",
        name: "Weltbank Europa-Gas ($/mmbtu, rechte Achse)",
        x: dates, y: DATA.monthly.wb.gas_eur, yaxis: "y2",
        line: { color: "rgba(212, 140, 40, 0.75)", width: 2, dash: "dot" },
        fill: "tozeroy", fillcolor: "rgba(212, 140, 40, 0.08)"
      });
    }

    Plotly.react("compareMonthlyPlot", traces1, {
      margin: { t: 20, b: 40, l: 55, r: 60 },
      yaxis: { title: "Preisindex (2019 = 100)" },
      yaxis2: { title: "Weltbank Europa-Gas ($/mmbtu)", overlaying: "y", side: "right", showgrid: false },
      legend: { orientation: "h", y: -0.18 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const mapGeos = geos.filter(g => g !== "EU27_2020");
    const ann23 = mapGeos.map(g => DATA.annual.find(r => r.geo === g && r.year === 2023) || { geo: g });
    const mixFuels = [
      { key: "sh_gas", label: "Erdgas", color: "#C84B31" },
      { key: "sh_solidbio", label: "Pellets/Biomasse", color: "#D48C28" },
      { key: "sh_hp_sol", label: "Wärmepumpe/Solar", color: "#2A6F68" },
      { key: "sh_oil", label: "Heizöl", color: "#5F6B73" },
      { key: "sh_dh", label: "Fernwärme", color: "#7B5EA7" },
      { key: "sh_elc", label: "Strom", color: "#3D5A80" }
    ];
    Plotly.react("compareMixPlot", mixFuels.map(f => ({
      type: "bar", name: f.label,
      x: ann23.map(r => r.geo), y: ann23.map(r => r[f.key]),
      marker: { color: f.color }
    })), {
      barmode: "stack",
      margin: { t: 15, b: 35, l: 45, r: 15 },
      yaxis: { title: "Anteil Raumwärme 2023 (%)", range: [0, 105] },
      legend: { orientation: "h", y: -0.22 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const epovTraces = [];
    mapGeos.forEach((g, idx) => {
      const sub = DATA.annual.filter(r => r.geo === g && Number.isFinite(r.epov_total));
      const col = g === "AT" ? "#C84B31" : PALETTE[(idx + 1) % PALETTE.length];
      epovTraces.push({
        type: "scatter", mode: "lines+markers", name: `${g} Gesamt`,
        x: sub.map(r => r.year), y: sub.map(r => r.epov_total),
        line: { color: col, width: 2.2 }
      });
      epovTraces.push({
        type: "scatter", mode: "lines", name: `${g} <60 % Einkommen`,
        x: sub.map(r => r.year), y: sub.map(r => r.epov_b60),
        line: { color: col, width: 1.8, dash: "dot" }
      });
    });

    Plotly.react("compareEpovPlot", epovTraces, {
      margin: { t: 15, b: 35, l: 45, r: 15 },
      yaxis: { title: "Wärmeentbehrung (%)" },
      legend: { orientation: "h", y: -0.25, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  function renderCorrHeatmap() {
    const isShock = state.corrMode === "shock";
    let rows = isShock ? DATA.shock : DATA.annual.filter(r => r.year === Number(state.corrMode));
    if (state.corrScope === "eu27") rows = rows.filter(r => r.is_eu27);

    const keys = isShock
      ? [
          "cp045_peak_pct", "col_shock", "gas_peak_pct", "solid_peak_pct",
          "dh_peak_pct", "elc_peak_pct", "epov_b60_change_21_23", "arr_change_21_23",
          "sh_gas_2020", "ren_hc_2020", "sh_solidbio_2020", "sh_hp_sol_2020"
        ]
      : [
          "inf_cp045", "inf_gas", "inf_solid", "inf_dh", "inf_elc",
          "epov_total", "epov_b60", "arr_total", "ren_hc", "sh_gas", "sh_solidbio", "dep_gas"
        ];

    const labels = keys.map(k => (VAR_MAP[k] || {}).shortLabel || k);
    const fn = state.corrMethod === "pearson" ? STATS.pearson : STATS.spearman;

    const z = [], text = [];
    for (let i = 0; i < keys.length; i++) {
      const rowZ = [], rowT = [];
      for (let j = 0; j < keys.length; j++) {
        const res = fn(rows.map(r => r[keys[i]]), rows.map(r => r[keys[j]]));
        rowZ.push(Number.isFinite(res.r) ? Number(res.r.toFixed(3)) : 0);
        rowT.push(Number.isFinite(res.r) ? res.r.toFixed(2) : "");
      }
      z.push(rowZ);
      text.push(rowT);
    }

    Plotly.react("corrHeatmapPlot", [{
      type: "heatmap",
      x: labels, y: labels, z, text, texttemplate: "%{text}",
      colorscale: "RdBu", reversescale: true, zmin: -1, zmax: 1,
      hovertemplate: "Y: %{y}<br>X: %{x}<br>Korrelation: <b>%{z:.3f}</b><br><i>Klick → Regressions-Labor</i><extra></extra>"
    }], {
      margin: { t: 20, b: 145, l: 195, r: 20 },
      xaxis: { tickangle: -35 },
      paper_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const hmDiv = document.getElementById("corrHeatmapPlot");
    if (!hmDiv._hasClickBound) {
      hmDiv._hasClickBound = true;
      hmDiv.on("plotly_click", ev => {
        if (!ev || !ev.points || !ev.points[0]) return;
        const pt = ev.points[0];
        const isS = state.corrMode === "shock";
        const activeKeys = isS
          ? [
              "cp045_peak_pct", "col_shock", "gas_peak_pct", "solid_peak_pct",
              "dh_peak_pct", "elc_peak_pct", "epov_b60_change_21_23", "arr_change_21_23",
              "sh_gas_2020", "ren_hc_2020", "sh_solidbio_2020", "sh_hp_sol_2020"
            ]
          : [
              "inf_cp045", "inf_gas", "inf_solid", "inf_dh", "inf_elc",
              "epov_total", "epov_b60", "arr_total", "ren_hc", "sh_gas", "sh_solidbio", "dep_gas"
            ];
        const activeLabels = activeKeys.map(k => (VAR_MAP[k] || {}).shortLabel || k);
        const xIdx = activeLabels.indexOf(pt.x);
        const yIdx = activeLabels.indexOf(pt.y);
        if (xIdx < 0 || yIdx < 0 || xIdx === yIdx) return;

        state.regDataMode = isS ? "shock" : "annual_year";
        if (!isS) state.regYear = Number(state.corrMode);
        state.regType = "ols";
        state.regScope = state.corrScope;
        state.regY = activeKeys[yIdx];
        state.regX = [activeKeys[xIdx]];
        syncRegControlsFromState();
        switchTab("tab-reg");
      });
    }
  }

  // ---------------------------------------------------------------------------
  // TAB 5: DATEN & EXPORT
  // ---------------------------------------------------------------------------
  function initDataTabControls() {
    document.getElementById("dataTableMode").addEventListener("change", e => {
      state.dataMode = e.target.value;
      state.sortCol = "";
      renderDataTable();
    });
    document.getElementById("dataSearchInput").addEventListener("input", e => {
      state.dataQuery = e.target.value.trim().toLowerCase();
      renderDataTable();
    });
    document.getElementById("exportCsvBtn").addEventListener("click", exportCurrentCsv);
  }

  function getActiveTableDataset() {
    if (state.dataMode === "shock") return DATA.shock;
    if (state.dataMode === "annual") return DATA.annual;
    if (state.dataMode === "t1") return DATA.research.table1_cross_section;
    if (state.dataMode === "t2") return DATA.research.table2_passthrough;
    if (state.dataMode === "t3") return DATA.research.table3_twfe;
    if (state.dataMode === "t4") return DATA.research.table4_epov_fd;
    return DATA.research.table5_jackknife;
  }

  function getFilteredTableRows() {
    let rows = getActiveTableDataset();
    if (state.dataQuery) {
      rows = rows.filter(r => Object.values(r).some(v => v !== null && String(v).toLowerCase().includes(state.dataQuery)));
    }
    if (state.sortCol) {
      rows = [...rows].sort((a, b) => {
        const va = a[state.sortCol], vb = b[state.sortCol];
        if (va === vb) return 0;
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        const cmp = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), "de");
        return state.sortAsc ? cmp : -cmp;
      });
    }
    return rows;
  }

  function renderDataTable() {
    const rows = getFilteredTableRows();
    const cols = state.dataMode === "shock"
      ? ["geo", "name", "pop_m20", "cp045_peak_pct", "col_shock", "gas_peak_pct", "solid_peak_pct", "dh_peak_pct", "elc_peak_pct", "epov_b60_change_21_23", "arr_change_21_23", "sh_gas_2020", "ren_hc_2020"]
      : (state.dataMode === "annual"
        ? ["geo", "name", "year", "ren_hc", "sh_gas", "sh_solidbio", "sh_hp_sol", "dep_gas", "inf_cp045", "epov_total", "epov_b60", "arr_total", "gdp_pc", "hdd"]
        : (rows.length > 0 ? Object.keys(rows[0]) : []));

    const thead = document.querySelector("#dataExplorerTable thead");
    thead.innerHTML = "<tr>" + cols.map(c =>
      `<th data-col="${c}" style="cursor:pointer;">${c}${state.sortCol === c ? (state.sortAsc ? " ▲" : " ▼") : ""}</th>`
    ).join("") + "</tr>";

    thead.querySelectorAll("th").forEach(th => {
      th.addEventListener("click", () => {
        const col = th.dataset.col;
        if (state.sortCol === col) state.sortAsc = !state.sortAsc;
        else { state.sortCol = col; state.sortAsc = true; }
        renderDataTable();
      });
    });

    const tbody = document.querySelector("#dataExplorerTable tbody");
    tbody.innerHTML = rows.map(r => `
      <tr class="${r.geo === "AT" ? "row-at" : ""}">
        ${cols.map(c => {
          const v = r[c];
          const isNum = typeof v === "number" && c !== "year" && c !== "n" && c !== "countries";
          return `<td class="${isNum || c === "year" || c === "n" ? "num" : ""}">${isNum ? fmt(v, 3) : (v ?? "—")}</td>`;
        }).join("")}
      </tr>
    `).join("");
  }

  function exportCurrentCsv() {
    const rows = getFilteredTableRows();
    if (rows.length === 0) return;
    const cols = Object.keys(rows[0]);
    const csvLines = [
      cols.join(","),
      ...rows.map(r => cols.map(c => {
        const val = r[c];
        if (val === null || val === undefined) return "";
        const s = String(val);
        return s.includes(",") ? `"${s}"` : s;
      }).join(","))
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `european_heating_resilience_${state.dataMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Boot
  initMapTabControls();
  initEvidenceTabControls();
  initRegTabControls();
  initCompareTabControls();
  initDataTabControls();

  renderMapTab();
})();
