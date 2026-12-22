#!/usr/bin/env node
// Run a Preternix Facebook Actor on Apify and print its results as JSON Lines.
//
//   node examples/facebook-quickstart.mjs facebook-marketplace-scraper          # show the request only
//   node examples/facebook-quickstart.mjs facebook-marketplace-scraper --run    # start a billable run
//
// The input comes from examples/inputs/<actor>.json. --run needs APIFY_TOKEN. No dependencies; Node.js 18 or newer.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const inputs = new URL('./inputs/', import.meta.url);
const query = new URLSearchParams({ timeout: '240', maxTotalChargeUsd: '0.10', limit: '100', clean: 'true' });

export function requestFor(actor) {
  const path = new URL(actor + '.json', inputs);
  if (!/^[a-z0-9-]+$/.test(actor ?? '') || !existsSync(path)) {
    const names = readdirSync(inputs).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort();
    throw new Error('Unknown Actor ' + JSON.stringify(actor) + '. Choose one of: ' + names.join(', '));
  }
  return {
    url: 'https://api.apify.com/v2/acts/deepmine~' + actor + '/run-sync-get-dataset-items?' + query,
    input: JSON.parse(readFileSync(path, 'utf8')),
  };
}

async function main([actor, ...flags]) {
  const { url, input } = requestFor(actor);
  if (!flags.includes('--run')) {
    console.log(JSON.stringify({ method: 'POST', url, input }, null, 2));
    return;
  }
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('Set APIFY_TOKEN first.');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error('Apify returned HTTP ' + response.status + ': ' + (await response.text()));
  for (const row of await response.json()) console.log(JSON.stringify(row));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
