# Switch guides

Each guide shows how to move a saved input from another Facebook Actor on Apify to a Preternix Facebook Actor, what each field does, what changes in the output, and how the prices compare.

| Guide | From | To |
| --- | --- | --- |
| [Apify Facebook Posts Scraper](from-apify-facebook-posts.md) | `apify/facebook-posts-scraper` | `deepmine/facebook-posts-scraper` |
| [Apify Facebook Comments Scraper](from-apify-facebook-comments.md) | `apify/facebook-comments-scraper` | `deepmine/facebook-comments-scraper` |
| [Apify Facebook Pages Scraper](from-apify-facebook-pages.md) | `apify/facebook-pages-scraper` | `deepmine/facebook-pages-scraper` |
| [Apify Facebook Groups Scraper](from-apify-facebook-groups.md) | `apify/facebook-groups-scraper`, `memo23/facebook-public-group-posts-scraper` | `deepmine/facebook-groups-scraper` |
| [Apify Facebook Marketplace Scraper](from-apify-facebook-marketplace.md) | `apify/facebook-marketplace-scraper` | `deepmine/facebook-marketplace-scraper` |
| [Curious Coder Facebook Marketplace](from-curious-coder-marketplace.md) | `curious_coder/facebook-marketplace` | `deepmine/facebook-marketplace-scraper` |
| [Apify Facebook Reels Scraper](from-apify-facebook-reels.md) | `apify/facebook-reels-scraper` | `deepmine/facebook-reels-scraper` |
| [Apify Facebook Photos Scraper](from-apify-facebook-photos.md) | `apify/facebook-photos-scraper` | `deepmine/facebook-photos-scraper` |
| [scraper_one Facebook Posts Search](from-scraper-one-posts-search.md) | `scraper_one/facebook-posts-search` | `deepmine/facebook-posts-search` (convert the input), `deepmine/facebook-posts-scraper` |

## How to switch safely

1. Pick one small saved input and run it on both Actors with a low limit.
2. Compare the IDs your integration joins on: the post, comment, page or listing ID, or its link.
3. Check the output fields your code reads. Each guide lists the names that stay the same and the ones that differ.
4. Read the run log once. Fields the Actor does not read are named there, and an input it can't run stops before anything is charged, with a message that names the field.
5. Change the Actor ID in your code, schedule, saved task or n8n node.

Each run is billed by the Actor you call. Set a charge cap while you test, for example `maxTotalChargeUsd=0.10` on the API call or **Max cost per run** in Apify Console.

## Convert an input

Two switches can use a converted input: scraper_one's posts search to Facebook Posts Search, and Curious Coder's Marketplace input written with only the fields on the Marketplace form. The converters in this folder run locally with Python 3.9 or newer or Node.js 18 or newer, need no packages and make no network calls.

```sh
python3 migrations/convert_input.py scraper_one/facebook-posts-search saved-input.json
node migrations/convert_input.mjs curious_coder/facebook-marketplace saved-input.json
```

Both print `{"actor": "...", "input": {...}}`. Send `input` as the request body to the Actor in `actor`. Use `-` in place of the file name to read standard input. Notes to review are printed to standard error. An option with no equivalent stops the converter with exit status 2 and the field's name, and nothing is printed to standard output.

Run options such as `maxTotalChargeUsd` are set on the API call, not in the input.

## How the examples are checked

Every JSON example in these guides is checked by the [test suite](../tests/). Each one passes Apify's own input validator against the Actor's input schema in [schemas](../schemas/), the same check Apify runs before a run starts. An input shown as running unchanged may use only its own field names that the Preternix Actor reads, listed per Actor in [contracts.json](contracts.json). An input written with Preternix field names may use only the Actor's own fields. Each converted example is the converters' real output for the input above it.

Prices in the guides are the Apify Store prices on December 21, 2026. Bronze, Silver and Gold are the price tiers of the Apify Starter, Scale and Business plans. Check each Actor's **Pricing** tab before you rely on a number.
