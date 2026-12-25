"""Offline checks for the kit: no credentials, no network, no Actor runs."""

import json
import os
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "migrations"))
import convert_input  # noqa: E402

CONTRACTS = json.loads((ROOT / "migrations" / "contracts.json").read_text(encoding="utf-8"))
ACTORS = CONTRACTS["actors"]
LIVE = json.loads((ROOT / "tests" / "fixtures" / "live-forms.json").read_text(encoding="utf-8"))["actors"]
OTHERS = json.loads((ROOT / "tests" / "fixtures" / "other-actor-forms.json").read_text(encoding="utf-8"))["actors"]
# Apify plan and the price tier it pays.
TIERS = {"Free": "Free", "Starter": "Bronze", "Scale": "Silver", "Business": "Gold"}
SKIP_DIRS = {".git", "__pycache__", "node_modules"}
ALL_FILES = sorted(p for p in ROOT.rglob("*") if p.is_file() and not SKIP_DIRS & set(p.relative_to(ROOT).parts))
MARKDOWN = [p for p in ALL_FILES if p.suffix == ".md"]
TEXT_FILES = [p for p in ALL_FILES if p.suffix in {".md", ".json", ".py", ".mjs", ".sh"} or p.name in {"LICENSE", ".gitignore"}]
SKILL = ROOT / ".claude" / "skills" / "preternix-facebook" / "SKILL.md"
TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "array": list, "object": dict}
MARKER = re.compile(r"<!-- payload: (\S+)(?: (runs-on|converts-to) (\S+))? -->\n```json\n(.*?)\n```", re.S)
SLUG = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
SECRET = re.compile(
    r"apify_api_[A-Za-z0-9]{10,}|sk-[A-Za-z0-9_-]{16,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}"
    r"|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{20,}\.|ghp_[A-Za-z0-9]{20,}|secret_[A-Za-z0-9]{30,}|ntn_[A-Za-z0-9]{20,}"
    r"|[0-9]{8,10}:AA[A-Za-z0-9_-]{30,}"
)
DASH = re.compile("[\\u2013\\u2014]")
CAP = 0.10
TOKEN_PLACEHOLDER = "YOUR_APIFY_TOKEN"


def schema(slug):
    return json.loads((ROOT / "schemas" / (slug.split("/", 1)[1] + ".json")).read_text(encoding="utf-8"))


def check_value(test, slug, key, value, spec):
    test.assertIsInstance(value, TYPES[spec["type"]], f"{slug}: {key}")
    if spec["type"] in ("integer", "number"):
        test.assertNotIsInstance(value, bool, f"{slug}: {key}")
    if "enum" in spec:
        test.assertIn(value, spec["enum"], f"{slug}: {key}")
    if spec["type"] == "array" and isinstance(spec.get("items"), dict) and "enum" in spec["items"]:
        for item in value:
            test.assertIn(item, spec["items"]["enum"], f"{slug}: {key}")
    if "minimum" in spec:
        test.assertGreaterEqual(value, spec["minimum"], f"{slug}: {key}")
    if "maximum" in spec:
        test.assertLessEqual(value, spec["maximum"], f"{slug}: {key}")


def check_live(test, slug, data):
    """A native input also runs as meant on the Actor's published form (tests/fixtures/live-forms.json)."""
    live = LIVE[slug]
    for key, value in data.items():
        test.assertIn(key, live["fields"], f"{slug}: {key} is not on the published form")
        if key in live["strictValues"]:
            test.assertIn(value, live["strictValues"][key], f"{slug}: {key} = {value!r} is refused by the published form")
        if key in live.get("strictItemValues", {}):
            for item in value:
                test.assertIn(item, live["strictItemValues"][key], f"{slug}: {key} item {item!r}")
    for key in live["required"]:
        test.assertIn(key, data, f"{slug}: the published form requires {key}")


def check_native(test, slug, data):
    """An input written with the Actor's own field names: valid on schemas/ and on the published form."""
    fields = schema(slug)["properties"]
    test.assertIsInstance(data, dict)
    for key, value in data.items():
        test.assertIn(key, fields, f"{slug} has no input field {key}")
        check_value(test, slug, key, value, fields[key])
    check_live(test, slug, data)


def check_other(test, source, data):
    """Another Actor's input: only that Actor's own field names, and its fixed values where known."""
    test.assertIn(source, OTHERS, f"no published form recorded for {source}")
    test.assertIsInstance(data, dict)
    for key, value in data.items():
        test.assertIn(key, OTHERS[source]["fields"], f"{source} has no input field {key}")
        if key in OTHERS[source]["values"]:
            test.assertIn(value, OTHERS[source]["values"][key], f"{source}: {key} = {value!r}")


def check_drop_in(test, source, slug, data):
    """Another Actor's input that a guide says runs unchanged: every key is the Actor's own or a reviewed name."""
    contract = ACTORS[slug]
    test.assertIn(source, contract.get("dropIn", {}), f"{slug} has no reviewed input names for {source}")
    names = set(contract["dropIn"][source])
    fields = schema(slug)["properties"]
    for key, value in data.items():
        if key in fields:
            check_value(test, slug, key, value, fields[key])
        else:
            test.assertIn(key, names, f"{source} -> {slug}: {key} is not read")


def payloads():
    """Every marked JSON example: (file, source, how, target, data). how is None, 'runs-on' or 'converts-to'."""
    for path in MARKDOWN:
        for match in MARKER.finditer(path.read_text(encoding="utf-8")):
            yield path, match.group(1), match.group(2), match.group(3), json.loads(match.group(4))


def skill_rows():
    return re.findall(r"apify\.com/(deepmine/[a-z0-9-]+)\) \| `(\{.*\})` \|", SKILL.read_text(encoding="utf-8"))


def readme_actors():
    text = (ROOT / "README.md").read_text(encoding="utf-8")
    return re.findall(r"^\| \[(Facebook [^\]]+)\]\(https://apify\.com/(deepmine/[a-z0-9-]+)\) \| [^|]+ \| ([^|]+) \| "
                      r"\$([0-9.]+) \| \$([0-9.]+) \| \$([0-9.]+) \| \$([0-9.]+) \|$", text, re.M)


def n8n_files():
    return sorted((ROOT / "n8n").glob("*.json"))


def apify_calls(workflow):
    """HTTP Request nodes that call the Apify API."""
    return [n for n in workflow["nodes"] if "api.apify.com" in str(n["parameters"].get("url", ""))]


PASTE = re.compile(r"```json\n(\{\n  \"(?:nodes|mcpServers)\".*?)```", re.S)  # blocks to paste into n8n and MCP clients


class Payloads(unittest.TestCase):
    def test_every_json_block_is_marked(self):
        for path in MARKDOWN:
            text = path.read_text(encoding="utf-8")
            with self.subTest(path=path.name):
                self.assertEqual(text.count("```json") - len(PASTE.findall(text)), len(MARKER.findall(text)))

    def test_paste_blocks_run_the_example_input(self):
        """The n8n node and the Make settings of the README send examples/inputs/facebook-posts-scraper.json."""
        text = (ROOT / "README.md").read_text(encoding="utf-8")
        example = json.loads((ROOT / "examples" / "inputs" / "facebook-posts-scraper.json").read_text(encoding="utf-8"))
        node = json.loads(PASTE.search(text).group(1))["nodes"][0]
        make = dict(re.findall(r"^\| ([\w ]+) \| `(.+)` \|$", text, re.M))
        self.assertEqual(json.loads(node["parameters"]["jsonBody"]), example)
        self.assertEqual(json.loads(make["Request content"]), example)
        self.assertEqual(make["URL"], node["parameters"]["url"])
        self.assertNotIn("credentials", node)

    def test_marked_payloads_match_the_contracts(self):
        claims = set()
        found = list(payloads())
        for index, (path, source, how, target, data) in enumerate(found):
            with self.subTest(path=path.name, source=source, target=target):
                self.assertRegex(source, SLUG)
                if how == "runs-on":
                    self.assertTrue(target in ACTORS and not source.startswith("deepmine/"), target)
                    check_other(self, source, data)
                    check_drop_in(self, source, target, data)
                    claims.add((source, target))
                elif how == "converts-to":
                    check_other(self, source, data)
                    nxt = found[index + 1]
                    self.assertEqual((nxt[0], nxt[1], nxt[2]), (path, target, None), "a converted input is followed by its result")
                    self.assertEqual(convert_input.convert(source, data)["input"], nxt[4], "shown result = converter output")
                    self.assertEqual(convert_input.convert(source, data)["actor"], target)
                elif source.startswith("deepmine/"):
                    self.assertIn(source, ACTORS)
                    check_native(self, source, data)
                else:
                    check_other(self, source, data)
        reviewed = {(source, slug) for slug, c in ACTORS.items() for source in c.get("dropIn", {})}
        self.assertEqual(claims, reviewed, "every reviewed input set has an example, and only those are claimed")
        self.assertEqual(len(claims), 10)

    def test_contract_names_are_the_other_actors_own_and_not_ours(self):
        self.assertEqual(set(ACTORS), {"deepmine/" + p.stem for p in (ROOT / "schemas").glob("*.json")})
        self.assertEqual(set(ACTORS), set(LIVE))
        for slug, contract in ACTORS.items():
            fields = schema(slug)["properties"]
            self.assertEqual((ROOT / "migrations" / contract["schema"]).resolve(), (ROOT / "schemas" / (slug.split("/")[1] + ".json")).resolve())
            for group in ("dropIn", "refusedAtZero", "notRead", "noEffect"):
                for source, names in contract.get(group, {}).items():
                    with self.subTest(actor=slug, group=group, source=source):
                        self.assertIn(source, contract["dropIn"])
                        self.assertFalse(set(names) & set(fields), "own fields listed as other names")
                        self.assertLessEqual(set(names), set(OTHERS[source]["fields"]), "not that Actor's fields")
            for source in contract.get("dropIn", {}):
                with self.subTest(actor=slug, source=source):
                    groups = [set(contract.get(g, {}).get(source, [])) for g in ("dropIn", "refusedAtZero", "notRead", "noEffect")]
                    self.assertEqual(sum(len(g) for g in groups), len(set().union(*groups)), "a name in two groups")
                    # Every field of the other Actor's form is classified: ours, read, refused, not read or no effect.
                    self.assertEqual(set(OTHERS[source]["fields"]) - set(fields), set().union(*groups))

    def test_each_guide_names_every_name_it_does_not_read(self):
        for slug, contract in ACTORS.items():
            for source in contract.get("dropIn", {}):
                guides = [p for p in MARKDOWN if p.parent.name == "migrations" and f"payload: {source} runs-on {slug}" in p.read_text(encoding="utf-8")]
                self.assertTrue(guides, source)
                text = guides[0].read_text(encoding="utf-8")
                for name in contract["notRead"][source] + contract["refusedAtZero"][source] + contract.get("noEffect", {}).get(source, []):
                    with self.subTest(source=source, name=name):
                        self.assertIn(f"`{name}`", text)

    def test_guides_and_index(self):
        guides = sorted((ROOT / "migrations").glob("from-*.md"))
        self.assertEqual([p.name for p in guides], sorted([
            "from-apify-facebook-posts.md", "from-apify-facebook-comments.md", "from-apify-facebook-pages.md",
            "from-apify-facebook-groups.md", "from-apify-facebook-marketplace.md", "from-curious-coder-marketplace.md",
            "from-apify-facebook-reels.md", "from-apify-facebook-photos.md", "from-scraper-one-posts-search.md"]))
        index = (ROOT / "migrations" / "README.md").read_text(encoding="utf-8")
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        for path in guides:
            text = path.read_text(encoding="utf-8")
            with self.subTest(guide=path.name):
                self.assertIn(f"]({path.name})", index)
                self.assertIn(f"](migrations/{path.name})", readme)
                self.assertRegex(text, r"## Prices")
                self.assertIn("maxTotalChargeUsd", text + index)

    def test_posts_search_is_never_claimed_as_a_one_line_switch(self):
        # Facebook Posts Search reads only its own field names on its published form, so its guide converts inputs.
        self.assertNotIn("dropIn", ACTORS["deepmine/facebook-posts-search"])
        guide = (ROOT / "migrations" / "from-scraper-one-posts-search.md").read_text(encoding="utf-8")
        self.assertNotIn("runs-on deepmine/facebook-posts-search", guide)
        self.assertIn("converts-to deepmine/facebook-posts-search", guide)

    def test_examples_skill_and_n8n_inputs_run_on_the_published_forms(self):
        inputs = sorted((ROOT / "examples" / "inputs").glob("*.json"))
        self.assertEqual({p.stem for p in inputs}, {s.split("/")[1] for s in ACTORS})
        for path in inputs:
            with self.subTest(example=path.name):
                check_native(self, "deepmine/" + path.stem, json.loads(path.read_text(encoding="utf-8")))
        rows = skill_rows()
        self.assertEqual({slug for slug, _ in rows}, set(ACTORS))
        for slug, body in rows:
            with self.subTest(skill=slug):
                check_native(self, slug, json.loads(body))
        bodies = 0
        for path in n8n_files():
            for node in apify_calls(json.loads(path.read_text(encoding="utf-8"))):
                body = node["parameters"]["jsonBody"]
                if not body.startswith("="):
                    slug = "deepmine/" + re.search(r"acts/deepmine~([a-z0-9-]+)/", node["parameters"]["url"]).group(1)
                    with self.subTest(n8n=path.name, node=node["name"]):
                        check_native(self, slug, json.loads(body))
                    bodies += 1
        self.assertEqual(bodies, 4)


class Prices(unittest.TestCase):
    def test_readme_table_matches_the_contracts(self):
        rows = readme_actors()
        self.assertEqual(len(rows), 10)
        self.assertEqual({row[1] for row in rows}, set(ACTORS))
        for title, slug, per, *prices in rows:
            contract = ACTORS[slug]
            with self.subTest(actor=slug):
                self.assertEqual(title, contract["title"])
                self.assertEqual(per.strip(), contract["chargedPer"])
                self.assertEqual([float(p) for p in prices], [contract["prices"][t] for t in ("Free", "Bronze", "Silver", "Gold")])
                self.assertEqual(contract["prices"]["Platinum"], contract["prices"]["Gold"])
                self.assertEqual(contract["prices"]["Diamond"], contract["prices"]["Gold"])

    def test_readme_opening_table_matches_the_contracts(self):
        """The side-by-side table at the top: both prices, and the smallest gap over the four plans, rounded down."""
        text = (ROOT / "README.md").read_text(encoding="utf-8").split("\n### ")[0]
        rows = re.findall(r"^\| [^|]+ \| `([^`]+)` \| \[`([^`]+)`\]\([^)]+\) \| \$([\d.]+) to \*\*\$([\d.]+)\*\* \| \$([\d.]+) to \*\*\$([\d.]+)\*\* \| \*\*(\d+)x\*\* \|", text, re.M)
        self.assertEqual(len(rows), 7)
        gaps = []
        for other, slug, *prices, gap in rows:
            with self.subTest(actor=other):
                theirs = next(v for v in CONTRACTS["otherActors"][other].values() if isinstance(v, dict) and "Bronze" in v)
                ours = ACTORS[slug]["prices"]
                self.assertEqual([float(p) for p in prices], [theirs["Bronze"], ours["Bronze"], theirs["Gold"], ours["Gold"]])
                self.assertEqual(int(gap), int(min(theirs[t] / ours[t] for t in TIERS.values())))
                gaps.append(int(gap))
        self.assertIn(f"**{min(gaps)}x to {max(gaps)}x cheaper", text)

    def test_guide_price_tables_match_the_contracts(self):
        others = CONTRACTS["otherActors"]
        for path in sorted((ROOT / "migrations").glob("from-*.md")):
            text = path.read_text(encoding="utf-8")
            table = re.findall(r"^\| (Free|Starter|Scale|Business) \| (.*) \|$", text, re.M)
            target = re.search(r"\| Plan \| ([^|]+) \|", text).group(1)
            slug = next(s for s, c in ACTORS.items() if target.startswith(c["title"]) or (c["title"] == "Facebook Posts Search" and target.startswith("Facebook Posts Search")))
            with self.subTest(guide=path.name):
                self.assertEqual([t for t, _ in table], ["Free", "Starter", "Scale", "Business"])
                for plan, cells in table:
                    tier = TIERS[plan]
                    values = [float(c.strip().lstrip("$")) for c in cells.split("|")]
                    self.assertEqual(values[0], ACTORS[slug]["prices"][tier], tier)
                    # Every other number in the row is a price of an Actor in the contracts on that tier.
                    listed = {round(v[tier], 2) for o in others.values() for v in o.values() if isinstance(v, dict) and tier in v}
                    listed |= {round(v, 2) for o in others.values() for v in o.values() if isinstance(v, float)}
                    listed |= {round(c["prices"][tier], 2) for c in ACTORS.values()}
                    for value in values[1:]:
                        self.assertIn(round(value, 2), listed, f"{tier}: {value}")


class Converters(unittest.TestCase):
    CASES = [
        ("scraper_one/facebook-posts-search", {"query": "  electric   bikes ", "resultsCount": 30},
         {"searchQueries": ["electric bikes"], "searchSortBy": "top", "resultsLimit": 30}),
        ("scraper_one/facebook-posts-search", {"query": "vegan", "maxItems": 40, "maxResults": 25, "searchType": "latest"},
         {"searchQueries": ["vegan"], "searchSortBy": "recent", "resultsLimit": 25}),
        ("scraper_one/facebook-posts-search", {"query": "pizza", "location": "https://www.facebook.com/pages/London-United-Kingdom/106078429431815/"},
         {"searchQueries": ["pizza"], "searchSortBy": "recent", "resultsLimit": 10, "searchLocation": "106078429431815"}),
        ("scraper_one/facebook-posts-search", {"query": "pizza", "location": 106078429431815, "searchType": ""},
         {"searchQueries": ["pizza"], "searchSortBy": "recent", "resultsLimit": 10, "searchLocation": "106078429431815"}),
        ("curious_coder/facebook-marketplace", {"urls": [{"url": "https://www.facebook.com/marketplace/nyc/search?query=desk"}, "1234567890123456"], "getListingDetails": False},
         {"startUrls": [{"url": "https://www.facebook.com/marketplace/nyc/search?query=desk"}, {"url": "https://www.facebook.com/marketplace/item/1234567890123456/"}], "includeListingDetails": False, "resultsLimit": 100}),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "kayak", "location": "Austin, TX", "condition": ["used_good", "good", "new"], "deliveryMethod": "shipping", "availability": "in_stock", "radiusKm": 40, "sortBy": "", "proxy": {"useApifyProxy": True}},
         {"searchKeyword": "kayak", "location": "Austin, TX", "condition": ["used_good", "new"], "deliveryMethod": "shipping", "radiusKm": 40, "resultsLimit": 100}),
    ]
    REFUSALS = [
        ("scraper_one/facebook-posts-search", {"query": "x", "location": "London"}, "location"),
        ("scraper_one/facebook-posts-search", {"query": "x", "searchType": "recent"}, "searchType"),
        ("scraper_one/facebook-posts-search", {"query": "x", "resultsCount": 0}, "resultsCount"),
        ("scraper_one/facebook-posts-search", {"query": "x", "resultsCount": True}, "resultsCount"),
        ("scraper_one/facebook-posts-search", {"query": "x", "startDate": "7 days"}, "startDate"),
        ("scraper_one/facebook-posts-search", {"query": "x", "startDate": "2026-02-30"}, "startDate"),
        ("scraper_one/facebook-posts-search", {"query": "x", "startDate": "2026-12-01", "endDate": "2026-11-01"}, "startDate"),
        ("scraper_one/facebook-posts-search", {"query": " "}, "query"),
        ("scraper_one/facebook-posts-search", {"query": "x", "postType": "video"}, "postType"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "cookies": [{"name": "c_user"}]}, "cookies"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "onlyNewListings": True}, "onlyNewListings"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "strictFiltering": True}, "strictFiltering"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "latitude": 30.27}, "latitude"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "untilDate": "2026-11-01"}, "untilDate"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "maxPagesPerUrl": 2}, "maxPagesPerUrl"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "availability": "out_of_stock"}, "availability"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "condition": "mint"}, "condition"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "daysSinceListed": "0"}, "daysSinceListed"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "minPrice": 900, "maxPrice": 100}, "minPrice"),
        ("curious_coder/facebook-marketplace", {"urls": ["https://www.facebook.com/nike"]}, "urls"),
        ("curious_coder/facebook-marketplace", {"location": "nyc"}, "searchKeyword"),
        ("curious_coder/facebook-marketplace", {"searchKeyword": "x", "keywordz": "y"}, "keywordz"),
    ]

    def node(self, source, data):
        return subprocess.run(["node", str(ROOT / "migrations" / "convert_input.mjs"), source, "-"], input=json.dumps(data),
                              capture_output=True, text=True, timeout=30)

    def python(self, source, data):
        return subprocess.run([sys.executable, str(ROOT / "migrations" / "convert_input.py"), source, "-"], input=json.dumps(data),
                              capture_output=True, text=True, timeout=30)

    def test_conversions_match_in_python_and_node(self):
        for source, data, expected in self.CASES:
            with self.subTest(source=source, data=data):
                self.assertEqual(convert_input.convert(source, data)["input"], expected)
                for run in (self.python, self.node):
                    result = run(source, data)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    out = json.loads(result.stdout)
                    self.assertEqual(out, {"actor": convert_input.SOURCES[source], "input": expected})
                    check_native(self, out["actor"], out["input"])

    def test_refusals_exit_2_with_the_field_name_and_no_output(self):
        for source, data, field in self.REFUSALS:
            with self.subTest(source=source, data=data):
                with self.assertRaises(convert_input.Refused) as caught:
                    convert_input.convert(source, data)
                self.assertIn(field, str(caught.exception))
                for run in (self.python, self.node):
                    result = run(source, data)
                    self.assertEqual((result.returncode, result.stdout), (2, ""))
                    self.assertIn(field, result.stderr)

    def test_notes_are_printed_to_standard_error(self):
        result = self.python("scraper_one/facebook-posts-search", {"query": "x"})
        self.assertIn("Review: No post limit was given; using 10.", result.stderr)
        result = self.node("scraper_one/facebook-posts-search", {"query": "x"})
        self.assertIn("Review: No post limit was given; using 10.", result.stderr)

    def test_bad_json_and_unknown_sources(self):
        for cmd in ([sys.executable, str(ROOT / "migrations" / "convert_input.py")], ["node", str(ROOT / "migrations" / "convert_input.mjs")]):
            result = subprocess.run(cmd + ["scraper_one/facebook-posts-search", "-"], input="{", capture_output=True, text=True)
            self.assertEqual((result.returncode, result.stdout), (2, ""))
            result = subprocess.run(cmd + ["apify/facebook-posts-scraper", "-"], input="{}", capture_output=True, text=True)
            self.assertEqual((result.returncode, result.stdout), (2, ""))


class Workflows(unittest.TestCase):
    def test_n8n_templates_are_inactive_capped_and_hold_no_credentials(self):
        files = n8n_files()
        self.assertEqual([p.name for p in files], sorted([
            "facebook-comments-sentiment-slack-sheets.json", "facebook-marketplace-deal-radar-telegram.json",
            "facebook-group-leads-crm-webhook.json", "facebook-pages-competitor-monitor-sheets.json"]))
        calls = 0
        for path in files:
            workflow = json.loads(path.read_text(encoding="utf-8"))
            with self.subTest(workflow=path.name):
                self.assertIs(workflow["active"], False)
                self.assertNotIn("credentials", json.dumps(workflow))
                for node in apify_calls(workflow):
                    calls += 1
                    url = node["parameters"]["url"]
                    self.assertRegex(url, r"^https://api\.apify\.com/v2/acts/deepmine~[a-z0-9-]+/run-sync-get-dataset-items\?")
                    query = dict(part.split("=", 1) for part in url.split("?", 1)[1].split("&"))
                    self.assertEqual(query["maxTotalChargeUsd"], "0.10")
                    self.assertEqual(float(query["maxTotalChargeUsd"]), CAP)
                    self.assertLessEqual(int(query["timeout"]), 240)
                    headers = node["parameters"]["headerParameters"]["parameters"]
                    self.assertEqual(headers, [{"name": "Authorization", "value": "Bearer " + TOKEN_PLACEHOLDER}])
                    self.assertTrue(node["parameters"]["url"].startswith("https://api.apify.com/"))
        self.assertEqual(calls, 5)

    def test_workflows_match_the_build_script(self):
        result = subprocess.run(["node", str(ROOT / "scripts" / "build-workflows.mjs"), "--check"], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


class CustomerText(unittest.TestCase):
    def test_no_long_dashes_or_secrets(self):
        for path in TEXT_FILES:
            text = path.read_text(encoding="utf-8")
            with self.subTest(file=path.relative_to(ROOT).as_posix()):
                self.assertIsNone(SECRET.search(text))
                self.assertIsNone(DASH.search(text))

    def test_markdown_names_deepmine_only_in_actor_ids(self):
        for path in MARKDOWN:
            text = re.sub(r"deepmine[/~][a-z0-9-]+", "", path.read_text(encoding="utf-8"))
            with self.subTest(file=path.name):
                self.assertNotRegex(text, re.compile("deepmine", re.I))

    def test_links_between_files_resolve(self):
        for path in MARKDOWN:
            for target in re.findall(r"\]\(([^)\s]+)\)", path.read_text(encoding="utf-8")):
                if re.match(r"https?://|mailto:", target):
                    continue
                file, _, anchor = target.partition("#")
                dest = (path.parent / file).resolve() if file else path
                with self.subTest(file=path.name, link=target):
                    self.assertTrue(dest.exists(), target)
                    if anchor and dest.suffix == ".md":
                        heads = [re.sub(r"[^\w\- ]", "", h.strip().lower()).replace(" ", "-")
                                 for h in re.findall(r"^#+ (.*)$", dest.read_text(encoding="utf-8"), re.M)]
                        self.assertIn(anchor, heads)

    def test_mcp_files_select_only_kit_actors(self):
        for name, count in (("server.json", 10), ("server-slim.json", 5)):
            config = json.loads((ROOT / "mcp" / name).read_text(encoding="utf-8"))
            url = config["mcpServers"]["preternix-facebook"]["url"]
            self.assertTrue(url.startswith("https://mcp.apify.com/?tools="))
            tools = url.split("=", 1)[1].split(",")
            self.assertEqual(tools[:4], ["fetch-actor-details", "call-actor", "get-actor-run", "get-dataset-items"])
            self.assertEqual(len(tools[4:]), count)
            self.assertLessEqual(set(tools[4:]), set(ACTORS))


if __name__ == "__main__":
    unittest.main()
