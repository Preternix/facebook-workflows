# Switch from Apify Facebook Posts Scraper

**At least 5x cheaper than `apify/facebook-posts-scraper`: $0.45 against $4.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Posts Scraper](https://apify.com/deepmine/facebook-posts-scraper) reads the input of [`apify/facebook-posts-scraper`](https://apify.com/apify/facebook-posts-scraper) with the same field names and the same meaning, so a saved input runs after you change only the Actor ID.

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-posts-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-posts-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-posts-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-posts-scraper runs-on deepmine/facebook-posts-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/humansofnewyork/"}],
  "resultsLimit": 20,
  "captionText": false,
  "onlyPostsNewerThan": "2026-11-01",
  "onlyPostsOlderThan": "2026-12-01"
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | Page, profile or single post links, as `{"url": ...}` objects. |
| `resultsLimit` | The newest posts to read from each page. Leave it out to read every post the page shows. |
| `onlyPostsNewerThan`, `onlyPostsOlderThan` | The date window: a date, an ISO time, or a relative value such as `7 days`. The run stops reading a page once its posts are older. No extra charge. |
| `captionText` | Adds each video's captions as plain text in `transcriptText`. No extra charge. |

## Options you can add

The same Actor also searches posts by keyword and can return each post's comments:

<!-- payload: deepmine/facebook-posts-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/humansofnewyork/"}],
  "resultsLimit": 10,
  "includeComments": true,
  "maxCommentsPerPost": 20
}
```

Comments go to a second dataset in the same run and are charged per comment, see [prices](#prices). For keyword searches, see the [posts search guide](from-scraper-one-posts-search.md).

## Check the output

Rows carry the field names of Apify's posts rows, including `postId`, `url`, `time`, `timestamp`, `text`, `pageName`, `likes`, `comments`, `shares`, `viewsCount`, `media`, `link` and the per-reaction counts such as `reactionLikeCount`. If your code reads `topComments` or `collaborators` as objects, set `apifyCompatible` to `true`. Compare a small sample by `postId` before you switch a schedule.

## Prices

USD per 1,000 posts, December 24, 2026.

| Plan | Facebook Posts Scraper (Preternix) | Apify Facebook Posts Scraper | Apify date filter add-on |
| --- | ---: | ---: | ---: |
| Free | $0.45 | $5.00 | $2.00 |
| Starter | $0.45 | $4.00 | $1.00 |
| Scale | $0.40 | $2.50 | $0.80 |
| Business | $0.34 | $2.00 | $0.60 |

Apify also lists a start charge of $0.001 per run. The Preternix Actor has no start charge and no date filter charge; comments, when you turn them on, are $0.15 (Free) to $0.12 (Business) per 1,000. Example: 1,000 posts with a date window on the Free plan cost $7.00 on Apify and $0.45 here.
