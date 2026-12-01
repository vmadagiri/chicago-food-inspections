/* Chicago Food Inspections | static dashboard */
import { addChartTooltips, count, drawChart, money, percent, range } from "./charts.js";

const $ = id => document.getElementById(id);
const svgNamespace = "http://www.w3.org/2000/svg";
const empty = "—";
const chartViews = new Map();
const typeOrder = [
  ["Routine", "Routine (scheduled visit)"],
  ["License", "License"],
  ["Complaint", "Complaint"],
  ["Suspected food poisoning", "Suspected food poisoning"],
  ["Other", "Other"],
];

let data;
let zipByCode;
let selectedZip;
let active;
let matchingZips = [];
let zipShapes = null;

function dateLabel(iso) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));
}

function sliceFor(facility, risk) {
  // The export stores the unfiltered population at the top level and omits empty slices.
  if (facility === "All" && risk === "All") {
    return { zips: data.zips, city_rate: data.meta.city_rate };
  }
  return data.slices[`${facility}|${risk}`] ?? { zips: [], city_rate: null };
}

function filterLabels(facility, risk) {
  return [facility === "All" ? "All facilities" : facility, risk === "All" ? "All risk levels" : `${risk} risk`];
}

function zipStatus(row) {
  if (!row) return "No matching visits";
  if (row.inspections < 30) return "Low count";
  if (row.low == null || row.high == null) return "Range unavailable";
  switch (row.flag) {
    case "above": return "Range above Chicago";
    case "below": return "Range below Chicago";
    case "within": return "Range overlaps Chicago";
    default: return "Comparison unavailable";
  }
}

function populateSelect(id, items) {
  const select = $(id);
  select.replaceChildren(...items.map(([value, label]) => new Option(label, value)));
  select.disabled = false;
}

function drawDataTable(key, headers, rows) {
  const table = document.createElement("table");
  const caption = table.createCaption();
  caption.className = "sr-only";
  caption.textContent = chartViews.get(key).model.title;
  const header = table.createTHead().insertRow();
  for (const name of headers) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = name;
    header.append(th);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value ?? empty;
  }
  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = headers.length;
    cell.textContent = "There are no matching records.";
  }
  const target = $(`${key}-data`);
  target.tabIndex = 0;
  target.setAttribute("role", "region");
  target.setAttribute("aria-label", caption.textContent + " data table");
  target.replaceChildren(table);
}

function renderView(view) {
  const { key, root, svg, tooltip, model } = view;
  const width = Math.round(root.clientWidth);
  if (!model || !width) return;
  tooltip.hidden = true;
  drawChart(key, svg, width, model);
  addChartTooltips(root, svg, tooltip);
  view.lastWidth = width;
}

function setChart(key, model) {
  let view = chartViews.get(key);
  if (!view) {
    const root = $(`${key}-chart`);
    const svg = document.createElementNS(svgNamespace, "svg");
    const tooltip = document.createElement("div");
    tooltip.className = "chart-tooltip";
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.hidden = true;
    root.append(svg, tooltip);
    view = { key, root, svg, tooltip };
    chartViews.set(key, view);
    const observer = new ResizeObserver(() => {
      if (Math.round(root.clientWidth) !== view.lastWidth) renderView(view);
    });
    observer.observe(root);
  }
  view.model = model;
  renderView(view);
  drawDataTable(key, model.headers, model.table);
  document.querySelectorAll(`[data-chart="${key}"]`).forEach(button => { button.disabled = false; });
}

function showOverview() {
  const { meta, years, reinspection } = data;
  $("total-scored").textContent = count(meta.records);
  $("total-routine").textContent = count(meta.routine);
  $("city-rate").textContent = percent(meta.city_rate);
  $("median-days").textContent = `${count(reinspection.median_days)} days`;
  $("hero-dates").textContent = ` · ${years[0].year}–${years.at(-1).year}`;
  $("source-note").textContent = `Dashboard export covers ${years[0].year} through the ${dateLabel(meta.frozen_through)} cutoff. The follow-up results come from the saved notebook.`;
  const routine = data.inspection_types.find(d => d.kind === "Routine");
  const complaint = data.inspection_types.find(d => d.kind === "Complaint");
  if (routine && complaint) {
    $("opening-evidence").textContent = `In the dashboard export, ${percent(complaint.rate)} of complaint visits ended in a Fail, compared with ${percent(routine.rate)} of routine first visits. A ZIP’s overall rate can shift simply because it receives a different mix of visits.`;
    $("type-caption").textContent = `These rates reflect why places are inspected, not how strict inspectors are. Complaint visits (${percent(complaint.rate)} of ${count(complaint.inspections)}) start with a reported concern; scheduled routine visits (${percent(routine.rate)} of ${count(routine.inspections)}) do not.`;
  }
}

function showTypes() {
  const rows = typeOrder.flatMap(([kind, label]) => {
    const row = data.inspection_types.find(d => d.kind === kind);
    return row ? [{ ...row, label }] : [];
  });
  setChart("type", {
    title: "Fail rate by inspection type",
    subtitle: "Dashboard export · Scored visits without a re-inspection label",
    filename: "chicago-inspection-types",
    rows,
    headers: ["Inspection type", "Scored visits", "Fail rate (%)"],
    table: rows.map(d => [d.label, count(d.inspections), percent(d.rate)]),
    csv: rows.map(d => [d.label, d.inspections, d.rate]),
  });
}

function showZip() {
  const row = active.zips.find(d => d.zip === selectedZip);
  const cityCount = active.zips.reduce((total, d) => total + d.inspections, 0);
  const labels = filterLabels($("facility-filter").value, $("risk-filter").value);
  $("zip-title").textContent = `ZIP ${selectedZip} vs. Chicago`;
  $("zip-context").textContent = `First scheduled routine visits · ${labels.join(" · ")}`;
  $("benchmark-label").textContent = active.city_rate == null ? empty : percent(active.city_rate);
  $("city-count").textContent = count(cityCount);
  $("zip-count").textContent = count(row?.inspections ?? 0);
  $("zip-businesses").textContent = row ? count(row.businesses) : empty;

  if (!cityCount) {
    $("zip-alert").textContent = "No Chicago visits match these filters. Change or reset a filter to see a comparison.";
  } else if (!row) {
    $("zip-alert").textContent = `ZIP ${selectedZip} has no matching visits. The Chicago benchmark reflects the filters above.`;
  } else if (row.inspections < 30) {
    $("zip-alert").textContent = "Low count. Fewer than 30 visits make this rate sensitive to a few results.";
  } else {
    $("zip-alert").textContent = `${zipStatus(row)}. ${row.low == null ? "There is no range for this selection." : `The ZIP’s 95% range is ${range(row)}.`}`;
  }

  const rows = [
    { ...row, label: `ZIP ${selectedZip}`, inspections: row?.inspections ?? 0 },
    { label: "Chicago", rate: active.city_rate, inspections: cityCount },
  ];
  showZipExtras();
  setChart("zip", {
    title: $("zip-title").textContent,
    subtitle: `Routine first visits · ${labels.join(" · ")}`,
    filename: `chicago-zip-${selectedZip}`,
    rows,
    headers: ["Population", "Scored visits", "Distinct licenses", "Fail rate (%)", "95% low (%)", "95% high (%)", "Facility", "Risk"],
    table: rows.map(d => [
      d.label, count(d.inspections), d.businesses == null ? empty : count(d.businesses),
      d.rate == null ? empty : percent(d.rate), d.low == null ? empty : percent(d.low),
      d.high == null ? empty : percent(d.high), ...labels,
    ]),
    csv: rows.map(d => [d.label, d.inspections, d.businesses, d.rate, d.low, d.high, ...labels]),
  });
}

// Optional per-ZIP context from newer exports. Any null or missing field is skipped,
// so older dashboard.json files simply hide the block.
function showZipExtras() {
  const row = zipByCode.get(selectedZip) ?? {};
  const has = value => value !== null && value !== undefined;
  const rateWithN = (rate, n) => `${percent(rate)}${has(n) ? ` of ${count(n)}` : ""}`;
  const items = [];
  if (has(row.complaint_rate)) items.push(["Complaint visits that failed", rateWithN(row.complaint_rate, row.complaint_n)]);
  if (has(row.reinspections)) items.push(["Re-inspection visits", count(row.reinspections)]);
  if (has(row.years_above) && row.years?.length) {
    items.push(["Years above Chicago’s routine rate", `${count(row.years_above)} of ${count(row.years.length)}`]);
  }
  if (has(row.rate_2019)) items.push(["2019 routine fail rate", rateWithN(row.rate_2019, row.n_2019)]);
  if (has(row.rate_recent)) items.push(["2025–26 routine fail rate (provisional)", rateWithN(row.rate_recent, row.n_recent)]);

  const list = $("zip-extras-list");
  list.replaceChildren(...items.map(([label, value]) => {
    const item = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    item.append(dt, dd);
    return item;
  }));
  $("zip-extras-title").textContent = `More about this ZIP · ${selectedZip}`;
  $("zip-extras").hidden = !items.length;
}

function showZipTable() {
  const term = $("table-search").value.trim();
  matchingZips = active.zips.filter(d => d.zip.includes(term)).sort((a, b) => a.zip.localeCompare(b.zip));
  const body = $("zip-table");
  body.replaceChildren();
  for (const item of matchingZips) {
    const row = body.insertRow();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zip-link";
    button.textContent = item.zip;
    button.setAttribute("aria-label", `Compare ZIP ${item.zip} with Chicago`);
    button.addEventListener("click", () => {
      selectZip(item.zip);
      $("zip-select").focus();
    });
    row.insertCell().append(button);
    const cells = [count(item.inspections), count(item.businesses), percent(item.rate), range(item), zipStatus(item)];
    cells.forEach(cell => { row.insertCell().textContent = cell; });
  }
  $("download-csv").disabled = !matchingZips.length;
  if (!matchingZips.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 6;
    cell.textContent = active.zips.length ? "No ZIPs match the search." : "No ZIPs have visits for these filters.";
  }
  $("table-note").textContent = `${count(matchingZips.length)} of ${count(active.zips.length)} ZIPs with matching visits.`;
}

function showMap(refocus = false) {
  const byZip = new Map(active.zips.map(d => [d.zip, d]));
  const features = zipShapes?.features ?? [];
  const shapeIds = new Set(features.map(f => f.id));
  const missing = [...zipByCode.keys()].filter(zip => !shapeIds.has(zip)).sort();
  const showFlags = $("map-flags").checked;
  const labels = filterLabels($("facility-filter").value, $("risk-filter").value);
  $("map-context").textContent = `First scheduled routine visits · ${labels.join(" · ")}`;
  const missingNote = missing.length
    ? ` ${missing.map(z => `ZIP ${z}`).join(", ")} ${missing.length === 1 ? "has" : "have"} no boundary on this map but can still be chosen from the list.`
    : "";
  const flagNote = showFlags
    ? " Colors compare each ZIP’s 95% range with the Chicago rate for the same filters. A colored ZIP is a prompt to look closer, not a ranking."
    : "";
  $("map-caption").textContent = zipShapes
    ? `Click a ZIP, or Tab into the map and press Enter, to compare it with Chicago. Gray ZIPs have fewer than 30 matching visits.${flagNote}${missingNote}`
    : "The ZIP map could not be loaded. Use the ZIP list to choose a ZIP.";
  const status = row => zipStatus(row);
  const tableRows = [...zipByCode.keys()].sort().map(zip => {
    const row = byZip.get(zip);
    return [zip, count(row?.inspections ?? 0), row ? zipStatus(row) : "No matching visits", shapeIds.has(zip) ? "Yes" : "No"];
  });
  setChart("map", {
    title: "ZIP map",
    subtitle: labels.join(" · "),
    filename: "chicago-zip-map",
    empty: "The ZIP map is unavailable.",
    rows: features,
    byZip, selected: selectedZip, showFlags, status,
    onSelect: (zip, keyboard) => selectZip(zip, keyboard),
    headers: ["ZIP", "Scored routine visits", "Context", "On map"],
    table: tableRows,
    csv: tableRows,
  });
  if (refocus) {
    const shape = $("map-chart").querySelector(`[data-zip="${selectedZip}"]`);
    if (shape) {
      $("map-chart").querySelectorAll("[data-tooltip]").forEach(node => node.setAttribute("tabindex", "-1"));
      shape.setAttribute("tabindex", "0");
      shape.focus();
    }
  }
}

function selectZip(zip, refocusMap = false) {
  if (!zipByCode.has(zip)) return;
  selectedZip = zip;
  $("zip-select").value = zip;
  showZip();
  showMap(refocusMap);
  showIncome();
}

function refreshZipFilters() {
  active = sliceFor($("facility-filter").value, $("risk-filter").value);
  showZip();
  showZipTable();
  showMap();
}

function showOutcomes() {
  const outcome = data.reinspection;
  // Notebook cell “Re-inspection outcomes, censoring and worst case” records these
  // rounded coverage rates. The exact scored follow-up count was not printed.
  const recordedShare = 96.5;
  const scoredShare = 95.6;
  const rows = [
    { label: "Pass", rate: outcome.pass, color: "#6f6dc0" },
    { label: "Pass with conditions", rate: outcome.conditions, color: "#e6b86d" },
    { label: "Fail again", rate: outcome.fail, color: "#dc8b87" },
  ];
  $("follow-up-cohort").textContent = `The saved analysis followed ${count(outcome.eligible_failures)} failures with a full 180-day window. ${percent(recordedShare)} had a first re-inspection record and ${percent(scoredShare)} had a scored first re-inspection. The median time to a scored next visit was ${count(outcome.median_days)} days.`;
  setChart("outcome", {
    title: "First re-inspection outcomes",
    subtitle: `Saved notebook analysis · ${count(outcome.eligible_failures)} eligible failures · ${percent(scoredShare)} with a scored first follow-up`,
    filename: "chicago-first-reinspection-outcomes",
    rows,
    headers: ["Outcome", "Share of scored first follow-ups (%)", "Eligible failures", "With a scored first follow-up (%)", "Median days"],
    table: rows.map(d => [d.label, percent(d.rate), count(outcome.eligible_failures), percent(scoredShare), count(outcome.median_days)]),
    csv: rows.map(d => [d.label, d.rate, outcome.eligible_failures, scoredShare, outcome.median_days]),
  });
}

function showTrend() {
  const rows = data.periods.map((d, i) => ({ ...d, provisional: i === data.periods.length - 1 }));
  const peak = rows.reduce((highest, d) => d.rate > highest.rate ? d : highest);
  const last = rows.at(-1);
  $("trend-caption").textContent = `Top: routine fail rate. Compare the ${peak.period} peak (${percent(peak.rate)}) with ${rows[0].period} (${percent(rows[0].rate)}) and ${last.period} (${percent(last.rate)}). Bottom: number of inspections per period; periods cover one or two years. ${last.period} is provisional because it ends at the export cutoff and late results may still post.`;
  setChart("trend", {
    title: "Routine fail rate and inspection volume",
    subtitle: `Dashboard export · Routine first visits through ${dateLabel(data.meta.frozen_through)}`,
    filename: "chicago-routine-time-trend",
    rows,
    headers: ["Period", "Scored routine visits", "Fail rate (%)", "Provisional"],
    table: rows.map(d => [d.provisional ? `${d.period} (provisional)` : d.period, count(d.inspections), percent(d.rate), d.provisional ? "Yes" : "No"]),
    csv: rows.map(d => [d.period, d.inspections, d.rate, d.provisional ? "Yes" : "No"]),
  });
}

function linearFit(rows) {
  if (rows.length < 3) return [];
  const xMean = rows.reduce((sum, d) => sum + d.income, 0) / rows.length;
  const yMean = rows.reduce((sum, d) => sum + d.rate, 0) / rows.length;
  const xVariance = rows.reduce((sum, d) => sum + (d.income - xMean) ** 2, 0);
  if (!xVariance) return [];
  const covariance = rows.reduce((sum, d) => sum + (d.income - xMean) * (d.rate - yMean), 0);
  const slope = covariance / xVariance;
  const incomes = rows.map(d => d.income);
  return [Math.min(...incomes), Math.max(...incomes)].map(income => ({
    income, rate: yMean + slope * (income - xMean),
  }));
}

// Share of ZIP-to-ZIP variation in fail rate explained by a straight-line fit on income.
function rSquared(rows) {
  if (rows.length < 3) return null;
  const xMean = rows.reduce((sum, d) => sum + d.income, 0) / rows.length;
  const yMean = rows.reduce((sum, d) => sum + d.rate, 0) / rows.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (const d of rows) {
    sxy += (d.income - xMean) * (d.rate - yMean);
    sxx += (d.income - xMean) ** 2;
    syy += (d.rate - yMean) ** 2;
  }
  return sxx && syy ? (sxy * sxy) / (sxx * syy) : null;
}

function incomeRows(facility) {
  return sliceFor(facility, "All").zips.map(d => {
    const { income, income_moe } = zipByCode.get(d.zip);
    return { ...d, income, income_moe };
  }).filter(d => d.inspections >= 30 && d.income > 0);
}

function showIncome() {
  const facility = $("income-facility").value;
  const facilityLabel = filterLabels(facility, "All")[0];
  const slice = sliceFor(facility, "All");
  const rows = incomeRows(facility);
  const fit = linearFit(rows);
  const r2 = rSquared(rows);
  const sample = rows.reduce((sum, d) => sum + d.inspections, 0);
  const releaseNote = data.meta.acs_release
    ? `Census income source: ${data.meta.acs_release}.`
    : "The bundled income release was not recorded.";
  let fitNote = "A fit requires at least three ZIPs and variation in income.";
  if (fit.length && r2 != null) {
    const change = 10000 * (fit[1].rate - fit[0].rate) / (fit[1].income - fit[0].income);
    const direction = change < 0 ? "lower" : "higher";
    const changeText = Math.abs(change) < .05 ? "nearly flat" : `${Math.abs(change).toFixed(1)} percentage points ${direction} per $10,000 of income`;
    fitNote = `Income explains about ${Math.round(100 * r2)}% of ZIP-to-ZIP variation (${count(rows.length)} ZIPs). The fitted fail rate is ${changeText}; each ZIP has equal weight.`;
  }
  let restaurantNote = "";
  if (facility !== "Restaurant" && data.facilities.includes("Restaurant")) {
    const restaurantR2 = rSquared(incomeRows("Restaurant"));
    if (restaurantR2 != null && r2 != null && restaurantR2 < r2) {
      restaurantNote = ` The pattern is weaker within restaurants alone (about ${Math.round(100 * restaurantR2)}%).`;
    }
  } else if (facility === "Restaurant") {
    const allR2 = rSquared(incomeRows("All"));
    if (allR2 != null && r2 != null && r2 < allR2) restaurantNote = ` That is weaker than across all facilities (about ${Math.round(100 * allR2)}%).`;
  }
  const plotted = rows.some(d => d.zip === selectedZip);
  const selectedNote = plotted
    ? `ZIP ${selectedZip} is outlined.`
    : `ZIP ${selectedZip} is not plotted (it needs at least 30 visits and a matched income estimate).`;
  $("income-caption").textContent = `${fitNote}${restaurantNote} This is an association, not a cause: income describes residents, not the businesses inspected. ${selectedNote} ${count(sample)} routine visits; ZIPs need at least 30 visits and a matched income estimate. ${releaseNote}`;
  setChart("income", {
    title: "ZIP income and routine fail rate",
    subtitle: `Dashboard export · ${facilityLabel} · ${count(rows.length)} eligible ZIPs${r2 == null ? "" : ` · R² ${r2.toFixed(2)}`}`,
    filename: "chicago-income-and-routine-fail-rate",
    empty: "No ZIPs meet the chart criteria.",
    rows, fit, selected: selectedZip, cityRate: slice.city_rate,
    headers: ["ZIP", "Facility", "Income (USD)", "Census income margin of error (USD)", "Scored routine visits", "Fail rate (%)", "95% low (%)", "95% high (%)"],
    table: rows.map(d => [
      d.zip, facilityLabel, money(d.income), d.income_moe == null ? empty : money(d.income_moe),
      count(d.inspections), percent(d.rate), d.low == null ? empty : percent(d.low),
      d.high == null ? empty : percent(d.high),
    ]),
    csv: rows.map(d => [d.zip, facilityLabel, d.income, d.income_moe, d.inspections, d.rate, d.low, d.high]),
  });
}

function showProvenance() {
  const { meta } = data;
  const retrieval = meta.retrieved_at
    ? `The City extract was retrieved on ${dateLabel(meta.retrieved_at)}.`
    : "The original export did not record when the City extract was retrieved.";
  $("dashboard-provenance").textContent = `The dashboard export includes ${count(meta.records)} scored visits, including ${count(meta.routine)} routine first visits across ${count(data.zips.length)} ZIPs. Its study window begins in ${data.years[0].year} and uses an inspection-date cutoff of ${dateLabel(meta.frozen_through)}. ${retrieval}`;
  const unmatched = data.zips.filter(d => !(d.income > 0));
  const matched = data.zips.length - unmatched.length;
  const dropped = unmatched.reduce((sum, d) => sum + d.inspections, 0);
  const release = meta.acs_release ? `The export records the source as ${meta.acs_release}.` : "The bundled export does not record its ACS release.";
  const visits = unmatched.length
    ? `${count(dropped)} routine visits across unmatched ZIPs (${unmatched.map(d => d.zip).join(", ")}) remain in ZIP and Chicago rates and are excluded from the income scatterplot.`
    : "Every routine ZIP has a matched estimate.";
  const source = meta.acs_source ?? "Census Reporter";
  $("income-provenance").textContent = `Income estimates use ACS table B19013 via ${source}. The export joins estimates and margins of error by five-digit ZIP/ZCTA code, with ${count(matched)} of ${count(data.zips.length)} routine ZIPs matched. ${visits} ${release}`;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Let browsers resolve the object URL before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("download-status").textContent = `Download started. ${filename}`;
}

function downloadCsv(filename, headers, rows) {
  const csv = [headers, ...rows].map(row => row.map(value => {
    return `"${String(value ?? "").replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  download(new Blob([csv + "\r\n"], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}

async function downloadChart(key, model) {
  // Render at print width so exports remain readable on a phone.
  const width = 820;
  const top = 75;
  const graphic = document.createElementNS(svgNamespace, "svg");
  const chart = document.createElementNS(svgNamespace, "svg");
  const height = top + drawChart(key, chart, width, model);
  graphic.setAttribute("width", width);
  graphic.setAttribute("height", height);
  graphic.setAttribute("viewBox", `0 0 ${width} ${height}`);
  graphic.setAttribute("font-family", "Arial, sans-serif");
  const background = document.createElementNS(svgNamespace, "rect");
  background.setAttribute("width", width);
  background.setAttribute("height", height);
  background.setAttribute("fill", "white");
  graphic.append(background);
  [[model.title, 30, 23], [model.subtitle, 53, 14]].forEach(([label, y, size]) => {
    const text = document.createElementNS(svgNamespace, "text");
    text.setAttribute("x", 16);
    text.setAttribute("y", y);
    text.setAttribute("font-size", size);
    text.setAttribute("fill", "#273249");
    text.textContent = label;
    graphic.append(text);
  });
  chart.setAttribute("y", top);
  graphic.append(chart);
  const xml = new XMLSerializer().serializeToString(graphic);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));

  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!png) throw new Error("Canvas could not encode the chart.");
    download(png, `${model.filename}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function attachDownloads() {
  document.querySelectorAll("[data-chart]").forEach(button => {
    button.addEventListener("click", async () => {
      const { chart, format } = button.dataset;
      const { model } = chartViews.get(chart);
      if (format === "csv") {
        downloadCsv(model.filename, model.headers, model.csv);
        return;
      }
      try {
        await downloadChart(chart, model);
      } catch (error) {
        const status = $("download-status");
        status.classList.remove("sr-only");
        status.classList.add("download-error");
        status.textContent = "The chart image could not be saved. Try the CSV download.";
        console.error("Chart export failed", error);
      }
    });
  });
  $("download-csv").addEventListener("click", () => {
    const filters = filterLabels($("facility-filter").value, $("risk-filter").value);
    const headers = ["ZIP", "Routine inspections", "Distinct licenses", "Fail rate (%)", "95% low (%)", "95% high (%)", "Context", "Chicago fail rate (%)", "Facility", "Risk"];
    const rows = matchingZips.map(d => [
      d.zip, d.inspections, d.businesses, d.rate, d.low, d.high, zipStatus(d), active.city_rate, ...filters,
    ]);
    downloadCsv("chicago-routine-zip-summary", headers, rows);
  });
}

async function init() {
  try {
    const shapesRequest = fetch("./data/chicago_zips.geojson")
      .then(reply => reply.ok ? reply.json() : null)
      .catch(() => null);
    const response = await fetch("./data/dashboard.json");
    if (!response.ok) throw new Error(`Data response: ${response.status}`);
    data = await response.json();
    zipShapes = await shapesRequest;
    if (!zipShapes?.features) console.warn("ZIP boundaries unavailable; the map is hidden.");
    if (!data.slices || !data.zips?.length || !window.d3) throw new Error("Dashboard assets are incomplete.");

    zipByCode = new Map(data.zips.map(d => [d.zip, d]));
    const codes = [...zipByCode.keys()].sort();
    selectedZip = zipByCode.has("60617") ? "60617" : codes[0];
    const facilities = [["All", "All facilities"], ...data.facilities.map(d => [d, d])];
    populateSelect("zip-select", codes.map(zip => [zip, `ZIP ${zip}`]));
    populateSelect("facility-filter", facilities);
    populateSelect("risk-filter", [["All", "All risk levels"], ...data.risks.map(d => [d, d])]);
    populateSelect("income-facility", facilities);
    $("zip-select").value = selectedZip;
    $("reset-filters").disabled = false;
    $("table-search").disabled = false;
    $("zip-select").addEventListener("change", event => selectZip(event.target.value));
    ["facility-filter", "risk-filter"].forEach(id => $(id).addEventListener("change", refreshZipFilters));
    $("reset-filters").addEventListener("click", () => {
      $("facility-filter").value = "All";
      $("risk-filter").value = "All";
      refreshZipFilters();
    });
    $("table-search").addEventListener("input", showZipTable);
    $("income-facility").addEventListener("change", showIncome);
    $("map-flags").disabled = false;
    $("map-flags").addEventListener("change", () => showMap());

    showOverview();
    showTypes();
    refreshZipFilters();
    showOutcomes();
    showTrend();
    showIncome();
    showProvenance();
    attachDownloads();
  } catch (error) {
    $("source-note").textContent = "The dashboard assets could not be loaded. Open the site over HTTP and check that its data and script files are available.";
    console.error("Unable to initialize dashboard", error);
  }
}

init();
