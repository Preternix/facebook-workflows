# Switch from Apify Facebook Comments Scraper

**At least 11x cheaper than `apify/facebook-comments-scraper`: $0.15 against $2.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Comments Scraper](https://apify.com/deepmine/facebook-comments-scraper) reads the input of [`apify/facebook-comments-scraper`](https://apify.com/apify/facebook-comments-scraper) with the same field names and the same meaning, so a saved input runs after you change only the Actor ID.

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-comments-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-comments-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-comments-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-comments-scraper runs-on deepmine/facebook-comments-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/humansofnewyork/posts/pfbid0BbKbkisExKGSKuhee9a7i86RwRuMKFC8NSkKStB7CsM3uXJuAAfZLrkcJMXxhH4Yl"}],
  "resultsLimit": 50,
  "includeNestedComments": false,
  "viewOption": "RANKED_UNFILTERED",
  "onlyCommentsNewerThan": "2026-11-01"
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | Post, reel, video or photo links. A page link has no comment thread and is reported as invalid. |
| `resultsLimit` | Comments per link, replies included. Leave it out to read every comment Facebook shows. |
| `includeNestedComments` | Replies too, up to the three levels Facebook shows, each as its own row with the comment it answers. |
| `viewOption` | `RANKED_UNFILTERED`, `RANKED_THREADED` or `RECENT_ACTIVITY`, Facebook's own comment orders. |
| `onlyCommentsNewerThan` | Only comments written after this date or relative time. Comments are then read newest first and reading stops at the first older one. No extra charge. |

Two more fields are on the form: `onlyCommentsOlderThan` closes the date window, and `maxRepliesPerComment` caps the replies under each comment.

## Check the output

Rows carry the field names of Apify's comment rows, including `commentId`, `commentUrl`, `id`, `date`, `text`, `profileName`, `profileUrl`, `profileId`, `likesCount`, `commentsCount`, `threadingDepth`, `replyToCommentId`, `postTitle` and `facebookUrl`. Two of Apify's fields are not in these rows: `name` (read `profileName`) and `comments` (replies come as their own rows; join them on `replyToCommentId`). Logged out, Facebook hides most commenters' profile links, so `profileUrl` is often empty. Match a small sample by `commentId` before you switch a schedule.

## Prices

USD per 1,000 comments, December 24, 2026.

| Plan | Facebook Comments Scraper (Preternix) | Apify Facebook Comments Scraper | Apify date filter add-on |
| --- | ---: | ---: | ---: |
| Free | $0.15 | $2.50 | $2.00 |
| Starter | $0.15 | $2.00 | $1.00 |
| Scale | $0.13 | $1.70 | $0.80 |
| Business | $0.12 | $1.40 | $0.70 |

Apify also lists a start charge of $0.001 per run. The Preternix Actor has no start charge and no date filter charge. Example: 10,000 comments with a date window on the Starter plan cost $30.00 on Apify and $1.50 here.
