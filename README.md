# Facebook Workflows

## Switch from Apify's Facebook Actors in 10 seconds

**5x to 12x cheaper than Apify's own Facebook Actors. $0 start fee. No Facebook login or cookies.** Change one Actor ID and keep your saved input.

```diff
- client.actor("apify/facebook-posts-scraper").call(run_input=run_input)
+ client.actor("deepmine/facebook-posts-scraper").call(run_input=run_input)
```

| Job | You use today | Change to | Starter | Business | Cheaper | Switch |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Posts | `apify/facebook-posts-scraper` | [`deepmine/facebook-posts-scraper`](https://apify.com/deepmine/facebook-posts-scraper) | $4.00 to **$0.45** | $2.00 to **$0.34** | **5x** | [Guide](migrations/from-apify-facebook-posts.md) |
| Comments | `apify/facebook-comments-scraper` | [`deepmine/facebook-comments-scraper`](https://apify.com/deepmine/facebook-comments-scraper) | $2.00 to **$0.15** | $1.40 to **$0.12** | **11x** | [Guide](migrations/from-apify-facebook-comments.md) |
| Pages | `apify/facebook-pages-scraper` | [`deepmine/facebook-pages-scraper`](https://apify.com/deepmine/facebook-pages-scraper) | $8.20 to **$0.89** | $5.40 to **$0.65** | **8x** | [Guide](migrations/from-apify-facebook-pages.md) |
| Group posts | `apify/facebook-groups-scraper` | [`deepmine/facebook-groups-scraper`](https://apify.com/deepmine/facebook-groups-scraper) | $4.00 to **$0.42** | $2.60 to **$0.22** | **9x** | [Guide](migrations/from-apify-facebook-groups.md) |
| Marketplace listings | `apify/facebook-marketplace-scraper` | [`deepmine/facebook-marketplace-scraper`](https://apify.com/deepmine/facebook-marketplace-scraper) | $5.00 to **$0.29** | $2.60 to **$0.29** | **8x** | [Guide](migrations/from-apify-facebook-marketplace.md) |
| Reels | `apify/facebook-reels-scraper` | [`deepmine/facebook-reels-scraper`](https://apify.com/deepmine/facebook-reels-scraper) | $5.00 to **$0.33** | $3.16 to **$0.25** | **12x** | [Guide](migrations/from-apify-facebook-reels.md) |
| Photos | `apify/facebook-photos-scraper` | [`deepmine/facebook-photos-scraper`](https://apify.com/deepmine/facebook-photos-scraper) | $2.00 to **$0.29** | $1.10 to **$0.19** | **5x** | [Guide](migrations/from-apify-facebook-photos.md) |

USD per 1,000 results, Apify Store list prices checked December 24, 2026. "Cheaper" is the smallest gap over the Free, Starter, Scale and Business plans, rounded down. Start fees and add-ons of the other Actors, such as a date filter or listing details, are left out.

Collect public Facebook posts, comments, pages, group posts, Marketplace listings, reels, photos and videos. This MIT-licensed kit has quickstarts in Python, Node.js and curl, switch guides for the most used Facebook Actors, four n8n workflows, an MCP setup for AI assistants and a Claude skill.

- [Choose an Actor](#choose-an-actor)
- [Run your first query](#run-your-first-query)
- [Switch from another Facebook Actor](#switch-from-another-facebook-actor)
- [Import an n8n workflow](#import-an-n8n-workflow)
- [Connect an AI assistant](#connect-an-ai-assistant)
- [Verify locally](#verify-locally)

You need an Apify account to run the Actors. More than 100,000 rows a month? Write to enterprise@preternix.com.

### Switch from Curious Coder in 10 seconds

Change the Actor ID the same way. The last column says what happens to a saved input.

<!-- price-sync: ignore -->
| Job | You use today | Change to | Starter | Business | Cheaper | Your input |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Meta Ad Library ads | `apify/facebook-ads-scraper` | [`deepmine/meta-ad-library`](https://apify.com/deepmine/meta-ad-library) | $5.00 to **$0.13** | $3.40 to **$0.10** | **34x** | `startUrls`, `resultsLimit` and `activeStatus` keep their names |
| Facebook Marketplace listings | `curious_coder/facebook-marketplace` | [`deepmine/facebook-marketplace-scraper`](https://apify.com/deepmine/facebook-marketplace-scraper) | $0.50 to **$0.29** | $0.50 to **$0.29** | **1.7x** | `urls`, `searchKeyword`, `location` and price filters are read as they are |
| Meta Ad Library ads | `curious_coder/facebook-ads-library-scraper` | [`deepmine/meta-ad-library`](https://apify.com/deepmine/meta-ad-library) | $0.75 to **$0.13** | $0.75 to **$0.10** | **5x** | `urls`, `count` and `limitPerSource` are read as they are |

USD per 1,000 results, Apify Store list prices checked December 24, 2026. "Cheaper" is the smallest gap over the Free, Starter, Scale and Business plans, rounded down. Start fees and add-ons of the other Actors are left out. Compare a small run with the columns your code reads before you move a schedule.

## Choose an Actor

USD on December 24, 2026, per 1,000 results. On Apify Store these four plans are the price tiers Free, Bronze, Silver and Gold; the Platinum and Diamond tiers pay the Business price. No Actor has a start charge. Check each Actor's **Pricing** tab for current rates.

| Actor | Use it for | Charged per | Free | Starter | Scale | Business |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| [Facebook Posts Scraper](https://apify.com/deepmine/facebook-posts-scraper) | A page's or profile's posts, with reactions by type, comments and shares counts, video views and transcripts, plus keyword searches | Post | $0.45 | $0.45 | $0.40 | $0.34 |
| [Facebook Posts Search](https://apify.com/deepmine/facebook-posts-search) | Public posts that match keywords, top or newest first, optionally at one place | Post | $1.49 | $1.49 | $1.19 | $0.79 |
| [Facebook Comments Scraper](https://apify.com/deepmine/facebook-comments-scraper) | Every public comment and reply of posts, reels, videos and photos | Comment | $0.15 | $0.15 | $0.13 | $0.12 |
| [Facebook Pages Scraper](https://apify.com/deepmine/facebook-pages-scraper) | One row per page: phones, emails, websites, address, rating, hours, followers and ad status | Page | $0.89 | $0.89 | $0.79 | $0.65 |
| [Facebook Page Search](https://apify.com/deepmine/facebook-page-search) | Business pages for a keyword and a place, with their contact details | Page | $1.29 | $1.29 | $1.09 | $0.99 |
| [Facebook Groups Scraper](https://apify.com/deepmine/facebook-groups-scraper) | Posts of public groups, with author, text, photos, links and counts | Group post | $0.42 | $0.42 | $0.35 | $0.22 |
| [Facebook Marketplace Scraper](https://apify.com/deepmine/facebook-marketplace-scraper) | Listings from Marketplace links or a keyword and city, with listing details included | Listing | $0.29 | $0.29 | $0.29 | $0.29 |
| [Facebook Reels Scraper](https://apify.com/deepmine/facebook-reels-scraper) | A page's reels with exact plays, MP4 and audio links and transcripts | Reel | $0.35 | $0.33 | $0.30 | $0.25 |
| [Facebook Photos Scraper](https://apify.com/deepmine/facebook-photos-scraper) | Photos of pages and albums, full size, with caption and counts | Photo | $0.29 | $0.29 | $0.25 | $0.19 |
| [Facebook Video Downloader](https://apify.com/deepmine/facebook-video-downloader) | MP4 download links (HD and SD) and audio of video and reel links | Video | $2.49 | $2.49 | $1.99 | $1.49 |

Notes on charges:

- Facebook Posts Scraper and Facebook Posts Search add $0.15 (Free) to $0.12 (Business) per 1,000 comments, only when you turn on each post's comments.
- Date windows, transcripts and Marketplace listing details are included in the result price.
- Results left out by a filter are not charged. An input an Actor can't run stops before anything is charged, with a message that names the field.

## Run your first query

Create an [Apify API token](https://console.apify.com/settings/integrations) and set it as `APIFY_TOKEN`. In Bash, you can paste it without printing it or saving it in your shell history:

```bash
read -rs APIFY_TOKEN
export APIFY_TOKEN
```

From the repository root, pick an Actor and run the quickstart. Without `--run`, each script prints the request it would send and makes no network call. With `--run`, it starts a billable run capped at $0.10 in Actor charges and prints up to 100 result rows.

```sh
python3 examples/facebook_quickstart.py facebook-posts-scraper --run
node examples/facebook-quickstart.mjs facebook-marketplace-scraper --run
sh examples/facebook-quickstart.sh facebook-comments-scraper --run
```

The scripts need Python 3.9 or newer, Node.js 18 or newer, or curl, and no packages. Edit the input for each Actor in [examples/inputs](examples/inputs/). They call the `run-sync-get-dataset-items` endpoint, which waits for up to 5 minutes; for longer runs, [start the run](https://docs.apify.com/api/v2/act-runs-post), wait for it to succeed, then read its dataset.

The same call with the official clients:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])
run = client.actor("deepmine/facebook-marketplace-scraper").call(
    run_input={"searchKeyword": "road bike", "location": "Austin, TX", "resultsLimit": 30},
    max_total_charge_usd=Decimal("0.10"),
)
if not isinstance(run, dict):  # apify-client 3 returns an object
    run = {"defaultDatasetId": run.default_dataset_id}
for row in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(row["listingTitle"], row["priceFormatted"], row["listingUrl"])
```

```js
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
const run = await client.actor('deepmine/facebook-posts-scraper').call(
  { startUrls: [{ url: 'https://www.facebook.com/humansofnewyork' }], resultsLimit: 10 },
  { maxTotalChargeUsd: 0.1 },
);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
```

From an AI assistant, ask in plain words after you [connect MCP](#connect-an-ai-assistant), for example: "Find 20 road bikes under $800 on Facebook Marketplace in Austin, TX, with links. Cap the run at $0.05."

### n8n, Make, Claude and Cursor

The Facebook Posts input from [examples/inputs](examples/inputs/facebook-posts-scraper.json), with the same $0.10 cap.

**n8n** (copy the block, click the canvas, press Ctrl+V)

```json
{
  "nodes": [
    {
      "parameters": {
        "method": "POST",
        "url": "https://api.apify.com/v2/acts/XGivOUAkUfVQgA5h9/run-sync-get-dataset-items?maxTotalChargeUsd=0.10",
        "authentication": "genericCredentialType",
        "genericAuthType": "httpBearerAuth",
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "{\"startUrls\":[{\"url\":\"https://www.facebook.com/humansofnewyork\"}],\"resultsLimit\":10,\"onlyPostsNewerThan\":\"14 days\"}",
        "options": {
          "timeout": 310000
        }
      },
      "id": "7b09a60f-ddb8-5239-bf6b-b17458c4c27c",
      "name": "Facebook Posts Scraper",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [
        0,
        0
      ]
    }
  ],
  "connections": {}
}
```

Open the node and create a **Bearer Auth** credential with your Apify token. Every result row becomes one n8n item.

**Make** (add the **HTTP** app, module **Make a request**)

| Setting | Value |
| --- | --- |
| URL | `https://api.apify.com/v2/acts/XGivOUAkUfVQgA5h9/run-sync-get-dataset-items?maxTotalChargeUsd=0.10` |
| Method | `POST` |
| Header | Name `Authorization`, value `Bearer YOUR_APIFY_TOKEN` |
| Body type | `Raw`, content type `JSON (application/json)` |
| Request content | `{"startUrls":[{"url":"https://www.facebook.com/humansofnewyork"}],"resultsLimit":10,"onlyPostsNewerThan":"14 days"}` |
| Parse response | `Yes` |
| Timeout | `300` |

Add an **Iterator** on `Data` to get one bundle per row. The n8n node and the Make module wait up to 5 minutes. For longer runs, start the run with `/runs` and read its dataset when it has finished.

**Claude, Cursor and other MCP clients** (sign in to Apify when asked)

```json
{
  "mcpServers": {
    "apify-facebook-posts-scraper": {
      "type": "http",
      "url": "https://mcp.apify.com/?tools=call-actor,deepmine/facebook-posts-scraper"
    }
  }
}
```

`call-actor` is the tool that accepts a spend cap, so ask your assistant to cap the run at $0.10.

## Switch from another Facebook Actor

Saved inputs from the most used Facebook Actors on Apify run on the Preternix Actors after you change only the Actor ID. Each guide shows the input that runs unchanged, what each field does here, what to check in the output, and a price comparison. Where an input is better converted first, the guide says so, and a local converter does it.

| Guide | Covers |
| --- | --- |
| [Posts](migrations/from-apify-facebook-posts.md) | Apify Facebook Posts Scraper |
| [Comments](migrations/from-apify-facebook-comments.md) | Apify Facebook Comments Scraper |
| [Pages](migrations/from-apify-facebook-pages.md) | Apify Facebook Pages Scraper |
| [Groups](migrations/from-apify-facebook-groups.md) | Apify Facebook Groups Scraper and memo23 Public Group Posts Scraper |
| [Marketplace](migrations/from-apify-facebook-marketplace.md) | Apify Facebook Marketplace Scraper |
| [Marketplace, Curious Coder](migrations/from-curious-coder-marketplace.md) | Curious Coder Facebook Marketplace |
| [Reels](migrations/from-apify-facebook-reels.md) | Apify Facebook Reels Scraper |
| [Photos](migrations/from-apify-facebook-photos.md) | Apify Facebook Photos Scraper |
| [Posts search](migrations/from-scraper-one-posts-search.md) | scraper_one Facebook Posts Search |

See [how to switch safely](migrations/README.md#how-to-switch-safely) before you change a production flow.

## Import an n8n workflow

Each workflow ships inactive, with a `YOUR_APIFY_TOKEN` placeholder in place of a token, and caps every Actor run at $0.10 in Actor charges. The [n8n setup guide](n8n/README.md) lists the credentials, sheet columns and placeholders for each one.

| Workflow | What it does |
| --- | --- |
| [Comments sentiment to Slack and Sheets](n8n/facebook-comments-sentiment-slack-sheets.json) | Reads the newest comments on your page's latest posts, scores each one positive, neutral or negative, logs them to Google Sheets and alerts Slack about negative ones |
| [Marketplace deal radar to Telegram](n8n/facebook-marketplace-deal-radar-telegram.json) | Searches Marketplace in your city every hour and sends new listings under your price to Telegram once each |
| [Group leads to a CRM webhook](n8n/facebook-group-leads-crm-webhook.json) | Finds new posts in public groups that ask for what you sell and sends them to your CRM's webhook |
| [Competitor pages monitor to Sheets](n8n/facebook-pages-competitor-monitor-sheets.json) | Records competitors' followers, rating and ad status in Google Sheets every day, with the change since the last run |

## Connect an AI assistant

[mcp/server-slim.json](mcp/server-slim.json) connects a client that supports remote HTTP MCP, such as Claude Code (`.mcp.json`, then `/mcp`) or Cursor, to Apify's hosted MCP server with five Facebook Actors selected. [mcp/server.json](mcp/server.json) selects all ten. See the [MCP guide](mcp/README.md) for when to use each and for example requests.

The [Claude skill](.claude/skills/preternix-facebook/SKILL.md) tells an assistant which Actor fits a request, how to cap a paid run, how to move a saved input from another Actor and how to cite posts, comments and listings. Open this repository as a Claude Code project to use it, or copy its folder into `.claude/skills/` in your project.

## Verify locally

```sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
node scripts/build-workflows.mjs --check
```

These checks need no credentials and never start an Actor. They run every JSON example, guide input, converter output and n8n Actor input through Apify's own input validator against the Actors' input schemas in [schemas](schemas/), check that every input shown as running unchanged uses only names the Actor reads, run the workflow code on sample rows, scan for secrets, and check every link between files in this repository. The validator comes from the [Apify CLI](https://docs.apify.com/cli) (`npm install -g apify-cli`); set `APIFY_NODE_MODULES` to another `node_modules` folder with `@apify/input_schema` and `ajv` if you keep them elsewhere.

Code in this repository is [MIT licensed](LICENSE). Review Facebook's terms and the laws that apply to you before you collect or use data, handle personal data in comments and group posts with care, and only download media you have the right to save.
