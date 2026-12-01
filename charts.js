/* SVG renderers shared by the dashboard and PNG exports. */
const d3 = window.d3;
const ink = "#273249";
const muted = "#526073";
const lavender = "#6f6dc0";
const lightLavender = "#c5c7db";
const gold = "#926421";
const grid = "#e3e7ee";
const number = new Intl.NumberFormat("en-US");
const percentage = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1, maximumFractionDigits: 1,
});
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

export const count = value => number.format(value);
export const money = value => dollars.format(value);
export const percent = value => `${percentage.format(value)}%`;
export const range = row => row.low == null ? "Unavailable" : `${percent(row.low)}–${percent(row.high)}`;

function text(svg, x, y, content, options = {}) {
  return svg.append("text")
    .attr("x", x).attr("y", y).attr("fill", options.color ?? ink)
    .attr("text-anchor", options.anchor ?? "start")
    .attr("font-size", options.size ?? 13)
    .attr("font-weight", options.bold ? 700 : 400)
    .text(content);
}

function axis(svg, generator, x, y) {
  const group = svg.append("g").attr("transform", `translate(${x},${y})`).call(generator);
  group.selectAll(".tick line").attr("stroke", grid);
  group.selectAll(".tick text").attr("font-size", 11).attr("fill", muted);
  group.select(".domain").attr("stroke", "#b0b9c7");
}

function mark(selection, description) {
  selection.attr("data-tooltip", description);
  return selection;
}

function rateAxis(svg, x, left, bottom, height, compact) {
  axis(svg, d3.axisBottom(x).ticks(compact ? 4 : 6)
    .tickFormat(value => `${value}%`).tickSize(-height).tickPadding(8), 0, bottom);
  text(svg, (left + x.range()[1]) / 2, bottom + 40, "Scored visits with a Fail result (%)",
    { anchor: "middle", bold: true, size: 12 });
}

function drawTypes(svg, width, rows) {
  const left = 14;
  const right = width - 16;
  // Compact layout: about 210px tall so the type chart stays a supporting view.
  const bottom = 160;
  const x = d3.scaleLinear([0, Math.min(100, Math.max(40, d3.max(rows, d => d.rate) + 5))], [left, right]).nice();
  const bands = d3.scaleBand(rows.map(d => d.label), [2, bottom - 4]).paddingInner(.12);
  rateAxis(svg, x, left, bottom, bottom - 2, width < 430);

  const bars = svg.selectAll(".type-mark").data(rows, d => d.label).join("g")
    .attr("class", "type-mark").attr("transform", d => `translate(0,${bands(d.label)})`);
  mark(bars, d => `${d.label}. ${percent(d.rate)} failed out of ${count(d.inspections)} scored visits.`);
  bars.append("rect").attr("x", left - 3).attr("y", 0)
    .attr("width", right - left + 6).attr("height", 27).attr("fill", "transparent").attr("class", "mark-hit");
  bars.append("rect").attr("x", left).attr("y", 15).attr("height", 9).attr("rx", 2)
    .attr("width", d => x(d.rate) - x(0))
    .attr("fill", d => d.kind === "Routine" ? lavender : lightLavender);
  bars.each(function (d) {
    const group = d3.select(this);
    text(group, left, 11, d.label, { bold: true, size: width < 390 ? 10 : 11.5 });
    text(group, right, 11, `${percent(d.rate)} · ${count(d.inspections)} visits`,
      { anchor: "end", size: width < 390 ? 10 : 11.5 });
  });
  return 210;
}

function drawZip(svg, width, rows) {
  const left = 18;
  const right = width - 18;
  const bottom = 190;
  const largest = d3.max(rows, d => Math.max(d.rate ?? 0, d.high ?? 0));
  const upper = Math.min(100, Math.max(50, Math.ceil((largest + 4) / 10) * 10));
  const x = d3.scaleLinear([0, upper], [left, right]);
  rateAxis(svg, x, left, bottom, bottom - 15, width < 430);

  const city = rows[1];
  svg.selectAll(".benchmark").data(city.rate == null ? [] : [city]).join("line")
    .attr("x1", d => x(d.rate)).attr("x2", d => x(d.rate))
    .attr("y1", 26).attr("y2", bottom).attr("stroke", gold)
    .attr("stroke-dasharray", "4 5").attr("stroke-width", 1.5);

  const groups = svg.selectAll(".zip-mark").data(rows, d => d.label).join("g")
    .attr("class", "zip-mark").attr("transform", (_, index) => `translate(0,${index * 82})`);
  mark(groups, d => {
    if (d.rate == null) return `${d.label}. No scored routine visits match.`;
    const interval = d.low == null ? "" : ` 95% range ${range(d)}.`;
    const licenses = d.businesses == null ? "" : ` ${count(d.businesses)} distinct licenses.`;
    return `${d.label}. ${percent(d.rate)} of ${count(d.inspections)} visits failed.${licenses}${interval}`;
  });
  groups.append("rect").attr("x", left - 6).attr("y", 12)
    .attr("width", right - left + 12).attr("height", 66).attr("fill", "transparent").attr("class", "mark-hit");
  groups.each(function (row, index) {
    const group = d3.select(this);
    text(group, left, 26, row.label, { bold: true });
    text(group, right, 26, row.rate == null ? "No visits" : `${percent(row.rate)} · ${count(row.inspections)} visits`,
      { anchor: "end", size: width < 390 ? 11 : 13 });
    if (row.rate == null) return;
    if (row.low != null && row.high != null) {
      group.append("line").attr("x1", x(row.low)).attr("x2", x(row.high))
        .attr("y1", 56).attr("y2", 56).attr("stroke", lavender).attr("stroke-width", 3);
      group.selectAll(".interval-end").data([row.low, row.high]).join("line")
        .attr("x1", x).attr("x2", x).attr("y1", 48).attr("y2", 64)
        .attr("stroke", lavender).attr("stroke-width", 2);
    }
    group.append("path")
      .attr("d", d3.symbol().type(index ? d3.symbolDiamond : d3.symbolCircle).size(160)())
      .attr("transform", `translate(${x(row.rate)},56)`)
      .attr("fill", index ? gold : lavender).attr("stroke", "white").attr("stroke-width", 1.5);
  });
  text(svg, left, 250, "Dot and whisker show the ZIP and its 95% range", { color: muted, size: 10 });
  text(svg, left, 268, "Diamond and dashed line show Chicago", { color: muted, size: 10 });
  return 279;
}

function drawOutcomes(svg, width, rows) {
  const center = width / 2;
  const arc = d3.arc().innerRadius(62).outerRadius(89);
  const slices = d3.pie().sort(null).value(d => d.rate).padAngle(.022)(rows);
  const series = svg.append("g").attr("transform", `translate(${center},104)`);
  const wedges = series.selectAll("path").data(slices, d => d.data.label).join("path")
    .attr("d", arc).attr("fill", d => d.data.color).attr("class", "mark-hit");
  mark(wedges, d => `${d.data.label}. ${percent(d.data.rate)} of scored first follow-ups.`);
  text(svg, center, 105, percent(rows[0].rate + rows[1].rate), { anchor: "middle", bold: true, size: 26 });
  text(svg, center, 125, "Pass or conditional pass", { anchor: "middle", size: 10 });
  rows.forEach((row, index) => {
    const y = 218 + index * 22;
    svg.append("circle").attr("cx", 16).attr("cy", y - 4).attr("r", 5).attr("fill", row.color);
    text(svg, 30, y, row.label);
    text(svg, width - 16, y, percent(row.rate), { anchor: "end", bold: true });
  });
  return 278;
}

function drawTrend(svg, width, rows) {
  const left = 43;
  const right = width - 15;
  const upperBottom = 160;
  const lowerTop = 219;
  const lowerBottom = 310;
  const x = d3.scaleBand(rows.map(d => d.period), [left, right]).padding(.24);
  const xCenter = d => x(d.period) + x.bandwidth() / 2;
  const y = d3.scaleLinear([0, d3.max(rows, d => d.rate) + 3], [upperBottom, 32]).nice();
  const volume = d3.scaleLinear([0, d3.max(rows, d => d.inspections) + 1000], [lowerBottom, lowerTop]).nice(3);

  svg.selectAll(".provisional-band").data(rows.filter(d => d.provisional)).join("rect")
    .attr("x", d => xCenter(d) - x.step() / 2).attr("y", 26)
    .attr("width", x.step()).attr("height", lowerBottom - 26).attr("fill", "#f8f1e4");
  text(svg, left, 17, "Routine fail rate (%)", { bold: true });
  text(svg, left, 202, "Inspections per period (scored routine visits)", { bold: true, size: 12 });
  axis(svg, d3.axisLeft(y).ticks(4).tickFormat(v => `${v}%`).tickSize(left - right), left, 0);
  axis(svg, d3.axisLeft(volume).ticks(3).tickFormat(d3.format("~s")).tickSize(left - right), left, 0);
  axis(svg, d3.axisBottom(x).tickSize(0).tickPadding(8), 0, lowerBottom);
  text(svg, (left + right) / 2, 353, "Inspection period (years)", { anchor: "middle", bold: true, size: 12 });
  rows.filter(d => d.provisional).forEach(d => {
    text(svg, xCenter(d), 40, "Provisional", { anchor: "middle", color: gold, size: 10, bold: true });
    text(svg, xCenter(d), lowerBottom + 30, "provisional", { anchor: "middle", color: gold, size: 9.5 });
  });
  text(svg, left, 378, "Shaded 2025–26 period is provisional: recent results may still post", { color: muted, size: 11 });

  svg.append("path").datum(rows).attr("d", d3.line().x(xCenter).y(d => y(d.rate)))
    .attr("fill", "none").attr("stroke", lavender).attr("stroke-width", 2.5);
  const periods = svg.selectAll(".trend-mark").data(rows, d => d.period).join("g").attr("class", "trend-mark");
  mark(periods, d => `${d.period}${d.provisional ? " (provisional)" : ""}. ${percent(d.rate)} failed out of ${count(d.inspections)} routine visits.`);
  periods.append("rect").attr("x", d => xCenter(d) - x.step() / 2).attr("y", 29)
    .attr("width", x.step()).attr("height", lowerBottom - 29).attr("fill", "transparent").attr("class", "mark-hit");
  periods.append("rect").attr("x", d => x(d.period)).attr("y", d => volume(d.inspections))
    .attr("width", x.bandwidth()).attr("height", d => lowerBottom - volume(d.inspections))
    .attr("fill", lightLavender).attr("rx", 2);
  periods.append("circle").attr("cx", xCenter).attr("cy", d => y(d.rate)).attr("r", 5.5)
    .attr("fill", lavender).attr("stroke", "white").attr("stroke-width", 1.5);
  periods.each(function (d) {
    const group = d3.select(this);
    text(group, xCenter(d), y(d.rate) - 11, percent(d.rate),
      { anchor: "middle", size: 10 });
    text(group, xCenter(d), volume(d.inspections) - 5, count(d.inspections),
      { anchor: "middle", size: 10 });
  });
  return 389;
}

function drawIncome(svg, width, rows, fit, model = {}) {
  const left = 43;
  const right = width - 17;
  const top = 31;
  const bottom = 280;
  const cityRate = model.cityRate;
  const x = d3.scaleLinear(d3.extent(rows, d => d.income), [left + 9, right - 9]).nice();
  const yMax = Math.max(42, d3.max(rows, d => d.rate) + 4, d3.max(fit, d => d.rate) ?? 0, (cityRate ?? 0) + 4);
  const y = d3.scaleLinear([0, Math.min(100, yMax)], [bottom, top]).nice();
  const size = d3.scaleSqrt([0, d3.max(rows, d => d.inspections)], [3, 9]);
  text(svg, left, 17, "Routine fail rate (%)", { bold: true });
  axis(svg, d3.axisLeft(y).ticks(5).tickFormat(v => `${v}%`).tickSize(left - right), left, 0);
  axis(svg, d3.axisBottom(x).ticks(width < 390 ? 3 : 5).tickFormat(v => `$${d3.format("~s")(v)}`).tickPadding(7), 0, bottom);
  text(svg, (left + right) / 2, 326, "Median household income (US dollars)", { anchor: "middle", bold: true, size: 12 });
  const legend = ["Larger dots represent more visits"];
  if (cityRate != null) {
    svg.append("line").attr("class", "city-line")
      .attr("x1", left).attr("x2", right).attr("y1", y(cityRate)).attr("y2", y(cityRate))
      .attr("stroke", ink).attr("stroke-opacity", .7).attr("stroke-dasharray", "3 4").attr("stroke-width", 1.3);
    legend.push(`Dashed line shows the citywide routine fail rate (${percent(cityRate)})`);
  }
  if (fit.length) {
    svg.append("path").datum(fit)
      .attr("d", d3.line().x(d => x(d.income)).y(d => y(Math.max(0, Math.min(100, d.rate)))))
      .attr("stroke", gold).attr("stroke-width", 1.8).attr("fill", "none");
    legend.push("Gold line shows the ZIP-level linear fit");
  }
  if (rows.some(d => d.zip === model.selected)) legend.push(`Outlined dot is the selected ZIP, ${model.selected}`);
  legend.forEach((line, index) => text(svg, left, 349 + index * 19, line, { color: muted, size: 11 }));

  const ordered = [...rows].sort((a, b) => (a.zip === model.selected) - (b.zip === model.selected));
  const points = svg.selectAll(".income-mark").data(ordered, d => d.zip).join("g")
    .attr("class", "income-mark").attr("transform", d => `translate(${x(d.income)},${y(d.rate)})`);
  mark(points, d => {
    const margin = d.income_moe == null ? "" : ` ± ${money(d.income_moe)} Census margin of error`;
    const chosen = d.zip === model.selected ? " Selected ZIP." : "";
    return `ZIP ${d.zip}.${chosen} Income ${money(d.income)}${margin}. ${percent(d.rate)} failed, 95% range ${range(d)}, ${count(d.inspections)} visits.`;
  });
  points.append("circle").attr("r", d => Math.max(size(d.inspections), 8))
    .attr("fill", "transparent").attr("class", "mark-hit");
  points.append("circle").attr("r", d => size(d.inspections) + (d.zip === model.selected ? 2 : 0))
    .attr("fill", d => d.zip === model.selected ? "#efc46f" : lavender)
    .attr("fill-opacity", d => d.zip === model.selected ? 1 : .72)
    .attr("stroke", d => d.zip === model.selected ? ink : "white")
    .attr("stroke-width", d => d.zip === model.selected ? 2.2 : 1.1);
  points.append("text").attr("class", "point-label")
    .attr("x", d => size(d.inspections) + 2.5).attr("y", 3)
    .attr("font-size", d => d.zip === model.selected ? 11 : width < 500 ? 7.5 : 8.5)
    .attr("font-weight", d => d.zip === model.selected ? 800 : 400)
    .attr("fill", d => d.zip === model.selected ? ink : muted)
    .attr("fill-opacity", d => d.zip === model.selected ? 1 : .8)
    .attr("pointer-events", "none")
    .text(d => d.zip);
  return 349 + legend.length * 19;
}

export const mapColors = {
  neutral: "#c9c8e2",
  low: "#e3e3e6",
  selected: "#efc46f",
  above: "#c99484",
  within: "#d9d7e6",
  below: "#8fb0aa",
};

function mapFill(row, model) {
  if (!row || row.inspections < 30) return mapColors.low;
  if (!model.showFlags) return mapColors.neutral;
  return mapColors[row.flag] ?? mapColors.neutral;
}

function drawMap(svg, width, rows, _fit, model) {
  const mapHeight = Math.min(Math.round(width * 1.12), 560);
  const geo = { type: "FeatureCollection", features: rows };
  const projection = d3.geoMercator().fitExtent([[6, 6], [width - 6, mapHeight - 6]], geo);
  const path = d3.geoPath(projection);
  const byZip = model.byZip;
  const ordered = [...rows].sort((a, b) => (a.id === model.selected) - (b.id === model.selected));
  const shapes = svg.selectAll(".map-mark").data(ordered, d => d.id).join("path")
    .attr("class", "map-mark mark-hit")
    .attr("data-zip", d => d.id)
    .attr("d", path)
    .attr("fill", d => d.id === model.selected ? mapColors.selected : mapFill(byZip.get(d.id), model))
    .attr("stroke", d => d.id === model.selected ? ink : "#fff")
    .attr("stroke-width", d => d.id === model.selected ? 2.4 : .8)
    .attr("stroke-linejoin", "round");
  mark(shapes, d => {
    const row = byZip.get(d.id);
    const chosen = d.id === model.selected ? " Selected." : " Press Enter to select.";
    if (!row) return `ZIP ${d.id}. No matching routine visits.${chosen}`;
    const status = row.inspections < 30 ? "low count" : model.showFlags ? model.status(row).toLowerCase() : `${percent(row.rate)} failed`;
    return `ZIP ${d.id}. ${count(row.inspections)} visits, ${status}.${chosen}`;
  });
  if (model.onSelect) {
    shapes.on("click.select", (event, d) => model.onSelect(d.id, false))
      .on("keydown.select", (event, d) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          model.onSelect(d.id, true);
        }
      });
  }

  const legend = [["Selected ZIP", mapColors.selected]];
  if (model.showFlags) {
    legend.push(["Range above Chicago", mapColors.above], ["Overlaps Chicago", mapColors.within], ["Range below Chicago", mapColors.below]);
  } else {
    legend.push(["30+ visits", mapColors.neutral]);
  }
  legend.push(["Fewer than 30 visits", mapColors.low]);
  let x = 8;
  let y = mapHeight + 16;
  legend.forEach(([label, color]) => {
    const itemWidth = 22 + label.length * 6.2;
    if (x + itemWidth > width - 8) { x = 8; y += 20; }
    svg.append("rect").attr("x", x).attr("y", y - 9).attr("width", 12).attr("height", 12).attr("rx", 2)
      .attr("fill", color).attr("stroke", label === "Selected ZIP" ? ink : "#9aa3b2").attr("stroke-width", 1);
    text(svg, x + 17, y + 1, label, { color: muted, size: 10.5 });
    x += itemWidth + 10;
  });
  return y + 14;
}

const renderers = { type: drawTypes, zip: drawZip, outcome: drawOutcomes, trend: drawTrend, income: drawIncome, map: drawMap };

export function drawChart(key, svgNode, width, model) {
  const svg = d3.select(svgNode);
  svg.selectAll("*").remove();
  svg.append("title").text(model.title);
  svg.attr("font-family", "Arial, sans-serif").attr("role", "group")
    .attr("aria-label", model.title + (model.rows.length ? ". Use arrow keys to explore chart marks." : ""));
  const height = model.rows.length ? renderers[key](svg, width, model.rows, model.fit, model) : 104;
  if (!model.rows.length) {
    text(svg, width / 2, 55, model.empty, { anchor: "middle", color: muted, size: 12 });
  }
  svg.attr("viewBox", `0 0 ${width} ${height}`).attr("width", width).attr("height", height);
  return height;
}

export function addChartTooltips(root, svg, tooltip) {
  const marks = d3.select(svg).selectAll("[data-tooltip]");
  const hide = () => { tooltip.hidden = true; };
  function show(event) {
    const element = event.currentTarget;
    tooltip.textContent = element.dataset.tooltip;
    tooltip.hidden = false;
    const rootBox = root.getBoundingClientRect();
    const markBox = element.getBoundingClientRect();
    const fromPointer = event.type.startsWith("pointer");
    const x = fromPointer ? event.clientX : markBox.left + markBox.width / 2;
    const y = fromPointer ? event.clientY : markBox.bottom;
    tooltip.style.left = `${Math.max(0, Math.min(x - rootBox.left + 9, rootBox.width - tooltip.offsetWidth))}px`;
    tooltip.style.top = `${Math.max(0, Math.min(y - rootBox.top + 12, rootBox.height - tooltip.offsetHeight))}px`;
  }
  const nodes = marks.nodes();
  marks.attr("tabindex", (_, index) => index === 0 ? 0 : -1)
    .attr("role", "img").attr("aria-label", function () { return this.dataset.tooltip; })
    .on("pointerenter pointermove focus", show)
    .on("pointerleave", event => { if (document.activeElement !== event.currentTarget) hide(); })
    .on("blur", hide)
    .on("keydown", event => {
      const current = nodes.indexOf(event.currentTarget);
      let next;
      switch (event.key) {
        case "Escape": hide(); return;
        case "ArrowDown":
        case "ArrowRight": next = Math.min(current + 1, nodes.length - 1); break;
        case "ArrowUp":
        case "ArrowLeft": next = Math.max(current - 1, 0); break;
        case "Home": next = 0; break;
        case "End": next = nodes.length - 1; break;
        default: return;
      }
      event.preventDefault();
      nodes[current].setAttribute("tabindex", "-1");
      nodes[next].setAttribute("tabindex", "0");
      nodes[next].focus();
    });
}
