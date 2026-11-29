#!/usr/bin/env node
/**
 * Silent Stop hook for Antigravity: extracts recent assistant replies from
 * transcriptPath, cleans markdown/code into natural spoken prose, and updates
 * ~/.gemini/config/reply-history.json (newest first, up to 30 replies) plus
 * ~/.gemini/config/last-reply.json. NEVER plays audio automatically.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";

const CONFIG_DIR = join(homedir(), ".gemini", "config");
const CACHE_PATH = join(CONFIG_DIR, "last-reply.json");
const HISTORY_PATH = join(CONFIG_DIR, "reply-history.json");
const MAX_HISTORY = 30;

function cleanForSpeech(raw) {
  return raw
    .replace(/```[\s\S]*?```/g, " (code block omitted) ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~]+/g, "")
    .replace(/^\|.*\|$/gm, "")
    .replace(/^[-:>]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2500);
}

function findSessionMeta(conversationId) {
  if (!conversationId) return { color: "", title: "" };
  const sdir = process.env.AGY_SESSION_DIR || join(tmpdir(), "agy-sessions");
  if (!existsSync(sdir)) return { color: "", title: "" };
  try {
    for (const name of readdirSync(sdir)) {
      if (!name.endsWith(".json")) continue;
      const d = JSON.parse(readFileSync(join(sdir, name), "utf8").replace(/^\uFEFF/, ""));
      if (d?.conversationId === conversationId) {
        return {
          color: typeof d.color === "string" ? d.color : "",
          title: typeof d.title === "string" ? d.title : "",
        };
      }
    }
  } catch {
    // ignore
  }
  return { color: "", title: "" };
}

function readModelReplies(transcriptPath, conversationId) {
  if (!transcriptPath || !existsSync(transcriptPath)) return [];
  const meta = findSessionMeta(conversationId);
  const lines = readFileSync(transcriptPath, "utf8").trim().split(/\r?\n/);
  const replies = [];
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (
        entry?.source === "MODEL" &&
        entry?.type === "PLANNER_RESPONSE" &&
        typeof entry?.content === "string" &&
        entry.content.trim().length > 0
      ) {
        const text = cleanForSpeech(entry.content);
        if (text.length > 0) {
          replies.push({
            id: `${conversationId ?? "conv"}:${entry.step_index ?? replies.length}`,
            conversationId: conversationId ?? null,
            color: meta.color || null,
            title: meta.title || null,
            updatedAt: entry.created_at ?? new Date().toISOString(),
            text,
          });
        }
      }
    } catch {
      // ignore malformed line
    }
  }
  return replies;
}

function loadHistory() {
  if (!existsSync(HISTORY_PATH)) return [];
  try {
    const parsed = JSON.parse(readFileSync(HISTORY_PATH, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function main() {
  let stdinText = "";
  for await (const chunk of process.stdin) {
    stdinText += chunk;
  }

  let payload = {};
  try {
    payload = stdinText.trim() ? JSON.parse(stdinText) : {};
  } catch {
    payload = {};
  }

  const fromTranscript = readModelReplies(payload.transcriptPath, payload.conversationId);
  if (fromTranscript.length > 0) {
    const existing = loadHistory();
    const byId = new Map();
    for (const item of existing) {
      if (item?.id) byId.set(item.id, item);
    }
    for (const item of fromTranscript) {
      byId.set(item.id, item);
    }

    const merged = [...byId.values()]
      .sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")))
      .slice(0, MAX_HISTORY);

    mkdirSync(dirname(HISTORY_PATH), { recursive: true });
    writeFileSync(HISTORY_PATH, JSON.stringify(merged, null, 2) + "\n", "utf8");
    writeFileSync(CACHE_PATH, JSON.stringify(merged[0], null, 2) + "\n", "utf8");
  }

  process.stdout.write("{}\n");
}

main().catch(() => {
  process.stdout.write("{}\n");
  process.exit(0);
});
