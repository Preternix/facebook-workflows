#!/usr/bin/env python3
"""Run a Preternix Facebook Actor on Apify and print its results as JSON Lines.

    python3 examples/facebook_quickstart.py facebook-posts-scraper          # show the request only
    python3 examples/facebook_quickstart.py facebook-posts-scraper --run    # start a billable run

The input comes from examples/inputs/<actor>.json. --run needs APIFY_TOKEN in the environment.
Standard library only; Python 3.9 or newer.
"""

import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

INPUTS = Path(__file__).resolve().parent / "inputs"
API = "https://api.apify.com/v2/acts/deepmine~{actor}/run-sync-get-dataset-items"
QUERY = {"timeout": "240", "maxTotalChargeUsd": "0.10", "limit": "100", "clean": "true"}


def request_for(actor):
    path = INPUTS / f"{actor}.json"
    if not actor.replace("-", "").isalnum() or not path.is_file():
        names = ", ".join(sorted(p.stem for p in INPUTS.glob("*.json")))
        raise SystemExit(f"Unknown Actor {actor!r}. Choose one of: {names}")
    url = API.format(actor=actor) + "?" + urllib.parse.urlencode(QUERY)
    return url, json.loads(path.read_text(encoding="utf-8"))


def main(argv):
    if len(argv) < 2:
        raise SystemExit(__doc__)
    url, body = request_for(argv[1])
    if "--run" not in argv[2:]:
        print(json.dumps({"method": "POST", "url": url, "input": body}, indent=2))
        return
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        raise SystemExit("Set APIFY_TOKEN first.")
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=300) as response:
        for row in json.load(response):
            print(json.dumps(row, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv)
