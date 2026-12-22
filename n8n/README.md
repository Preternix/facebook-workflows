# Facebook workflows for n8n

Import a JSON file with **Import from File** in n8n. Each workflow is inactive, uses only built-in nodes, and has a UTC schedule and a manual trigger. Each workflow is built by [scripts/build-workflows.mjs](../scripts/build-workflows.mjs); edit the script and run it again to change one, or edit the imported workflow in n8n.

## Before you activate any of them

1. **Apify token.** Every Actor call is one HTTP Request node named **Run ...** with the header `Authorization: Bearer YOUR_APIFY_TOKEN`. Replace `YOUR_APIFY_TOKEN` with your [Apify API token](https://console.apify.com/settings/integrations), or switch the node to a **Header Auth** credential that holds the same header, so the token is stored encrypted and is not exported with the workflow.
2. **Charge cap.** Each call starts the Actor with `maxTotalChargeUsd=0.10` and a 240 second run timeout, and waits for the run's results (Apify's `run-sync-get-dataset-items` endpoint). A run that fails stops the workflow with Apify's error. Raise the cap only together with the result limits in the node's body.
3. **Your targets.** Change the example page, group, keyword and city in the body of each **Run ...** node, and the word lists at the top of each Code node.
4. Run once by hand against test destinations, then activate.

Each workflow remembers what it has delivered in n8n's workflow static data, which is saved for scheduled runs only. Manual runs deliver again, so point them at test destinations. Use one scheduled execution at a time.

## [Comments sentiment to Slack and Google Sheets](facebook-comments-sentiment-slack-sheets.json)

Daily at 07:00 UTC: reads your page's posts from the last 3 days (up to 5), then up to 40 of the newest comments on each from the last 2 days. **Score Comments** marks each new comment positive, neutral or negative with a short word list you can edit. Every new comment is appended to Google Sheets; negative ones are sent to Slack.

- Create a sheet tab named `Facebook Comments` with these headers in row 1: `commentId, commentUrl, postUrl, date, author, text, likes, reply, sentiment`.
- In **Append to Google Sheets**, select your Google Sheets credential and replace `REPLACE_WITH_SPREADSHEET_ID`.
- In **Send Slack Alert**, select a Slack credential with `chat:write` and replace `REPLACE_WITH_SLACK_CHANNEL_ID`.

Comments are recorded as seen only after Google Sheets confirms every row, so a failed append is retried on the next run.

## [Marketplace deal radar to Telegram](facebook-marketplace-deal-radar-telegram.json)

Every hour: searches Marketplace for `road bike` in `Austin, TX`, listed in the last day, newest first, up to 40 listings. **Find New Deals** keeps listings at or under `MAX_PRICE` that are not sold, and sends up to 10 new ones per run to Telegram, each with title, price, place and link.

- Set the keyword, city and `maxPrice` in **Run Marketplace Scraper**, and the same price in `MAX_PRICE`.
- In **Send Telegram Message**, select a Telegram credential for your bot and replace `REPLACE_WITH_TELEGRAM_CHAT_ID`.

A listing is remembered for 14 days after Telegram confirms its message.

## [Group leads to a CRM webhook](facebook-group-leads-crm-webhook.json)

Every 6 hours: reads up to 50 posts from the last day of a public group. **Match Lead Posts** keeps posts that ask for help (`ASKING`) about something you offer (`TOPICS`) and sends each new one to your CRM's webhook as JSON: `idempotencyKey`, `source`, `postUrl`, `group`, `author`, `authorUrl`, `postedAt`, `text` and the matched words.

- Replace `https://example.invalid/incoming-facebook-leads` in **Send to CRM Webhook** with your HTTPS endpoint, and select a **Header Auth** credential for it. Keep authentication out of the URL.
- Implement an upsert by `idempotencyKey` in the receiver: a retry after a partial failure can send the same post again.

The workflow sends post text, the group's name and the author's public name and link. It sends no emails or phone numbers. Check that your use of these leads follows Facebook's terms and the privacy laws that apply to you.

## [Competitor pages monitor to Google Sheets](facebook-pages-competitor-monitor-sheets.json)

Daily at 06:00 UTC: reads your competitors' Facebook pages and appends one row per page with followers, the change since the last run, rating, number of reviews, people talking about the page, whether it is running ads, and its category.

- Create a sheet tab named `Competitor Pages` with these headers in row 1: `pageKey, date, page, pageUrl, followers, followersChange, rating, ratingCount, talkingAbout, runningAds, category`.
- In **Append Snapshot to Google Sheets**, select your Google Sheets credential and replace `REPLACE_WITH_SPREADSHEET_ID`.

`followersChange` is empty on a page's first row, and after a run where Facebook did not show the count.
