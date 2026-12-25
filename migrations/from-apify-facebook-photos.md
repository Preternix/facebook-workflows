# Switch from Apify Facebook Photos Scraper

**At least 5x cheaper than `apify/facebook-photos-scraper`: $0.29 against $2.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Photos Scraper](https://apify.com/deepmine/facebook-photos-scraper) reads the input of [`apify/facebook-photos-scraper`](https://apify.com/apify/facebook-photos-scraper) with the same field names, so a saved input runs after you change only the Actor ID.

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-photos-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-photos-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-photos-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-photos-scraper runs-on deepmine/facebook-photos-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/natgeo/photos"}],
  "resultsLimit": 30
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | Page links, `profile.php?id=` links, album links (`media/set/?set=a.<id>`) or single photo links. A page gives its photos newest first; an album gives only its own photos, in the album's order. |
| `resultsLimit` | Photos per page or album. The form fills in 50 when you leave it out. You pay only for photos returned. |

The form also has `onlyPhotosNewerThan`, which skips photos posted before a date or relative time such as `3 months`.

## Check the output

Rows carry these field names of Apify's photo rows: `id`, `url`, `image`, `width`, `height`, `ocrText`, `dataType`, `facebookId`, `facebookUrl`, `inputUrl` and `pageAdLibrary`. Rows also add `photoId`, `photoUrl`, `imageUrl`, `thumbnailUrl`, `caption`, `likes`, `comments`, `shares`, `postedAt`, `timestamp`, `postId`, `postUrl`, `pageName`, `pageId` and `pageUrl`. Apify's `creation_story`, `is_playable`, `groupTitle`, `navSections`, `validatedUrls`, `error` and `errorDescription` are not in these rows; read `caption`, `postedAt` and `postUrl` in place of the story fields. Match a small sample by `id` before you switch a schedule.

## Prices

USD per 1,000 photos, December 24, 2026.

| Plan | Facebook Photos Scraper (Preternix) | Apify Facebook Photos Scraper |
| --- | ---: | ---: |
| Free | $0.29 | $3.00 |
| Starter | $0.29 | $2.00 |
| Scale | $0.25 | $1.60 |
| Business | $0.19 | $1.10 |

Apify also lists a start charge of $0.001 per run; the Preternix Actor has none. The Preternix price is lower on all four plans. For example, 1,000 photos on the Free plan cost $3.00 on Apify and $0.29 here. Apify's Platinum and Diamond prices are lower than its Gold price, so check its Pricing tab if you are on one of those.
