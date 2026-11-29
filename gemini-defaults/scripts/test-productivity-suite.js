'use strict';

const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SCRIPTS_DIR = __dirname;
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-prod-suite-'));
const sessDir = path.join(tmpRoot, 'sessions');
const reentryDir = path.join(tmpRoot, 'reentry');
const leasesPath = path.join(tmpRoot, 'leases.json');
const transcriptPath = path.join(tmpRoot, 'transcript.jsonl');
fs.mkdirSync(sessDir, { recursive: true });
fs.mkdirSync(reentryDir, { recursive: true });

process.env.AGY_SESSION_DIR = sessDir;
process.env.AGY_REENTRY_DIR = reentryDir;
process.env.AGY_LEASES_PATH = leasesPath;
process.env.AGY_NO_NOTIFY = '1';
delete process.env.AGY_SESSION_STATE;
delete process.env.AGY_SESSION_COLOR;
delete process.env.AGY_SESSION_ACCENT;
delete process.env.AGY_SESSION_TITLE;

const leasesMod = require('./agy-leases.js');
const { renderTitle } = require('./agy-title.js');
const { renderStatusLine } = require('./agy-statusline.js');
const { checkCommandDetailed } = require('./agy-pretool-guard.js');

function runHook(payload, extraEnv = {}) {
  return execFileSync('node', [path.join(SCRIPTS_DIR, 'agy-session-hook.js')], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, ...extraEnv },
  });
}

try {
  // 1. Resource Lease Registry tests
  const l1 = leasesMod.claimLease({
    kind: 'tmux',
    resource: 'swadhyay-shopping',
    host: 'sutra-oracle',
    conversationId: 'conv-gold',
    color: 'Gold',
    title: 'Oracle shopping',
  });
  assert.strictEqual(l1.kind, 'tmux');
  assert.ok(leasesMod.findConflict({ kind: 'tmux', resource: 'swadhyay-shopping', host: 'sutra-oracle', conversationId: 'conv-mint' }), 'Different conv must see conflict');
  assert.strictEqual(leasesMod.findConflict({ kind: 'tmux', resource: 'swadhyay-shopping', host: 'sutra-oracle', conversationId: 'conv-gold' }), null, 'Same conv must not conflict');

  // Prune test: insert old dead lease + live lease
  const oldLeases = leasesMod.loadLeases();
  oldLeases.push({
    id: 'url:local:http://dead',
    kind: 'url',
    resource: 'http://dead',
    host: 'local',
    conversationId: 'conv-dead',
    claimedAt: '2020-01-01T00:00:00.000Z',
    updatedAt: '2020-01-01T00:00:00.000Z',
  });
  leasesMod.saveLeases(oldLeases);
  const pruned = leasesMod.pruneLeases();
  assert.strictEqual(pruned.removed, 1, 'Stale dead lease should be pruned');

  // 2. agy-session-hook.js rolling intent title + Re-Entry Card
  const sessFile = path.join(sessDir, 'wt-1.json');
  fs.writeFileSync(sessFile, JSON.stringify({
    pid: process.pid,
    cwd: 'D:\\1 - Projects\\Projects\\Sutra',
    color: 'Gold',
    accent: '#FFB800',
    title: 'Sutra',
    autoTitle: true,
    titleLocked: false,
    status: 'ready',
    conversationId: 'conv-gold',
    startedAt: Date.now() - 15000,
    updatedAt: Date.now(),
  }));

  runHook({ hookEventName: 'PreInvocation', conversationId: 'conv-gold', cwd: 'D:\\1 - Projects\\Projects\\Sutra', lastUserInput: 'Fix shopping share server TS error' }, { AGY_SESSION_STATE: sessFile });
  let s = JSON.parse(fs.readFileSync(sessFile, 'utf8'));
  assert.strictEqual(s.title, 'Fix shopping share server TS\u2026');
  assert.strictEqual(s.titleLocked, false, 'autoTitle must remain unlocked');

  // Short ack must NOT overwrite live intent title
  runHook({ hookEventName: 'PreInvocation', conversationId: 'conv-gold', cwd: 'D:\\1 - Projects\\Projects\\Sutra', lastUserInput: 'yes' }, { AGY_SESSION_STATE: sessFile });
  s = JSON.parse(fs.readFileSync(sessFile, 'utf8'));
  assert.strictEqual(s.title, 'Fix shopping share server TS\u2026');

  // Reboot prompt must NOT overwrite live intent title
  runHook({ hookEventName: 'PreInvocation', conversationId: 'conv-gold', cwd: 'D:\\1 - Projects\\Projects\\Sutra', lastUserInput: 'PC rebooted and auto-restored this session.' }, { AGY_SESSION_STATE: sessFile });
  s = JSON.parse(fs.readFileSync(sessFile, 'utf8'));
  assert.strictEqual(s.title, 'Fix shopping share server TS\u2026');

  // Meaningful topic pivot MUST update live intent title
  runHook({ hookEventName: 'PreInvocation', conversationId: 'conv-gold', cwd: 'D:\\1 - Projects\\Projects\\Sutra', lastUserInput: 'Expose public family link on Oracle' }, { AGY_SESSION_STATE: sessFile });
  s = JSON.parse(fs.readFileSync(sessFile, 'utf8'));
  assert.strictEqual(s.title, 'Expose public family link on\u2026');

  // Manual title (autoTitle: false) must NOT be overwritten
  const manualFile = path.join(sessDir, 'wt-2.json');
  fs.writeFileSync(manualFile, JSON.stringify({
    pid: process.pid,
    cwd: 'D:\\1 - Projects\\Projects\\Sutra',
    color: 'Mint',
    accent: '#00E0A0',
    title: 'Pinned Custom',
    autoTitle: false,
    titleLocked: true,
    status: 'done',
    needsDecision: true,
    conversationId: 'conv-mint',
    startedAt: Date.now() - 20000,
    updatedAt: Date.now(),
  }));
  runHook({ hookEventName: 'PreInvocation', conversationId: 'conv-mint', cwd: 'D:\\1 - Projects\\Projects\\Sutra', lastUserInput: 'Different task here' }, { AGY_SESSION_STATE: manualFile });
  const sm = JSON.parse(fs.readFileSync(manualFile, 'utf8'));
  assert.strictEqual(sm.title, 'Pinned Custom');
  assert.strictEqual(sm.goal, 'Different task here');

  // Stop hook tail extraction + Re-Entry Card
  fs.writeFileSync(transcriptPath, [
    JSON.stringify({ source: 'USER', type: 'USER_INPUT', content: 'Expose public family link on Oracle' }),
    JSON.stringify({ source: 'MODEL', type: 'PLANNER_RESPONSE', step_index: 5, content: 'Live at https://family-demo.trycloudflare.com/shopping?tab=aishwarya. Ready to commit and push?' }),
  ].join('\n'));
  runHook({ hookEventName: 'Stop', conversationId: 'conv-gold', cwd: 'D:\\1 - Projects\\Projects\\Sutra', transcriptPath }, { AGY_SESSION_STATE: sessFile });
  s = JSON.parse(fs.readFileSync(sessFile, 'utf8'));
  assert.strictEqual(s.needsDecision, true);
  assert.deepStrictEqual(s.lastUrls, ['https://family-demo.trycloudflare.com/shopping?tab=aishwarya']);
  const reentry = JSON.parse(fs.readFileSync(path.join(reentryDir, 'conv-gold.json'), 'utf8'));
  assert.strictEqual(reentry.needsDecision, true);
  assert.ok(reentry.lastResult.includes('family-demo.trycloudflare.com'));

  // 3. agy-title.js & agy-statusline.js
  const titleStr = renderTitle({ conversation_id: 'conv-gold', agent_state: 'idle', cwd: 'D:\\1 - Projects\\Projects\\Sutra', conversation_title: 'Old Title' });
  assert.ok(titleStr.includes('Decide'), `Expected Decide in title, got: ${titleStr}`);
  assert.ok(titleStr.includes('Expose public family link'), `Expected live title, got: ${titleStr}`);

  // Make conv-mint waiting so conv-gold statusline sees 1 waiting
  fs.writeFileSync(manualFile, JSON.stringify({ ...sm, status: 'error', needsDecision: false }));
  const t0 = Date.now();
  const statusStr = renderStatusLine({
    conversation_id: 'conv-gold',
    cwd: 'D:\\1 - Projects\\Projects\\Sutra',
    agent_state: 'idle',
    terminal_width: 140,
    quota: { default: { remaining_fraction: 0.82, reset_in_seconds: 4800 } },
  });
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 100, `Statusline too slow: ${elapsed}ms`);
  assert.ok(statusStr.includes('82%'), 'Expected quota %');
  assert.ok(statusStr.includes('1h20m'), 'Expected quota reset');
  assert.ok(statusStr.includes('1 waiting'), 'Expected waiting pill');
  assert.ok(statusStr.includes('1 lease'), 'Expected lease pill');

  // 4. agy-pretool-guard.js
  assert.ok(checkCommandDetailed('echo a && echo b').rule === 'ps5-chain-operator');
  const tmuxBlock = checkCommandDetailed('ssh sutra-oracle "tmux kill-session -t swadhyay-shopping"', { conversationId: 'conv-mint' });
  assert.ok(tmuxBlock && tmuxBlock.rule === 'tmux-lease-conflict', 'Cross-owner tmux kill must be denied');
  const tmuxAllow = checkCommandDetailed('ssh sutra-oracle "tmux kill-session -t swadhyay-shopping"', { conversationId: 'conv-gold' });
  assert.strictEqual(tmuxAllow, null, 'Same-owner tmux kill must be allowed');

  console.log('ALL PRODUCTIVITY SUITE TESTS PASSED');
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
