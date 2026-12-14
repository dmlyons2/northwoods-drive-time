"""Map shapes for the page, simplified with mapshaper (research R7).

Inputs:  Census 2020 cartographic boundary files and TIGER primary and secondary roads,
         data/interim/trips.csv and data/interim/clinics.csv
Outputs: site/public/data/tracts.topojson   tracts with only data-model.md Trip.band
         site/public/data/context.topojson  state, counties, major highways, included clinics
"""

import csv
import io
import subprocess
import zipfile

from . import config, net

SHAPES = config.RAW / "census_shapes"
MAPSHAPER = config.REPO / "site" / "node_modules" / ".bin" / "mapshaper"
FILES = {
    "tracts": "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_55_tract_500k.zip",
    "counties": "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_county_500k.zip",
    "states": "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_state_500k.zip",
    "roads": "https://www2.census.gov/geo/tiger/TIGER2020/PRISECROADS/tl_2020_55_prisecroads.zip",
}


def fetch(name: str) -> str:
    """Download and unzip one boundary file; return the .shp path."""
    url = FILES[name]
    body = net.cached_get(url, SHAPES / "zips")
    folder = SHAPES / name
    folder.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(body)) as z:
        z.extractall(folder)
    return str(next(folder.glob("*.shp")))


def mapshaper(*args: str) -> None:
    subprocess.run([str(MAPSHAPER), "-quiet", *args], check=True)


def build() -> None:
    config.SITE_DATA.mkdir(parents=True, exist_ok=True)
    work = SHAPES / "work"
    work.mkdir(parents=True, exist_ok=True)

    # Tracts carry only the band, so no tract-level minutes or population ship (research R8).
    bands = work / "bands.csv"
    with open(config.INTERIM / "trips.csv", newline="") as f, open(bands, "w", newline="") as out:
        w = csv.writer(out)
        w.writerow(["GEOID", "band"])
        for r in csv.DictReader(f):
            w.writerow([r["geoid"], r["band"] or "none"])
    # The cartographic boundary file stops at the shoreline, so water tracts in the Great Lakes are
    # not in it. Record which tracts the map draws, with land area, for the method note (T076).
    mapshaper(
        "-i", fetch("tracts"),
        "-filter-fields", "GEOID,ALAND",
        "-o", str(config.INTERIM / "drawn_tracts.csv"), "format=csv",
    )
    mapshaper(
        "-i", fetch("tracts"),
        "-join", str(bands), "keys=GEOID,GEOID", "fields=band", "string-fields=GEOID",
        "-each", "band = band || 'none'",
        "-filter-fields", "band",
        "-simplify", "8%", "keep-shapes",
        "-o", str(config.SITE_DATA / "tracts.topojson"), "format=topojson", "quantization=100000",
    )

    counties = work / "counties.json"
    mapshaper(
        "-i", fetch("counties"),
        "-filter", f"STATEFP == '{config.WI_STATE_FIPS}'",
        "-filter-fields", "NAME",
        "-simplify", "8%", "keep-shapes",
        "-o", str(counties), "format=geojson",
    )
    state = work / "state.json"
    mapshaper(
        "-i", fetch("states"),
        "-filter", f"STATEFP == '{config.WI_STATE_FIPS}'",
        "-filter-fields", "NAME",
        "-simplify", "8%", "keep-shapes",
        "-o", str(state), "format=geojson",
    )
    roads = work / "roads.json"
    mapshaper(
        "-i", fetch("roads"),
        "-filter", "RTTYP == 'I' || RTTYP == 'U'",
        "-filter-fields", "FULLNAME,RTTYP",
        "-simplify", "5%",
        "-o", str(roads), "format=geojson",
    )
    clinics = work / "clinics.csv"
    with open(config.INTERIM / "clinics.csv", newline="") as f, open(clinics, "w", newline="") as out:
        w = csv.writer(out)
        w.writerow(["name", "city", "lat", "lon"])
        for r in csv.DictReader(f):
            if r["included"] == "true":
                w.writerow([r["name"], r["city"], r["lat"], r["lon"]])
    clinic_points = work / "clinics.json"
    mapshaper("-i", str(clinics), "-points", "x=lon", "y=lat", "-filter-fields", "name,city",
              "-o", str(clinic_points), "format=geojson")
    mapshaper(
        "-i", str(state), str(counties), str(roads), str(clinic_points), "combine-files",
        "-rename-layers", "state,counties,roads,clinics",
        "-o", str(config.SITE_DATA / "context.topojson"), "format=topojson", "quantization=100000",
    )
