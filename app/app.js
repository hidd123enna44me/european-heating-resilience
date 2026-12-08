// =============================================================================
// app.js — European Heating Resilience interactive frontend
// =============================================================================

(function () {
  "use strict";

  const DATA = window.EURO_HEAT_DATA;
  const STATS = window.EcoStats;

  if (!DATA || !STATS) {
    document.body.innerHTML = "<p style='padding:24px;color:red;'>Failed to load data.js or stats.js.</p>";
    return;
  }

  const VAR_MAP = {};
  DATA.meta.variables.forEach(v => { VAR_MAP[v.key] = v; });

  const COUNTRY_MAP = {};
  DATA.meta.countries.forEach(c => { COUNTRY_MAP[c.geo] = c; });

  const PALETTE = [
    "#d62728", "#1f77b4", "#2ca02c", "#ff7f0e", "#9467bd",
    "#8c564b", "#e377c2", "#17becf", "#bcbd22", "#393b79"
  ];

  // App State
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

    regDataMode: "shock",
    regYear: 2022,
    regType: "ols",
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

  // ---------------------------------------------------------------------------
  // Formatting & Utility Helpers
  // ---------------------------------------------------------------------------
  function fmt(val, dec = 2) {
    if (val === null || val === undefined || !Number.isFinite(val)) return "—";
    return Number(val).toFixed(dec);
  }

  function fmtP(p) {
    if (!Number.isFinite(p)) return "—";
    if (p < 0.0001) return "< 0.0001";
    return p.toFixed(4);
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
    if (vars.some(v => v.key === currentVal)) {
      selectEl.value = currentVal;
    } else if (vars.length > 0) {
      selectEl.value = vars[0].key;
    }
  }

  function setSegmentedActive(container, attr, val) {
    container.querySelectorAll("button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset[attr] === val);
    });
  }

  // ---------------------------------------------------------------------------
  // Tab Navigation
  // ---------------------------------------------------------------------------
  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll(".tab-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach(p => {
      p.classList.toggle("active", p.id === tabId);
    });

    // Resize Plotly charts cleanly when revealed
    setTimeout(() => {
      if (tabId === "tab-map") renderMapTab();
      if (tabId === "tab-reg") renderRegressionTab();
      if (tabId === "tab-compare") renderCompareTab();
      if (tabId === "tab-corr") renderCorrTab();
      if (tabId === "tab-data") renderDataTable();
    }, 20);
  }

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ---------------------------------------------------------------------------
  // TAB 1: EUROPE MAP EXPLORER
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
      `Data built ${DATA.meta.generated_at} · Eurostat + World Bank Pink Sheet`;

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
      if (next > 2024) next = 2015;
      state.mapYear = next;
      mapYearSlider.value = next;
      mapYearLabel.textContent = next;
      renderMapTab();
    }, 950);
  }

  function stopMapAnimation() {
    state.mapPlaying = false;
    playYearBtn.textContent = "Play";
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
    document.getElementById("mapSourceBadge").textContent = `Source: ${vMeta.source || "Eurostat"}`;
    const rows = getActiveMapRows();
    const validRows = rows.filter(r => Number.isFinite(r[state.mapVar]));

    const titlePeriod = state.mapMode === "annual" ? `(${state.mapYear})` : "(2021–2023 Shock)";
    document.getElementById("mapChartTitle").textContent = `${vMeta.label || state.mapVar} ${titlePeriod}`;
    document.getElementById("mapChartSub").textContent =
      `Showing ${validRows.length} countries (${state.mapScope === "eu27" ? "EU-27" : "All Europe"}). Click any country to update the Inspector.`;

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
      marker: {
        line: { color: "#ffffff", width: 0.9 }
      },
      colorbar: {
        title: { text: vMeta.unit || "", side: "right" },
        thickness: 14,
        len: 0.78
      }
    };

    const layout = {
      margin: { t: 10, b: 10, l: 10, r: 10 },
      geo: {
        scope: "europe",
        resolution: 50,
        showframe: false,
        showcoastlines: true,
        coastlinecolor: "#c8d3e0",
        showland: true,
        landcolor: "#eef2f6",
        showcountries: true,
        countrycolor: "#d4dde8",
        projection: { type: "natural earth" },
        lonaxis: { range: [-13, 36] },
        lataxis: { range: [34, 71] }
      },
      paper_bgcolor: "rgba(0,0,0,0)"
    };

    Plotly.react("europeMapPlot", [trace], layout, { responsive: true, displaylogo: false });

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

    // KPI strip & Top/Bottom 5 Ranking
    const vals = validRows.map(r => r[state.mapVar]);
    const atRow = rows.find(r => r.geo === "AT");
    const sorted = [...validRows].sort((a, b) => b[state.mapVar] - a[state.mapVar]);
    const top1 = sorted[0];
    const bot1 = sorted[sorted.length - 1];

    const kpiHtml = vals.length > 0 ? `
      <div class="kpi-box">
        <div class="kpi-label">Sample Mean</div>
        <div class="kpi-value">${fmt(STATS.mean(vals))} <span class="muted">${vMeta.unit || ""}</span></div>
        <div class="kpi-sub">Median: ${fmt(STATS.median(vals))} (N=${vals.length})</div>
      </div>
      <div class="kpi-box highlight-at">
        <div class="kpi-label">Austria (AT)</div>
        <div class="kpi-value">${atRow ? fmt(atRow[state.mapVar]) : "—"} <span class="muted">${vMeta.unit || ""}</span></div>
        <div class="kpi-sub">Rank ${sorted.findIndex(r => r.geo === "AT") + 1 || "—"} of ${sorted.length}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Highest</div>
        <div class="kpi-value">${top1 ? fmt(top1[state.mapVar]) : "—"}</div>
        <div class="kpi-sub">${top1 ? `${top1.name} (${top1.geo})` : ""}</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Lowest</div>
        <div class="kpi-value">${bot1 ? fmt(bot1[state.mapVar]) : "—"}</div>
        <div class="kpi-sub">${bot1 ? `${bot1.name} (${bot1.geo})` : ""}</div>
      </div>
    ` : `<div class="alert-warn">No observations available for ${vMeta.label} in ${state.mapYear}.</div>`;
    document.getElementById("mapKpiGrid").innerHTML = kpiHtml;

    // Top 6 & Bottom 6 bar chart
    const extremeRows = sorted.length > 12
      ? [...sorted.slice(0, 6), ...sorted.slice(-6)]
      : sorted;
    const revExt = [...extremeRows].reverse();

    Plotly.react("mapRankPlot", [{
      type: "bar",
      orientation: "h",
      x: revExt.map(r => r[state.mapVar]),
      y: revExt.map(r => `${r.name} (${r.geo})`),
      marker: {
        color: revExt.map(r => r.geo === "AT" ? "#d62728" : "#2b6cb0")
      },
      hovertemplate: "%{y}: <b>%{x:.2f}</b><extra></extra>"
    }], {
      title: { text: "Highest & Lowest Countries", font: { size: 13 } },
      margin: { t: 32, b: 30, l: 135, r: 20 },
      xaxis: { title: vMeta.unit || "" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    renderCountryInspector();
  }

  function renderCountryInspector() {
    const geo = state.selectedGeo;
    const cInfo = COUNTRY_MAP[geo] || { name: geo, geo };
    document.getElementById("inspectorTitle").textContent = `Country Inspector: ${cInfo.name} (${geo})`;

    const shockRow = DATA.shock.find(r => r.geo === geo) || {};
    const ann2023 = DATA.annual.find(r => r.geo === geo && r.year === 2023) || {};
    const ann2020 = DATA.annual.find(r => r.geo === geo && r.year === 2020) || {};

    document.getElementById("inspectorKpis").innerHTML = `
      <div class="kpi-box ${geo === "AT" ? "highlight-at" : ""}">
        <div class="kpi-label">Peak CP045 Surge</div>
        <div class="kpi-value">${fmt(shockRow.cp045_peak_pct, 1)}%</div>
        <div class="kpi-sub">2021–23 vs. 2020</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Ren. Heating (2020)</div>
        <div class="kpi-value">${fmt(shockRow.ren_hc_2020, 1)}%</div>
        <div class="kpi-sub">2023: ${fmt(ann2023.ren_hc, 1)}%</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Gas Space Heat</div>
        <div class="kpi-value">${fmt(shockRow.sh_gas_2020, 1)}%</div>
        <div class="kpi-sub">Gas import dep: ${fmt(shockRow.dep_gas_2020, 1)}%</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-label">Energy Poverty Δ</div>
        <div class="kpi-value">${Number.isFinite(shockRow.epov_change_20_23) ? (shockRow.epov_change_20_23 >= 0 ? "+" : "") + fmt(shockRow.epov_change_20_23, 1) + " pp" : "—"}</div>
        <div class="kpi-sub">${fmt(shockRow.epov_2020, 1)}% → ${fmt(shockRow.epov_2023, 1)}%</div>
      </div>
    `;

    // Space heating mix (2020 vs 2023)
    const mixFuels = [
      { key: "sh_gas", label: "Gas", color: "#e6550d" },
      { key: "sh_ren", label: "Renewables/Bio", color: "#2ca02c" },
      { key: "sh_oil", label: "Oil", color: "#636363" },
      { key: "sh_dh", label: "District Heat", color: "#9467bd" },
      { key: "sh_elc", label: "Electricity", color: "#1f77b4" }
    ];
    const mixTraces = mixFuels.map(f => ({
      type: "bar",
      name: f.label,
      x: ["2020", "2023"],
      y: [ann2020[f.key], ann2023[f.key]],
      marker: { color: f.color }
    }));

    Plotly.react("inspectorMixPlot", mixTraces, {
      barmode: "stack",
      margin: { t: 10, b: 30, l: 40, r: 10 },
      yaxis: { title: "%", range: [0, 105] },
      legend: { orientation: "h", y: -0.22, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    // Monthly CP045 + Gas sparkline vs EU-27 (2019–present)
    const startIdx = DATA.monthly.dates.findIndex(d => d >= "2019-01");
    const dates = DATA.monthly.dates.slice(startIdx);
    const cSeries = DATA.monthly.hicp[geo] || {};
    const euSeries = DATA.monthly.hicp["EU27_2020"] || {};

    const sparkTraces = [];
    if (cSeries.CP045) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: `${geo} Household Energy`,
        x: dates, y: cSeries.CP045.slice(startIdx),
        line: { color: geo === "AT" ? "#d62728" : "#1b4f72", width: 2.5 }
      });
    }
    if (cSeries.CP0452) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: `${geo} Gas`,
        x: dates, y: cSeries.CP0452.slice(startIdx),
        line: { color: "#ff7f0e", width: 1.8, dash: "dot" }
      });
    }
    if (euSeries.CP045) {
      sparkTraces.push({
        type: "scatter", mode: "lines", name: "EU-27 Energy Avg",
        x: dates, y: euSeries.CP045.slice(startIdx),
        line: { color: "#7f8c8d", width: 1.8, dash: "dash" }
      });
    }

    Plotly.react("inspectorShockPlot", sparkTraces, {
      margin: { t: 10, b: 30, l: 42, r: 10 },
      yaxis: { title: "2019=100" },
      legend: { orientation: "h", y: -0.25, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 2: REGRESSION LAB
  // ---------------------------------------------------------------------------
  const regDataMode = document.getElementById("regDataMode");
  const regYearWrap = document.getElementById("regYearWrap");
  const regYearSelect = document.getElementById("regYearSelect");
  const regTypeSelect = document.getElementById("regTypeSelect");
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

    // Country exclusion chips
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
        state.regY = modeVars === "shock" ? "cp045_peak_pct" : "epov_total";
        state.regX = modeVars === "shock" ? ["sh_gas_2020"] : ["ren_hc"];
      }
      if (state.regDataMode !== "panel" && state.regType === "panel_fe") {
        state.regType = "ols";
      }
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
          state.regY = "epov_total";
          state.regX = ["ren_hc"];
        }
        syncRegControlsFromState();
      }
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
      const txt = document.getElementById("regRCode").textContent;
      navigator.clipboard.writeText(txt).then(() => {
        const b = document.getElementById("copyRCodeBtn");
        b.textContent = "Copied!";
        setTimeout(() => { b.textContent = "Copy R Code"; }, 1400);
      });
    });

    // Starter Model Presets
    document.getElementById("regPresets").addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const p = btn.dataset.preset;
      state.regExcluded.clear();
      if (p === "gas_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020"];
      } else if (p === "ren_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["ren_hc_2020"];
      } else if (p === "ren_epov") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regScope = "eu27";
        state.regY = "epov_change_20_23"; state.regX = ["ren_hc_2020", "epov_2020"];
      } else if (p === "multi_shock") {
        state.regDataMode = "shock"; state.regType = "ols"; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020", "ren_hc_2020", "dep_gas_2020"];
      } else if (p === "robust_no_mt") {
        state.regDataMode = "shock"; state.regType = "robust"; state.regScope = "eu27";
        state.regY = "cp045_peak_pct"; state.regX = ["sh_gas_2020", "ren_hc_2020"];
      } else if (p === "panel_fe") {
        state.regDataMode = "panel"; state.regType = "panel_fe"; state.regScope = "eu27";
        state.regY = "epov_total"; state.regX = ["ren_hc", "inf_cp045"];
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
    setSegmentedActive(regScopeSeg, "scope", state.regScope);

    regExcludeChips.querySelectorAll(".geo-chip").forEach(b => {
      b.classList.toggle("excluded", state.regExcluded.has(b.dataset.geo));
    });

    const vars = varsForMode(state.regDataMode === "shock" ? "shock" : "annual");
    populateGroupedSelect(regYSelect, vars, state.regY);
    state.regY = regYSelect.value;

    // Build X checklist
    regXChecklist.innerHTML = "";
    vars.forEach(v => {
      const lbl = document.createElement("label");
      lbl.className = "check-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = v.key;
      cb.checked = state.regX.includes(v.key);
      cb.addEventListener("change", () => {
        const checked = Array.from(regXChecklist.querySelectorAll("input:checked")).map(i => i.value);
        state.regX = checked;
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
    const res = STATS.runRegression({
      rows,
      yKey: state.regY,
      xKeys: state.regX,
      modelType: state.regType,
      dataMode: state.regDataMode
    });

    document.getElementById("regRCode").textContent = STATS.generateRCode({
      dataMode: state.regDataMode,
      selectedYear: state.regYear,
      scope: state.regScope,
      excluded: Array.from(state.regExcluded),
      yKey: state.regY,
      xKeys: state.regX,
      modelType: state.regType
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

    let notices = [];
    if (res.droppedLog > 0) {
      notices.push(`${res.droppedLog} observation(s) with non-positive values were excluded for log transformation.`);
    }
    if (state.regType === "panel_fe") {
      notices.push(`Within-country Fixed Effects across ${res.groupCount} countries (R² reflects within-country variation).`);
    }
    if (state.regType === "robust") {
      notices.push("Huber IRLS Robust Regression down-weights high-residual outliers automatically.");
    }
    alertBox.innerHTML = notices.length ? `<div class="alert-info">${notices.join(" ")}</div>` : "";

    const yMeta = VAR_MAP[state.regY] || { shortLabel: state.regY, label: state.regY };
    const xMeta0 = VAR_MAP[state.regX[0]] || { shortLabel: state.regX[0], label: state.regX[0] };

    // KPI Cards
    document.getElementById("regFitKpis").innerHTML = `
      <div class="kpi-box"><div class="kpi-label">R² / Adj. R²</div><div class="kpi-value">${fmt(res.r2, 3)}</div><div class="kpi-sub">Adj. R²: ${fmt(res.adjR2, 3)}</div></div>
      <div class="kpi-box"><div class="kpi-label">F-Statistic</div><div class="kpi-value">${fmt(res.fStat, 2)}</div><div class="kpi-sub">p = ${fmtP(res.fP)}</div></div>
      <div class="kpi-box"><div class="kpi-label">Observations (N)</div><div class="kpi-value">${res.n}</div><div class="kpi-sub">df = ${res.df}</div></div>
      <div class="kpi-box"><div class="kpi-label">RMSE</div><div class="kpi-value">${fmt(res.rmse, 3)}</div><div class="kpi-sub">AIC: ${fmt(res.aic, 1)} · BIC: ${fmt(res.bic, 1)}</div></div>
    `;

    // Coefficient Table
    const tbody = document.querySelector("#regCoefTable tbody");
    tbody.innerHTML = res.coefficients.map(c => `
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

    // Main Plot: Scatter + 95% CI curve (1 predictor, non-FE) OR Actual vs Fitted (multiple/FE)
    const obs = res.obsUsed;
    const isSimpleCurve = Boolean(res.curve);
    const xVals = isSimpleCurve ? obs.map(r => r[state.regX[0]]) : res.fittedPlot;
    const yVals = res.actualYPlot;

    const atIdx = [];
    const othIdx = [];
    obs.forEach((r, i) => (r.geo === "AT" ? atIdx : othIdx).push(i));

    const traces = [];
    if (isSimpleCurve) {
      traces.push({
        type: "scatter", mode: "lines", name: "95% CI Upper",
        x: res.curve.x, y: res.curve.high,
        line: { width: 0 }, showlegend: false, hoverinfo: "skip"
      });
      traces.push({
        type: "scatter", mode: "lines", name: "95% Confidence Band",
        x: res.curve.x, y: res.curve.low,
        fill: "tonexty", fillcolor: "rgba(43, 108, 176, 0.16)",
        line: { width: 0 }, hoverinfo: "skip"
      });
      traces.push({
        type: "scatter", mode: "lines", name: "Fitted Model",
        x: res.curve.x, y: res.curve.y,
        line: { color: "#1b4f72", width: 2.6 }
      });
    } else {
      const minV = Math.min(...xVals, ...yVals);
      const maxV = Math.max(...xVals, ...yVals);
      traces.push({
        type: "scatter", mode: "lines", name: "45° Perfect Fit",
        x: [minV, maxV], y: [minV, maxV],
        line: { color: "#7f8c8d", dash: "dash", width: 1.6 }
      });
    }

    const labelText = i => obs[i].year ? `${obs[i].geo}-${String(obs[i].year).slice(2)}` : obs[i].geo;
    const showTextMode = obs.length <= 45 ? "markers+text" : "markers";

    traces.push({
      type: "scatter", mode: showTextMode, name: "Countries",
      x: othIdx.map(i => xVals[i]),
      y: othIdx.map(i => yVals[i]),
      text: othIdx.map(labelText),
      textposition: "top center",
      textfont: { size: 10, color: "#334155" },
      marker: { color: "#2b6cb0", size: 8, opacity: 0.85 },
      hovertemplate: "<b>%{text}</b><br>X: %{x:.2f}<br>Y: %{y:.2f}<extra></extra>"
    });

    if (atIdx.length > 0) {
      traces.push({
        type: "scatter", mode: showTextMode, name: "Austria (AT)",
        x: atIdx.map(i => xVals[i]),
        y: atIdx.map(i => yVals[i]),
        text: atIdx.map(labelText),
        textposition: "top center",
        textfont: { size: 11, color: "#d62728" },
        marker: { color: "#d62728", size: 11, line: { color: "#fff", width: 1.2 } },
        hovertemplate: "<b>%{text} (Austria)</b><br>X: %{x:.2f}<br>Y: %{y:.2f}<extra></extra>"
      });
    }

    document.getElementById("regChartTitle").textContent = isSimpleCurve
      ? `${yMeta.shortLabel} vs. ${xMeta0.shortLabel} (${state.regType.toUpperCase()})`
      : `Actual vs. Predicted: ${yMeta.shortLabel} (${state.regX.length} predictors, ${state.regType.toUpperCase()})`;

    Plotly.react("regMainPlot", traces, {
      margin: { t: 20, b: 50, l: 60, r: 20 },
      xaxis: { title: isSimpleCurve ? xMeta0.label : `Predicted ${yMeta.shortLabel}` },
      yaxis: { title: yMeta.label },
      legend: { orientation: "h", y: -0.18 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    // Diagnostics 1: Residuals vs Fitted
    Plotly.react("regResidPlot", [
      {
        type: "scatter", mode: "markers",
        x: res.fitted, y: res.residuals,
        text: obs.map(labelText),
        marker: {
          color: obs.map(r => r.geo === "AT" ? "#d62728" : "#2b6cb0"),
          size: 7.5, opacity: 0.85
        },
        hovertemplate: "<b>%{text}</b><br>Fitted: %{x:.2f}<br>Residual: %{y:.2f}<extra></extra>"
      }
    ], {
      shapes: [{ type: "line", x0: Math.min(...res.fitted), x1: Math.max(...res.fitted), y0: 0, y1: 0, line: { dash: "dash", color: "#888" } }],
      margin: { t: 10, b: 40, l: 50, r: 15 },
      xaxis: { title: "Fitted Values (model scale)" },
      yaxis: { title: "Residuals" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    // Diagnostics 2: Residual Histogram
    Plotly.react("regHistPlot", [{
      type: "histogram",
      x: res.residuals,
      nbinsx: Math.min(18, Math.max(6, Math.round(Math.sqrt(res.n) * 1.4))),
      marker: { color: "#1b4f72", line: { color: "#ffffff", width: 1 } }
    }], {
      margin: { t: 10, b: 40, l: 45, r: 15 },
      xaxis: { title: "Residual Value" },
      yaxis: { title: "Count" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 3: COUNTRY DEEP-DIVE & AUSTRIA COMPARATOR
  // ---------------------------------------------------------------------------
  const compareCountryChips = document.getElementById("compareCountryChips");
  const compareFuelSelect = document.getElementById("compareFuelSelect");
  const compareWbOverlay = document.getElementById("compareWbOverlay");

  function initCompareTabControls() {
    const options = [
      { geo: "EU27_2020", name: "EU-27 Average" },
      ...DATA.meta.countries
    ];
    options.forEach(c => {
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
        renderCompareTab();
      });
      compareCountryChips.appendChild(btn);
    });

    compareFuelSelect.addEventListener("change", () => {
      state.compareFuel = compareFuelSelect.value;
      renderCompareTab();
    });

    compareWbOverlay.addEventListener("change", () => {
      state.compareWb = compareWbOverlay.checked;
      renderCompareTab();
    });
  }

  function renderCompareTab() {
    const geos = Array.from(state.compareGeos);
    const dates = DATA.monthly.dates;
    const fuelCode = state.compareFuel;

    // 1. Monthly HICP + WB Gas Overlay
    const traces1 = [];
    geos.forEach((g, idx) => {
      const seriesObj = DATA.monthly.hicp[g];
      if (!seriesObj || !seriesObj[fuelCode]) return;
      const isAt = g === "AT";
      const isEu = g === "EU27_2020";
      traces1.push({
        type: "scatter", mode: "lines",
        name: isEu ? "EU-27 Avg" : `${(COUNTRY_MAP[g] || {}).name || g} (${g})`,
        x: dates,
        y: seriesObj[fuelCode],
        line: {
          color: isAt ? "#d62728" : (isEu ? "#2c3e50" : PALETTE[(idx + 1) % PALETTE.length]),
          width: isAt ? 3 : (isEu ? 2.4 : 2),
          dash: isEu ? "dash" : "solid"
        }
      });
    });

    if (state.compareWb) {
      traces1.push({
        type: "scatter", mode: "lines",
        name: "WB Europe Gas ($/mmbtu, right axis)",
        x: dates,
        y: DATA.monthly.wb.gas_eur,
        yaxis: "y2",
        line: { color: "rgba(180, 110, 0, 0.55)", width: 2, dash: "dot" },
        fill: "tozeroy",
        fillcolor: "rgba(255, 165, 0, 0.08)"
      });
    }

    Plotly.react("compareMonthlyPlot", traces1, {
      margin: { t: 20, b: 40, l: 55, r: 60 },
      yaxis: { title: "Consumer Price Index (2019 avg = 100)" },
      yaxis2: {
        title: "World Bank Europe Gas ($/mmbtu)",
        overlaying: "y",
        side: "right",
        showgrid: false
      },
      legend: { orientation: "h", y: -0.18 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    // 2. Space Heating Mix across selected countries (2023)
    const mapGeos = geos.filter(g => g !== "EU27_2020");
    const ann23 = mapGeos.map(g => DATA.annual.find(r => r.geo === g && r.year === 2023) || { geo: g });
    const mixFuels = [
      { key: "sh_gas", label: "Gas", color: "#e6550d" },
      { key: "sh_ren", label: "Renewables/Bio", color: "#2ca02c" },
      { key: "sh_oil", label: "Oil", color: "#636363" },
      { key: "sh_dh", label: "District Heat", color: "#9467bd" },
      { key: "sh_elc", label: "Electricity", color: "#1f77b4" }
    ];
    Plotly.react("compareMixPlot", mixFuels.map(f => ({
      type: "bar", name: f.label,
      x: ann23.map(r => r.geo),
      y: ann23.map(r => r[f.key]),
      marker: { color: f.color }
    })), {
      barmode: "stack",
      margin: { t: 15, b: 35, l: 45, r: 15 },
      yaxis: { title: "Share in Space Heating 2023 (%)", range: [0, 105] },
      legend: { orientation: "h", y: -0.2 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    // 3. Energy Poverty Distributional Gap (Total vs <60% median income)
    const epovTraces = [];
    mapGeos.forEach((g, idx) => {
      const sub = DATA.annual.filter(r => r.geo === g && Number.isFinite(r.epov_total));
      const col = g === "AT" ? "#d62728" : PALETTE[(idx + 1) % PALETTE.length];
      epovTraces.push({
        type: "scatter", mode: "lines+markers",
        name: `${g} Total`,
        x: sub.map(r => r.year), y: sub.map(r => r.epov_total),
        line: { color: col, width: 2.2 }
      });
      epovTraces.push({
        type: "scatter", mode: "lines",
        name: `${g} <60% Income`,
        x: sub.map(r => r.year), y: sub.map(r => r.epov_b60),
        line: { color: col, width: 1.8, dash: "dot" }
      });
    });

    Plotly.react("compareEpovPlot", epovTraces, {
      margin: { t: 15, b: 35, l: 45, r: 15 },
      yaxis: { title: "% Unable to Keep Home Warm" },
      legend: { orientation: "h", y: -0.24, font: { size: 10 } },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });
  }

  // ---------------------------------------------------------------------------
  // TAB 4: CORRELATION HEATMAP
  // ---------------------------------------------------------------------------
  function initCorrTabControls() {
    const corrMethodSeg = document.getElementById("corrMethodSeg");
    const corrScopeSeg = document.getElementById("corrScopeSeg");
    const corrModeSelect = document.getElementById("corrModeSelect");

    corrMethodSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.corrMethod = btn.dataset.method;
      setSegmentedActive(corrMethodSeg, "method", state.corrMethod);
      renderCorrTab();
    });

    corrScopeSeg.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.corrScope = btn.dataset.scope;
      setSegmentedActive(corrScopeSeg, "scope", state.corrScope);
      renderCorrTab();
    });

    corrModeSelect.addEventListener("change", () => {
      state.corrMode = corrModeSelect.value;
      renderCorrTab();
    });
  }

  function renderCorrTab() {
    const isShock = state.corrMode === "shock";
    let rows = isShock
      ? DATA.shock
      : DATA.annual.filter(r => r.year === Number(state.corrMode));
    if (state.corrScope === "eu27") rows = rows.filter(r => r.is_eu27);

    const keys = isShock
      ? [
          "cp045_peak_pct", "cp045_avg_22_23_pct", "gas_peak_pct", "solid_peak_pct",
          "dh_peak_pct", "elc_peak_pct", "epov_change_20_23", "ren_hc_2020",
          "sh_gas_2020", "sh_ren_2020", "dep_gas_2020", "epov_2020"
        ]
      : [
          "inf_cp045", "inf_gas", "inf_solid", "inf_dh", "inf_elc",
          "epov_total", "epov_b60", "ren_hc", "ren_tot", "sh_gas", "sh_ren", "dep_gas"
        ];

    const labels = keys.map(k => (VAR_MAP[k] || {}).shortLabel || k);
    const fn = state.corrMethod === "pearson" ? STATS.pearson : STATS.spearman;

    const z = [];
    const text = [];
    for (let i = 0; i < keys.length; i++) {
      const rowZ = [];
      const rowT = [];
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
      x: labels,
      y: labels,
      z,
      text,
      texttemplate: "%{text}",
      colorscale: "RdBu",
      reversescale: true,
      zmin: -1,
      zmax: 1,
      customdata: keys,
      hovertemplate: "Y: %{y}<br>X: %{x}<br>Corr: <b>%{z:.3f}</b><br><i>Click cell to run regression</i><extra></extra>"
    }], {
      margin: { t: 20, b: 140, l: 175, r: 20 },
      xaxis: { tickangle: -35 },
      paper_bgcolor: "rgba(0,0,0,0)"
    }, { responsive: true, displaylogo: false });

    const hmDiv = document.getElementById("corrHeatmapPlot");
    if (!hmDiv._hasClickBound) {
      hmDiv._hasClickBound = true;
      hmDiv.on("plotly_click", ev => {
        if (!ev || !ev.points || !ev.points[0]) return;
        const pt = ev.points[0];
        const xIdx = labels.indexOf(pt.x);
        const yIdx = labels.indexOf(pt.y);
        if (xIdx < 0 || yIdx < 0 || xIdx === yIdx) return;

        const isS = state.corrMode === "shock";
        const activeKeys = isS
          ? [
              "cp045_peak_pct", "cp045_avg_22_23_pct", "gas_peak_pct", "solid_peak_pct",
              "dh_peak_pct", "elc_peak_pct", "epov_change_20_23", "ren_hc_2020",
              "sh_gas_2020", "sh_ren_2020", "dep_gas_2020", "epov_2020"
            ]
          : [
              "inf_cp045", "inf_gas", "inf_solid", "inf_dh", "inf_elc",
              "epov_total", "epov_b60", "ren_hc", "ren_tot", "sh_gas", "sh_ren", "dep_gas"
            ];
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
  // TAB 5: DATA EXPLORER & EXPORT
  // ---------------------------------------------------------------------------
  function initDataTabControls() {
    document.getElementById("dataTableMode").addEventListener("change", e => {
      state.dataMode = e.target.value;
      renderDataTable();
    });
    document.getElementById("dataSearchInput").addEventListener("input", e => {
      state.dataQuery = e.target.value.trim().toLowerCase();
      renderDataTable();
    });
    document.getElementById("exportCsvBtn").addEventListener("click", exportCurrentCsv);
  }

  function getFilteredTableRows() {
    const raw = state.dataMode === "shock" ? DATA.shock : DATA.annual;
    let rows = raw;
    if (state.dataQuery) {
      rows = raw.filter(r =>
        (r.name && r.name.toLowerCase().includes(state.dataQuery)) ||
        (r.geo && r.geo.toLowerCase().includes(state.dataQuery)) ||
        (r.year && String(r.year).includes(state.dataQuery))
      );
    }
    rows = [...rows].sort((a, b) => {
      const va = a[state.sortCol];
      const vb = b[state.sortCol];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      const cmp = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb));
      return state.sortAsc ? cmp : -cmp;
    });
    return rows;
  }

  function renderDataTable() {
    const rows = getFilteredTableRows();
    const cols = state.dataMode === "shock"
      ? ["geo", "name", "cp045_peak_pct", "gas_peak_pct", "solid_peak_pct", "dh_peak_pct", "elc_peak_pct", "epov_2020", "epov_2023", "epov_change_20_23", "ren_hc_2020", "sh_gas_2020", "dep_gas_2020"]
      : ["geo", "name", "year", "ren_hc", "ren_tot", "sh_gas", "sh_ren", "dep_gas", "inf_cp045", "inf_gas", "epov_total", "epov_b60"];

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
          const isNum = typeof v === "number" && c !== "year";
          return `<td class="${isNum || c === "year" ? "num" : ""}">${isNum ? fmt(v, 2) : (v ?? "—")}</td>`;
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

  // ---------------------------------------------------------------------------
  // Boot Application
  // ---------------------------------------------------------------------------
  initMapTabControls();
  initRegTabControls();
  initCompareTabControls();
  initCorrTabControls();
  initDataTabControls();

  renderMapTab();
})();
