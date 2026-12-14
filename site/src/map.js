// Map drawing (T022, T027 to T029, T059, T067 to T069). Every beat renders from its own state,
// so scrolling back restores it with nothing left over from later beats (spec Story 2,
// scenario 4). Direction C styling: sign-chip labels, a flat ground behind the route map, and a
// hatch for tracts with no band (handoff sections 4 and 5).
import { geoPath, geoTransverseMercator, select } from "d3";
import { feature, mesh } from "topojson-client";
import { clockMinutes, formatMinutes, shortPlace } from "./format.js";

export const BAND_LABELS = {
  lt30: "Under 30 minutes",
  "30to60": "30 to 60 minutes",
  "60to90": "60 to 90 minutes",
  ge90: "90 minutes or more",
};

function wiProjection(stateFeature, width, height, pad = 12) {
  return geoTransverseMercator()
    .rotate([90, 0])
    .fitExtent([[pad, pad], [width - pad, height - pad]], stateFeature);
}

export function drawLocator(svgEl, context, northwoods) {
  const svg = select(svgEl);
  const width = 240;
  const height = 252;
  svg.attr("viewBox", `0 0 ${width} ${height}`);
  const state = feature(context, context.objects.state);
  const counties = feature(context, context.objects.counties).features;
  const path = geoPath(wiProjection(state, width, height, 6));
  const set = new Set(northwoods);
  svg.selectAll("path.county").data(counties).join("path")
    .attr("class", (d) => `county${set.has(d.properties.NAME) ? " county--northwoods" : ""}`)
    .attr("d", path);
  svg.append("path").datum(state).attr("d", path).attr("class", "state");
}

// Cumulative-length slicing, so a partly drawn route needs no dash tricks.
function partialLine(points, fraction) {
  if (fraction >= 1) return points;
  const seg = [0];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    seg.push(seg[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  const target = seg[seg.length - 1] * Math.max(0, fraction);
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (seg[i] <= target) { out.push(points[i]); continue; }
    const t = (target - seg[i - 1]) / (seg[i] - seg[i - 1] || 1);
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    break;
  }
  return out;
}

export function createStoryMap(svgEl, { context, tracts, routes, story, tooltipEl, finderInset = () => 0 }) {
  const svg = select(svgEl);
  const state = feature(context, context.objects.state);
  const counties = feature(context, context.objects.counties);
  const countyLines = mesh(context, context.objects.counties, (a, b) => a !== b);
  const roads = feature(context, context.objects.roads);
  const clinics = feature(context, context.objects.clinics).features;
  const tractObj = Object.values(tracts.objects)[0];
  const tractFeatures = feature(tracts, tractObj).features;
  const [beat1, beat2] = story.beats;
  const route1 = routes[0].features[0].geometry.coordinates;
  const route2 = routes[1].features[0].geometry.coordinates;
  const northwoods = new Set(story.northwoods_counties);
  const tooltip = select(tooltipEl);
  // On phones the finder card covers the bottom of the screen, so the finder step draws the state
  // in the space left above it. finderInset() is the card's height in pixels (T077).
  const phone = window.matchMedia("(max-width: 760px)");

  // Tracts with no band (open water, no residents) get a fine pine hatch, so they never read
  // as the lightest band (Dave's decision, 2026-12-14; T062).
  const defs = svg.append("defs");
  const hatch = defs.append("pattern").attr("id", "hatch-none")
    .attr("patternUnits", "userSpaceOnUse").attr("width", 5).attr("height", 5)
    .attr("patternTransform", "rotate(45)");
  hatch.append("rect").attr("width", 5).attr("height", 5).attr("class", "hatch__ground");
  hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 5).attr("class", "hatch__line");

  const layers = {};
  for (const name of ["ground", "tracts", "counties", "roads", "state", "routes", "clinics", "labels"]) {
    layers[name] = svg.append("g").attr("class", `layer layer--${name}`);
  }

  let width = 0;
  let height = 0;
  let bottom = 0; // lowest y the state and its labels may use
  let projection;
  let path;
  let current = { beat: 0, progress: 0, pick: null };

  function project(coords) { return coords.map((c) => projection(c)); }

  function fitTo(geojson, limit = height) {
    bottom = limit;
    const pad = Math.min(width, height) * 0.08;
    projection = wiProjection(state, width, limit, pad);
    if (geojson) projection.fitExtent([[pad, pad], [width - pad, height - pad]], geojson);
    path = geoPath(projection);
  }

  function showTip(event, text) {
    const box = svgEl.getBoundingClientRect();
    tooltip.attr("hidden", null).text(text)
      .style("left", `${event.clientX - box.left + 14}px`)
      .style("top", `${event.clientY - box.top + 14}px`);
  }
  function hideTip() { tooltip.attr("hidden", true); }

  // A sign chip (handoff section 4): a filled box with an inset border, kept inside the map.
  // `text` is a string or a list of parts. Parts are set apart by a middle dot with fixed gaps,
  // because a plain space at this weight renders too narrow to read ("Green Bay ·Prevea").
  function chip(xy, text, { variant = "pine", anchor = "start", dx = 12, dy = 0 } = {}) {
    const g = layers.labels.append("g").attr("class", `chip chip--${variant}`);
    const t = g.append("text").attr("class", "chip__text");
    const parts = Array.isArray(text) ? text : [text];
    parts.forEach((part, i) => {
      if (i) t.append("tspan").attr("dx", 7).attr("aria-hidden", "true").text("·");
      t.append("tspan").attr("dx", i ? 7 : 0).text(part);
    });
    const w = t.node().getBBox().width;
    const h = 28;
    const padX = 10;
    const boxW = w + padX * 2;
    let x = xy[0] + dx;
    if (anchor === "end") x = xy[0] - dx - boxW;
    if (anchor === "middle") x = xy[0] - boxW / 2;
    let y = xy[1] + dy - h / 2;
    x = Math.max(4, Math.min(width - boxW - 4, x));
    y = Math.max(4, Math.min(bottom - h - 4, y));
    g.insert("rect", "text").attr("class", "chip__outer")
      .attr("x", x).attr("y", y).attr("width", boxW).attr("height", h).attr("rx", 6);
    g.insert("rect", "text").attr("class", "chip__inner")
      .attr("x", x + 3).attr("y", y + 3).attr("width", boxW - 6).attr("height", h - 6).attr("rx", 4);
    t.attr("x", x + padX - t.node().getBBox().x).attr("y", y + h / 2 + 5.5);
    return g;
  }

  function dot(xy, cls, r) {
    layers.labels.append("circle").attr("class", cls).attr("r", r).attr("cx", xy[0]).attr("cy", xy[1]);
  }

  const right = (xy) => xy[0] > width / 2;

  function drawBase({ showTracts }) {
    layers.ground.selectAll("rect").data(showTracts ? [] : [0]).join("rect")
      .attr("class", "map-ground").attr("width", width).attr("height", height).attr("rx", 10);
    layers.tracts.selectAll("path").data(showTracts ? tractFeatures : []).join("path")
      .attr("class", (d) => `tract tract--${d.properties.band}`)
      .attr("d", path)
      .on("pointermove", (e, d) => showTip(e, BAND_LABELS[d.properties.band] ?? "No residents or no road link"))
      .on("pointerleave", hideTip);
    layers.counties.selectAll("path").data(showTracts ? [countyLines] : counties.features).join("path")
      .attr("class", (d) => (showTracts ? "county-line"
        : `county${northwoods.has(d.properties.NAME) ? " county--northwoods" : ""}`))
      .attr("d", path);
    layers.roads.selectAll("path").data(showTracts ? [] : roads.features).join("path")
      .attr("class", "road").attr("d", path);
    layers.state.selectAll("path").data([state]).join("path").attr("class", "state").attr("d", path);
  }

  function drawClinics(visible) {
    layers.clinics.selectAll("circle").data(visible ? clinics : []).join("circle")
      .attr("class", "clinic")
      .attr("r", 5)
      .attr("cx", (d) => projection(d.geometry.coordinates)[0])
      .attr("cy", (d) => projection(d.geometry.coordinates)[1])
      .on("pointermove", (e, d) => showTip(e, `${d.properties.name}, ${d.properties.city}`))
      .on("pointerleave", hideTip);
  }

  function drawRoute(coords, fraction, cls) {
    const pts = partialLine(project(coords), fraction);
    layers.routes.append("path").attr("class", cls).attr("d", `M${pts.join("L")}`);
    return pts;
  }

  function renderBeat1(progress) {
    const bounds = { type: "LineString", coordinates: route1 };
    fitTo({ type: "FeatureCollection", features: [{ type: "Feature", geometry: bounds }] });
    drawBase({ showTracts: false });
    drawClinics(false);
    const start = projection(route1[0]);
    const end = projection(route1[route1.length - 1]);
    const pts = drawRoute(route1, progress, "route");
    dot(end, "endpoint endpoint--clinic", 7);
    dot(start, "endpoint endpoint--origin", 7);
    if (progress < 1) dot(pts[pts.length - 1], "endpoint endpoint--origin", 5);
    chip(start, shortPlace(beat1.origin_label), { anchor: "middle", dy: -30 });
    chip(end, [beat1.clinic_city, beat1.clinic_name], { anchor: right(end) ? "end" : "start", dy: 30 });
  }

  function renderBeat2() {
    fitTo(null);
    drawBase({ showTracts: false });
    drawClinics(false);
    for (const [coords, beat, variant, time] of [
      [route1, beat1, "accent", clockMinutes(beat1.minutes)],
      [route2, beat2, "cream", formatMinutes(beat2.minutes)],
    ]) {
      drawRoute(coords, 1, "route route--done");
      const s = projection(coords[0]);
      dot(s, "endpoint endpoint--origin", 6);
      chip(s, [shortPlace(beat.origin_label), time], { variant, anchor: right(s) ? "end" : "start" });
    }
  }

  // The two story trips as chips on the statewide map (handoff 5.3).
  function storyChips() {
    const a = projection(route1[0]);
    const b = projection(route2[0]);
    dot(a, "endpoint endpoint--origin", 7);
    chip(a, [shortPlace(beat1.origin_label), clockMinutes(beat1.minutes)], { variant: "accent", dy: 26, dx: 4 });
    dot(b, "endpoint endpoint--madison", 6);
    chip(b, [shortPlace(beat2.origin_label), formatMinutes(beat2.minutes)], { variant: "cream", dy: 26, dx: 4 });
  }

  // A compact band key drawn inside the map (T081), so the key is on screen with the shading
  // on phones too. The HTML legend in step three stays the readable one; this copy is hidden
  // from screen readers.
  function mapKey() {
    const short = { lt30: "Under 30", "30to60": "30–60", "60to90": "60–90", ge90: "90+ min" };
    const g = layers.labels.append("g").attr("class", "map-key").attr("aria-hidden", "true");
    const rowH = 20;
    const boxW = 104;
    const boxH = 12 + rowH * 4;
    const x = width - boxW - 8;
    const y = 8;
    g.append("rect").attr("class", "map-key__box").attr("x", x).attr("y", y)
      .attr("width", boxW).attr("height", boxH).attr("rx", 6);
    Object.keys(short).forEach((band, i) => {
      const ry = y + 6 + i * rowH;
      g.append("rect").attr("class", `map-key__swatch tract--${band}`)
        .attr("x", x + 8).attr("y", ry + 3).attr("width", 22).attr("height", 14).attr("rx", 2);
      g.append("text").attr("class", "map-key__text").attr("x", x + 38).attr("y", ry + 15).text(short[band]);
    });
  }

  // Space above the phone finder card, in map coordinates; never less than 40% of the map.
  function aboveFinder() {
    const top = svgEl.getBoundingClientRect().top;
    const free = window.innerHeight - finderInset() - 16 - top;
    return Math.max(height * 0.4, Math.min(height, free));
  }

  function renderBeat3({ dim = false } = {}) {
    fitTo(null, dim && phone.matches ? aboveFinder() : height);
    drawBase({ showTracts: true });
    layers.tracts.classed("layer--dim", dim);
    drawClinics(true);
    mapKey();
    if (dim) return;
    const nw = tractFeatures.filter((d) => d.properties.band === "ge90");
    if (nw.length) {
      const c = path.centroid({ type: "FeatureCollection", features: nw });
      const xy = Number.isFinite(c[0]) ? c : projection([-89.0, 45.9]);
      chip(xy, ["Northwoods", "90+ min"], { anchor: "middle", dy: -48 });
    }
    storyChips();
  }

  // The finder's pick (T059, T069): the place and its clinic on the dimmed statewide map.
  function renderPick({ place, clinic }) {
    const c = projection([clinic.lon, clinic.lat]);
    const p = projection([place.lon, place.lat]);
    dot(c, "clinic clinic--picked", 8);
    dot(p, "place-marker", 8);
    const above = Math.abs(c[1] - p[1]) < 36 && c[1] < p[1];
    chip(p, place.name, { anchor: "middle", dy: above ? 32 : -32 });
    chip(c, clinic.city, { variant: "cream", anchor: "middle", dy: above ? -32 : 32 });
  }

  function render(beat, progress = 1, pick = null) {
    current = { beat, progress, pick };
    if (!width) return;
    layers.routes.selectAll("*").remove();
    layers.labels.selectAll("*").remove();
    layers.tracts.classed("layer--dim", false);
    hideTip();
    if (beat <= 1) renderBeat1(beat === 0 ? 0 : progress);
    else if (beat === 2) renderBeat2();
    else if (beat === 3) renderBeat3();
    else {
      renderBeat3({ dim: true });
      if (pick) renderPick(pick);
    }
  }

  function resize() {
    const box = svgEl.getBoundingClientRect();
    width = box.width;
    height = box.height;
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    render(current.beat, current.progress, current.pick);
  }

  resize();
  // Chip widths are measured from text, so measure again once Overpass has loaded.
  if (document.fonts?.ready) document.fonts.ready.then(resize);
  return { render, resize };
}
