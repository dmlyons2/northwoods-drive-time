"""Parse WAI clinic detail pages into a CSV of name, street, city, zip.

Usage: python3 -I explore/parse_wai_clinics.py data/raw/wai/clinics out.csv
"""

import csv
import glob
import html
import os
import re
import sys


# Pages whose address layout the patterns miss; values copied from the page text.
OVERRIDES = {
    "froedtert-and-medical-college-of-wisconsin-neurology-memory-disorders-clinic":
        ("9200 W Wisconsin Ave", "Wauwatosa", "53226"),
    "uw-health-east": ("5249 E. Terrace Dr.", "Madison", "53718"),
    "uw-health-neurology-clinic-eastpark": ("4621 Eastpark Blvd", "Madison", "53718"),
}


def page_text(path):
    raw = open(path, encoding="utf-8").read()
    m = re.search(r"<main.*?</main>", raw, re.S)
    s = m.group(0) if m else raw
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"</(p|div|li|h\d)>", "\n", s)
    s = html.unescape(re.sub(r"<[^>]+>", "", s))
    return [ln.strip() for ln in s.splitlines() if ln.strip()]


def main(src_dir, out_csv):
    rows = []
    for path in sorted(glob.glob(os.path.join(src_dir, "*.html"))):
        lines = page_text(path)
        slug = os.path.basename(path)[:-5]
        name = lines[3] if len(lines) > 3 else ""
        street = city = zipc = ""
        for i, ln in enumerate(lines):
            # Street and city on one line: "1821 S. Webster Ave., Green Bay, Wisconsin, 54301"
            m = re.match(r"^(\d.+?),\s*([A-Za-z .]+?),?\s+(WI|Wisconsin)\b,?\s*(\d{5})?", ln)
            if m and i > 3:
                street, city, zipc = m.group(1), m.group(2), m.group(4) or ""
                break
            # City line on its own: "Madison WI 53715", "Appleton, WI"
            m = re.match(r"^([A-Za-z .]+?),?\s+(WI|Wisconsin)\b,?\s*(\d{5})?\s*$", ln)
            if m and i > 3:
                city, zipc = m.group(1), m.group(3) or ""
                street = lines[i - 1]
                break
        if slug in OVERRIDES:
            street, city, zipc = OVERRIDES[slug]
        rows.append({"slug": slug, "name": name, "street": street,
                     "city": city, "zip": zipc})
    with open(out_csv, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["slug", "name", "street", "city", "zip"])
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print(r["slug"][:40].ljust(40), "|", r["street"], "|", r["city"], r["zip"])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
