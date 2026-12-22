#!/usr/bin/env node
// Render the n8n imports in n8n/ from this file. Use --check to detect drift.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const api = 'https://api.apify.com/v2';
export const CAP = '0.10';
export const TOKEN_PLACEHOLDER = 'YOUR_APIFY_TOKEN';
const ACTOR_TIMEOUT = 240;
const headerAuth = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
const clock = (expression) => ({ rule: { interval: [{ field: 'cronExpression', expression }] } });

// Shared helpers pasted into Code nodes. Each Code node runs on its own, so it carries its own copy.
const helpers = String.raw`
const text = (value) => typeof value === 'string' ? value.trim() : '';
const count = (value) => Number.isFinite(value) ? value : null;
function facebookUrl(value) {
  const url = text(value);
  return /^https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/\S+$/.test(url) ? url.replace(/^https:\/\/(?:m|web)\./, 'https://www.') : '';
}
function datasetRows() {
  const rows = $input.first().json.body;
  if (!Array.isArray(rows)) throw new Error('Expected an Apify dataset array.');
  return rows.filter((row) => row && typeof row === 'object');
}
function forget(store, days) {
  const now = Date.now();
  for (const [key, at] of Object.entries(store)) if (now - at > days * 86400000) delete store[key];
}
`.trim();

// 1. Comments sentiment: latest posts of your pages, their newest comments, scored, to Sheets and Slack
export const sentimentPostsInput = {
  startUrls: [{ url: 'https://www.facebook.com/humansofnewyork' }],
  resultsLimit: 5,
  onlyPostsNewerThan: '3 days',
};
const pickPosts = helpers + '\n' + String.raw`
const COMMENTS_PER_POST = 40;
const posts = [];
for (const row of datasetRows()) {
  const url = facebookUrl(row.url);
  if (url && !posts.includes(url)) posts.push(url);
}
if (!posts.length) return [];
return [{ json: {
  posts,
  actorInput: {
    startUrls: posts.map((url) => ({ url })),
    resultsLimit: COMMENTS_PER_POST,
    viewOption: 'RECENT_ACTIVITY',
    onlyCommentsNewerThan: '2 days',
  },
} }];
`.trim();
const scoreComments = helpers + '\n' + String.raw`
// A small word list scores each comment. Replace it with your own terms, or send the rows to an AI step instead.
const POSITIVE = ['love', 'great', 'amazing', 'thank', 'awesome', 'beautiful', 'best', 'excellent', 'happy', 'perfect', 'recommend'];
const NEGATIVE = ['hate', 'terrible', 'awful', 'worst', 'scam', 'refund', 'broken', 'angry', 'disappointed', 'rude', 'never again', 'complaint', 'fake'];
const KEEP_DAYS = 30;
const state = $getWorkflowStaticData('global');
state.seen ??= {};
forget(state.seen, KEEP_DAYS);
const hits = (body, words) => words.filter((word) => new RegExp('\\b' + word + '\\b', 'i').test(body));
const out = [];
for (const row of datasetRows()) {
  const id = text(row.commentId) || text(row.id);
  const body = text(row.text);
  if (!id || !body || Object.hasOwn(state.seen, id) || out.some((item) => item.json.commentId === id)) continue;
  const good = hits(body, POSITIVE).length;
  const bad = hits(body, NEGATIVE).length;
  out.push({ json: {
    commentId: id,
    commentUrl: facebookUrl(row.commentUrl),
    postUrl: facebookUrl(row.postUrl),
    date: text(row.date),
    author: text(row.profileName),
    text: body.slice(0, 2000),
    likes: count(row.likesCount) ?? '',
    reply: row.isReply === true,
    sentiment: bad > good ? 'negative' : good > bad ? 'positive' : 'neutral',
  } });
}
return out;
`.trim();
const rememberComments = String.raw`
const state = $getWorkflowStaticData('global');
state.seen ??= {};
const scored = $('Score Comments').all();
if ($input.all().length !== scored.length) throw new Error('Google Sheets did not confirm every row.');
for (const item of scored) state.seen[item.json.commentId] = Date.now();
return [{ json: { saved: scored.length } }];
`.trim();
const slackAlert = String.raw`
const escape = (value) => String(value).replace(/[\s\u0000-\u001F]+/g, ' ').slice(0, 200)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const negative = $('Score Comments').all().map((item) => item.json).filter((row) => row.sentiment === 'negative');
if (!negative.length) return [];
const lines = ['*' + negative.length + ' negative Facebook comment' + (negative.length === 1 ? '' : 's') + '*'];
for (const row of negative.slice(0, 15)) {
  const link = row.commentUrl || row.postUrl;
  lines.push('• ' + (link ? '<' + link + '|' + escape(row.author || 'comment') + '>' : escape(row.author || 'comment'))
    + ': "' + escape(row.text) + '"');
}
return [{ json: { text: lines.join('\n') } }];
`.trim();

// 2. Marketplace deal radar: new listings under your price, to Telegram once each
export const dealInput = {
  searchKeyword: 'road bike',
  location: 'Austin, TX',
  maxPrice: 800,
  daysSinceListed: '1',
  sortBy: 'creation_time_descend',
  resultsLimit: 40,
  includeListingDetails: false,
};
const findDeals = helpers + '\n' + String.raw`
const MAX_PRICE = 800;
const MAX_MESSAGES = 10;
const KEEP_DAYS = 14;
const state = $getWorkflowStaticData('global');
state.sent ??= {};
forget(state.sent, KEEP_DAYS);
const out = [];
for (const row of datasetRows()) {
  const id = text(row.id);
  const price = count(row.priceAmount);
  const url = facebookUrl(row.listingUrl);
  if (!/^\d+$/.test(id) || !url || price === null || price > MAX_PRICE || row.isSold === true) continue;
  if (Object.hasOwn(state.sent, id) || out.some((item) => item.json.id === id)) continue;
  const where = text(row.locationText);
  out.push({ json: {
    id,
    text: [text(row.listingTitle) || 'Listing', (text(row.priceFormatted) || String(price)) + (where ? ' in ' + where : ''), url].join('\n'),
  } });
  if (out.length === MAX_MESSAGES) break;
}
return out;
`.trim();
const rememberDeals = String.raw`
const state = $getWorkflowStaticData('global');
state.sent ??= {};
const deals = $('Find New Deals').all();
const sent = $input.all();
if (sent.length !== deals.length) throw new Error('Telegram did not confirm every message.');
sent.forEach((item, index) => {
  if (!item.json?.message_id && !item.json?.result?.message_id) throw new Error('Telegram did not confirm listing ' + deals[index].json.id + '.');
});
for (const item of deals) state.sent[item.json.id] = Date.now();
return [{ json: { sent: deals.length } }];
`.trim();

// 3. Group leads: new group posts that ask for what you offer, to a CRM webhook
export const groupInput = {
  startUrls: [{ url: 'https://www.facebook.com/groups/pythondevelopers' }],
  resultsLimit: 50,
  viewOption: 'CHRONOLOGICAL',
  onlyPostsNewerThan: '1 day',
};
const matchLeads = helpers + '\n' + String.raw`
// A post is a lead when it asks for help (ASKING) about something you offer (TOPICS). Leave TOPICS empty to match any ask.
const ASKING = ['looking for', 'can anyone recommend', 'any recommendations', 'recommend a', 'need help with', 'need someone', 'hiring', 'who can'];
const TOPICS = ['developer', 'website', 'django', 'automation', 'freelancer'];
const KEEP_DAYS = 30;
const state = $getWorkflowStaticData('global');
state.sent ??= {};
forget(state.sent, KEEP_DAYS);
const out = [];
for (const row of datasetRows()) {
  const url = facebookUrl(row.url);
  const body = text(row.text);
  const key = text(row.postId) || url;
  if (!url || !body || !key || Object.hasOwn(state.sent, key) || out.some((item) => item.json.leadKey === key)) continue;
  const lower = body.toLowerCase();
  const asks = ASKING.filter((phrase) => lower.includes(phrase));
  const topics = TOPICS.filter((word) => lower.includes(word));
  if (!asks.length || (TOPICS.length && !topics.length)) continue;
  // Company and post data only: names and links the post shows publicly, no emails or phone numbers.
  out.push({ json: {
    leadKey: key,
    idempotencyKey: 'facebook-group:' + key,
    source: 'facebook-group',
    postUrl: url,
    group: text(row.groupName),
    author: text(row.userName),
    authorUrl: facebookUrl(row.userProfileUrl),
    postedAt: text(row.time),
    text: body.slice(0, 1500),
    matched: [...asks, ...topics],
  } });
}
return out;
`.trim();
const rememberLeads = String.raw`
const state = $getWorkflowStaticData('global');
state.sent ??= {};
const leads = $('Match Lead Posts').all();
if ($input.all().length !== leads.length) throw new Error('The CRM webhook did not confirm every lead.');
for (const item of leads) state.sent[item.json.leadKey] = Date.now();
return [{ json: { sent: leads.length } }];
`.trim();

// 4. Competitor pages: daily followers, rating and ad status, with the change since the last run
export const pagesInput = {
  startUrls: [
    { url: 'https://www.facebook.com/shakeshack' },
    { url: 'https://www.facebook.com/bluebottlecoffee' },
    { url: 'https://www.facebook.com/stumptowncoffee' },
  ],
};
const snapshotRows = helpers + '\n' + String.raw`
const state = $getWorkflowStaticData('global');
state.followers ??= {};
const day = new Date().toISOString().slice(0, 10);
const out = [];
for (const row of datasetRows()) {
  const id = text(row.pageId) || facebookUrl(row.pageUrl);
  if (!id || out.some((item) => item.json.pageKey === id)) continue;
  const followers = count(row.followers);
  const before = state.followers[id];
  out.push({ json: {
    pageKey: id,
    date: day,
    page: text(row.title),
    pageUrl: facebookUrl(row.pageUrl),
    followers: followers ?? '',
    followersChange: followers !== null && Number.isFinite(before) ? followers - before : '',
    rating: count(row.ratingOverall) ?? '',
    ratingCount: count(row.ratingCount) ?? '',
    talkingAbout: count(row.talkingAbout) ?? '',
    runningAds: row.isRunningAds === true ? 'yes' : row.isRunningAds === false ? 'no' : '',
    category: text(row.category),
  } });
}
return out;
`.trim();
const rememberSnapshot = String.raw`
const state = $getWorkflowStaticData('global');
state.followers ??= {};
const rows = $('Build Snapshot Rows').all();
if ($input.all().length !== rows.length) throw new Error('Google Sheets did not confirm every row.');
for (const { json } of rows) if (Number.isFinite(json.followers)) state.followers[json.pageKey] = json.followers;
return [{ json: { saved: rows.length } }];
`.trim();

export function buildWorkflow(spec, index) {
  const nodes = [];
  const connections = {};
  const id = () => '7f3b2c10-5e8d-4a96-b1c4-' + String(index + 1).padStart(2, '0') + String(nodes.length + 1).padStart(10, '0');
  const node = (type, version, name, position, parameters, extra = {}) => {
    nodes.push({ id: id(), name, type: 'n8n-nodes-base.' + type, typeVersion: version, position, parameters, ...extra });
    return name;
  };
  const connect = (from, ...to) => {
    connections[from] = { main: to.map((name) => [{ node: name, type: 'main', index: 0 }]) };
  };
  const chain = (...names) => names.slice(1).forEach((name, i) => connect(names[i], name));
  const code = (name, position, jsCode) => node('code', 2, name, position, { jsCode });
  let x = 220;
  const next = () => [(x += 220), 200];

  // One call runs the Actor with a $0.10 charge cap and returns its dataset (Apify's run-sync endpoint).
  const runActor = (label, slug, body, limit) => node('httpRequest', 4.2, 'Run ' + label, next(), {
    method: 'POST',
    url: api + '/acts/deepmine~' + slug + '/run-sync-get-dataset-items?timeout=' + ACTOR_TIMEOUT
      + '&maxTotalChargeUsd=' + CAP + '&clean=true&limit=' + limit,
    sendHeaders: true,
    headerParameters: { parameters: [{ name: 'Authorization', value: 'Bearer ' + TOKEN_PLACEHOLDER }] },
    sendBody: true, specifyBody: 'json', jsonBody: body,
    options: { timeout: 300000, response: { response: { fullResponse: true, responseFormat: 'json' } } },
  }, { executeOnce: true });
  const sheets = (name, sheet) => node('googleSheets', 4.7, name, next(), {
    operation: 'append',
    documentId: { __rl: true, value: 'REPLACE_WITH_SPREADSHEET_ID', mode: 'id' },
    sheetName: { __rl: true, value: sheet, mode: 'name' },
    columns: { mappingMode: 'autoMapInputData' },
    options: { cellFormat: 'RAW', handlingExtraData: 'ignoreIt' },
  });
  const json = (value) => JSON.stringify(value, null, 2);
  const fromJson = '={{ JSON.stringify($json.actorInput) }}';

  node('scheduleTrigger', 1.2, 'Schedule', [0, 100], clock(spec.cron));
  node('manualTrigger', 1, 'Run Manually', [0, 300], {});
  const first = spec.build({ runActor, code, node, sheets, connect, chain, next, json, fromJson });
  connect('Schedule', first);
  connect('Run Manually', first);
  return {
    name: spec.name, nodes, connections,
    settings: { executionOrder: 'v1', timezone: 'UTC', executionTimeout: spec.executionTimeout ?? 900 },
    active: false,
  };
}

export const workflows = [
  {
    file: 'facebook-comments-sentiment-slack-sheets.json', name: 'Facebook Comments Sentiment to Slack and Google Sheets',
    cron: '0 7 * * *', executionTimeout: 900,
    build: ({ runActor, code, node, sheets, chain, next, json, fromJson }) => {
      const posts = runActor('Posts Scraper', 'facebook-posts-scraper', json(sentimentPostsInput), 20);
      const pick = code('Pick Recent Posts', next(), pickPosts);
      const comments = runActor('Comments Scraper', 'facebook-comments-scraper', fromJson, 300);
      const score = code('Score Comments', next(), scoreComments);
      const log = sheets('Append to Google Sheets', 'Facebook Comments');
      const keep = code('Remember Logged Comments', next(), rememberComments);
      const alert = code('Build Slack Alert', next(), slackAlert);
      const post = node('slack', 2.3, 'Send Slack Alert', next(), {
        authentication: 'oAuth2', resource: 'message', operation: 'post', select: 'channel',
        channelId: { __rl: true, value: 'REPLACE_WITH_SLACK_CHANNEL_ID', mode: 'id' },
        text: '={{ $json.text }}',
        otherOptions: { includeLinkToWorkflow: false, unfurl_links: false, unfurl_media: false },
      });
      chain(posts, pick, comments, score, log, keep, alert, post);
      return posts;
    },
  },
  {
    file: 'facebook-marketplace-deal-radar-telegram.json', name: 'Facebook Marketplace Deal Radar to Telegram',
    cron: '0 * * * *', executionTimeout: 600,
    build: ({ runActor, code, node, chain, next, json }) => {
      const search = runActor('Marketplace Scraper', 'facebook-marketplace-scraper', json(dealInput), 40);
      const find = code('Find New Deals', next(), findDeals);
      const send = node('telegram', 1.2, 'Send Telegram Message', next(), {
        chatId: 'REPLACE_WITH_TELEGRAM_CHAT_ID', text: '={{ $json.text }}',
        additionalFields: { appendAttribution: false },
      });
      const keep = code('Remember Sent Listings', next(), rememberDeals);
      chain(search, find, send, keep);
      return search;
    },
  },
  {
    file: 'facebook-group-leads-crm-webhook.json', name: 'Facebook Group Leads to a CRM Webhook',
    cron: '0 */6 * * *', executionTimeout: 600,
    build: ({ runActor, code, node, chain, next, json }) => {
      const read = runActor('Groups Scraper', 'facebook-groups-scraper', json(groupInput), 50);
      const match = code('Match Lead Posts', next(), matchLeads);
      const send = node('httpRequest', 4.2, 'Send to CRM Webhook', next(), {
        ...headerAuth, method: 'POST', url: 'https://example.invalid/incoming-facebook-leads',
        sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json) }}',
        options: { timeout: 30000, batching: { batch: { batchSize: 1, batchInterval: 250 } } },
      });
      const keep = code('Remember Sent Leads', next(), rememberLeads);
      chain(read, match, send, keep);
      return read;
    },
  },
  {
    file: 'facebook-pages-competitor-monitor-sheets.json', name: 'Facebook Competitor Pages Monitor to Google Sheets',
    cron: '0 6 * * *', executionTimeout: 600,
    build: ({ runActor, code, sheets, chain, next, json }) => {
      const read = runActor('Pages Scraper', 'facebook-pages-scraper', json(pagesInput), 50);
      const rows = code('Build Snapshot Rows', next(), snapshotRows);
      const log = sheets('Append Snapshot to Google Sheets', 'Competitor Pages');
      const keep = code('Remember Followers', next(), rememberSnapshot);
      chain(read, rows, log, keep);
      return read;
    },
  },
];

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  workflows.forEach((spec, index) => {
    const path = new URL('../n8n/' + spec.file, import.meta.url);
    const expected = JSON.stringify(buildWorkflow(spec, index), null, 2) + '\n';
    if (process.argv.includes('--check')) {
      let current = '';
      try { current = readFileSync(path, 'utf8'); } catch { /* missing file */ }
      if (current !== expected) {
        console.error(spec.file + ' differs from the generated workflow.');
        process.exitCode = 1;
      }
    } else {
      writeFileSync(path, expected);
    }
  });
}
