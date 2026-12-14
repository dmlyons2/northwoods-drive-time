"""Paths and settings shared by every pipeline step."""

from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
RAW = REPO / "data" / "raw"
INTERIM = REPO / "data" / "interim"
SITE_DATA = REPO / "site" / "public" / "data"

VALHALLA_URL = "https://valhalla1.openstreetmap.de"
# Origins per matrix request, against all included clinics (research R1).
MATRIX_BATCH = 20
# Seconds to wait between uncached requests to shared public servers.
REQUEST_PAUSE = 1.0
USER_AGENT = "dataviz-pipeline/0.1"

# Drive-time bands for data-model.md Trip.band: (code, lower minute bound).
BANDS = [("lt30", 0), ("30to60", 30), ("60to90", 60), ("ge90", 90)]

# Northwoods candidates before the data-model.md Northwoods rule is applied.
NORTHWOODS_CANDIDATES = ["Florence", "Forest", "Vilas", "Oneida"]
NORTHWOODS_MIN_MINUTES = 90

WI_STATE_FIPS = "55"


def band_for(minutes: float) -> str:
    """Return the Trip.band code for a calibrated drive time in minutes."""
    code = BANDS[0][0]
    for name, lower in BANDS:
        if minutes >= lower:
            code = name
    return code
