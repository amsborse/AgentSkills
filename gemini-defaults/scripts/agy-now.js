#!/usr/bin/env node
'use strict';

/**
 * Antigravity (`agy`) Zero-Upkeep "Now Board"
 * Aggregates live local sessions, 3-line Re-Entry Cards, resource leases,
 * SSH tunnels, and cached VM tmux sessions into 4 compact sections:
 *   1. WAITING ON ME (numbered [1], [2], ... with Goal / Result / URLs)
 *   2. RUNNING (LOCAL & VM)
 *   3. LIVE URLS & TUNNELS
 *   4. LEASED WORKTREES
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadLeases } = require('./agy-leases.js');

const COLOR_DOTS = {
  Mint: '\u{1F7E2}',
  Sky: '\u{1F535}',
  Lilac: '\u{1F7E3}',
  Gold: '\u{1F7E1}',
  Peach: '\u{1F7E0}',
  Rose: '\u{1F534}',
  Aqua: '\u{1FA75}',
  Lime: '\u{1F7E9}',
};

const ESC = '\x1b[';
const RST = `${ESC}0m`;
const BOLD = `${ESC}1m`;
const DIM = `${ESC}2m`;

function fg(hex, text) {
  const h = String(hex || '#CBD5E1').replace(/^#/, '');
  if (h.length !== 6) return text;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `${ESC}38;2;${r};${g};${b}m${text}${RST}`;
}

function readJsonSafe(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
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

function fmtAge(ts) {
  if (!ts) return '';
  const ms = typeof ts === 'number' ? ts : Date.parse(ts);
  if (!Number.isFinite(ms)) return '';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m ago`;
}

function loadLiveSessions(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const out = [];
  for (const name of fs.readdirSync(dirPath)) {
    if (!name.endsWith('.json')) continue;
    const d = readJsonSafe(path.join(dirPath, name));
    if (!d) continue;
    if (d.pid && !isPidAlive(Number(d.pid))) continue;
    out.push(d);
  }
  return out.sort((a, b) => (b.updatedAt || b.startedAt || 0) - (a.updatedAt || a.startedAt || 0));
}

function loadReentryMap() {
  const dir = process.env.AGY_REENTRY_DIR || path.join(os.homedir(), '.gemini', 'config', 'cache', 'reentry');
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const d = readJsonSafe(path.join(dir, name));
    if (d && d.conversationId) map.set(String(d.conversationId), d);
  }
  return map;
}

function buildBoard() {
  const agyDir = process.env.AGY_SESSION_DIR || path.join(os.tmpdir(), 'agy-sessions');
  const claudeDir = process.env.AGY_CLAUDE_SESSION_DIR || path.join(os.tmpdir(), 'claude-sessions');
  const snapPath = process.env.AGY_SNAPSHOT_PATH || path.join(os.homedir(), '.gemini', 'config', 'session-snapshot.json');

  const agySessions = loadLiveSessions(agyDir);
  const claudeSessions = loadLiveSessions(claudeDir);
  const reentryMap = loadReentryMap();
  const leases = loadLeases();
  const snap = readJsonSafe(snapPath, {}) || {};

  const waiting = [];
  const running = [];

  for (const s of agySessions) {
    const cid = String(s.conversationId || '');
    const card = cid ? reentryMap.get(cid) : null;
    const item = {
      kind: 'agy',
      conversationId: cid,
      color: s.color || (card && card.color) || '',
      accent: s.accent || '#38BDF8',
      title: s.title || (card && card.title) || (s.cwd ? path.basename(s.cwd) : 'session'),
      cwd: s.cwd || (card && card.cwd) || '',
      status: s.status || 'ready',
      needsDecision: Boolean(s.needsDecision || (card && card.needsDecision)),
      goal: s.goal || (card && card.goal) || '',
      lastResult: s.lastSummary || (card && card.lastResult) || '',
      urls: (Array.isArray(s.lastUrls) && s.lastUrls.length ? s.lastUrls : (card && card.urls)) || [],
      detail: s.detail || '',
      updatedAt: s.updatedAt || s.startedAt || 0,
    };
    if (item.status === 'working') {
      running.push(item);
    } else if (item.status === 'error' || item.needsDecision || item.status === 'done' || item.status === 'paused') {
      waiting.push(item);
    } else {
      running.push(item);
    }
  }

  // Priority: error -> needsDecision -> done -> paused
  const rank = (x) => (x.status === 'error' ? 0 : (x.needsDecision ? 1 : (x.status === 'done' ? 2 : 3)));
  waiting.sort((a, b) => rank(a) - rank(b) || (b.updatedAt - a.updatedAt));
  waiting.forEach((item, idx) => {
    item.index = idx + 1;
  });

  const vmTmux = {
    oracle: (snap.vmTmux && Array.isArray(snap.vmTmux.oracle)) ? snap.vmTmux.oracle : [],
    gcp: (snap.vmTmux && Array.isArray(snap.vmTmux.gcp)) ? snap.vmTmux.gcp : [],
  };
  const tunnels = Array.isArray(snap.sshTunnels) ? snap.sshTunnels : [];
  const urlLeases = leases.filter((l) => l && l.kind === 'url');
  const worktreeLeases = leases.filter((l) => l && l.kind === 'worktree');
  const tmuxLeases = leases.filter((l) => l && l.kind === 'tmux');

  return {
    generatedAt: new Date().toISOString(),
    waiting,
    running,
    claude: claudeSessions,
    vmTmux,
    tunnels,
    urlLeases,
    worktreeLeases,
    tmuxLeases,
    leases,
  };
}

function renderHuman(board, inboxOnly) {
  const lines = [];
  const hdr = (txt, hex) => `${BOLD}${fg(hex, txt)}${RST}`;

  lines.push(hdr('WAITING ON ME', '#FBBF24') + ` ${DIM}(${board.waiting.length})${RST}`);
  if (board.waiting.length === 0) {
    lines.push(`  ${DIM}All clear — nothing waiting on your input.${RST}`);
  } else {
    for (const w of board.waiting) {
      const dot = COLOR_DOTS[w.color] || '\u2728';
      const badge = w.status === 'error'
        ? fg('#FB7185', '[ERROR]')
        : (w.needsDecision ? fg('#FBBF24', '[DECIDE]') : fg('#34D399', `[${w.status.toUpperCase()}]`));
      lines.push(`  ${BOLD}[${w.index}]${RST} ${dot} ${fg(w.accent, w.color || 'AGY')} · ${BOLD}${w.title}${RST} ${badge} ${DIM}${fmtAge(w.updatedAt)}${RST}`);
      if (w.goal && w.goal !== w.title) lines.push(`      ${DIM}Goal:${RST} ${w.goal}`);
      if (w.lastResult) lines.push(`      ${DIM}Last:${RST} ${w.lastResult}`);
      if (w.urls && w.urls.length) lines.push(`      ${DIM}URL:${RST}  ${fg('#38BDF8', w.urls.join(' · '))}`);
    }
  }

  if (inboxOnly) return lines.join('\n');

  lines.push('');
  const runningCount = board.running.length + board.claude.length + board.vmTmux.oracle.length + board.vmTmux.gcp.length;
  lines.push(hdr('RUNNING (LOCAL & VM)', '#34D399') + ` ${DIM}(${runningCount})${RST}`);
  for (const r of board.running) {
    const dot = COLOR_DOTS[r.color] || '\u2728';
    const det = r.detail ? ` (${r.detail})` : '';
    lines.push(`  ${dot} ${fg(r.accent, r.color || 'AGY')} · ${r.title} ${DIM}[${r.status}${det}] ${path.basename(r.cwd || '')}${RST}`);
  }
  for (const c of board.claude) {
    lines.push(`  \u{1F7E3} ${fg(c.accent || '#C4B5FD', c.color || 'Claude')} · ${c.title || path.basename(c.cwd || '')} ${DIM}[${c.status || 'active'}]${RST}`);
  }
  if (board.vmTmux.oracle.length) {
    lines.push(`  \u2601\uFE0F  Oracle tmux: ${fg('#93C5FD', board.vmTmux.oracle.join(', '))}`);
  }
  if (board.vmTmux.gcp.length) {
    lines.push(`  \u2601\uFE0F  GCP tmux:    ${fg('#93C5FD', board.vmTmux.gcp.join(', '))}`);
  }
  if (runningCount === 0) {
    lines.push(`  ${DIM}No active background sessions.${RST}`);
  }

  lines.push('');
  const urlCount = board.urlLeases.length + board.tunnels.length;
  lines.push(hdr('LIVE URLS & TUNNELS', '#38BDF8') + ` ${DIM}(${urlCount})${RST}`);
  for (const u of board.urlLeases) {
    lines.push(`  \u{1F517} ${fg('#38BDF8', u.url || u.resource)} ${DIM}(${[u.color, u.title].filter(Boolean).join(' · ') || u.host})${RST}`);
  }
  for (const t of board.tunnels) {
    lines.push(`  \u{1F512} ${t.host}: ${(t.forwards || []).join(' ')}`);
  }
  if (urlCount === 0) {
    lines.push(`  ${DIM}No leased URLs or SSH tunnels recorded.${RST}`);
  }

  lines.push('');
  lines.push(hdr('LEASED WORKTREES', '#A78BFA') + ` ${DIM}(${board.worktreeLeases.length})${RST}`);
  if (board.worktreeLeases.length === 0) {
    lines.push(`  ${DIM}No active worktree leases.${RST}`);
  } else {
    for (const wt of board.worktreeLeases) {
      const owner = [wt.color, wt.title].filter(Boolean).join(' · ') || 'unassigned';
      lines.push(`  \u{1F333} ${wt.resource} ${DIM}(${owner})${RST}`);
    }
  }

  return lines.join('\n');
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  const asJson = argv.includes('--json');
  const inboxOnly = argv.includes('--inbox');
  const board = buildBoard();
  if (asJson) {
    const out = inboxOnly ? { generatedAt: board.generatedAt, waiting: board.waiting, runningCount: board.running.length } : board;
    process.stdout.write(JSON.stringify(out, null, 2) + '\n');
  } else {
    process.stdout.write(renderHuman(board, inboxOnly) + '\n');
  }
}

module.exports = { buildBoard, renderHuman };
