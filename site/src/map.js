// Map drawing (T022, T027 to T029). Every beat renders from its own state, so scrolling
// back restores it with nothing left over from later beats (spec Story 2, scenario 4).
import { geoPath, geoTransverseMercator, select } from "d3";
import { feature, mesh } from "topojson-client";
import { formatMinutes } from "./clock.js";

export const BAND_LABELS = {
  lt30: "Under 30 minutes",
  "30to60": "30 to 60 minutes",
  "60to90": "60 to 90 minutes",
  ge90: "90 minutes or more",
};

function wiProjection(stateFeature, width, height, pad = 12, bottom = 0) {
  return geoTransverseMercator()
    .rotate([90, 0])
    .fitExtent([[pad, pad], [width - pad, height - pad - bottom]], stateFeature);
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
    .attr("d", path)
    .attr("fill", (d) => (set.has(d.properties.NAME) ? "var(--band-ge90)" : "var(--surface-2)"))
    .attr("stroke", "var(--county-line)")
    .attr("stroke-width", 0.6);
  svg.append("path").datum(state).attr("d", path)
    .attr("fill", "none").attr("stroke", "var(--text-secondary)").attr("stroke-width", 1.2);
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

export function createStoryMap(svgEl, { context, tracts, routes, story, tooltipEl, legendEl }) {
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
  const tooltip = select(tooltipEl);

  const layers = {};
  for (const name of ["tracts", "counties", "roads", "state", "routes", "clinics", "labels"]) {
    layers[name] = svg.append("g").attr("class", `layer layer--${name}`);
  }

  let width = 0;
  let height = 0;
  let projection;
  let path;
  let current = { beat: 0, progress: 0, pick: null };

  function project(coords) { return coords.map((c) => projection(c)); }

  // `bottom` reserves room under the map, so the legend never covers a tract.
  function fitTo(geojson, bottom = 0) {
    const pad = Math.min(width, height) * 0.08;
    projection = wiProjection(state, width, height, pad, bottom);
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

  function label(layer, xy, text, cls = "label", dx = 8, dy = 4, anchor = "start") {
    layer.append("text").attr("class", cls).attr("x", xy[0] + dx).attr("y", xy[1] + dy)
      .attr("text-anchor", anchor).text(text);
  }

  function drawBase({ showTracts }) {
    layers.tracts.selectAll("path").data(showTracts ? tractFeatures : []).join("path")
      .attr("class", (d) => `tract tract--${d.properties.band}`)
      .attr("d", path)
      .on("pointermove", (e, d) => showTip(e, BAND_LABELS[d.properties.band] ?? "No residents or no road link"))
      .on("pointerleave", hideTip);
    layers.counties.selectAll("path").data(showTracts ? [countyLines] : counties.features).join("path")
      .attr("class", showTracts ? "county-line" : "county")
      .attr("d", path)
      .attr("fill", showTracts ? "none" : null)
      .attr("stroke", showTracts ? "rgb(255 255 255 / 0.7)" : null)
      .attr("stroke-width", showTracts ? 0.8 : null);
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

  function endpoint(xy) {
    layers.routes.append("circle").attr("class", "endpoint").attr("r", 6).attr("cx", xy[0]).attr("cy", xy[1]);
  }

  function renderBeat1(progress) {
    const bounds = { type: "LineString", coordinates: route1 };
    fitTo({ type: "FeatureCollection", features: [{ type: "Feature", geometry: bounds }] });
    drawBase({ showTracts: false });
    drawClinics(true);
    const start = projection(route1[0]);
    const end = projection(route1[route1.length - 1]);
    endpoint(start);
    const pts = drawRoute(route1, progress, "route");
    const head = pts[pts.length - 1];
    if (progress < 1) endpoint(head);
    label(layers.labels, start, beat1.origin_label, "label label--strong", 0, -14, "middle");
    label(layers.labels, end, `${beat1.clinic_name}, ${beat1.clinic_city}`, "label", -10, 22, "end");
  }

  function renderBeat2() {
    fitTo(null);
    drawBase({ showTracts: false });
    drawClinics(false);
    for (const [coords, beat] of [[route1, beat1], [route2, beat2]]) {
      drawRoute(coords, 1, "route route--done");
      const s = projection(coords[0]);
      endpoint(s);
      const inside = s[0] > width / 2;
      label(layers.labels, s, `${beat.origin_label}: ${formatMinutes(beat.minutes)}`,
        "label label--strong", inside ? -10 : 10, 5, inside ? "end" : "start");
    }
  }

  function renderBeat3() {
    const legendBox = legendEl ? legendEl.getBoundingClientRect() : { height: 0 };
    fitTo(null, legendBox.height);
    drawBase({ showTracts: true });
    drawClinics(true);
    // Selective direct labels: the two ends of the scale; the legend carries all four.
    const nw = tractFeatures.filter((d) => d.properties.band === "ge90");
    if (nw.length) {
      const c = path.centroid({ type: "FeatureCollection", features: nw });
      const xy = Number.isFinite(c[0]) ? c : projection([-89.0, 45.9]);
      layers.labels.append("text").attr("class", "band-label band-label--dark")
        .attr("x", xy[0]).attr("y", xy[1]).attr("text-anchor", "middle").text("90+ min");
    }
    const mke = projection([-87.95, 43.05]);
    layers.labels.append("text").attr("class", "band-label band-label--light")
      .attr("x", mke[0] - 6).attr("y", mke[1] - 10).attr("text-anchor", "end").text("Under 30 min");
  }

  // The finder's pick (T059): the place and its clinic, marked on the statewide map.
  function renderPick({ place, clinic }) {
    const c = projection([clinic.lon, clinic.lat]);
    const p = projection([place.lon, place.lat]);
    layers.labels.append("circle").attr("class", "clinic clinic--picked").attr("r", 8)
      .attr("cx", c[0]).attr("cy", c[1]);
    layers.labels.append("circle").attr("class", "place-marker").attr("r", 7)
      .attr("cx", p[0]).attr("cy", p[1]);
    const right = (xy) => xy[0] > width / 2;
    label(layers.labels, p, `${place.name}: ${formatMinutes(place.minutes)}`, "label label--strong label--halo",
      right(p) ? -12 : 12, 5, right(p) ? "end" : "start");
    // Keep the clinic label off the place label when the two points are close.
    const dy = Math.abs(c[1] - p[1]) < 18 ? (c[1] < p[1] ? -14 : 22) : 5;
    label(layers.labels, c, `${clinic.name}, ${clinic.city}`, "label label--halo",
      right(c) ? -12 : 12, dy, right(c) ? "end" : "start");
  }

  function render(beat, progress = 1, pick = null) {
    current = { beat, progress, pick };
    if (!width) return;
    layers.routes.selectAll("*").remove();
    layers.labels.selectAll("*").remove();
    hideTip();
    if (beat <= 1) renderBeat1(beat === 0 ? 0 : progress);
    else if (beat === 2) renderBeat2();
    else renderBeat3();
    if (beat === 4 && pick) {
      // The "90+ min" and "Under 30 min" band labels give way to the pick's labels.
      layers.labels.selectAll(".band-label").remove();
      renderPick(pick);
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
  return { render, resize };
}
