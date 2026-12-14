// Drive-time formatting shared by the signs, the counter, the map, and the copy.

export function formatMinutes(total) {
  const m = Math.round(total);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h ? `${h} hr ${String(mm).padStart(2, "0")} min` : `${mm} min`;
}

export function spokenMinutes(total) {
  const m = Math.round(total);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h > 1 ? "s" : ""}`);
  if (mm || !h) parts.push(`${mm} minute${mm === 1 ? "" : "s"}`);
  return parts.join(" ");
}

// "2:02" for the "On the road" counter and the map chips.
export function clockMinutes(total) {
  const m = Math.max(0, Math.round(total));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

// "near Crandon, Forest County" -> "near Crandon", for map chips.
export function shortPlace(label) {
  return label.replace(/,\s*[^,]+ County$/, "");
}
