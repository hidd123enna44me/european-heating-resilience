// =============================================================================
// stats.js — Self-contained pure-JS econometrics & correlation engine
// Supports: OLS (simple/multiple), Polynomial (deg 2 & 3), Log-Linear, Log-Log,
// Huber Robust Regression (IRLS), Panel Fixed Effects (within-country),
// exact Student-t / F p-values, VIFs, Pearson r, Spearman rho, and R code gen.
// =============================================================================

(function (global) {
  "use strict";

  // ---------------------------------------------------------------------------
  // Special Math Functions (Gamma & Incomplete Beta for t / F p-values)
  // ---------------------------------------------------------------------------
  function gammaln(xx) {
    const cof = [
      76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5
    ];
    let x = xx;
    let y = xx;
    let tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) {
      y += 1.0;
      ser += cof[j] / y;
    }
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }

  function betacf(a, b, x) {
    const MAXIT = 200;
    const EPS = 3e-12;
    const FPMIN = 1e-30;
    const qab = a + b;
    const qap = a + 1.0;
    const qam = a - 1.0;
    let c = 1.0;
    let d = 1.0 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1.0 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1.0 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1.0 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1.0 / d;
      h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1.0 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1.0 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1.0 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1.0) < EPS) break;
    }
    return h;
  }

  function betai(a, b, x) {
    if (x <= 0.0) return 0.0;
    if (x >= 1.0) return 1.0;
    const bt = Math.exp(
      gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1.0 - x)
    );
    if (x < (a + 1.0) / (a + b + 2.0)) {
      return bt * betacf(a, b, x) / a;
    } else {
      return 1.0 - bt * betacf(b, a, 1.0 - x) / b;
    }
  }

  function tPValue(tStat, df) {
    if (!Number.isFinite(tStat) || df <= 0) return NaN;
    const x = df / (df + tStat * tStat);
    return Math.min(1, Math.max(0, betai(df / 2, 0.5, x)));
  }

  function fPValue(fStat, df1, df2) {
    if (!Number.isFinite(fStat) || fStat < 0 || df1 <= 0 || df2 <= 0) return NaN;
    const x = df2 / (df2 + df1 * fStat);
    return Math.min(1, Math.max(0, betai(df2 / 2, df1 / 2, x)));
  }

  function stars(p) {
    if (!Number.isFinite(p)) return "";
    if (p < 0.001) return "***";
    if (p < 0.01) return "**";
    if (p < 0.05) return "*";
    if (p < 0.1) return ".";
    return "";
  }

  // ---------------------------------------------------------------------------
  // Linear Algebra Helpers
  // ---------------------------------------------------------------------------
  function transpose(A) {
    const rows = A.length;
    const cols = A[0].length;
    const T = Array.from({ length: cols }, () => new Array(rows));
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) T[j][i] = A[i][j];
    }
    return T;
  }

  function matMul(A, B) {
    const rA = A.length, cA = A[0].length, cB = B[0].length;
    const out = Array.from({ length: rA }, () => new Array(cB).fill(0));
    for (let i = 0; i < rA; i++) {
      for (let k = 0; k < cA; k++) {
        const aik = A[i][k];
        for (let j = 0; j < cB; j++) out[i][j] += aik * B[k][j];
      }
    }
    return out;
  }

  function matVec(A, v) {
    const r = A.length, c = A[0].length;
    const out = new Array(r).fill(0);
    for (let i = 0; i < r; i++) {
      let sum = 0;
      for (let j = 0; j < c; j++) sum += A[i][j] * v[j];
      out[i] = sum;
    }
    return out;
  }

  function invertMatrix(M) {
    const n = M.length;
    const aug = M.map((row, i) => [
      ...row,
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    ]);

    for (let col = 0; col < n; col++) {
      let maxRow = col;
      let maxVal = Math.abs(aug[col][col]);
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(aug[r][col]) > maxVal) {
          maxVal = Math.abs(aug[r][col]);
          maxRow = r;
        }
      }
      if (maxVal < 1e-12) return null; // Singular matrix
      if (maxRow !== col) {
        const tmp = aug[col];
        aug[col] = aug[maxRow];
        aug[maxRow] = tmp;
      }
      const pivot = aug[col][col];
      for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = aug[r][col];
        for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[col][j];
      }
    }
    return aug.map(row => row.slice(n));
  }

  // Weighted Least Squares core (weights = 1 for OLS)
  function solveWLS(X, y, weights) {
    const n = X.length;
    const p = X[0].length;
    const w = weights || new Array(n).fill(1);
    const Xw = X.map((row, i) => row.map(v => v * Math.sqrt(w[i])));
    const yw = y.map((v, i) => v * Math.sqrt(w[i]));

    const Xt = transpose(Xw);
    const XtX = matMul(Xt, Xw);
    const XtXInv = invertMatrix(XtX);
    if (!XtXInv) return null;

    const Xty = matVec(Xt, yw);
    const beta = matVec(XtXInv, Xty);
    const fitted = matVec(X, beta);
    const residuals = y.map((yi, i) => yi - fitted[i]);

    return { beta, XtXInv, fitted, residuals, n, p };
  }

  function median(arr) {
    const s = [...arr].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 !== 0 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function mean(arr) {
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function stdDev(arr) {
    if (arr.length < 2) return NaN;
    const m = mean(arr);
    const ssq = arr.reduce((acc, v) => acc + (v - m) ** 2, 0);
    return Math.sqrt(ssq / (arr.length - 1));
  }

  // ---------------------------------------------------------------------------
  // Correlations: Pearson & Spearman
  // ---------------------------------------------------------------------------
  function pearson(x, y) {
    const pts = [];
    for (let i = 0; i < x.length; i++) {
      if (Number.isFinite(x[i]) && Number.isFinite(y[i])) pts.push([x[i], y[i]]);
    }
    const n = pts.length;
    if (n < 3) return { r: NaN, p: NaN, n };
    const mx = mean(pts.map(d => d[0]));
    const my = mean(pts.map(d => d[1]));
    let num = 0, dx2 = 0, dy2 = 0;
    for (const [xi, yi] of pts) {
      const dx = xi - mx;
      const dy = yi - my;
      num += dx * dy;
      dx2 += dx * dx;
      dy2 += dy * dy;
    }
    const den = Math.sqrt(dx2 * dy2);
    if (den === 0) return { r: NaN, p: NaN, n };
    const r = Math.max(-1, Math.min(1, num / den));
    const t = Math.abs(r) === 1 ? Infinity : r * Math.sqrt((n - 2) / (1 - r * r));
    const p = Math.abs(r) === 1 ? 0 : tPValue(t, n - 2);
    return { r, p, n };
  }

  function rankArray(arr) {
    const indexed = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array(arr.length);
    let i = 0;
    while (i < indexed.length) {
      let j = i;
      while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[indexed[k].i] = avgRank;
      i = j + 1;
    }
    return ranks;
  }

  function spearman(x, y) {
    const pts = [];
    for (let i = 0; i < x.length; i++) {
      if (Number.isFinite(x[i]) && Number.isFinite(y[i])) pts.push([x[i], y[i]]);
    }
    const n = pts.length;
    if (n < 3) return { r: NaN, p: NaN, n };
    const rx = rankArray(pts.map(d => d[0]));
    const ry = rankArray(pts.map(d => d[1]));
    return pearson(rx, ry);
  }

  // ---------------------------------------------------------------------------
  // Variance Inflation Factor (VIF) for k >= 2 predictors
  // ---------------------------------------------------------------------------
  function computeVIFs(rawPredictors) {
    const k = rawPredictors[0].length;
    if (k < 2) return rawPredictors[0].map(() => 1.0);
    const n = rawPredictors.length;
    const vifs = [];
    for (let j = 0; j < k; j++) {
      const yj = rawPredictors.map(r => r[j]);
      const Xother = rawPredictors.map(r => [1, ...r.filter((_, idx) => idx !== j)]);
      const res = solveWLS(Xother, yj);
      if (!res) {
        vifs.push(Infinity);
        continue;
      }
      const my = mean(yj);
      const tss = yj.reduce((acc, v) => acc + (v - my) ** 2, 0);
      const rss = res.residuals.reduce((acc, e) => acc + e * e, 0);
      const r2j = tss > 0 ? 1 - rss / tss : 0;
      vifs.push(r2j >= 0.99999 ? Infinity : 1 / (1 - r2j));
    }
    return vifs;
  }

  // ---------------------------------------------------------------------------
  // Main Regression Runner
  // options = { rows, yKey, xKeys, modelType, dataMode }
  // modelType: "ols" | "poly2" | "poly3" | "log_lin" | "log_log" | "robust" | "panel_fe"
  // ---------------------------------------------------------------------------
  function runRegression(options) {
    const { rows, yKey, xKeys, modelType } = options;
    if (!xKeys || xKeys.length === 0) {
      return { error: "Please select at least one independent variable (X)." };
    }

    // 1. Filter complete cases & apply log domain checks if required
    let droppedLog = 0;
    const cleanRows = [];
    for (const row of rows) {
      const yv = row[yKey];
      if (!Number.isFinite(yv)) continue;
      let validX = true;
      for (const xk of xKeys) {
        if (!Number.isFinite(row[xk])) { validX = false; break; }
      }
      if (!validX) continue;

      if (modelType === "log_lin" && yv <= 0) { droppedLog++; continue; }
      if (modelType === "log_log") {
        if (yv <= 0 || xKeys.some(xk => row[xk] <= 0)) { droppedLog++; continue; }
      }
      cleanRows.push(row);
    }

    const n = cleanRows.length;
    if (n < xKeys.length + 3) {
      return { error: `Not enough valid observations (N = ${n}) after filtering missing/non-positive values.` };
    }

    // 2. Build Target y and Design Matrix X depending on modelType
    let y = cleanRows.map(r => (modelType === "log_lin" || modelType === "log_log") ? Math.log(r[yKey]) : r[yKey]);
    let featureNames = [];
    let X = [];
    let hasIntercept = true;
    let extraDfUsed = 0; // for panel FE entity dummies
    let groupCount = 0;
    let entityMeans = null;

    if (modelType === "panel_fe") {
      hasIntercept = false;
      const groups = {};
      cleanRows.forEach((r, idx) => {
        if (!groups[r.geo]) groups[r.geo] = [];
        groups[r.geo].push(idx);
      });
      const validGroups = Object.keys(groups).filter(g => groups[g].length >= 2);
      if (validGroups.length < 2) {
        return { error: "Panel Fixed Effects requires Full Panel mode with >= 2 time periods per country." };
      }

      // Keep only countries with >= 2 obs
      const keptIdx = [];
      validGroups.forEach(g => keptIdx.push(...groups[g]));
      if (keptIdx.length < xKeys.length + validGroups.length + 2) {
        return { error: "Insufficient panel observations for Fixed Effects estimation." };
      }

      const subRows = keptIdx.map(i => cleanRows[i]);
      const yOrig = subRows.map(r => r[yKey]);
      const gMeansY = {};
      const gMeansX = {};
      validGroups.forEach(g => {
        const idxs = subRows.map((r, i) => (r.geo === g ? i : -1)).filter(i => i >= 0);
        gMeansY[g] = mean(idxs.map(i => yOrig[i]));
        gMeansX[g] = {};
        xKeys.forEach(xk => {
          gMeansX[g][xk] = mean(idxs.map(i => subRows[i][xk]));
        });
      });

      y = subRows.map((r, i) => yOrig[i] - gMeansY[r.geo]);
      X = subRows.map(r => xKeys.map(xk => r[xk] - gMeansX[r.geo][xk]));
      featureNames = [...xKeys];
      groupCount = validGroups.length;
      extraDfUsed = groupCount;
      entityMeans = { gMeansY, gMeansX, subRows, yOrig };
    } else if (modelType === "poly2" || modelType === "poly3") {
      const deg = modelType === "poly2" ? 2 : 3;
      const primaryX = xKeys[0];
      const otherX = xKeys.slice(1);
      featureNames = ["(Intercept)", primaryX, `${primaryX}^2`];
      if (deg === 3) featureNames.push(`${primaryX}^3`);
      featureNames.push(...otherX);

      X = cleanRows.map(r => {
        const xv = r[primaryX];
        const rowVec = [1, xv, xv * xv];
        if (deg === 3) rowVec.push(xv * xv * xv);
        otherX.forEach(ok => rowVec.push(r[ok]));
        return rowVec;
      });
    } else if (modelType === "log_log") {
      featureNames = ["(Intercept)", ...xKeys.map(xk => `log(${xk})`)];
      X = cleanRows.map(r => [1, ...xKeys.map(xk => Math.log(r[xk]))]);
    } else {
      featureNames = ["(Intercept)", ...xKeys];
      X = cleanRows.map(r => [1, ...xKeys.map(xk => r[xk])]);
    }

    const nEff = X.length;
    const pEff = X[0].length;
    const df = nEff - pEff - extraDfUsed;
    if (df <= 1) {
      return { error: `Degrees of freedom too low (df = ${df}). Reduce predictors or include more observations.` };
    }

    // 3. Fit Model (OLS or Huber IRLS for Robust)
    let fitRes = solveWLS(X, y);
    if (!fitRes) {
      return { error: "Design matrix is singular (perfect collinearity among selected variables)." };
    }

    let weights = new Array(nEff).fill(1);
    if (modelType === "robust") {
      for (let iter = 0; iter < 25; iter++) {
        const absRes = fitRes.residuals.map(Math.abs);
        const scale = Math.max(median(absRes) / 0.6745, 1e-6);
        const kHuber = 1.345 * scale;
        const newW = fitRes.residuals.map(r => (Math.abs(r) <= kHuber ? 1 : kHuber / Math.abs(r)));
        const maxDiff = Math.max(...newW.map((w, i) => Math.abs(w - weights[i])));
        weights = newW;
        fitRes = solveWLS(X, y, weights);
        if (!fitRes) return { error: "Robust regression failed due to singular weighted matrix." };
        if (maxDiff < 1e-5) break;
      }
    }

    // 4. Compute Fit Statistics & SEs
    const { beta, XtXInv, fitted, residuals } = fitRes;
    const rss = residuals.reduce((acc, e, i) => acc + weights[i] * e * e, 0);
    const rssUnweighted = residuals.reduce((acc, e) => acc + e * e, 0);
    const yMean = mean(y);
    const tss = y.reduce((acc, yi) => acc + (yi - yMean) ** 2, 0);
    const sigma2 = rssUnweighted / df;
    const rmse = Math.sqrt(rssUnweighted / nEff);

    const r2 = tss > 0 ? Math.max(0, 1 - rssUnweighted / tss) : 0;
    const adjR2 = 1 - (1 - r2) * ((nEff - (hasIntercept ? 1 : 0)) / df);

    const kSlope = hasIntercept ? pEff - 1 : pEff;
    const fStat = (kSlope > 0 && rssUnweighted > 0)
      ? ((tss - rssUnweighted) / kSlope) / (rssUnweighted / df)
      : NaN;
    const fP = fPValue(fStat, kSlope, df);

    // Log-likelihood & AIC/BIC (Gaussian OLS approximation)
    const ll = -0.5 * nEff * (Math.log(2 * Math.PI) + Math.log(Math.max(rssUnweighted / nEff, 1e-12)) + 1);
    const kParams = pEff + extraDfUsed + 1;
    const aic = 2 * kParams - 2 * ll;
    const bic = Math.log(nEff) * kParams - 2 * ll;

    // VIFs (on non-intercept columns)
    const rawSlopeMatrix = hasIntercept ? X.map(r => r.slice(1)) : X;
    const slopeVifs = rawSlopeMatrix[0].length >= 2 ? computeVIFs(rawSlopeMatrix) : [1.0];

    const coefficients = beta.map((b, j) => {
      const se = Math.sqrt(Math.max(0, sigma2 * XtXInv[j][j]));
      const t = se > 0 ? b / se : NaN;
      const p = tPValue(t, df);
      const vif = hasIntercept ? (j === 0 ? null : slopeVifs[j - 1]) : slopeVifs[j];
      return {
        name: featureNames[j],
        estimate: b,
        se,
        t,
        p,
        stars: stars(p),
        vif
      };
    });

    // 5. Build smooth curve + 95% CI grid when 1 predictor is selected (non-FE)
    let curve = null;
    if (xKeys.length === 1 && modelType !== "panel_fe") {
      const xk = xKeys[0];
      const rawXs = cleanRows.map(r => r[xk]);
      const minX = Math.min(...rawXs);
      const maxX = Math.max(...rawXs);
      const gridN = 80;
      const gridX = [];
      const gridY = [];
      const gridLow = [];
      const gridHigh = [];

      // t_0.975 approximation (accurate for df >= 3)
      const tCrit = df >= 30 ? 1.96 : (df >= 20 ? 2.086 : (df >= 10 ? 2.228 : 2.306));
      // Use exact inverse search for tCrit
      const exactTCrit = findTCrit(df, 0.05);

      for (let i = 0; i <= gridN; i++) {
        const xv = minX + (maxX - minX) * (i / gridN);
        let xVec;
        if (modelType === "poly2") xVec = [1, xv, xv * xv];
        else if (modelType === "poly3") xVec = [1, xv, xv * xv, xv * xv * xv];
        else if (modelType === "log_log") xVec = [1, Math.log(xv)];
        else xVec = [1, xv];

        const yHat = xVec.reduce((acc, v, j) => acc + v * beta[j], 0);
        // SE(yHat) = sqrt(sigma2 * x' (X'X)^-1 x)
        const tmp = matVec(XtXInv, xVec);
        const varFit = Math.max(0, sigma2 * xVec.reduce((acc, v, j) => acc + v * tmp[j], 0));
        const margin = exactTCrit * Math.sqrt(varFit);

        const plotY = (modelType === "log_lin" || modelType === "log_log") ? Math.exp(yHat) : yHat;
        const plotLow = (modelType === "log_lin" || modelType === "log_log") ? Math.exp(yHat - margin) : yHat - margin;
        const plotHigh = (modelType === "log_lin" || modelType === "log_log") ? Math.exp(yHat + margin) : yHat + margin;

        gridX.push(xv);
        gridY.push(plotY);
        gridLow.push(plotLow);
        gridHigh.push(plotHigh);
      }
      curve = { x: gridX, y: gridY, low: gridLow, high: gridHigh };
    }

    // For panel FE, restore actual fitted = within_fitted + entity_mean
    const obsUsed = modelType === "panel_fe" ? entityMeans.subRows : cleanRows;
    const actualYPlot = modelType === "panel_fe"
      ? entityMeans.yOrig
      : cleanRows.map(r => r[yKey]);
    const fittedPlot = modelType === "panel_fe"
      ? fitted.map((f, i) => f + entityMeans.gMeansY[obsUsed[i].geo])
      : ((modelType === "log_lin" || modelType === "log_log") ? fitted.map(Math.exp) : fitted);

    return {
      modelType,
      yKey,
      xKeys,
      n: nEff,
      df,
      groupCount,
      droppedLog,
      r2,
      adjR2,
      fStat,
      fP,
      rmse,
      aic,
      bic,
      coefficients,
      fitted,
      residuals,
      actualYPlot,
      fittedPlot,
      obsUsed,
      weights,
      curve
    };
  }

  function findTCrit(df, alpha) {
    let lo = 1.0, hi = 15.0;
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi);
      if (tPValue(mid, df) > alpha) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  // ---------------------------------------------------------------------------
  // Copyable R Code Generator
  // ---------------------------------------------------------------------------
  function generateRCode(opts) {
    const { dataMode, selectedYear, scope, excluded, yKey, xKeys, modelType } = opts;
    const isAnnual = dataMode === "annual_year" || dataMode === "panel";
    const lines = [
      "# Reproducible R code matching your active Regression Lab selection",
      "library(dplyr)",
      ""
    ];

    if (isAnnual) {
      lines.push('# Load annual panel built by scripts/03_prepare_webapp_data.R or jsonlite::fromJSON');
      lines.push('# Assuming `df_annual` holds the 2015-2024 country-year panel:');
      const filters = [];
      if (dataMode === "annual_year") filters.push(`year == ${selectedYear}`);
      if (scope === "eu27") filters.push("is_eu27 == TRUE");
      if (excluded && excluded.length > 0) {
        filters.push(`!(geo %in% c(${excluded.map(g => `"${g}"`).join(", ")}))`);
      }
      lines.push(`df_reg <- df_annual${filters.length ? ` %>%\n  filter(${filters.join(", ")})` : ""}`);
    } else {
      lines.push('# Load cross-sectional shock table (output/eu27_preliminary_summary.csv or app/data.js):');
      const filters = [];
      if (scope === "eu27") filters.push("is_eu27 == TRUE");
      if (excluded && excluded.length > 0) {
        filters.push(`!(geo %in% c(${excluded.map(g => `"${g}"`).join(", ")}))`);
      }
      lines.push(`df_reg <- df_shock${filters.length ? ` %>%\n  filter(${filters.join(", ")})` : ""}`);
    }

    lines.push("");
    if (modelType === "ols") {
      lines.push(`model <- lm(${yKey} ~ ${xKeys.join(" + ")}, data = df_reg)`);
      lines.push("summary(model)");
    } else if (modelType === "poly2") {
      const x1 = xKeys[0];
      const rest = xKeys.slice(1);
      const rhs = [`poly(${x1}, 2, raw = TRUE)`, ...rest].join(" + ");
      lines.push(`model <- lm(${yKey} ~ ${rhs}, data = df_reg)`);
      lines.push("summary(model)");
    } else if (modelType === "poly3") {
      const x1 = xKeys[0];
      const rest = xKeys.slice(1);
      const rhs = [`poly(${x1}, 3, raw = TRUE)`, ...rest].join(" + ");
      lines.push(`model <- lm(${yKey} ~ ${rhs}, data = df_reg)`);
      lines.push("summary(model)");
    } else if (modelType === "log_lin") {
      lines.push(`df_reg <- df_reg %>% filter(${yKey} > 0)`);
      lines.push(`model <- lm(log(${yKey}) ~ ${xKeys.join(" + ")}, data = df_reg)`);
      lines.push("summary(model)");
    } else if (modelType === "log_log") {
      const posChecks = [yKey, ...xKeys].map(k => `${k} > 0`).join(", ");
      lines.push(`df_reg <- df_reg %>% filter(${posChecks})`);
      lines.push(`model <- lm(log(${yKey}) ~ ${xKeys.map(k => `log(${k})`).join(" + ")}, data = df_reg)`);
      lines.push("summary(model)");
    } else if (modelType === "robust") {
      lines.push("library(MASS)");
      lines.push(`model <- rlm(${yKey} ~ ${xKeys.join(" + ")}, data = df_reg, method = "M")`);
      lines.push("summary(model)");
    } else if (modelType === "panel_fe") {
      lines.push("# Country Fixed Effects (equivalent to fixest::feols)");
      lines.push(`model <- lm(${yKey} ~ ${xKeys.join(" + ")} + factor(geo), data = df_reg)`);
      lines.push("summary(model)");
    }

    return lines.join("\n");
  }

  global.EcoStats = {
    pearson,
    spearman,
    runRegression,
    generateRCode,
    mean,
    stdDev,
    median
  };
})(window);
