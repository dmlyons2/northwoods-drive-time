// Story copy, approved by Dave on 2026-12-14 (task T025), with the tier 1 to 3 changes of
// 2026-12-14 (T078 to T083) awaiting his review. Every number comes from story.json.
import { formatMinutes, shortPlace, spokenMinutes } from "./format.js";

export function buildCopy(story) {
  const [b1, b2, b3] = story.beats;
  const nw = story.northwoods_counties;
  const countyList =
    nw.length > 1 ? `${nw.slice(0, -1).join(", ")}, and ${nw[nw.length - 1]}` : nw[0];
  const cal = story.calibration;
  const pop = b3.pop65_ge90;
  const near = (n) => (Math.round(n / 100) * 100).toLocaleString("en-US");

  return {
    headline: story.headline,
    dek:
      "Finding out whether memory loss is dementia usually starts at a memory clinic. " +
      `In ${countyList} counties, the nearest one in the Wisconsin Alzheimer's Institute ` +
      "network is a long drive.",
    locator_caption: `The Northwoods counties in this story: ${countyList}.`,
    alt_first_screen: story.alt_text.first_screen,
    caregiver_label: b1.caregiver_label,
    beat1_intro:
      `A woman drives her father from ${b1.origin_label} to his first memory evaluation. ` +
      `The nearest memory clinic in the state's network is ${b1.clinic_name} in ${b1.clinic_city}.`,
    beat1_drive:
      `Keep scrolling to make the drive. It takes about ${spokenMinutes(b1.minutes)} each way, ` +
      `about ${spokenMinutes(b1.round_trip_minutes)} there and back, before the appointment ` +
      "even starts. The Wisconsin Alzheimer's Institute suggests bringing a family member or " +
      "friend who knows the patient well, and results may come at a follow-up visit, which can " +
      "mean a second trip.",
    alt_beat1: story.alt_text.beat1,
    beat2_text:
      `From ${b2.origin_label}, the nearest memory clinic is about ${spokenMinutes(b2.minutes)} ` +
      `away. From ${b1.origin_label}, it is about ${spokenMinutes(b1.minutes)}.` +
      (b3.median65_minutes_state != null && b3.median65_minutes_northwoods != null
        ? ` Those are the two ends. Half of Wisconsinites 65 and older live within about ` +
          `${spokenMinutes(b3.median65_minutes_state)} of a network memory clinic; in ` +
          `${countyList} counties, half live about ` +
          `${spokenMinutes(b3.median65_minutes_northwoods)} away or more.`
        : ""),
    alt_beat2: story.alt_text.beat2,
    beat3_text:
      `About ${b3.share65_within_60}% of Wisconsinites 65 and older live within an hour of a ` +
      "memory clinic in the state's network. The longest drives, 90 minutes or more, cluster in the " +
      `Northwoods: ${b3.leaders_share_ge90}% of the people 65 and older in that band live in ` +
      `${b3.ge90_leaders.join(" and ")} counties. Those places are also older: ` +
      `${b3.older_share_ge90}% of their residents are 65 or older, against ` +
      `${b3.older_share_state}% statewide.`,
    network_note:
      "The map counts only memory clinics in the Wisconsin Alzheimer's Institute network. General " +
      "neurology clinics, such as Aspirus in Rhinelander and in Ironwood, Michigan, can also " +
      "evaluate memory loss, and in some places they are closer.",
    alt_beat3: story.alt_text.beat3,
    // Direction C signs (handoff sections 4, 5, and 7). Every place and time comes from story.json.
    hero_sign: {
      eyebrow: "Nearest memory clinic",
      place: b1.clinic_city,
      minutes: b1.minutes,
      from: [
        `by car from ${b1.origin_label}, to ${b1.clinic_name}`,
        `from ${b1.origin_label}`,
      ],
    },
    counter: { eyebrow: "On the road", unit: "hr : min" },
    compare_sign: {
      eyebrow: "Nearest memory clinic",
      rows: [
        { label: `from ${shortPlace(b1.origin_label)}`, minutes: b1.minutes },
        { label: `from ${shortPlace(b2.origin_label)}`, minutes: b2.minutes },
      ],
    },
    stat_sign: pop != null
      ? {
          number: near(pop),
          text: "people 65 and older live 90 minutes or more from a memory clinic",
        }
      : null,
    finder_title: "Make your own sign",
    // Wayfinding (T100, T101): the drive's status line and the four stops of the progress marker.
    drive_cue: {
      going: `On the way to ${b1.clinic_city}`,
      arrived: `Arrived in ${b1.clinic_city}. Keep scrolling.`,
    },
    progress_stops: ["The trip", shortPlace(b2.origin_label).replace(/^downtown /i, ""), "The state", "Your town"],
    finder_compare:
      `For comparison: ${shortPlace(b1.origin_label)}, ${formatMinutes(b1.minutes)}. ` +
      `${capitalize(shortPlace(b2.origin_label))}, ${formatMinutes(b2.minutes)}.`,
    finder_privacy: "What you type stays in your browser.",
    finder_intro:
      "How far is the drive from where you live? Find any Wisconsin city, village, or town to " +
      "see its nearest memory clinic in the Wisconsin Alzheimer's Institute network. A general " +
      "neurology clinic, in Wisconsin or across the state line, may be closer.",
    legend_counts: Object.fromEntries(Object.entries(b3.band_pop65 ?? {}).map(([b, n]) => [b, near(n)])),
    method: methodHtml(story, countyList, cal),
    ai_use:
      "Claude Code (Anthropic) helped research the contest and prior work, write the data " +
      "pipeline and this page, and look up reference drive times. Dave Lyons made every design " +
      "and data decision and checked the results. A full log is kept with the project.",
    credits: "Made by Dave Lyons, UW-Madison.",
  };
}

// Tracts with no residents (T076). The map draws only those inside the shoreline, with a hatch.
function waterText(story) {
  const n = story.no_population_tracts;
  if (!n) return "";
  const drawn = story.no_population_drawn ?? 0;
  const left = n - drawn;
  const are = (k) => (k === 1 ? "is" : "are");
  let text = `${n} census tract${n === 1 ? "" : "s"} ${are(n)} water with no residents, so ` +
    `${n === 1 ? "it has" : "they have"} no drive time. `;
  if (drawn && left) {
    text += `${drawn} of them ${are(drawn)} drawn with a fine hatch instead of a band; the other ` +
      `${left} ${left === 1 ? "lies" : "lie"} past the shoreline where the map stops and ${are(left)} not drawn. `;
  } else if (drawn) {
    text += `${n === 1 ? "It is" : "They are"} drawn with a fine hatch instead of a band. `;
  } else {
    text += `${n === 1 ? "It lies" : "They lie"} past the shoreline where the map stops and ` +
      `${are(n)} not drawn. `;
  }
  return text;
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function droppedText(story) {
  const dropped = story.northwoods_decisions.filter((d) => !d.kept);
  if (!dropped.length) return "";
  return " " + dropped.map((d) => `${d.county} County is left out because ${d.reason}.`).join(" ");
}

function findText(story) {
  const pl = story.places;
  if (!pl) return "";
  return (
    `<p><strong>Your town.</strong> The finder covers ${pl.count.toLocaleString("en-US")} ` +
    `Wisconsin cities, villages, and towns as the 2020 Census defines them, with each part of a ` +
    `place that crosses a county line listed on its own. Each trip starts at the Census ` +
    `Bureau's center point for the place, which is a center of its area, not of where its ` +
    `people live, and uses the same clinics, routing, and scaling as the rest of the story. ` +
    (pl.unroutable
      ? `${pl.unroutable} place${pl.unroutable > 1 ? "s" : ""} whose center has no road link ` +
        `${pl.unroutable > 1 ? "are" : "is"} left out. `
      : "") +
    (pl.checks
      ? `${pl.checks} places were also checked against Google Maps, apart from the trips used ` +
        `to set the scaling; the largest difference was ${pl.checks_max_error_minutes} minutes. `
      : "") +
    (pl.check_misses?.length
      ? pl.check_misses.map((m) => `${m.place} to ${m.clinic_city} reads ${m.minutes} minutes ` +
          `here against ${m.reference} in Google Maps, just outside the story's tolerance of 10 ` +
          `minutes or 10%. `).join("")
      : "") +
    `What you type stays in your browser.</p>`
  );
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

function methodHtml(story, countyList, cal) {
  const unroutable = story.unroutable_tracts;
  return [
    `<p><strong>Memory clinics.</strong> "The state's network" means the Wisconsin Alzheimer's ` +
      `Institute memory clinic network, limited to clinics open to the general public. Four VA ` +
      `clinics on the list serve veterans only and are left out. The network is the one statewide ` +
      `list of memory clinics, so the story counts only its clinics, in every county. General ` +
      `neurology and neuropsychology clinics can also evaluate memory loss, and some are closer ` +
      `than the nearest network clinic: Aspirus has neurology in Rhinelander and in Ironwood, ` +
      `Michigan, and Essentia Health has neurology and neuropsychology in Duluth, Minnesota. ` +
      `They are not on the map, and the drive times do not count them.${droppedText(story)}</p>`,
    `<p><strong>Where trips start.</strong> Each trip starts at a 2020 census tract's center of ` +
      `population, a point the Census Bureau publishes to show where people in that tract live. ` +
      `No trip starts at anyone's home. The caregiver in the story is a composite, not a real ` +
      `person.</p>`,
    `<p><strong>Drive time.</strong> Drive times come from the Valhalla routing engine on ` +
      `OpenStreetMap roads, for typical conditions with no traffic or weather. Valhalla's times ` +
      `were checked against ${esc(cal.reference_service.join(", "))} for ${cal.check_trips} ` +
      `trips across rural, small-city, and urban Wisconsin, and scaled by a single factor ` +
      `(${cal.factor}). After scaling, the largest difference on any checked trip was ` +
      `${cal.max_error_minutes} minutes.</p>`,
    findText(story),
    `<p><strong>The Northwoods.</strong> In this story, the Northwoods means ${esc(countyList)} ` +
      `counties: those where the drive from the county's most populous census tract to the nearest ` +
      `clinic is 90 minutes or more.</p>`,
    `<p><strong>Limits.</strong> Drive time is one barrier among several; this map does not show ` +
      `wait times, transportation options, or telehealth. ` +
      waterText(story) +
      (unroutable
        ? `${unroutable} tract${unroutable > 1 ? "s" : ""} with no road link ` +
          `to the mainland ${unroutable > 1 ? "are" : "is"} also shown without a band. `
        : "") +
      `The map shows the gap only; it does not recommend where clinics should go.</p>`,
  ].join("\n");
}
