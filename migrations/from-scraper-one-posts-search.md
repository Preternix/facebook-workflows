# Switch from scraper_one Facebook Posts Search

**At least 4x cheaper than `scraper_one/facebook-posts-search` with Facebook Posts Scraper: $0.69 against $3.50 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

Two Preternix Actors search Facebook posts by keyword. [Facebook Posts Search](https://apify.com/deepmine/facebook-posts-search) is built for keyword searches; convert your saved input once with the local converter. [Facebook Posts Scraper](https://apify.com/deepmine/facebook-posts-scraper) reads the input of [`scraper_one/facebook-posts-search`](https://apify.com/scraper_one/facebook-posts-search) unchanged. Both return the same post rows, and Facebook Posts Scraper has the lower price.

## Convert the input for Facebook Posts Search

```sh
python3 migrations/convert_input.py scraper_one/facebook-posts-search saved-input.json
node migrations/convert_input.mjs scraper_one/facebook-posts-search saved-input.json
```

<!-- payload: scraper_one/facebook-posts-search converts-to deepmine/facebook-posts-search -->
```json
{
  "query": "electric bikes",
  "resultsCount": 50,
  "searchType": "latest",
  "startDate": "2026-11-01",
  "endDate": "2026-12-01"
}
```

<!-- payload: deepmine/facebook-posts-search -->
```json
{
  "searchQueries": ["electric bikes"],
  "searchSortBy": "recent",
  "resultsLimit": 50,
  "onlyPostsNewerThan": "2026-11-01",
  "onlyPostsOlderThan": "2026-12-01"
}
```

Send the result's `input` to `https://api.apify.com/v2/acts/deepmine~facebook-posts-search/runs`. `searchQueries` takes several keywords in one run, and `resultsLimit` applies to each keyword.

| scraper_one field | Converted to |
| --- | --- |
| `query` | `searchQueries`, one keyword. |
| `resultsCount`, `maxResults`, `maxItems` | `resultsLimit`. When more than one is set, the smallest is used and a note says so. When none is set, the converter uses 10 and prints a note: without a limit every matching post is read. |
| `searchType` | `top` stays `top`; `latest` is `recent`. |
| `location` | `searchLocation`, a Facebook location ID such as `106078429431815`, or a place link that ends in one. A place name stops the converter: look up the place's ID first. With a location, results come newest first. |
| `startDate`, `endDate` | `onlyPostsNewerThan`, `onlyPostsOlderThan`. |

## Or keep the input unchanged on Facebook Posts Scraper

<!-- payload: scraper_one/facebook-posts-search runs-on deepmine/facebook-posts-scraper -->
```json
{
  "query": "electric bikes",
  "resultsCount": 50,
  "searchType": "latest",
  "location": "106078429431815",
  "startDate": "2026-11-01"
}
```

Call `https://api.apify.com/v2/acts/deepmine~facebook-posts-scraper/runs` with the same JSON. The fields are read as in the table above, with two differences to know before you switch:

- Always set `resultsCount`. Without any limit, the Actor reads every post it finds for the keyword and charges for each one.
- A place name in `location` stops the run before anything is read or charged, with a message that names the field. Use the place's ID.

## Check the output

Rows have `postId`, `url`, `time`, `text`, `pageName`, `likes`, `comments`, `shares`, `viewsCount` and the per-reaction counts, plus `searchQuery`, the keyword the post was found for. Field names differ from scraper_one's rows, so map your export once and match a small sample by `url`.

## Prices

USD per 1,000 posts, December 22, 2026.

| Plan | Facebook Posts Search (Preternix) | Facebook Posts Scraper (Preternix) | scraper_one Facebook Posts Search |
| --- | ---: | ---: | ---: |
| Free | $1.49 | $0.69 | $5.00 |
| Starter | $1.49 | $0.69 | $3.50 |
| Scale | $1.19 | $0.59 | $3.00 |
| Business | $0.79 | $0.49 | $2.00 |

scraper_one also lists a start charge of $0.00005 per run. Example: 5,000 posts on the Scale plan cost $15.00 on scraper_one, $5.95 on Facebook Posts Search and $2.95 on Facebook Posts Scraper.
