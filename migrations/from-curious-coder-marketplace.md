# Switch from Curious Coder Facebook Marketplace

**At least 5x cheaper than `curious_coder/facebook-marketplace` with listing details: $0.29 against $1.50 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Marketplace Scraper](https://apify.com/deepmine/facebook-marketplace-scraper) reads the main fields of [`curious_coder/facebook-marketplace`](https://apify.com/curious_coder/facebook-marketplace), so a saved input runs after you change only the Actor ID. A few options have no counterpart; they are listed [below](#options-with-no-counterpart).

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-marketplace-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-marketplace-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-marketplace-scraper/runs`.

## Your saved input runs unchanged

A search link:

<!-- payload: curious_coder/facebook-marketplace runs-on deepmine/facebook-marketplace-scraper -->
```json
{
  "urls": ["https://www.facebook.com/marketplace/nyc/search?query=standing%20desk"],
  "getListingDetails": true,
  "maxPagesPerUrl": 3
}
```

A keyword and a city with filters:

<!-- payload: curious_coder/facebook-marketplace runs-on deepmine/facebook-marketplace-scraper -->
```json
{
  "searchKeyword": "iphone 15",
  "location": "Austin, TX",
  "minPrice": 200,
  "maxPrice": 700,
  "daysSinceListed": "7",
  "sortBy": "price_ascend",
  "deliveryMethod": "local_pickup",
  "untilDate": "2026-11-20"
}
```

| Curious Coder field | Read here as |
| --- | --- |
| `urls` | Marketplace search, category or item links, or listing IDs (`startUrls`). |
| `searchKeyword`, `location` | A keyword search in that city, used when no link is given. A city with its state, such as `Austin, TX`, searches that city. |
| `minPrice`, `maxPrice`, `radiusKm`, `daysSinceListed`, `sortBy`, `deliveryMethod` | The same Marketplace filters, with the same values. |
| `condition` | Send a list, such as `["used_like_new", "used_good"]`: the input form refuses a single text value. |
| `availability` | `out_of_stock` asks for sold listings; `in_stock` is the default. |
| `getListingDetails` | `includeListingDetails`: description, condition, attributes, coordinates and seller ratings. On by default and included in the listing price, so a saved `false` still reads details while the form default is on. Set `includeListingDetails` to `false` for a faster run. |
| `getAllListingPhotos` | Up to 32 photos per listing. |
| `maxPagesPerUrl` | Search pages read per link. |
| `untilDate` | Keeps listings created on or after this date (or a relative time such as `7 days`). Older ones are left out before they are charged. |
| `proxy` | `proxyConfiguration`. |

## Options with no counterpart

- `cookies` stops the run before anything is read or charged: the Actor reads public listings without an account.
- `onlyNewListings` and `cacheStorageId` are not read: a run does not remember listings from earlier runs, so every matching listing is returned and charged. Use `untilDate` or `daysSinceListed` to keep runs to new listings.
- `strictFiltering` is not read. The run log names every field it did not read.
- `latitude` and `longitude` are not used to place the search, and the run summary lists them; put the city in `location`.

## Convert the input instead

If you prefer an input with only the fields on the [input form](https://apify.com/deepmine/facebook-marketplace-scraper/input-schema), the local converter rewrites it, and stops with the field's name on an option it can't carry over, such as `untilDate`:

```sh
python3 migrations/convert_input.py curious_coder/facebook-marketplace saved-input.json
```

<!-- payload: curious_coder/facebook-marketplace converts-to deepmine/facebook-marketplace-scraper -->
```json
{
  "searchKeyword": "iphone 15",
  "location": "Austin, TX",
  "minPrice": 200,
  "maxPrice": 700,
  "daysSinceListed": "7",
  "sortBy": "price_ascend",
  "condition": "used_like_new,used_good",
  "getListingDetails": true
}
```

<!-- payload: deepmine/facebook-marketplace-scraper -->
```json
{
  "searchKeyword": "iphone 15",
  "location": "Austin, TX",
  "minPrice": 200,
  "maxPrice": 700,
  "sortBy": "price_ascend",
  "daysSinceListed": "7",
  "condition": ["used_like_new", "used_good"],
  "includeListingDetails": true,
  "resultsLimit": 100
}
```

The converter sets `resultsLimit` to 100 listings per link and prints a note; change it to read more or fewer.

## Check the output

Field names differ from Curious Coder's rows. Each row has `id`, `listingUrl`, `listingTitle`, `priceAmount` (a number), `priceFormatted`, `currency`, `locationText`, `city`, `state`, `createdAt`, `primaryPhotoUrl` and, with details, `description`, `condition` and the seller's name, join date and ratings. Match a small sample by `id` before you switch a schedule.

## Prices

USD per 1,000 listings, December 24, 2026.

| Plan | Facebook Marketplace Scraper (Preternix), details included | Curious Coder listing | Curious Coder full details |
| --- | ---: | ---: | ---: |
| Free | $0.29 | $0.50 | $1.00 |
| Starter | $0.29 | $0.50 | $1.00 |
| Scale | $0.29 | $0.50 | $1.00 |
| Business | $0.29 | $0.50 | $1.00 |

Curious Coder also lists a start charge of $0.00005 per GB of run memory. The Preternix price is lower on every plan, with or without details: on the Free plan, 1,000 listings with details cost $1.50 there and $0.29 here.
