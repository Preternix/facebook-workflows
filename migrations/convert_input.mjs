#!/usr/bin/env node
// Rewrite a saved input from another Facebook Actor with Preternix field names. Runs locally, makes no network calls.
//
// Usage: node migrations/convert_input.mjs <source-actor> <saved-input.json | ->
//
// Prints {"actor": ..., "input": ...} to standard output and review notes to standard error. An option with no
// equivalent stops with exit status 2 and the field's name, and nothing is printed to standard output.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const POSTS_SEARCH = 'deepmine/facebook-posts-search';
const MARKETPLACE = 'deepmine/facebook-marketplace-scraper';
export const SOURCES = {
  'scraper_one/facebook-posts-search': POSTS_SEARCH,
  'curious_coder/facebook-marketplace': MARKETPLACE,
};
const DEFAULT_POSTS = 10;
const DEFAULT_LISTINGS = 100;
const CONDITIONS = {
  new: 'new', like_new: 'used_like_new', used_like_new: 'used_like_new', good: 'used_good',
  used_good: 'used_good', fair: 'used_fair', used_fair: 'used_fair',
};
const SORTS = ['', 'creation_time_descend', 'price_ascend', 'price_descend', 'distance_ascend'];
const MARKET_KEYS = ['urls', 'searchKeyword', 'location', 'radiusKm', 'latitude', 'longitude', 'sortBy', 'minPrice',
  'maxPrice', 'condition', 'daysSinceListed', 'availability', 'deliveryMethod', 'getListingDetails',
  'getAllListingPhotos', 'strictFiltering', 'maxPagesPerUrl', 'untilDate', 'proxy', 'cookies', 'onlyNewListings',
  'cacheStorageId'];
const POSTS_KEYS = ['query', 'resultsCount', 'maxResults', 'maxItems', 'searchType', 'location', 'startDate', 'endDate'];

/** An input this converter can't rewrite: the message names the field. */
export class Refused extends Error {}

const has = (data, key) => Object.prototype.hasOwnProperty.call(data, key);
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
function blank(value) {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
    || (isObject(value) && Object.keys(value).length === 0);
}

function whole(value, key, minimum = 1) {
  if (blank(value)) return null;
  if (!Number.isInteger(value) || value < minimum) throw new Refused(`${key} must be a whole number of at least ${minimum}`);
  return value;
}

function day(value, key) {
  if (blank(value)) return null;
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) {
    throw new Refused(`${key} must be a date written YYYY-MM-DD`);
  }
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (parsed.getUTCFullYear() !== y || parsed.getUTCMonth() !== m - 1 || parsed.getUTCDate() !== d || y < 1) {
    throw new Refused(`${key} is not a calendar date`);
  }
  return value;
}

function placeId(value) {
  const text = typeof value === 'string' ? value.trim() : Number.isInteger(value) ? String(value) : null;
  if (text === null) throw new Refused('location must be a Facebook location ID');
  const tail = text.split(/[?#]/)[0].replace(/\/+$/, '');
  const last = tail.split(/[/-]/).pop();
  if (/^[0-9]{5,20}$/.test(last)) return last;
  throw new Refused('location must be a Facebook location ID (digits) or a place link ending in one, not a place name');
}

function postsSearch(data, notes) {
  const unknown = Object.keys(data).filter((key) => !POSTS_KEYS.includes(key)).sort();
  if (unknown.length) throw new Refused(`${unknown[0]} has no equivalent here`);
  const query = data.query;
  if (typeof query !== 'string' || !query.trim()) throw new Refused('query must hold the words to search for');
  const out = { searchQueries: [query.trim().split(/\s+/).join(' ')] };
  const sort = has(data, 'searchType') ? data.searchType : 'top';
  if (!['top', 'latest', ''].includes(sort)) throw new Refused('searchType must be top or latest');
  out.searchSortBy = sort === 'latest' ? 'recent' : 'top';
  const given = ['resultsCount', 'maxResults', 'maxItems'].map((key) => whole(data[key], key)).filter((n) => n !== null);
  if (given.length) {
    out.resultsLimit = Math.min(...given);
    if (new Set(given).size > 1) notes.push(`Several post limits were given; the smallest, ${out.resultsLimit}, is used.`);
  } else {
    out.resultsLimit = DEFAULT_POSTS;
    notes.push(`No post limit was given; using ${DEFAULT_POSTS}. Without a limit every matching post is read.`);
  }
  if (!blank(data.location)) {
    out.searchLocation = placeId(data.location);
    if (out.searchSortBy === 'top') {
      out.searchSortBy = 'recent';
      notes.push('A location search returns the newest posts first, so searchSortBy is recent.');
    }
  }
  const newer = day(data.startDate, 'startDate');
  const older = day(data.endDate, 'endDate');
  if (newer && older && newer >= older) throw new Refused('startDate must be before endDate');
  if (newer) out.onlyPostsNewerThan = newer;
  if (older) out.onlyPostsOlderThan = older;
  return out;
}

function link(entry) {
  const url = isObject(entry) ? entry.url : entry;
  if (typeof url !== 'string' || !url.trim()) throw new Refused('urls entries must be links or {"url": link} objects');
  let trimmed = url.trim();
  if (/^[0-9]{6,20}$/.test(trimmed)) trimmed = 'https://www.facebook.com/marketplace/item/' + trimmed + '/';
  if (!/^https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/marketplace\/\S+$/.test(trimmed)) {
    throw new Refused('urls must hold Facebook Marketplace links or listing IDs');
  }
  return { url: trimmed };
}

function marketplace(data, notes) {
  const unknown = Object.keys(data).filter((key) => !MARKET_KEYS.includes(key)).sort();
  if (unknown.length) throw new Refused(`${unknown[0]} has no equivalent here`);
  if (!blank(data.cookies)) throw new Refused('cookies is never accepted: the Actor reads public listings without an account');
  for (const key of ['onlyNewListings', 'strictFiltering']) {
    if (data[key] !== undefined && data[key] !== null && data[key] !== false) {
      throw new Refused(`${key} has no equivalent: every matching listing is returned and charged`);
    }
  }
  for (const key of ['latitude', 'longitude']) {
    if (!blank(data[key])) throw new Refused(`${key} has no equivalent: set location to a city, such as Austin, TX`);
  }
  for (const key of ['untilDate', 'maxPagesPerUrl']) {
    if (!blank(data[key])) {
      throw new Refused(`${key} is not on the input form: send the saved input unchanged instead (see the guide)`);
    }
  }
  if (![undefined, null, '', 'in_stock'].includes(data.availability)) {
    throw new Refused('availability out_of_stock is not on the input form: send the saved input unchanged instead');
  }
  const out = {};
  if (!blank(data.urls)) {
    if (!Array.isArray(data.urls)) throw new Refused('urls must be a list');
    out.startUrls = data.urls.map(link);
  }
  for (const key of ['searchKeyword', 'location']) {
    if (!blank(data[key])) {
      if (typeof data[key] !== 'string') throw new Refused(`${key} must be text`);
      out[key] = data[key].trim();
    }
  }
  if (!out.startUrls && !out.searchKeyword) throw new Refused('add urls or a searchKeyword');
  if (out.startUrls && (out.searchKeyword || out.location)) {
    notes.push('Links are read first; searchKeyword and location are used only when no link is given.');
  }
  for (const key of ['radiusKm', 'minPrice', 'maxPrice']) {
    const value = whole(data[key], key, key === 'radiusKm' ? 1 : 0);
    if (value !== null) out[key] = value;
  }
  if (has(out, 'minPrice') && has(out, 'maxPrice') && out.minPrice > out.maxPrice) {
    throw new Refused('minPrice must not be above maxPrice');
  }
  if (!blank(data.sortBy)) {
    if (!SORTS.includes(data.sortBy)) throw new Refused('sortBy has an unsupported value');
    out.sortBy = data.sortBy;
  }
  if (!blank(data.daysSinceListed)) {
    if (!['1', '7', '30'].includes(data.daysSinceListed)) throw new Refused('daysSinceListed must be 1, 7 or 30');
    out.daysSinceListed = data.daysSinceListed;
  }
  if (!blank(data.deliveryMethod)) {
    if (!['local_pickup', 'shipping'].includes(data.deliveryMethod)) {
      throw new Refused('deliveryMethod must be local_pickup or shipping');
    }
    out.deliveryMethod = data.deliveryMethod;
  }
  if (!blank(data.condition)) {
    const items = typeof data.condition === 'string' ? data.condition.split(',') : data.condition;
    const key = (c) => c.trim().toLowerCase();
    if (!Array.isArray(items) || !items.every((c) => typeof c === 'string' && has(CONDITIONS, key(c)))) {
      throw new Refused('condition must be new, used_like_new, used_good or used_fair');
    }
    out.condition = [...new Set(items.map((c) => CONDITIONS[key(c)]))];
  }
  for (const [from, to] of [['getListingDetails', 'includeListingDetails'], ['getAllListingPhotos', 'getAllListingPhotos']]) {
    if (has(data, from)) {
      if (typeof data[from] !== 'boolean') throw new Refused(`${from} must be true or false`);
      out[to] = data[from];
    }
  }
  out.resultsLimit = DEFAULT_LISTINGS;
  notes.push(`Listings per link are capped at ${DEFAULT_LISTINGS}; change resultsLimit to read more or fewer.`);
  if (!blank(data.cacheStorageId)) notes.push('cacheStorageId is not used: there is no listing history between runs.');
  if (!blank(data.proxy)) notes.push('proxy is not carried over: the Actor uses its own proxy settings.');
  return out;
}

/** {actor, input, notes} for a saved input of `source`. Throws Refused. */
export function convert(source, data) {
  if (!has(SOURCES, source)) throw new Refused(`no converter for ${source}; see migrations/README.md`);
  if (!isObject(data)) throw new Refused('the saved input must be a JSON object');
  const notes = [];
  const input = source === 'scraper_one/facebook-posts-search' ? postsSearch(data, notes) : marketplace(data, notes);
  return { actor: SOURCES[source], input, notes };
}

function main(argv) {
  const [source, file] = argv;
  if (!has(SOURCES, source ?? '') || !file) {
    process.stderr.write('Usage: node migrations/convert_input.mjs <' + Object.keys(SOURCES).join('|') + '> <file|->\n');
    process.exitCode = 2;
    return;
  }
  let result;
  try {
    const raw = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Refused('the input is not valid JSON');
    }
    result = convert(source, data);
  } catch (error) {
    const reason = error instanceof Refused ? error.message : 'could not read the input as UTF-8';
    process.stderr.write(`Conversion stopped: ${reason}\n`);
    process.exitCode = 2;
    return;
  }
  for (const note of result.notes) process.stderr.write(`Review: ${note}\n`);
  process.stdout.write(JSON.stringify({ actor: result.actor, input: result.input }, null, 2) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
