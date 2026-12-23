# Switch from Apify Facebook Groups Scraper

**At least 9x cheaper than `apify/facebook-groups-scraper`: $0.42 against $4.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Groups Scraper](https://apify.com/deepmine/facebook-groups-scraper) reads the input of [`apify/facebook-groups-scraper`](https://apify.com/apify/facebook-groups-scraper) with the same field names, so a saved input runs after you change only the Actor ID. It also reads the main fields of memo23's Facebook Public Group Posts Scraper, see [below](#from-memo23-public-group-posts-scraper). Only public groups can be read.

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-groups-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-groups-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-groups-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-groups-scraper runs-on deepmine/facebook-groups-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/groups/pythondevelopers"}],
  "resultsLimit": 20,
  "viewOption": "CHRONOLOGICAL",
  "onlyPostsNewerThan": "7 days"
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | Public group links. |
| `resultsLimit` | Posts per group. Leave it out to read every post the group's feed lists. |
| `viewOption` | `CHRONOLOGICAL` (new posts, the default), `RECENT_ACTIVITY`, `TOP_POSTS` or `CHRONOLOGICAL_LISTINGS`. |
| `onlyPostsNewerThan` | Only posts from this date on, or a relative time such as `7 days`. Works best with `CHRONOLOGICAL`. No extra charge. |

The form also has `onlyPostsOlderThan` to close the date window.

## Check the output

Rows carry the field names of Apify's group post rows, including `id`, `legacyId`, `url`, `facebookUrl`, `time`, `title`, `text`, `user`, `attachments`, `likesCount`, `sharesCount`, `commentsCount`, `topComments`, `price`, `location`, `link`, `isVideo` and `viewsCount`. Rows also add `groupName`, `userName`, `userProfileUrl` and the per-reaction counts. Apify's `previewTarget` is not in these rows; read `previewTargetUrl`. Match a small sample by `id` before you switch a schedule.

## From memo23 Public Group Posts Scraper

The main fields of [`memo23/facebook-public-group-posts-scraper`](https://apify.com/memo23/facebook-public-group-posts-scraper) are read too:

<!-- payload: memo23/facebook-public-group-posts-scraper runs-on deepmine/facebook-groups-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/groups/pythondevelopers"}],
  "sortingOrder": "newest_posts",
  "postsNewerThanDays": 3,
  "maxPosts": 50,
  "includeKeywords": ["django", "flask"],
  "excludeKeywords": ["hiring"]
}
```

| memo23 field | Read here as |
| --- | --- |
| `startUrls` | Group links. A single link in `url` is not read: move it into `startUrls`. |
| `sortingOrder` | `viewOption`: `newest_posts` is `CHRONOLOGICAL`, `newest_activity` is `RECENT_ACTIVITY`, `most_relevant` is `TOP_POSTS`, `buy_sell_listings` is `CHRONOLOGICAL_LISTINGS`. |
| `postsNewerThan`, `postsNewerThanDays`, `postsNewerThanHours`, `onlyPostsNewerThanHours`, `postsOlderThan` | The date window. |
| `maxPosts`, `maxItems`, `resultsLimit` | Posts per group; the smallest one applies. |
| `includeKeywords`, `excludeKeywords` | Keep only posts whose text mentions one of the first words and none of the second. Posts left out are not charged. |
| `fetchAllComments`, `includeCommentReplies` | `includeComments` and `includeNestedComments`. Comment rows go to a second dataset; check the Actor's **Pricing** tab before you turn them on. |
| `proxy` | `proxyConfiguration`. |

Not read, and named in the run log when present: `url`, `search`, `searchKeywordByYear`, `onlyNewPosts`, `monitoringMode`, `includeTopComment`, `includeGroupDescription`, `extractMembersOnly`, `enrichMarketplaceListings`, `descriptionMaxLength`, `compact`, `excludeEmptyFields`, `minConcurrency`, `maxRequestRetries`, `postsPerRequest`, `resumeCursor` and `proxyCountry`. A run does not remember posts from earlier runs, so `onlyNewPosts` returns every post in the window; use a date window instead. To search a group's posts by word, use `includeKeywords` in place of `search`.

## Prices

USD per 1,000 group posts, December 22, 2026.

| Plan | Facebook Groups Scraper (Preternix) | Apify Facebook Groups Scraper | Apify date filter add-on | memo23 Public Group Posts |
| --- | ---: | ---: | ---: | ---: |
| Free | $0.42 | $5.00 | $2.00 | $1.50 |
| Starter | $0.42 | $4.00 | $1.00 | $1.50 |
| Scale | $0.35 | $3.30 | $0.80 | $1.425 |
| Business | $0.22 | $2.60 | $0.70 | $1.35 |

Apify also lists a start charge of $0.001 per run, and memo23 a start charge of $0.008 per GB of run memory. The Preternix Actor has no start charge and no date filter charge. Example: 2,000 group posts with a date window on the Free plan cost $14.00 on Apify, $3.00 on memo23 plus its start charge, and $0.84 here.
