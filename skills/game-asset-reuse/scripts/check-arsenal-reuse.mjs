#!/usr/bin/env node
// Searches an Arsenal registry.json manifest for reusable assets before modeling anything new.
import fs from 'node:fs';

const query = (process.argv[2] || '').toLowerCase().trim();
const manifestPath = process.argv[3] || 'arsenal-assets/manifests/registry.json';
if (!query) {
  console.error('Usage: check-arsenal-reuse.mjs "<query>" [arsenal-assets/manifests/registry.json]');
  process.exit(2);
}
if (!fs.existsSync(manifestPath)) {
  console.error(`Registry manifest not found: ${manifestPath}`);
  process.exit(2);
}

const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const assets = Array.isArray(data) ? data : data.assets || [];
const terms = query.split(/\s+/).filter(Boolean);
const matches = assets
  .map((a) => {
    const hay = JSON.stringify([a.id, a.name, a.domain, a.zone, a.tags, a.description]).toLowerCase();
    const score = terms.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);
    return { asset: a, score };
  })
  .filter((x) => x.score > 0)
  .sort((a, b) => b.score - a.score);

console.log(JSON.stringify({
  query,
  totalMatches: matches.length,
  recommendedAction: matches.length ? 'REUSE_OR_CONFIGURE' : 'MODIFY_OR_GENERATE',
  topMatches: matches.slice(0, 5).map(({ asset, score }) => ({
    id: asset.id,
    version: asset.version,
    status: asset.status,
    score,
    themes: asset.themes || [],
  })),
}, null, 2));
