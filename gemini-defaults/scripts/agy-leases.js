#!/usr/bin/env node
'use strict';

/**
 * Antigravity (`agy`) Resource Lease Registry
 * Tracks ownership of shared resources (worktrees, VM tmux sessions, SSH tunnels,
 * preview URLs, local ports) across parallel agent sessions so tabs never collide
 * and reboot snapshots retain ownership.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const STALE_MS = 24 * 60 * 60 * 1000;

function getLeasesPath() {
  return process.env.AGY_LEASES_PATH || path.join(os.homedir(), '.gemini', 'config', 'leases.json');
}

function getSessionDir() {
  return process.env.AGY_SESSION_DIR || path.join(os.tmpdir(), 'agy-sessions');
}

function readJsonSafe(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function isPidAlive(pid) {
  if (!pid || typeof pid !== 'number') return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function getLiveSessionMap() {
  const dir = getSessionDir();
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const d = readJsonSafe(path.join(dir, name));
    if (!d || !d.conversationId) continue;
    if (d.pid && !isPidAlive(Number(d.pid))) continue;
    map.set(String(d.conversationId), d);
  }
  return map;
}

function normalizeResource(kind, resource) {
  const raw = String(resource || '').trim();
  if (kind === 'worktree' && raw) {
    return path.resolve(raw).replace(/[\\/]+$/, '').toLowerCase();
  }
  return raw.toLowerCase();
}

function makeId(kind, host, resource) {
  return `${String(kind || '').toLowerCase()}:${String(host || 'local').toLowerCase()}:${normalizeResource(kind, resource)}`;
}

function loadLeases() {
  const data = readJsonSafe(getLeasesPath(), null);
  if (!data || !Array.isArray(data.leases)) return [];
  return data.leases;
}

function saveLeases(leases) {
  writeJsonAtomic(getLeasesPath(), {
    version: 1,
    updatedAt: new Date().toISOString(),
    leases,
  });
}

function findConflict({ kind, resource, host = 'local', conversationId = '' }) {
  if (!kind || !resource) return null;
  const targetId = makeId(kind, host, resource);
  const leases = loadLeases();
  const liveMap = getLiveSessionMap();
  const hit = leases.find((l) => l && l.id === targetId);
  if (!hit) return null;
  if (conversationId && hit.conversationId === conversationId) return null;
  // Ignore stale lease owned by a dead session older than 1 hour unless explicit tmux/url
  if (hit.conversationId && !liveMap.has(hit.conversationId)) {
    const ageMs = Date.now() - Date.parse(hit.updatedAt || hit.claimedAt || 0);
    if (Number.isFinite(ageMs) && ageMs > STALE_MS) return null;
  }
  return hit;
}

function claimLease(entry) {
  const kind = String(entry.kind || '').trim();
  const resource = String(entry.resource || '').trim();
  const host = String(entry.host || 'local').trim() || 'local';
  if (!kind || !resource) {
    throw new Error('claimLease requires kind and resource');
  }
  const nowIso = new Date().toISOString();
  const id = makeId(kind, host, resource);
  const leases = loadLeases();
  const idx = leases.findIndex((l) => l && l.id === id);
  const prev = idx >= 0 ? leases[idx] : null;
  const next = {
    id,
    kind,
    resource,
    host,
    conversationId: entry.conversationId || (prev && prev.conversationId) || '',
    color: entry.color || (prev && prev.color) || '',
    title: entry.title || (prev && prev.title) || '',
    url: entry.url || (prev && prev.url) || '',
    note: entry.note || (prev && prev.note) || '',
    claimedAt: (prev && prev.claimedAt) || nowIso,
    updatedAt: nowIso,
  };
  if (idx >= 0) leases[idx] = next;
  else leases.push(next);
  saveLeases(leases);
  return next;
}

function releaseLease({ kind, resource, host = 'local', conversationId } = {}) {
  const leases = loadLeases();
  let next;
  if (kind && resource) {
    const id = makeId(kind, host, resource);
    next = leases.filter((l) => {
      if (!l || l.id !== id) return true;
      if (conversationId && l.conversationId && l.conversationId !== conversationId) return true;
      return false;
    });
  } else if (conversationId) {
    next = leases.filter((l) => !l || l.conversationId !== conversationId);
  } else {
    return 0;
  }
  const removed = leases.length - next.length;
  if (removed > 0) saveLeases(next);
  return removed;
}

function getLeasesForConv(convId) {
  if (!convId) return [];
  return loadLeases().filter((l) => l && l.conversationId === convId);
}

function pruneLeases(now = Date.now()) {
  const leases = loadLeases();
  const liveMap = getLiveSessionMap();
  const kept = leases.filter((l) => {
    if (!l) return false;
    if (l.conversationId && liveMap.has(l.conversationId)) return true;
    const ts = Date.parse(l.updatedAt || l.claimedAt || '');
    if (!Number.isFinite(ts)) return false;
    return now - ts <= STALE_MS;
  });
  const removed = leases.length - kept.length;
  if (removed > 0) saveLeases(kept);
  return { removed, remaining: kept.length };
}

function parseCliFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        flags[k] = next;
        i++;
      } else {
        flags[k] = true;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

if (require.main === module) {
  const { pos, flags } = parseCliFlags(process.argv.slice(2));
  const cmd = pos[0] || 'list';

  if (cmd === 'claim') {
    const kind = pos[1];
    const resource = pos[2];
    if (!kind || !resource) {
      console.error('Usage: agy-leases.js claim <kind> <resource> [--host local] [--conv <id>] [--color <c>] [--title <t>] [--url <u>] [--note <n>]');
      process.exit(1);
    }
    const lease = claimLease({
      kind,
      resource,
      host: flags.host || 'local',
      conversationId: flags.conv || process.env.ANTIGRAVITY_CONVERSATION_ID || '',
      color: flags.color || process.env.AGY_SESSION_COLOR || '',
      title: flags.title || process.env.AGY_SESSION_TITLE || '',
      url: flags.url || '',
      note: flags.note || '',
    });
    console.log(JSON.stringify(lease, null, 2));
  } else if (cmd === 'release') {
    const removed = releaseLease({
      kind: pos[1],
      resource: pos[2],
      host: flags.host || 'local',
      conversationId: flags.conv || '',
    });
    console.log(JSON.stringify({ removed }));
  } else if (cmd === 'check') {
    const kind = pos[1];
    const resource = pos[2];
    if (!kind || !resource) {
      console.error('Usage: agy-leases.js check <kind> <resource> [--host local] [--conv <id>]');
      process.exit(1);
    }
    const conflict = findConflict({
      kind,
      resource,
      host: flags.host || 'local',
      conversationId: flags.conv || process.env.ANTIGRAVITY_CONVERSATION_ID || '',
    });
    if (conflict) {
      console.log(JSON.stringify({ conflict }, null, 2));
      process.exit(2);
    }
    console.log('ok');
  } else if (cmd === 'prune') {
    console.log(JSON.stringify(pruneLeases()));
  } else {
    let leases = loadLeases();
    if (flags.kind) leases = leases.filter((l) => l.kind === flags.kind);
    if (flags.json) {
      console.log(JSON.stringify(leases, null, 2));
    } else if (leases.length === 0) {
      console.log('No active resource leases.');
    } else {
      for (const l of leases) {
        const owner = [l.color, l.title || (l.conversationId ? l.conversationId.slice(0, 8) : '')].filter(Boolean).join(' · ') || 'unassigned';
        const extra = l.url ? ` -> ${l.url}` : '';
        console.log(`[${l.kind}@${l.host}] ${l.resource}  (${owner})${extra}`);
      }
    }
  }
}

module.exports = {
  getLeasesPath,
  loadLeases,
  saveLeases,
  claimLease,
  releaseLease,
  findConflict,
  getLeasesForConv,
  pruneLeases,
  makeId,
};
