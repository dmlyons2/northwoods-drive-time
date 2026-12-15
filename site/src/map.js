// Map drawing (T022, T027 to T029, T059, T067 to T069). Every beat renders from its own state,
// so scrolling back restores it with nothing left over from later beats (spec Story 2,
// scenario 4). Direction C styling: sign-chip labels, a flat ground behind the route map, and a
// hatch for tracts with no band (handoff sections 4 and 5).
import { geoPath, geoTransverseMercator, select } from "d3";
import { feature, mesh } from "topojson-client";
import { clockMinutes, formatMinutes, shortPlace } from "./format.js";
import { gsapOrNull } from "./motion.js";

export const BAND_LABELS = {
  lt30: "Under 30 minutes",
  "30to60": "30 to under 60 minutes",
  "60to90": "60 to under 90 minutes",
  ge90: "90 minutes or more",
};

function wiProjection(stateFeature, width, height, pad = 12, top = pad) {
  return geoTransverseMercator()
    .rotate([90, 0])
    .fitExtent([[pad, top], [width - pad, height - pad]], stateFeature);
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

// The route up to a fraction of its drive time (FR-032). `times` holds the time fraction at
// each point, from the routing engine's per-maneuver times (T089), so the line grows slowly
// where the road is slow and the marker agrees with the counter.
function partialByTime(points, times, fraction) {
  if (fraction >= 1) return points;
  const f = Math.max(0, fraction);
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (times[i] <= f) { out.push(points[i]); continue; }
    const t = (f - times[i - 1]) / (times[i] - times[i - 1] || 1);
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
  const times1 = routes[0].features[0].properties.t;
  const times2 = routes[1].features[0].properties.t;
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

  // Everything geographic sits in one "world" group, so a zoom between beats can move it as one
  // piece (FR-034, FR-037). The ground and the labels stay outside it.
  const layers = {};
  layers.ground = svg.append("g").attr("class", "layer layer--ground");
  const world = svg.append("g").attr("class", "world");
  for (const name of ["tracts", "counties", "roads", "state", "routes", "marks", "clinics", "pick"]) {
    layers[name] = world.append("g").attr("class", `layer layer--${name}`);
  }
  layers.labels = svg.append("g").attr("class", "layer layer--labels");
  let baseKey = "";
  let shownMarks = new Set();
  let zoomTween = null;
  let bandsTl = null;

  let width = 0;
  let height = 0;
  let bottom = 0; // lowest y the state and its labels may use
  let projection;
  let path;
  let current = { beat: 0, progress: 0, pick: null };

  function project(coords) { return coords.map((c) => projection(c)); }

  // What is drawn over the map (the progress marker and the counter), in map coordinates,
  // measured on each render so the layout adapts to any window size (T103).
  let blocked = [];
  let placed = [];
  let topInset = 0;
  function measureOverlays(beat) {
    const s = svgEl.getBoundingClientRect();
    const out = [];
    const add = (l, t, r, b) => { if (r > l && b > t) out.push({ x0: l - s.left, y0: t - s.top, x1: r - s.left, y1: b - s.top }); };
    const marker = document.getElementById("progress");
    if (marker) { const r = marker.getBoundingClientRect(); add(r.left, r.top, r.right, r.bottom); }
    const counter = document.getElementById("counter");
    if (counter && beat <= 2 && counter.offsetParent) {
      // The layout box, not the drawn one, so the counter's entrance animation does not move it.
      const g = counter.offsetParent.getBoundingClientRect();
      const l = g.left + counter.offsetLeft;
      const t = g.top + counter.offsetTop;
      add(l, t, l + counter.offsetWidth, t + counter.offsetHeight);
    }
    blocked = out.filter((o) => o.x1 > 0 && o.x0 < width && o.y1 > 0 && o.y0 < height);
    placed = [];
    // A marker across the top of the map (the phone layout) pushes the drawing down.
    topInset = Math.max(0, ...blocked.filter((o) => o.y0 < height * 0.2 && o.x0 < width / 2).map((o) => o.y1 + 4));
  }
  function keyBox() {
    const k = layers.labels.select(".map-key").node();
    if (!k) return [];
    const b = k.getBBox();
    return [{ x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height }];
  }

  function fitTo(geojson, limit = height) {
    bottom = limit;
    const pad = Math.min(width, height) * 0.08;
    projection = wiProjection(state, width, limit, pad, pad + topInset);
    if (geojson) projection.fitExtent([[pad, pad + topInset], [width - pad, height - pad]], geojson);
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
  // `text` is a string or a list of parts. Parts are set apart by a drawn dot centered in a
  // fixed gap: Overpass has no middle-dot glyph at this weight, so a "·" character falls back to
  // a zero-width glyph that hugs the next word (measured 2026-12-15).
  const GAP = 16;
  function chip(xy, text, { variant = "pine", anchor = "start", dx = 12, dy = 0 } = {}) {
    const g = layers.labels.append("g").attr("class", `chip chip--${variant}`);
    const t = g.append("text").attr("class", "chip__text");
    const parts = Array.isArray(text) ? text : [text];
    const spans = parts.map((part, i) => t.append("tspan").attr("dx", i ? GAP : 0).text(part));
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
    // Move out from under anything drawn over the map, measured on this render (T103).
    // Labels already placed on this render count too, so two labels never sit on each other.
    for (const o of [...blocked, ...keyBox(), ...placed]) {
      if (x < o.x1 && x + boxW > o.x0 && y < o.y1 && y + h > o.y0) {
        y = o.y1 + 4 + h <= bottom ? o.y1 + 4 : Math.max(4, o.y0 - h - 4);
      }
    }
    placed.push({ x0: x, y0: y, x1: x + boxW, y1: y + h });
    g.insert("rect", "text").attr("class", "chip__outer")
      .attr("x", x).attr("y", y).attr("width", boxW).attr("height", h).attr("rx", 6);
    g.insert("rect", "text").attr("class", "chip__inner")
      .attr("x", x + 3).attr("y", y + 3).attr("width", boxW - 6).attr("height", h - 6).attr("rx", 4);
    t.attr("x", x + padX - t.node().getBBox().x).attr("y", y + h / 2 + 5.5);
    // One dot in the middle of each gap between parts.
    for (let i = 1; i < spans.length; i++) {
      const a = spans[i - 1].node();
      const b = spans[i].node();
      const end = a.getExtentOfChar(a.getNumberOfChars() - 1);
      const start = b.getExtentOfChar(0);
      g.append("circle").attr("class", "chip__sep").attr("r", 2.2)
        .attr("cx", (end.x + end.width + start.x) / 2).attr("cy", y + h / 2);
    }
    return g;
  }

  function dot(xy, cls, r) {
    layers.labels.append("circle").attr("class", cls).attr("r", r).attr("cx", xy[0]).attr("cy", xy[1]);
  }

  const right = (xy) => xy[0] > width / 2;

  function drawBase({ showTracts }) {
    // Redrawing every county and road on each scroll frame is slow, so skip it when nothing
    // that shapes them has changed.
    const key = `${showTracts}|${width}|${height}|${projection.scale()}|${projection.translate()}`;
    if (key === baseKey) return;
    baseKey = key;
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

  function drawRoute(coords, times, fraction, cls) {
    const pts = partialByTime(project(coords), times, fraction);
    layers.routes.append("path").attr("class", cls).attr("d", `M${pts.join("L")}`);
    return pts;
  }

  // Half-hour marks along the drive (FR-032): each appears as the marker passes it.
  function driveMarks(progress) {
    const halves = [];
    // A mark within 10 minutes of arrival would sit on the clinic, so it is left out.
    for (let m = 30; m <= beat1.minutes - 10; m += 30) halves.push(m);
    const pts = project(route1);
    const at = (m) => {
      const p = partialByTime(pts, times1, m / beat1.minutes);
      return p[p.length - 1];
    };
    const g = layers.marks.selectAll("g.mark").data(halves, (m) => m).join((enter) => {
      const e = enter.append("g").attr("class", "mark");
      e.append("circle").attr("r", 5);
      e.append("text").attr("dy", -10).attr("text-anchor", "middle");
      return e;
    });
    g.attr("transform", (m) => `translate(${at(m)})`)
      .select("text").text((m) => clockMinutes(m));
    const gs = gsapOrNull();
    g.each(function (m) {
      const on = progress >= m / beat1.minutes;
      const was = shownMarks.has(m);
      select(this).classed("mark--on", on);
      if (on && !was) {
        shownMarks.add(m);
        if (gs) gs.fromTo(this.childNodes, { scale: 0, transformOrigin: "50% 50%" },
          { scale: 1, duration: 0.45, ease: "back.out(2.2)", stagger: 0.05 });
      } else if (!on && was) {
        shownMarks.delete(m);
      }
    });
  }

  function renderBeat1(progress) {
    const bounds = { type: "LineString", coordinates: route1 };
    fitTo({ type: "FeatureCollection", features: [{ type: "Feature", geometry: bounds }] });
    drawBase({ showTracts: false });
    drawClinics(false);
    const start = projection(route1[0]);
    const end = projection(route1[route1.length - 1]);
    const pts = drawRoute(route1, times1, progress, "route");
    driveMarks(progress);
    dot(end, "endpoint endpoint--clinic", 7);
    dot(start, "endpoint endpoint--origin", 7);
    if (progress < 1) dot(pts[pts.length - 1], "endpoint endpoint--head", 7);
    chip(start, shortPlace(beat1.origin_label), { anchor: "middle", dy: -30 });
    chip(end, [beat1.clinic_city, beat1.clinic_name], { anchor: right(end) ? "end" : "start", dy: 30 });
  }

  // Beat two as a race (FR-033): `race` is the share of the Crandon trip's time gone by. Both
  // trips run on one clock, so Madison, at 3 minutes, arrives almost at once.
  function renderBeat2(race = 1) {
    fitTo(null);
    drawBase({ showTracts: false });
    drawClinics(false);
    const ratio = beat1.minutes / Math.max(1, beat2.minutes);
    const f2 = Math.min(1, race * ratio);
    layers.routes.append("path").attr("class", "route route--ghost")
      .attr("d", `M${project(route1).join("L")}`);
    const pts1 = drawRoute(route1, times1, race, race < 1 ? "route" : "route route--done");
    drawRoute(route2, times2, f2, "route route--done");
    const s1 = projection(route1[0]);
    const s2 = projection(route2[0]);
    dot(s1, "endpoint endpoint--origin", 6);
    dot(s2, "endpoint endpoint--origin", 6);
    if (race < 1) dot(pts1[pts1.length - 1], "endpoint endpoint--head", 6);
    // Mid-race the chips give time on the road so far, not the trip's length (T112).
    chip(s1, [shortPlace(beat1.origin_label),
      race < 1 ? `${clockMinutes(beat1.minutes * race)} so far` : clockMinutes(beat1.minutes)],
      { variant: "accent", anchor: right(s1) ? "end" : "start" });
    chip(s2, f2 >= 1
      ? [shortPlace(beat2.origin_label), "arrived", formatMinutes(beat2.minutes)]
      : [shortPlace(beat2.origin_label), `${formatMinutes(beat1.minutes * race)} so far`],
    { variant: "cream", anchor: right(s2) ? "end" : "start" });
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
    const short = { lt30: "Under 30", "30to60": "30–59", "60to90": "60–89", ge90: "90+ min" };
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

  // Lightest band first, darkest last, so the Northwoods fills in at the end (FR-034).
  function fillBands() {
    const gs = gsapOrNull();
    if (!gs) return null;
    const order = ["lt30", "30to60", "60to90", "ge90"];
    const tl = gs.timeline({ onComplete: () => { bandsTl = null; } });
    bandsTl = tl;
    tl.set(layers.tracts.node().childNodes, { opacity: 0 });
    tl.set(layers.labels.node(), { opacity: 0 });
    order.forEach((b, i) => {
      tl.to(layers.tracts.selectAll(`.tract--${b}`).nodes(), { opacity: 1, duration: 0.35, ease: "power1.out" }, i * 0.25);
    });
    tl.to(layers.tracts.selectAll(".tract--none").nodes(), { opacity: 1, duration: 0.3 }, 0);
    tl.to(layers.labels.node(), { opacity: 1, duration: 0.3 });
    return tl;
  }

  function renderBeat3({ dim = false, pick = null } = {}) {
    if (pick) {
      fitPick(pick);
    } else {
      fitTo(null, dim && phone.matches ? aboveFinder() : height);
    }
    drawBase({ showTracts: true });
    layers.tracts.classed("layer--dim", dim);
    drawClinics(true);
    mapKey();
    if (dim) return;
    const nw = tractFeatures.filter((d) => d.properties.band === "ge90");
    if (nw.length) {
      const c = path.centroid({ type: "FeatureCollection", features: nw });
      const xy = Number.isFinite(c[0]) ? c : projection([-89.0, 45.9]);
      chip(xy, ["Northwoods", "90+ min"], { anchor: "middle", dy: -48 }).classed("chip--northwoods", true);
    }
    storyChips();
  }

  // The finder zooms to the place and its clinic (FR-037), with at least about a degree of
  // country around them, inside the space above the phone finder card.
  function fitPick({ place, clinic, road }) {
    const limit = phone.matches ? aboveFinder() : height;
    bottom = limit;
    // The road can swing wide of the place and clinic, so the framing takes in all of it (T107).
    const pts = road ? road.c : [[place.lon, place.lat], [clinic.lon, clinic.lat]];
    const lon = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
    const lat = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    const cx = (lon[0] + lon[1]) / 2;
    const cy = (lat[0] + lat[1]) / 2;
    const hx = Math.max(0.75, Math.abs(lon[0] - lon[1]) / 2 + 0.35);
    const hy = Math.max(0.55, Math.abs(lat[0] - lat[1]) / 2 + 0.3);
    const box = {
      type: "Feature",
      geometry: { type: "LineString", coordinates: [[cx - hx, cy - hy], [cx + hx, cy + hy]] },
    };
    const pad = Math.min(width, limit) * 0.08;
    projection = wiProjection(state, width, limit, pad)
      .fitExtent([[pad, pad + 40 + topInset], [width - pad, limit - pad]], box);
    path = geoPath(projection);
  }

  // The finder's pick (T059, T069, FR-037, FR-045): the place, its clinic, and the road between
  // them. If the road route could not be loaded, a dashed straight line that says it is not the
  // road stands in.
  let pickRoad = null;
  function renderPick({ place, clinic, road }) {
    const c = projection([clinic.lon, clinic.lat]);
    const p = projection([place.lon, place.lat]);
    pickRoad = null;
    if (road) {
      layers.pick.selectAll("*").remove();
      // Some places' points sit kilometers from the nearest ordinary road (island towns, large
      // rural towns); a dashed connector joins the dot to where the road route starts (T108).
      const start = projection(road.c[0]);
      if (Math.hypot(start[0] - p[0], start[1] - p[1]) > 6) {
        layers.pick.append("line").attr("class", "pick-connector")
          .attr("x1", p[0]).attr("y1", p[1]).attr("x2", start[0]).attr("y2", start[1]);
      }
      const casing = layers.pick.append("path").attr("class", "pick-road-casing").attr("d", path(lineOf(road.c)));
      const line = layers.pick.append("path").attr("class", "pick-road").attr("d", path(lineOf(road.c)));
      pickRoad = { road, casing, line };
      dot(c, "clinic clinic--picked", 8);
      dot(p, "place-marker", 8);
      const above = Math.abs(c[1] - p[1]) < 36 && c[1] < p[1];
      chip(p, place.name, { anchor: "middle", dy: above ? 32 : -32 });
      chip(c, clinic.city, { variant: "cream", anchor: "middle", dy: above ? -32 : 32 });
      return { road: line.node() };
    }
    layers.pick.selectAll("path").remove();
    const line = layers.pick.selectAll("line").data([0]).join("line").attr("class", "pick-line")
      .attr("x1", p[0]).attr("y1", p[1]).attr("x2", c[0]).attr("y2", c[1]);
    dot(c, "clinic clinic--picked", 8);
    dot(p, "place-marker", 8);
    const above = Math.abs(c[1] - p[1]) < 36 && c[1] < p[1];
    chip(p, place.name, { anchor: "middle", dy: above ? 32 : -32 });
    chip(c, clinic.city, { variant: "cream", anchor: "middle", dy: above ? -32 : 32 });
    const far = Math.hypot(c[0] - p[0], c[1] - p[1]) > 120;
    const note = layers.labels.append("text").attr("class", "pick-note")
      .attr("x", far ? (p[0] + c[0]) / 2 : p[0]).attr("y", far ? (p[1] + c[1]) / 2 - 10 : p[1] + (above ? 62 : -62))
      .attr("text-anchor", "middle").text("Straight line, not the road");
    return { line: line.node(), note: note.node() };
  }

  function lineOf(coords) { return { type: "LineString", coordinates: coords }; }

  // Draw the picked road up to a share of its drive time, for the finder's draw-in (FR-045).
  function drawPickRoad(fraction) {
    if (!pickRoad) return;
    const d = path(lineOf(partialByTime(pickRoad.road.c, pickRoad.road.t, fraction)));
    pickRoad.casing.attr("d", d);
    pickRoad.line.attr("d", d);
  }

  // Zoom between two framings (FR-034, FR-037). The world group starts where the old framing
  // drew it and eases to the new one; labels fade in after.
  function zoomFrom(prev, duration = 1.2) {
    const gs = gsapOrNull();
    if (zoomTween) zoomTween.kill();
    world.attr("transform", null);
    if (!gs || !prev) return null;
    const k = prev.scale / projection.scale();
    const [t1x, t1y] = prev.translate;
    const [t2x, t2y] = projection.translate();
    const from = `translate(${t1x - k * t2x},${t1y - k * t2y}) scale(${k})`;
    if (Math.abs(k - 1) < 0.02) return null;
    zoomTween = gs.timeline({ onComplete: () => world.attr("transform", null) })
      .fromTo(world.node(), { attr: { transform: from } },
        { attr: { transform: "translate(0,0) scale(1)" }, duration, ease: "power2.inOut" })
      .fromTo(layers.labels.node(), { opacity: 0 }, { opacity: 1, duration: 0.35 }, ">-0.1");
    return zoomTween;
  }

  // Stop any zoom and show the current framing as drawn.
  function settle() {
    if (zoomTween) zoomTween.kill();
    zoomTween = null;
    world.attr("transform", null);
    layers.labels.attr("style", null);
  }

  function framing() {
    return projection ? { scale: projection.scale(), translate: projection.translate() } : null;
  }

  // Draw a beat. `progress` is the drive for beat one and the race for beat two.
  function render(beat, progress = 1, pick = null) {
    current = { beat, progress, pick };
    if (!width) return null;
    layers.routes.selectAll("*").remove();
    layers.labels.selectAll("*").remove();
    layers.pick.selectAll("*").remove();
    if (bandsTl) { bandsTl.kill(); bandsTl = null; }
    layers.labels.attr("style", null);
    layers.tracts.selectAll("path").attr("style", null);
    if (beat > 1) { layers.marks.selectAll("*").remove(); shownMarks = new Set(); }
    measureOverlays(beat);
    layers.tracts.classed("layer--dim", false);
    hideTip();
    if (beat <= 1) renderBeat1(beat === 0 ? 0 : progress);
    else if (beat === 2) renderBeat2(progress);
    else if (beat === 3) renderBeat3();
    else {
      renderBeat3({ dim: true, pick });
      if (pick) return renderPick(pick);
    }
    return null;
  }

  function resize() {
    const box = svgEl.getBoundingClientRect();
    width = box.width;
    height = box.height;
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    if (zoomTween) zoomTween.kill();
    world.attr("transform", null);
    baseKey = "";
    layers.marks.selectAll("*").remove();
    shownMarks = new Set();
    render(current.beat, current.progress, current.pick);
  }

  resize();
  // Chip widths are measured from text, so measure again once Overpass has loaded.
  if (document.fonts?.ready) document.fonts.ready.then(resize);
  return { render, resize, framing, zoomFrom, fillBands, settle, drawPickRoad };
}
