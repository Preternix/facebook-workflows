// Every Actor input in this kit, checked with Apify's own validator (@apify/input_schema) against the Actor's input
// schema in schemas/, the way Apify checks a run's input before the run starts (the schema's defaults are filled in,
// then the input is validated), plus the n8n Code nodes run on sample rows and the converters.
//
// APIFY_NODE_MODULES: a node_modules folder with @apify/input_schema and ajv (default: the Apify CLI's own).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { convert, Refused, SOURCES } from '../migrations/convert_input.mjs';
import { buildWorkflow, CAP, TOKEN_PLACEHOLDER, workflows } from '../scripts/build-workflows.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const readJson = (path) => JSON.parse(read(path));

const candidates = [
  process.env.APIFY_NODE_MODULES,
  join(homedir(), '.local/lib/node_modules/apify-cli/node_modules'),
  '/usr/local/lib/node_modules/apify-cli/node_modules',
  '/usr/lib/node_modules/apify-cli/node_modules',
].filter(Boolean);
const modules = candidates.find((dir) => existsSync(join(dir, '@apify/input_schema')));
const skip = modules ? false : 'install apify-cli (npm install -g apify-cli) or set APIFY_NODE_MODULES';

const schemaOf = (slug) => readJson('schemas/' + slug.replace(/^deepmine\//, '') + '.json');
const MARKER = /<!-- payload: (\S+)(?: (runs-on|converts-to) (\S+))? -->\n```json\n(.*?)\n```/gs;
const MARKDOWN = [
  ...readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.md')).sort().map((f) => 'migrations/' + f),
  'README.md', 'n8n/README.md', 'mcp/README.md', '.claude/skills/preternix-facebook/SKILL.md',
];

/** Every Actor input in the kit: [where, Actor, input, how]. how = 'native', 'drop-in' or 'converted'. */
function kitInputs() {
  const out = [];
  for (const file of MARKDOWN) {
    for (const [, source, how, target, body] of read(file).matchAll(MARKER)) {
      const data = JSON.parse(body);
      if (how === 'runs-on') out.push([file, target, data, 'drop-in']);
      else if (how === 'converts-to') out.push([file + ' (converter output)', target, convert(source, data).input, 'converted']);
      else if (source.startsWith('deepmine/')) out.push([file, source, data, 'native']);
    }
  }
  for (const file of readdirSync(new URL('examples/inputs/', root)).filter((f) => f.endsWith('.json')).sort()) {
    out.push(['examples/inputs/' + file, 'deepmine/' + file.slice(0, -5), readJson('examples/inputs/' + file), 'native']);
  }
  const skill = read('.claude/skills/preternix-facebook/SKILL.md');
  for (const [, slug, body] of skill.matchAll(/apify\.com\/(deepmine\/[a-z0-9-]+)\) \| `(\{.*\})` \|/g)) {
    out.push(['SKILL.md', slug, JSON.parse(body), 'native']);
  }
  for (const file of readdirSync(new URL('n8n/', root)).filter((f) => f.endsWith('.json')).sort()) {
    for (const node of readJson('n8n/' + file).nodes) {
      const match = String(node.parameters.url ?? '').match(/api\.apify\.com\/v2\/acts\/deepmine~([a-z0-9-]+)\//);
      const body = node.parameters.jsonBody;
      if (match && typeof body === 'string' && !body.startsWith('=')) {
        out.push(['n8n/' + file + ': ' + node.name, 'deepmine/' + match[1], JSON.parse(body), 'native']);
      }
    }
  }
  return out;
}

function validator() {
  const require = createRequire(join(modules, 'noop.js'));
  const { validateInputSchema, validateInputUsingValidator } = require('@apify/input_schema');
  const Ajv2019 = require('ajv/dist/2019.js').default ?? require('ajv/dist/2019.js');
  // As the Apify CLI compiles it: required only for fields without a default.
  const compile = (schema, ajv) => {
    const compiled = structuredClone(schema);
    compiled.required = [];
    for (const [key, field] of Object.entries(schema.properties)) {
      if (schema.required?.includes(key) && field.default === undefined) {
        compiled.required.push(key);
        if (field.type === 'array') compiled.properties[key].minItems = Math.max(1, field.minItems || 0);
      }
    }
    delete compiled.$schema;
    return ajv.compile(compiled);
  };
  const defaults = (schema) => Object.fromEntries(Object.entries(schema.properties)
    .filter(([, field]) => field.default !== undefined).map(([key, field]) => [key, field.default]));
  return {
    checkSchema: (schema) => validateInputSchema(new Ajv2019({ strict: false, unicodeRegExp: false }), schema),
    errors: (schema, input) => validateInputUsingValidator(
      compile(schema, new Ajv2019({ strict: false, unicodeRegExp: false })), schema, { ...defaults(schema), ...input },
    ),
  };
}

/** Apify's validation errors for an input to an Actor (empty when Apify would start the run). */
function apifyErrors(slug, input) {
  return validator().errors(schemaOf(slug), input).map((error) => error.message);
}

test('every schema in schemas/ is a valid Apify input schema', { skip }, () => {
  const { checkSchema } = validator();
  const files = readdirSync(new URL('schemas/', root)).filter((f) => f.endsWith('.json'));
  assert.equal(files.length, 10);
  for (const file of files) assert.doesNotThrow(() => checkSchema(readJson('schemas/' + file)), file);
});

test('every Actor input in the kit passes Apify input validation', { skip }, () => {
  const inputs = kitInputs();
  const kinds = Object.groupBy(inputs, ([, , , how]) => how);
  const counts = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.length]));
  assert.ok(counts['drop-in'] >= 11 && counts.converted === 2 && counts.native >= 25, JSON.stringify(counts));
  const failures = [];
  for (const [where, slug, input] of inputs) {
    const errors = apifyErrors(slug, input);
    if (errors.length) failures.push(where + ' -> ' + slug + ': ' + errors.join('; '));
  }
  assert.deepEqual(failures, []);
  console.log('validated ' + inputs.length + ' inputs: ' + Object.entries(counts).map(([k, v]) => v + ' ' + k).join(', '));
});

test('the validator refuses inputs Apify would refuse', { skip }, () => {
  for (const [slug, input] of [
    ['deepmine/facebook-posts-scraper', { startUrls: [{ url: 'https://www.facebook.com/nasa' }], resultsLimit: 0 }],
    ['deepmine/facebook-posts-scraper', { searchQueries: ['x'], searchSortBy: 'latest' }],
    ['deepmine/facebook-groups-scraper', { startUrls: [{ url: 'https://www.facebook.com/groups/x' }], viewOption: 'NEWEST' }],
    ['deepmine/facebook-marketplace-scraper', { searchKeyword: 'desk', condition: 'used_good' }],
    ['deepmine/facebook-posts-search', { searchSortBy: 'top' }],
    ['deepmine/facebook-photos-scraper', { startUrls: [{ url: 'https://www.facebook.com/nasa' }], resultsLimit: '20' }],
  ]) {
    assert.notDeepEqual(apifyErrors(slug, input), [], slug + ' ' + JSON.stringify(input));
  }
});

// ---- n8n Code nodes on sample rows -------------------------------------------------------------------------------

const built = new Map(workflows.map((spec, index) => [spec.file, buildWorkflow(spec, index)]));
/** Run a Code node with $input rows, $(name) lookups and a shared static data object. */
function runCode(file, name, { body, items, nodes = {}, state = {} }) {
  const code = built.get(file).nodes.find((node) => node.name === name).parameters.jsCode;
  const $input = { first: () => ({ json: { body } }), all: () => items ?? [] };
  const $ = (label) => ({ first: () => (nodes[label] ?? [])[0], all: () => nodes[label] ?? [] });
  return new Function('$input', '$', '$getWorkflowStaticData', code)($input, $, () => state);
}

test('the n8n files are the build script output, inactive, capped and tokenless', () => {
  for (const [file, workflow] of built) {
    assert.deepEqual(readJson('n8n/' + file), workflow, file);
    assert.equal(workflow.active, false);
    const calls = workflow.nodes.filter((node) => String(node.parameters.url ?? '').includes('api.apify.com'));
    assert.ok(calls.length >= 1, file);
    for (const node of calls) {
      const url = new URL(node.parameters.url);
      assert.equal(url.searchParams.get('maxTotalChargeUsd'), CAP);
      assert.equal(Number(CAP), 0.1);
      assert.match(url.pathname, /^\/v2\/acts\/deepmine~[a-z0-9-]+\/run-sync-get-dataset-items$/);
      assert.deepEqual(node.parameters.headerParameters.parameters, [{ name: 'Authorization', value: 'Bearer ' + TOKEN_PLACEHOLDER }]);
    }
    assert.doesNotMatch(JSON.stringify(workflow), /apify_api_[A-Za-z0-9]{10,}/);
  }
});

test('comments sentiment: picks posts, scores new comments, remembers them after Sheets, alerts on negatives', { skip }, () => {
  const file = 'facebook-comments-sentiment-slack-sheets.json';
  const posts = [
    { url: 'https://www.facebook.com/humansofnewyork/posts/pfbid0aaa' },
    { url: 'https://m.facebook.com/humansofnewyork/posts/pfbid0bbb' },
    { url: 'https://example.com/not-facebook' },
    { url: 'https://www.facebook.com/humansofnewyork/posts/pfbid0aaa' },
  ];
  const [picked] = runCode(file, 'Pick Recent Posts', { body: posts });
  assert.deepEqual(picked.json.posts, ['https://www.facebook.com/humansofnewyork/posts/pfbid0aaa', 'https://www.facebook.com/humansofnewyork/posts/pfbid0bbb']);
  assert.deepEqual(apifyErrors('deepmine/facebook-comments-scraper', picked.json.actorInput), []);
  assert.deepEqual(runCode(file, 'Pick Recent Posts', { body: [] }), []);

  const state = {};
  const comments = [
    { commentId: 'c1', text: 'I love this, thank you!', profileName: 'Ana', commentUrl: 'https://www.facebook.com/x?comment_id=1', likesCount: 3 },
    { commentId: 'c2', text: 'Worst service ever, I want a refund', profileName: 'Bo <b>', postUrl: 'https://www.facebook.com/x' },
    { commentId: 'c3', text: 'ok', profileName: 'Cy' },
    { commentId: 'c2', text: 'Worst service ever, I want a refund' },
    { commentId: '', text: 'no id' },
  ];
  const scored = runCode(file, 'Score Comments', { body: comments, state });
  assert.deepEqual(scored.map((item) => [item.json.commentId, item.json.sentiment]), [['c1', 'positive'], ['c2', 'negative'], ['c3', 'neutral']]);
  assert.throws(() => runCode(file, 'Remember Logged Comments', { items: [{}], nodes: { 'Score Comments': scored }, state }), /did not confirm/);
  assert.deepEqual(state.seen, {});
  runCode(file, 'Remember Logged Comments', { items: scored, nodes: { 'Score Comments': scored }, state });
  assert.deepEqual(Object.keys(state.seen).sort(), ['c1', 'c2', 'c3']);
  assert.deepEqual(runCode(file, 'Score Comments', { body: comments, state }), [], 'seen comments are skipped');
  const [alert] = runCode(file, 'Build Slack Alert', { nodes: { 'Score Comments': scored } });
  assert.match(alert.json.text, /^\*1 negative Facebook comment\*/);
  assert.match(alert.json.text, /Bo &lt;b&gt;/);
  assert.deepEqual(runCode(file, 'Build Slack Alert', { nodes: { 'Score Comments': [scored[0]] } }), []);
});

test('marketplace deal radar: keeps unsold listings under the price, once each', () => {
  const file = 'facebook-marketplace-deal-radar-telegram.json';
  const state = {};
  const rows = [
    { id: '111', listingTitle: 'Trek road bike', priceAmount: 450, priceFormatted: '$450', locationText: 'Austin, TX', listingUrl: 'https://www.facebook.com/marketplace/item/111/' },
    { id: '222', listingTitle: 'Carbon bike', priceAmount: 1500, listingUrl: 'https://www.facebook.com/marketplace/item/222/' },
    { id: '333', listingTitle: 'Sold bike', priceAmount: 100, isSold: true, listingUrl: 'https://www.facebook.com/marketplace/item/333/' },
    { id: '444', listingTitle: 'No price', priceAmount: null, listingUrl: 'https://www.facebook.com/marketplace/item/444/' },
    { id: '111', listingTitle: 'Trek road bike', priceAmount: 450, listingUrl: 'https://www.facebook.com/marketplace/item/111/' },
  ];
  const deals = runCode(file, 'Find New Deals', { body: rows, state });
  assert.deepEqual(deals.map((item) => item.json.id), ['111']);
  assert.equal(deals[0].json.text, 'Trek road bike\n$450 in Austin, TX\nhttps://www.facebook.com/marketplace/item/111/');
  assert.throws(() => runCode(file, 'Remember Sent Listings', { items: [{ json: {} }], nodes: { 'Find New Deals': deals }, state }), /did not confirm/);
  runCode(file, 'Remember Sent Listings', { items: [{ json: { message_id: 9 } }], nodes: { 'Find New Deals': deals }, state });
  assert.deepEqual(runCode(file, 'Find New Deals', { body: rows, state }), []);
  assert.throws(() => runCode(file, 'Find New Deals', { body: { error: 'x' }, state }), /Apify dataset array/);
});

test('group leads: matches asks about your topics, sends no contact details, remembers after the webhook', () => {
  const file = 'facebook-group-leads-crm-webhook.json';
  const state = {};
  const rows = [
    { postId: '1', url: 'https://www.facebook.com/groups/x/posts/1/', text: 'Looking for a Django developer for a small website', userName: 'Dee', groupName: 'Python', emails: ['dee@example.com'], phones: ['+1 555 0100'] },
    { postId: '2', url: 'https://www.facebook.com/groups/x/posts/2/', text: 'Looking for a cat sitter' },
    { postId: '3', url: 'https://www.facebook.com/groups/x/posts/3/', text: 'Here is my new website' },
  ];
  const leads = runCode(file, 'Match Lead Posts', { body: rows, state });
  assert.deepEqual(leads.map((item) => item.json.leadKey), ['1']);
  assert.deepEqual(leads[0].json.matched, ['looking for', 'developer', 'website', 'django']);
  assert.doesNotMatch(JSON.stringify(leads), /example\.com|555/);
  assert.equal(leads[0].json.idempotencyKey, 'facebook-group:1');
  runCode(file, 'Remember Sent Leads', { items: [{ json: { ok: true } }], nodes: { 'Match Lead Posts': leads }, state });
  assert.deepEqual(runCode(file, 'Match Lead Posts', { body: rows, state }), []);
});

test('competitor pages: one row per page with the change since the last confirmed run', () => {
  const file = 'facebook-pages-competitor-monitor-sheets.json';
  const state = {};
  const rows = [
    { pageId: '10', title: 'Shake Shack', pageUrl: 'https://www.facebook.com/shakeshack', followers: 1000, ratingOverall: 4.5, isRunningAds: true },
    { pageId: '20', title: 'Blue Bottle', pageUrl: 'https://www.facebook.com/bluebottlecoffee', followers: null, isRunningAds: false },
  ];
  const first = runCode(file, 'Build Snapshot Rows', { body: rows, state });
  assert.deepEqual(first.map((item) => [item.json.pageKey, item.json.followers, item.json.followersChange, item.json.runningAds]),
    [['10', 1000, '', 'yes'], ['20', '', '', 'no']]);
  runCode(file, 'Remember Followers', { items: first, nodes: { 'Build Snapshot Rows': first }, state });
  rows[0].followers = 1012;
  const second = runCode(file, 'Build Snapshot Rows', { body: rows, state });
  assert.equal(second[0].json.followersChange, 12);
});

// ---- converters ----------------------------------------------------------------------------------------------------

test('converters cover the documented sources and refuse what they cannot carry over', () => {
  assert.deepEqual(Object.keys(SOURCES).sort(), ['curious_coder/facebook-marketplace', 'scraper_one/facebook-posts-search']);
  assert.deepEqual(convert('scraper_one/facebook-posts-search', { query: 'tea', resultsCount: 5, searchType: 'latest' }).input,
    { searchQueries: ['tea'], searchSortBy: 'recent', resultsLimit: 5 });
  assert.throws(() => convert('scraper_one/facebook-posts-search', { query: 'tea', location: 'Paris' }), Refused);
  assert.throws(() => convert('curious_coder/facebook-marketplace', { searchKeyword: 'desk', onlyNewListings: true }), Refused);
  assert.throws(() => convert('apify/facebook-posts-scraper', {}), Refused);
});

test('converter outputs in the guides pass Apify input validation', { skip }, () => {
  for (const [source, data] of [
    ['scraper_one/facebook-posts-search', { query: 'pizza', location: '106078429431815', startDate: '2026-11-01' }],
    ['curious_coder/facebook-marketplace', { urls: ['https://www.facebook.com/marketplace/item/1234567890/'], getAllListingPhotos: true }],
  ]) {
    const { actor, input } = convert(source, data);
    assert.deepEqual(apifyErrors(actor, input), [], source);
  }
});
