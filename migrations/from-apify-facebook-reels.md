# Switch from Apify Facebook Reels Scraper

**At least 12x cheaper than `apify/facebook-reels-scraper`: $0.33 against $5.00 per 1,000 on Starter. $0 start fee. No Facebook login or cookies.**

[Facebook Reels Scraper](https://apify.com/deepmine/facebook-reels-scraper) reads the input of [`apify/facebook-reels-scraper`](https://apify.com/apify/facebook-reels-scraper) with the same field names, so a saved input runs after you change only the Actor ID.

## Change the Actor ID

```python
run = client.actor("deepmine/facebook-reels-scraper").call(run_input=run_input, max_total_charge_usd=Decimal("0.10"))
```

```js
const run = await client.actor('deepmine/facebook-reels-scraper').call(input, { maxTotalChargeUsd: 0.1 });
```

For the API or an n8n HTTP Request node, call `https://api.apify.com/v2/acts/deepmine~facebook-reels-scraper/runs`.

## Your saved input runs unchanged

<!-- payload: apify/facebook-reels-scraper runs-on deepmine/facebook-reels-scraper -->
```json
{
  "startUrls": [{"url": "https://www.facebook.com/natgeo"}],
  "resultsLimit": 20,
  "onlyPostsNewerThan": "30 days"
}
```

| Field | What it does here |
| --- | --- |
| `startUrls` | A page or profile for its Reels tab, newest first, or single reel, video, watch, share and fb.watch links. A reel link is always one reel. |
| `resultsLimit` | Reels per page. Leave it out to read every reel on the page's Reels tab. |
| `onlyPostsNewerThan` | Only reels published after this date or relative time. `onlyPostsOlderThan` closes the window. |

The form also has `captionText`, on by default, which adds each reel's captions as plain text in `transcriptText` at no extra charge.

## Check the output

Rows carry the field names of Apify's reel rows, including `id`, `url`, `facebookUrl`, `inputUrl`, `topLevelUrl`, `topLevelReelUrl`, `text`, `time`, `playCountRounded`, `play_count`, `post_id`, `creation_time`, `message`, `video`, `video_owner`, `playback_video`, `soundtrack_info`, `track_title` and `feedback`. Rows also add exact plays (`playCount`), `likes`, `comments`, `shares`, MP4 and audio links (`videoUrl`, `videoSdUrl`, `audioUrl`), captions (`captionsUrl`, `transcriptText`) and music details. Apify's `error` and `errorDescription` fields are not in these rows. Match a small sample by `url` before you switch a schedule.

## Prices

USD per 1,000 reels, December 24, 2026.

| Plan | Facebook Reels Scraper (Preternix) | Apify Facebook Reels Scraper |
| --- | ---: | ---: |
| Free | $0.35 | $5.00 |
| Starter | $0.33 | $5.00 |
| Scale | $0.30 | $4.09 |
| Business | $0.25 | $3.16 |

Neither Actor has a start charge, and transcripts are included. Example: 2,000 reels on the Starter plan cost $10.00 on Apify and $0.66 here.
