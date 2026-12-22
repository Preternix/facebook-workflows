"""Rewrite a saved input from another Facebook Actor with Preternix field names. Runs locally, makes no network calls.

Usage: python3 migrations/convert_input.py <source-actor> <saved-input.json | ->

Prints {"actor": ..., "input": ...} to standard output and review notes to standard error. An option with no
equivalent stops with exit status 2 and the field's name, and nothing is printed to standard output.
"""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import sys

POSTS_SEARCH = "deepmine/facebook-posts-search"
MARKETPLACE = "deepmine/facebook-marketplace-scraper"
SOURCES = {
    "scraper_one/facebook-posts-search": POSTS_SEARCH,
    "curious_coder/facebook-marketplace": MARKETPLACE,
}
DEFAULT_POSTS = 10
DEFAULT_LISTINGS = 100
CONDITIONS = {"new": "new", "like_new": "used_like_new", "used_like_new": "used_like_new", "good": "used_good",
              "used_good": "used_good", "fair": "used_fair", "used_fair": "used_fair"}
SORTS = ("", "creation_time_descend", "price_ascend", "price_descend", "distance_ascend")
MARKET_KEYS = ("urls", "searchKeyword", "location", "radiusKm", "latitude", "longitude", "sortBy", "minPrice",
               "maxPrice", "condition", "daysSinceListed", "availability", "deliveryMethod", "getListingDetails",
               "getAllListingPhotos", "strictFiltering", "maxPagesPerUrl", "untilDate", "proxy", "cookies",
               "onlyNewListings", "cacheStorageId")
POSTS_KEYS = ("query", "resultsCount", "maxResults", "maxItems", "searchType", "location", "startDate", "endDate")


class Refused(ValueError):
    """An input this converter can't rewrite: the message names the field."""


def blank(value):
    return value is None or value == "" or value == [] or value == {}


def whole(value, key, minimum=1):
    if blank(value):
        return None
    if type(value) is not int or value < minimum:
        raise Refused(f"{key} must be a whole number of at least {minimum}")
    return value


def day(value, key):
    if blank(value):
        return None
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise Refused(f"{key} must be a date written YYYY-MM-DD")
    try:
        date.fromisoformat(value)
    except ValueError:
        raise Refused(f"{key} is not a calendar date") from None
    return value


def place_id(value):
    """A Facebook location ID, or a place link that ends in one (as the posts search reads it)."""
    text = str(value).strip() if isinstance(value, (str, int)) and not isinstance(value, bool) else None
    if text is None:
        raise Refused("location must be a Facebook location ID")
    tail = re.split(r"[?#]", text)[0].rstrip("/")
    last = re.split(r"[/-]", tail)[-1]
    if re.fullmatch(r"[0-9]{5,20}", last):
        return last
    raise Refused("location must be a Facebook location ID (digits) or a place link ending in one, not a place name")


def posts_search(data, notes):
    unknown = sorted(set(data) - set(POSTS_KEYS))
    if unknown:
        raise Refused(f"{unknown[0]} has no equivalent here")
    query = data.get("query")
    if not isinstance(query, str) or not query.strip():
        raise Refused("query must hold the words to search for")
    out = {"searchQueries": [" ".join(query.split())]}
    sort = data.get("searchType", "top")
    if sort not in ("top", "latest", ""):
        raise Refused("searchType must be top or latest")
    out["searchSortBy"] = "recent" if sort == "latest" else "top"
    limits = {key: whole(data.get(key), key) for key in ("resultsCount", "maxResults", "maxItems")}
    given = {key: n for key, n in limits.items() if n is not None}
    if given:
        out["resultsLimit"] = min(given.values())
        if len(set(given.values())) > 1:
            notes.append("Several post limits were given; the smallest, %d, is used." % out["resultsLimit"])
    else:
        out["resultsLimit"] = DEFAULT_POSTS
        notes.append(f"No post limit was given; using {DEFAULT_POSTS}. Without a limit every matching post is read.")
    if not blank(data.get("location")):
        out["searchLocation"] = place_id(data["location"])
        if out["searchSortBy"] == "top":
            out["searchSortBy"] = "recent"
            notes.append("A location search returns the newest posts first, so searchSortBy is recent.")
    newer, older = day(data.get("startDate"), "startDate"), day(data.get("endDate"), "endDate")
    if newer and older and newer >= older:
        raise Refused("startDate must be before endDate")
    if newer:
        out["onlyPostsNewerThan"] = newer
    if older:
        out["onlyPostsOlderThan"] = older
    return out


def link(entry):
    url = entry.get("url") if isinstance(entry, dict) else entry
    if not isinstance(url, str) or not url.strip():
        raise Refused("urls entries must be links or {\"url\": link} objects")
    url = url.strip()
    if re.fullmatch(r"[0-9]{6,20}", url):
        url = f"https://www.facebook.com/marketplace/item/{url}/"
    if not re.fullmatch(r"https://(?:www\.|m\.|web\.)?facebook\.com/marketplace/\S+", url):
        raise Refused("urls must hold Facebook Marketplace links or listing IDs")
    return {"url": url}


def marketplace(data, notes):
    unknown = sorted(set(data) - set(MARKET_KEYS))
    if unknown:
        raise Refused(f"{unknown[0]} has no equivalent here")
    for key in ("cookies",):
        if not blank(data.get(key)):
            raise Refused(f"{key} is never accepted: the Actor reads public listings without an account")
    for key in ("onlyNewListings", "strictFiltering"):
        if data.get(key) not in (None, False):
            raise Refused(f"{key} has no equivalent: every matching listing is returned and charged")
    for key in ("latitude", "longitude"):
        if not blank(data.get(key)):
            raise Refused(f"{key} has no equivalent: set location to a city, such as Austin, TX")
    for key in ("untilDate", "maxPagesPerUrl"):
        if not blank(data.get(key)):
            raise Refused(f"{key} is not on the input form: send the saved input unchanged instead (see the guide)")
    if data.get("availability") not in (None, "", "in_stock"):
        raise Refused("availability out_of_stock is not on the input form: send the saved input unchanged instead")
    out = {}
    urls = data.get("urls")
    if not blank(urls):
        if not isinstance(urls, list):
            raise Refused("urls must be a list")
        out["startUrls"] = [link(entry) for entry in urls]
    for key in ("searchKeyword", "location"):
        value = data.get(key)
        if not blank(value):
            if not isinstance(value, str):
                raise Refused(f"{key} must be text")
            out[key] = value.strip()
    if "startUrls" not in out and "searchKeyword" not in out:
        raise Refused("add urls or a searchKeyword")
    if "startUrls" in out and ("searchKeyword" in out or "location" in out):
        notes.append("Links are read first; searchKeyword and location are used only when no link is given.")
    for key in ("radiusKm", "minPrice", "maxPrice"):
        value = whole(data.get(key), key, 0 if key != "radiusKm" else 1)
        if value is not None:
            out[key] = value
    if "minPrice" in out and "maxPrice" in out and out["minPrice"] > out["maxPrice"]:
        raise Refused("minPrice must not be above maxPrice")
    sort = data.get("sortBy")
    if not blank(sort):
        if sort not in SORTS:
            raise Refused("sortBy has an unsupported value")
        out["sortBy"] = sort
    days = data.get("daysSinceListed")
    if not blank(days):
        if days not in ("1", "7", "30"):
            raise Refused("daysSinceListed must be 1, 7 or 30")
        out["daysSinceListed"] = days
    delivery = data.get("deliveryMethod")
    if not blank(delivery):
        if delivery not in ("local_pickup", "shipping"):
            raise Refused("deliveryMethod must be local_pickup or shipping")
        out["deliveryMethod"] = delivery
    condition = data.get("condition")
    if not blank(condition):
        items = condition.split(",") if isinstance(condition, str) else condition
        if not isinstance(items, list) or not all(isinstance(c, str) and c.strip().lower() in CONDITIONS for c in items):
            raise Refused("condition must be new, used_like_new, used_good or used_fair")
        out["condition"] = list(dict.fromkeys(CONDITIONS[c.strip().lower()] for c in items))
    for old, new in (("getListingDetails", "includeListingDetails"), ("getAllListingPhotos", "getAllListingPhotos")):
        if old in data:
            if type(data[old]) is not bool:
                raise Refused(f"{old} must be true or false")
            out[new] = data[old]
    out["resultsLimit"] = DEFAULT_LISTINGS
    notes.append(f"Listings per link are capped at {DEFAULT_LISTINGS}; change resultsLimit to read more or fewer.")
    if not blank(data.get("cacheStorageId")):
        notes.append("cacheStorageId is not used: there is no listing history between runs.")
    if not blank(data.get("proxy")):
        notes.append("proxy is not carried over: the Actor uses its own proxy settings.")
    return out


def convert(source, data):
    """Return {"actor", "input", "notes"} for a saved input of `source`. Raises Refused."""
    if source not in SOURCES:
        raise Refused(f"no converter for {source}; see migrations/README.md")
    if not isinstance(data, dict):
        raise Refused("the saved input must be a JSON object")
    notes = []
    if source == "scraper_one/facebook-posts-search":
        out = posts_search(data, notes)
    else:
        out = marketplace(data, notes)
    return {"actor": SOURCES[source], "input": out, "notes": notes}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("source", choices=sorted(SOURCES))
    parser.add_argument("input", help="saved input JSON file, or - for standard input")
    args = parser.parse_args(argv)
    try:
        raw = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        result = convert(args.source, json.loads(raw))
    except json.JSONDecodeError:
        parser.exit(2, "Conversion stopped: the input is not valid JSON\n")
    except (OSError, UnicodeError):
        parser.exit(2, "Conversion stopped: could not read the input as UTF-8\n")
    except Refused as exc:
        parser.exit(2, f"Conversion stopped: {exc}\n")
    for note in result["notes"]:
        print(f"Review: {note}", file=sys.stderr)
    print(json.dumps({"actor": result["actor"], "input": result["input"]}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
