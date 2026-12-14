"""HTTP helpers that cache every response under data/raw/ with its request and retrieval date.

A rerun reads the cache and never calls the service again, which keeps the build reproducible
(constitution Principle V) and light on shared public servers.
"""

import datetime as dt
import hashlib
import json
import time
import urllib.error
import urllib.request
from pathlib import Path

from . import config


def _key(*parts: str) -> str:
    return hashlib.sha256("\n".join(parts).encode()).hexdigest()[:20]


def _fetch(req: urllib.request.Request, attempts: int = 4) -> bytes:
    shown = req.full_url.split("&key=")[0]
    delay = 5.0
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                return resp.read()
        except urllib.error.HTTPError as err:
            if err.code in (429, 502, 503, 504) and attempt < attempts - 1:
                time.sleep(delay)
                delay *= 2
                continue
            body = err.read()[:500].decode(errors="replace")
            raise RuntimeError(f"{shown} returned HTTP {err.code}: {body}") from err
    raise RuntimeError(f"{shown} failed after {attempts} attempts")


def _cached(cache_dir: Path, key: str, meta: dict, fetch) -> bytes:
    cache_dir.mkdir(parents=True, exist_ok=True)
    body_path = cache_dir / f"{key}.body"
    meta_path = cache_dir / f"{key}.meta.json"
    if body_path.exists() and meta_path.exists():
        return body_path.read_bytes()
    body = fetch()
    body_path.write_bytes(body)
    meta["retrieved"] = dt.datetime.now().isoformat(timespec="seconds")
    meta_path.write_text(json.dumps(meta, indent=2))
    time.sleep(config.REQUEST_PAUSE)
    return body


def cached_get(url: str, cache_dir: Path, secret_query: str = "") -> bytes:
    """GET with caching. secret_query (such as an API key) is sent but never cached or logged."""
    req = urllib.request.Request(url + secret_query, headers={"User-Agent": config.USER_AGENT})
    return _cached(cache_dir, _key("GET", url), {"method": "GET", "url": url}, lambda: _fetch(req))


def cached_post_json(url: str, payload: dict, cache_dir: Path) -> bytes:
    data = json.dumps(payload, sort_keys=True).encode()
    req = urllib.request.Request(
        url, data=data,
        headers={"User-Agent": config.USER_AGENT, "Content-Type": "application/json"},
    )
    meta = {"method": "POST", "url": url, "payload": payload}
    return _cached(cache_dir, _key("POST", url, data.decode()), meta, lambda: _fetch(req))


def retrieved_dates(cache_dir: Path) -> list[str]:
    """Retrieval dates of every cached response in a folder, for the sources list."""
    dates = set()
    for meta in cache_dir.glob("*.meta.json"):
        dates.add(json.loads(meta.read_text())["retrieved"][:10])
    return sorted(dates)
