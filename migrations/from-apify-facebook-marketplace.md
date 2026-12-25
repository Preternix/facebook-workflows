# Switch from Apify Facebook Marketplace Scraper

**At least 8x cheaper than `apify/facebook-marketplace-scraper`: $0.29 against $5.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Marketplace Scraper](https://apify.com/deepmine/facebook-marketplace-scraper) reads the input of [`apify/facebook-marketplace-scraper`](https://apify.com/apify/facebook-marketplace-scraper) with the same field names, so a saved input runs after you change only the Actor ID. Coming from Curious Coder's Marketplace Actor? See [that guide](from-curious-coder-marketplace.md).

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-marketplace-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-marketplace-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-marketplace-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-marketplace-scraper runs-on deepmine/facebook-marketplace-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/marketplace/nyc/search/?query=road%20bike"}],
  "resultsLimit": 50,
  "includeListingDetails": true
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | Marketplace search, category or item links. Filters you set on Facebook stay in the link. |
| `resultsLimit` | Listings per link. Leave it out to read every listing the search shows. |
| `includeListingDetails` | Opens each listing for its description, condition, attributes, approximate coordinates, video link and seller ratings. It is on by default and included in the listing price; turn it off only for a faster run. |

## Search by keyword and city

Without a link, give a keyword and a city. A city with its state, such as `Austin, TX`, searches that city:

<!-- payload: deepmine/facebook-marketplace-scraper -->
```json
{
  "searchKeyword": "road bike",
  "location": "Austin, TX",
  "maxPrice": 800,
  "daysSinceListed": "7",
  "sortBy": "creation_time_descend",
  "resultsLimit": 50
}
```

The form also has `minPrice`, `condition` (a list of `new`, `used_like_new`, `used_good`, `used_fair`), `deliveryMethod` (`local_pickup` or `shipping`), `radiusKm` and `getAllListingPhotos` (up to 32 photos per listing).

## Check the output

Rows carry Apify's camel case listing fields, including `id`, `listingUrl`, `itemUrl`, `facebookUrl`, `url`, `listingTitle`, `listingPrice`, `strikethroughPrice`, `primaryListingPhoto`, `listingPhotos`, `description`, `condition`, `timestamp`, `deliveryTypes`, `location`, `locationText`, `listingAttributes`, `listingCategoryId`, `isSold`, `isPending`, `isLive`, `isHidden` and `listingVideo`. Rows also add `priceAmount` (a number), `priceFormatted`, `currency`, `city`, `state`, `createdAt` and the seller's name, join date and ratings. Apify's snake case copies of the same values (such as `marketplace_listing_title` and `listing_price`) and its `details` object are not in these rows; read the camel case fields. Match a small sample by `id` before you switch a schedule.

## Prices

USD per 1,000 listings, December 24, 2026.

| Plan | Facebook Marketplace Scraper (Preternix), details included | Apify Facebook Marketplace Scraper | Apify listing details add-on |
| --- | ---: | ---: | ---: |
| Free | $0.29 | $6.20 | $6.20 |
| Starter | $0.29 | $5.00 | $5.00 |
| Scale | $0.29 | $3.80 | $3.80 |
| Business | $0.29 | $2.60 | $2.60 |

Neither Actor has a start charge. Example: 1,000 listings with details on the Free plan cost $12.40 on Apify and $0.29 here.
