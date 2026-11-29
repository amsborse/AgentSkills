'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { recordEvent } = require('./telemetry.js');
const { claimLease } = require('./agy-leases.js');

function getSessionDir() {
  return process.env.AGY_SESSION_DIR || path.join(os.tmpdir(), 'agy-sessions');
}

function getReentryDir() {
  return process.env.AGY_REENTRY_DIR || path.join(os.homedir(), '.gemini', 'config', 'cache', 'reentry');
}

const NOTIFY_SCRIPT = path.join(__dirname, 'agy-notify.ps1');
const MIN_NOTIFY_MS = 6000;
const TRANSCRIPT_TAIL_BYTES = 32 * 1024;

function readStdin() {
  try {
    const raw = fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, '').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function normPath(p) {
  if (!p || typeof p !== 'string') return '';
  return path.resolve(p).replace(/[\\/]+$/, '').toLowerCase();
}

function isPidAlive(pid) {
  if (!pid || typeof pid !== 'number') return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err && err.code === 'EPERM';
  }
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj), 'utf8');
  fs.renameSync(tmp, file);
}

function findSessionFile(payload) {
  const envState = process.env.AGY_SESSION_STATE;
  if (envState && fs.existsSync(envState)) {
    return envState;
  }

  const sdir = getSessionDir();
  if (!fs.existsSync(sdir)) return null;

  const entries = [];
  for (const name of fs.readdirSync(sdir)) {
    if (!name.endsWith('.json')) continue;
    const full = path.join(sdir, name);
    const data = readJsonSafe(full);
    if (!data) continue;
    if (!isPidAlive(data.pid)) continue;
    entries.push({ file: full, data });
  }

  if (!entries.length) return null;

  const convId = payload.conversationId || '';
  if (convId) {
    const byConv = entries.find((e) => e.data.conversationId === convId);
    if (byConv) return byConv.file;
  }

  const cwdNorm = normPath(payload.cwd || (payload.workspacePaths && payload.workspacePaths[0]));
  if (cwdNorm) {
    const sameCwd = entries
      .filter((e) => normPath(e.data.cwd) === cwdNorm)
      .sort((a, b) => (b.data.startedAt || 0) - (a.data.startedAt || 0));

    const unclaimed = sameCwd.find((e) => !e.data.conversationId);
    if (unclaimed) return unclaimed.file;
    if (sameCwd.length === 1) return sameCwd[0].file;
  }

  return null;
}

function cleanPromptTitle(text) {
  if (!text || typeof text !== 'string') return '';
  const line = text.replace(/\s+/g, ' ').trim();
  if (!line || line.startsWith('/')) return '';
  return line.length > 30 ? line.slice(0, 29).trimEnd() + '\u2026' : line;
}

function isMeaningfulIntent(text) {
  if (!text || typeof text !== 'string') return false;
  const line = text.replace(/\s+/g, ' ').trim();
  if (!line || line.startsWith('/')) return false;
  if (/^PC rebooted and auto-restored/i.test(line)) return false;
  if (/^(yes|yep|yeah|ok|okay|sure|go|go ahead|continue|proceed|y|n|no|thanks|thx|done|do it|run|retry)\W*$/i.test(line)) {
    return false;
  }
  return true;
}

function isGitWorktree(cwd) {
  if (!cwd) return false;
  try {
    return fs.statSync(path.join(cwd, '.git')).isFile();
  } catch {
    return false;
  }
}

function extractTailSummary(transcriptPath) {
  const empty = { lastResult: '', urls: [], needsDecision: false };
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return empty;
  try {
    const stat = fs.statSync(transcriptPath);
    const start = Math.max(0, stat.size - TRANSCRIPT_TAIL_BYTES);
    const len = stat.size - start;
    if (len <= 0) return empty;
    const buf = Buffer.allocUnsafe(len);
    const fd = fs.openSync(transcriptPath, 'r');
    try {
      fs.readSync(fd, buf, 0, len, start);
    } finally {
      fs.closeSync(fd);
    }
    const lines = buf.toString('utf8').split(/\r?\n/);
    if (start > 0 && lines.length > 1) lines.shift();

    let latestText = '';
    for (let i = lines.length - 1; i >= 0; i--) {
      const rawLine = lines[i].trim();
      if (!rawLine) continue;
      try {
        const entry = JSON.parse(rawLine);
        if (
          entry &&
          entry.source === 'MODEL' &&
          entry.type === 'PLANNER_RESPONSE' &&
          typeof entry.content === 'string' &&
          entry.content.trim().length > 0
        ) {
          latestText = entry.content;
          break;
        }
      } catch {}
    }
    if (!latestText) return empty;

    const urlMatches = latestText.match(/https?:\/\/[^\s)>\]"']+/g) || [];
    const urls = [];
    for (const u of urlMatches) {
      const cleaned = u.replace(/[.,;!?]+$/, '');
      if (cleaned && !urls.includes(cleaned)) urls.push(cleaned);
      if (urls.length >= 3) break;
    }

    const stripped = latestText
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/[*_~]+/g, '')
      .replace(/^\|.*\|$/gm, '')
      .replace(/^[-:>]\s+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    const lastResult = stripped.length > 160 ? stripped.slice(0, 159).trimEnd() + '\u2026' : stripped;
    const needsDecision =
      stripped.endsWith('?') ||
      /\b(want me to|should i|would you like|confirm|which option|ready to (commit|push|deploy)|approve|pick one)\b/i.test(stripped);

    return { lastResult, urls, needsDecision };
  } catch {
    return empty;
  }
}

function shortToolName(name) {
  if (!name || typeof name !== 'string') return '';
  const map = {
    run_command: 'cmd',
    read_file: 'read',
    edit_file: 'edit',
    write_file: 'write',
    search_web: 'web',
    invoke_subagent: 'agent',
    run_workflow: 'flow',
  };
  return map[name] || name.replace(/_/g, ' ').slice(0, 14);
}

function main() {
  const t0 = Date.now();
  const payload = readStdin();
  const event = payload.hookEventName || '';
  const cwd = payload.cwd || (payload.workspacePaths && payload.workspacePaths[0]) || '';

  try {
    const file = findSessionFile(payload);
    if (file) {
      const state = readJsonSafe(file) || {};

      if (payload.conversationId && !state.conversationId) {
        state.conversationId = payload.conversationId;
      }

      if (event === 'SessionStart') {
        state.status = 'ready';
        state.detail = '';
        if (isGitWorktree(cwd) && state.conversationId) {
          try {
            claimLease({
              kind: 'worktree',
              resource: cwd,
              host: 'local',
              conversationId: state.conversationId,
              color: state.color || '',
              title: state.title || path.basename(cwd),
            });
          } catch {}
        }
        recordEvent({ feature: 'session-status', event, outcome: 'fired', detail: state.color || '', repo: cwd, ms: Date.now() - t0 });
      } else if (event === 'PreInvocation') {
        if (state.status !== 'working') {
          state.turnStartedAt = Date.now();
        }
        state.status = 'working';
        state.detail = '';
        state.needsDecision = false;
        if (isMeaningfulIntent(payload.lastUserInput)) {
          const cleanGoal = String(payload.lastUserInput).replace(/\s+/g, ' ').trim().slice(0, 140);
          if (cleanGoal) state.goal = cleanGoal;
          if (state.autoTitle && !state.titleLocked) {
            const derived = cleanPromptTitle(payload.lastUserInput);
            if (derived) {
              state.title = derived;
              recordEvent({ feature: 'auto-title', event, outcome: 'fired', detail: state.color || '', repo: cwd, ms: Date.now() - t0 });
            }
          }
        }
        if (isGitWorktree(cwd) && state.conversationId) {
          try {
            claimLease({
              kind: 'worktree',
              resource: cwd,
              host: 'local',
              conversationId: state.conversationId,
              color: state.color || '',
              title: state.title || path.basename(cwd),
            });
          } catch {}
        }
      } else if (event === 'PostToolUse') {
        state.status = 'working';
        state.detail = shortToolName(payload.toolCall && payload.toolCall.name);
      } else if (event === 'Stop') {
        const reason = payload.terminationReason || '';
        const isError = reason === 'ERROR' || Boolean(payload.error);
        const isCanceled = reason === 'USER_CANCELED';
        const turnMs = state.turnStartedAt ? (Date.now() - state.turnStartedAt) : 0;
        const tail = extractTailSummary(payload.transcriptPath);
        const needsDecision = !isError && !isCanceled && tail.needsDecision;

        if (isError) {
          state.status = 'error';
          state.detail = '';
          state.needsDecision = false;
        } else if (isCanceled) {
          state.status = 'paused';
          state.detail = '';
          state.needsDecision = false;
        } else {
          state.status = 'done';
          state.detail = '';
          state.needsDecision = needsDecision;
        }

        const errSummary = payload.error ? String(payload.error).replace(/\s+/g, ' ').trim().slice(0, 160) : '';
        const lastResult = isError ? (errSummary || tail.lastResult) : tail.lastResult;
        if (lastResult) state.lastSummary = lastResult;
        state.lastUrls = tail.urls;

        const cid = state.conversationId || payload.conversationId || '';
        if (cid) {
          try {
            const reentryFile = path.join(getReentryDir(), `${String(cid).replace(/[^\w-]/g, '')}.json`);
            writeJsonAtomic(reentryFile, {
              conversationId: cid,
              color: state.color || '',
              title: state.title || path.basename(cwd || state.cwd || ''),
              cwd: cwd || state.cwd || '',
              status: state.status,
              goal: state.goal || state.title || '',
              lastResult: lastResult || '',
              urls: tail.urls || [],
              needsDecision,
              updatedAt: new Date().toISOString(),
            });
          } catch {}
        }

        recordEvent({
          feature: 'session-status',
          event,
          outcome: isError ? 'error' : (isCanceled ? 'skipped' : 'fired'),
          detail: state.color || '',
          repo: cwd,
          ms: turnMs || (Date.now() - t0),
        });

        const shouldNotify =
          !process.env.AGY_NO_NOTIFY &&
          fs.existsSync(NOTIFY_SCRIPT) &&
          (isError || needsDecision || (!isCanceled && payload.fullyIdle !== false && turnMs >= MIN_NOTIFY_MS));

        if (shouldNotify) {
          const notifyStatus = isError ? 'error' : (needsDecision ? 'needs_input' : 'done');
          const folder = path.basename(cwd || state.cwd || '');
          const args = [
            '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', NOTIFY_SCRIPT,
            '-Status', notifyStatus,
            '-SessionTitle', String(state.title || folder || ''),
            '-Folder', folder,
            '-ColorName', String(state.color || ''),
            '-AccentHex', String(state.accent || ''),
            '-Detail', String(lastResult || payload.error || '').slice(0, 140),
          ];
          spawn('powershell.exe', args, { detached: true, stdio: 'ignore', windowsHide: true }).unref();
          recordEvent({
            feature: 'desktop-notify',
            event,
            outcome: 'notified',
            detail: notifyStatus,
            repo: cwd,
            ms: Date.now() - t0,
          });
        }
      }

      state.updatedAt = Date.now();
      writeJsonAtomic(file, state);
    }
  } catch {
    // Never block or fail agy execution due to status telemetry
  }

  if (event === 'Stop') {
    process.stdout.write(JSON.stringify({ decision: 'allow' }));
  } else {
    process.stdout.write('{}');
  }
}

main();
