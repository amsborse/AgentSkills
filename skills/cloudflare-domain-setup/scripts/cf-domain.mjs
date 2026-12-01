#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const GITHUB_PAGES_A = [
  '185.199.108.153',
  '185.199.109.153',
  '185.199.110.153',
  '185.199.111.153',
];

export const GITHUB_PAGES_AAAA = [
  '2606:50c0:8000::153',
  '2606:50c0:8001::153',
  '2606:50c0:8002::153',
  '2606:50c0:8003::153',
];

export const DEFAULT_TOKEN_PATH = path.join(os.homedir(), '.config', 'cloudflare', 'api-token');
export const DEFAULT_SPACESHIP_CREDS_PATH = path.join(os.homedir(), '.config', 'spaceship', 'credentials.json');
export const DEFAULT_RESEND_KEY_PATH = path.join(os.homedir(), '.config', 'resend', 'api-key');

const BOOLEAN_FLAGS = new Set(['dry-run', 'proxied', 'catch-all', 'no-dmarc', 'json', 'help', 'h']);

export function buildTokenUrl(name = 'Agent-Domain-Setup') {
  const perms = [
    { key: 'zone', type: 'edit' },
    { key: 'dns', type: 'edit' },
    { key: 'zone_settings', type: 'edit' },
    { key: 'dynamic_redirect', type: 'edit' },
    { key: 'email_routing_rule', type: 'edit' },
    { key: 'email_routing_address', type: 'edit' },
    { key: 'account_settings', type: 'read' },
  ];
  const params = new URLSearchParams({
    permissionGroupKeys: JSON.stringify(perms),
    accountId: '*',
    zoneId: 'all',
    name,
  });
  return `https://dash.cloudflare.com/profile/api-tokens?${params.toString()}`;
}

export function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h') {
      flags.help = true;
      continue;
    }
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    const eqIdx = arg.indexOf('=');
    if (eqIdx >= 0) {
      const key = arg.slice(2, eqIdx);
      flags[key] = arg.slice(eqIdx + 1);
      continue;
    }
    const key = arg.slice(2);
    if (BOOLEAN_FLAGS.has(key)) {
      flags[key] = true;
    } else {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        throw new Error(`Flag --${key} requires a value`);
      }
      flags[key] = next;
      i++;
    }
  }
  return {
    command: positionals[0] || '',
    args: positionals.slice(1),
    flags,
  };
}

export function loadToken(flags = {}, env = process.env) {
  if (flags['token-file']) {
    const p = path.resolve(String(flags['token-file']));
    if (!fs.existsSync(p)) {
      throw new Error(`Token file not found: ${p}`);
    }
    const val = fs.readFileSync(p, 'utf8').trim();
    if (!val) throw new Error(`Token file is empty: ${p}`);
    return val;
  }
  if (env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_API_TOKEN.trim()) {
    return env.CLOUDFLARE_API_TOKEN.trim();
  }
  if (fs.existsSync(DEFAULT_TOKEN_PATH)) {
    const val = fs.readFileSync(DEFAULT_TOKEN_PATH, 'utf8').trim();
    if (val) return val;
  }
  return '';
}

function redactSecrets(text, secrets = []) {
  let str = String(text ?? '');
  for (const s of secrets) {
    if (s) str = str.split(s).join('[REDACTED]');
  }
  return str;
}

export function loadSpaceshipCreds(flags = {}, env = process.env) {
  if (flags['spaceship-creds']) {
    const p = path.resolve(String(flags['spaceship-creds']));
    if (!fs.existsSync(p)) {
      throw new Error(`Spaceship credentials file not found: ${p}`);
    }
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (!parsed.apiKey || !parsed.apiSecret) {
      throw new Error(`Spaceship credentials file missing apiKey or apiSecret: ${p}`);
    }
    return { apiKey: String(parsed.apiKey).trim(), apiSecret: String(parsed.apiSecret).trim() };
  }
  if (env.SPACESHIP_API_KEY && env.SPACESHIP_API_SECRET) {
    return { apiKey: env.SPACESHIP_API_KEY.trim(), apiSecret: env.SPACESHIP_API_SECRET.trim() };
  }
  if (fs.existsSync(DEFAULT_SPACESHIP_CREDS_PATH)) {
    const parsed = JSON.parse(fs.readFileSync(DEFAULT_SPACESHIP_CREDS_PATH, 'utf8'));
    if (parsed.apiKey && parsed.apiSecret) {
      return { apiKey: String(parsed.apiKey).trim(), apiSecret: String(parsed.apiSecret).trim() };
    }
  }
  return null;
}

export function createSpaceshipClient({ apiKey, apiSecret, fetchImpl = globalThis.fetch, dryRun = false, log = console.log } = {}) {
  const baseUrl = 'https://spaceship.dev/api/v1';
  const mutating = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  const secrets = [apiKey, apiSecret];

  async function request(method, apiPath, body) {
    const upperMethod = method.toUpperCase();
    if (dryRun && mutating.has(upperMethod)) {
      log(`[dry-run] SPACESHIP ${upperMethod} ${apiPath}${body !== undefined ? ` ${redactSecrets(JSON.stringify(body), secrets)}` : ''}`);
      return { dryRun: true, method: upperMethod, path: apiPath, body };
    }

    const res = await fetchImpl(`${baseUrl}${apiPath}`, {
      method: upperMethod,
      headers: {
        'X-API-Key': apiKey,
        'X-API-Secret': apiSecret,
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const detail = data?.detail || data?.message || text || `HTTP ${res.status}`;
      const err = new Error(redactSecrets(`Spaceship API ${upperMethod} ${apiPath} failed (HTTP ${res.status}): ${detail}`, secrets));
      err.status = res.status;
      throw err;
    }

    return data;
  }

  return {
    dryRun,
    get: (p) => request('GET', p),
    put: (p, b) => request('PUT', p, b),
  };
}

export function loadResendKey(flags = {}, env = process.env) {
  if (flags['resend-key-file']) {
    const p = path.resolve(String(flags['resend-key-file']));
    if (!fs.existsSync(p)) {
      throw new Error(`Resend API key file not found: ${p}`);
    }
    const val = fs.readFileSync(p, 'utf8').trim();
    if (!val) throw new Error(`Resend API key file is empty: ${p}`);
    return val;
  }
  if (env.RESEND_API_KEY && env.RESEND_API_KEY.trim()) {
    return env.RESEND_API_KEY.trim();
  }
  if (fs.existsSync(DEFAULT_RESEND_KEY_PATH)) {
    const val = fs.readFileSync(DEFAULT_RESEND_KEY_PATH, 'utf8').trim();
    if (val) return val;
  }
  return '';
}

export function createResendClient({ apiKey, fetchImpl = globalThis.fetch, dryRun = false, log = console.log } = {}) {
  const baseUrl = 'https://api.resend.com';
  const mutating = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  const secrets = [apiKey];

  async function request(method, apiPath, body) {
    const upperMethod = method.toUpperCase();
    if (dryRun && mutating.has(upperMethod)) {
      log(`[dry-run] RESEND ${upperMethod} ${apiPath}${body !== undefined ? ` ${redactSecrets(JSON.stringify(body), secrets)}` : ''}`);
      return { dryRun: true, method: upperMethod, path: apiPath, body };
    }

    const res = await fetchImpl(`${baseUrl}${apiPath}`, {
      method: upperMethod,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const detail = data?.message || data?.name || text || `HTTP ${res.status}`;
      const err = new Error(redactSecrets(`Resend API ${upperMethod} ${apiPath} failed (HTTP ${res.status}): ${detail}`, secrets));
      err.status = res.status;
      throw err;
    }

    return data;
  }

  return {
    dryRun,
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
  };
}

export function createClient({ token, fetchImpl = globalThis.fetch, dryRun = false, log = console.log } = {}) {
  const baseUrl = 'https://api.cloudflare.com/client/v4';
  const mutating = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

  async function request(method, apiPath, body) {
    const upperMethod = method.toUpperCase();
    if (dryRun && mutating.has(upperMethod)) {
      log(`[dry-run] ${upperMethod} ${apiPath}${body !== undefined ? ` ${redactSecrets(JSON.stringify(body), [token])}` : ''}`);
      return { dryRun: true, method: upperMethod, path: apiPath, body };
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const res = await fetchImpl(`${baseUrl}${apiPath}`, {
      method: upperMethod,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      const err = new Error(`Cloudflare API ${upperMethod} ${apiPath} returned non-JSON HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }

    if (!res.ok || data.success === false) {
      const errMsgs = Array.isArray(data.errors) && data.errors.length
        ? data.errors.map((e) => `${e.code ?? res.status}: ${e.message}`).join('; ')
        : `HTTP ${res.status}`;
      const err = new Error(redactSecrets(`Cloudflare API ${upperMethod} ${apiPath} failed: ${errMsgs}`, [token]));
      err.status = res.status;
      err.errors = data.errors || [];
      throw err;
    }

    return data.result;
  }

  return {
    dryRun,
    get: (p) => request('GET', p),
    post: (p, b) => request('POST', p, b),
    put: (p, b) => request('PUT', p, b),
    patch: (p, b) => request('PATCH', p, b),
    delete: (p) => request('DELETE', p),
  };
}

export async function getZoneByName(client, domain) {
  const zones = await client.get(`/zones?name=${encodeURIComponent(domain)}`);
  if (!Array.isArray(zones) || zones.length === 0) {
    throw new Error(`Zone "${domain}" not found in Cloudflare account. Run add-zone ${domain} first if it is at another registrar.`);
  }
  return zones[0];
}

export async function listDnsRecords(client, zoneId) {
  const records = await client.get(`/zones/${zoneId}/dns_records?per_page=100`);
  return Array.isArray(records) ? records : [];
}

export async function upsertDnsRecord(client, zoneId, desired, existingRecords = null) {
  const records = existingRecords || await listDnsRecords(client, zoneId);
  const proxied = Boolean(desired.proxied);
  const ttl = desired.ttl ?? 1;
  const sameName = records.filter((r) => r.name === desired.name);

  if (desired.type === 'CNAME') {
    for (const r of sameName) {
      if (r.type === 'A' || r.type === 'AAAA') {
        await client.delete(`/zones/${zoneId}/dns_records/${r.id}`);
      }
    }
  } else if (desired.type === 'A' || desired.type === 'AAAA') {
    for (const r of sameName) {
      if (r.type === 'CNAME') {
        await client.delete(`/zones/${zoneId}/dns_records/${r.id}`);
      }
    }
  }

  const sameType = sameName.filter((r) => r.type === desired.type);
  const priorityPatch = desired.priority !== undefined ? { priority: Number(desired.priority) } : {};
  const exact = sameType.find((r) => r.content === desired.content);
  if (exact) {
    if (Boolean(exact.proxied) === proxied && (desired.priority === undefined || exact.priority === Number(desired.priority))) {
      return { action: 'unchanged', record: exact };
    }
    const updated = await client.put(`/zones/${zoneId}/dns_records/${exact.id}`, {
      type: desired.type,
      name: desired.name,
      content: desired.content,
      proxied,
      ttl,
      ...priorityPatch,
    });
    return { action: 'updated', record: updated };
  }

  if (sameType.length === 1 && desired.type !== 'TXT' && desired.type !== 'MX') {
    const updated = await client.put(`/zones/${zoneId}/dns_records/${sameType[0].id}`, {
      type: desired.type,
      name: desired.name,
      content: desired.content,
      proxied,
      ttl,
      ...priorityPatch,
    });
    return { action: 'updated', record: updated };
  }

  const created = await client.post(`/zones/${zoneId}/dns_records`, {
    type: desired.type,
    name: desired.name,
    content: desired.content,
    proxied,
    ttl,
    ...priorityPatch,
  });
  return { action: 'created', record: created };
}

export async function syncMultiDnsRecords(client, zoneId, name, type, desiredContents, proxied = false, existingRecords = null) {
  const records = existingRecords || await listDnsRecords(client, zoneId);
  const sameName = records.filter((r) => r.name === name);
  const changes = [];

  for (const r of sameName) {
    if (r.type === 'CNAME') {
      await client.delete(`/zones/${zoneId}/dns_records/${r.id}`);
      changes.push({ action: 'deleted', type: r.type, content: r.content });
    }
  }

  const current = sameName.filter((r) => r.type === type);
  const desiredSet = new Set(desiredContents);

  for (const r of current) {
    if (!desiredSet.has(r.content)) {
      await client.delete(`/zones/${zoneId}/dns_records/${r.id}`);
      changes.push({ action: 'deleted', type, content: r.content });
    }
  }

  for (const content of desiredContents) {
    const match = current.find((r) => r.content === content);
    if (!match) {
      await client.post(`/zones/${zoneId}/dns_records`, {
        type,
        name,
        content,
        proxied: Boolean(proxied),
        ttl: 1,
      });
      changes.push({ action: 'created', type, content });
    } else if (Boolean(match.proxied) !== Boolean(proxied)) {
      await client.put(`/zones/${zoneId}/dns_records/${match.id}`, {
        type,
        name,
        content,
        proxied: Boolean(proxied),
        ttl: 1,
      });
      changes.push({ action: 'updated', type, content });
    } else {
      changes.push({ action: 'unchanged', type, content });
    }
  }

  return changes;
}

async function clearConflictingHostRecords(client, zoneId, host, keepType, records) {
  const matches = records.filter((r) => r.name === host && r.type !== keepType && ['A', 'AAAA', 'CNAME'].includes(r.type));
  for (const r of matches) {
    await client.delete(`/zones/${zoneId}/dns_records/${r.id}`);
  }
}

export async function upsertRedirectRule(client, zoneId, { ref, description, expression, targetUrl, statusCode = 301 }) {
  const phasePath = `/zones/${zoneId}/rulesets/phases/http_request_dynamic_redirect/entrypoint`;
  let existingRules = [];
  try {
    const ruleset = await client.get(phasePath);
    if (ruleset && Array.isArray(ruleset.rules)) {
      existingRules = ruleset.rules;
    }
  } catch (err) {
    if (err.status !== 404) throw err;
  }

  const normalizedTarget = targetUrl.replace(/\/+$/, '');
  const newRule = {
    action: 'redirect',
    expression,
    description,
    enabled: true,
    action_parameters: {
      from_value: {
        status_code: statusCode,
        target_url: {
          expression: `concat("${normalizedTarget}", http.request.uri.path)`,
        },
        preserve_query_string: true,
      },
    },
  };

  let replaced = false;
  const nextRules = existingRules.map((rule) => {
    if (rule.description === description || (ref && rule.ref === ref)) {
      replaced = true;
      return newRule;
    }
    return rule;
  });
  if (!replaced) {
    nextRules.push(newRule);
  }

  return client.put(phasePath, { rules: nextRules });
}

export async function setZoneSsl(client, zoneId, sslMode = 'strict') {
  const validModes = new Set(['off', 'flexible', 'full', 'strict']);
  if (!validModes.has(sslMode)) {
    throw new Error(`Invalid SSL mode "${sslMode}". Expected one of: off, flexible, full, strict`);
  }
  await client.patch(`/zones/${zoneId}/settings/ssl`, { value: sslMode });
  await client.patch(`/zones/${zoneId}/settings/always_use_https`, { value: 'on' });
  await client.patch(`/zones/${zoneId}/settings/automatic_https_rewrites`, { value: 'on' });
  return { ssl: sslMode, always_use_https: 'on', automatic_https_rewrites: 'on' };
}

export async function cmdVerify(client) {
  const verify = await client.get('/user/tokens/verify');
  const zones = await client.get('/zones?per_page=50');
  return {
    tokenStatus: verify?.status || 'unknown',
    zones: (zones || []).map((z) => ({
      name: z.name,
      status: z.status,
      id: z.id,
      nameServers: z.name_servers || [],
    })),
  };
}

export async function cmdStatus(client, domain) {
  if (!domain) throw new Error('Usage: status <domain>');
  const zone = await getZoneByName(client, domain);
  const records = await listDnsRecords(client, zone.id);
  const [ssl, alwaysHttps] = await Promise.all([
    client.get(`/zones/${zone.id}/settings/ssl`),
    client.get(`/zones/${zone.id}/settings/always_use_https`),
  ]);

  let redirectRules = [];
  try {
    const rs = await client.get(`/zones/${zone.id}/rulesets/phases/http_request_dynamic_redirect/entrypoint`);
    redirectRules = rs?.rules || [];
  } catch (err) {
    if (err.status !== 404) throw err;
  }

  let emailStatus = null;
  let emailRules = [];
  try {
    emailStatus = await client.get(`/zones/${zone.id}/email/routing`);
    emailRules = (await client.get(`/zones/${zone.id}/email/routing/rules?per_page=50`)) || [];
  } catch (err) {
    emailStatus = { error: err.message };
  }

  return {
    zone: { id: zone.id, name: zone.name, status: zone.status, nameServers: zone.name_servers || [] },
    ssl: { mode: ssl?.value, alwaysUseHttps: alwaysHttps?.value },
    dnsRecords: records.map((r) => ({ id: r.id, type: r.type, name: r.name, content: r.content, proxied: Boolean(r.proxied) })),
    redirectRules: redirectRules.map((r) => ({ description: r.description, expression: r.expression, enabled: r.enabled })),
    emailRouting: {
      enabled: emailStatus?.enabled ?? null,
      status: emailStatus?.status ?? null,
      rules: emailRules.map((r) => ({ name: r.name, enabled: r.enabled, matchers: r.matchers, actions: r.actions })),
    },
  };
}

export async function cmdSetupGithubPages(client, domain, flags) {
  if (!domain) throw new Error('Usage: setup-github-pages <domain> --github-user <user>');
  const githubUser = flags['github-user'];
  if (!githubUser) throw new Error('--github-user is required');
  const proxied = Boolean(flags.proxied);
  const sslMode = flags.ssl || 'strict';

  const zone = await getZoneByName(client, domain);
  const records = await listDnsRecords(client, zone.id);

  const aChanges = await syncMultiDnsRecords(client, zone.id, domain, 'A', GITHUB_PAGES_A, proxied, records);
  const aaaaChanges = await syncMultiDnsRecords(client, zone.id, domain, 'AAAA', GITHUB_PAGES_AAAA, proxied, records);

  const wwwHost = `www.${domain}`;
  await clearConflictingHostRecords(client, zone.id, wwwHost, 'AAAA', records);
  const wwwResult = await upsertDnsRecord(client, zone.id, {
    type: 'AAAA',
    name: wwwHost,
    content: '100::',
    proxied: true,
  }, records);

  await upsertRedirectRule(client, zone.id, {
    ref: `www-to-apex-${domain}`,
    description: `Redirect www.${domain} to https://${domain}`,
    expression: `(http.host eq "${wwwHost}")`,
    targetUrl: `https://${domain}`,
    statusCode: 301,
  });

  const ssl = await setZoneSsl(client, zone.id, sslMode);

  return {
    domain,
    zoneId: zone.id,
    apexA: aChanges,
    apexAAAA: aaaaChanges,
    www: wwwResult.action,
    ssl,
    nextCommand: `gh api -X PUT repos/${githubUser}/${githubUser}.github.io/pages -f cname=${domain} -F https_enforced=true`,
  };
}

export async function cmdSetupRedirect(client, fromDomain, flags) {
  if (!fromDomain) throw new Error('Usage: setup-redirect <from-domain> --to <https://target>');
  const targetUrl = flags.to;
  if (!targetUrl || !targetUrl.startsWith('https://')) {
    throw new Error('--to must be an https:// origin (e.g. https://amsborse.com)');
  }

  const zone = await getZoneByName(client, fromDomain);
  const records = await listDnsRecords(client, zone.id);
  const wwwHost = `www.${fromDomain}`;

  for (const host of [fromDomain, wwwHost]) {
    await clearConflictingHostRecords(client, zone.id, host, 'AAAA', records);
    await upsertDnsRecord(client, zone.id, {
      type: 'AAAA',
      name: host,
      content: '100::',
      proxied: true,
    }, records);
  }

  const ssl = await setZoneSsl(client, zone.id, flags.ssl || 'strict');

  await upsertRedirectRule(client, zone.id, {
    ref: `redirect-all-${fromDomain}`,
    description: `Redirect ${fromDomain} and www to ${targetUrl}`,
    expression: `(http.host eq "${fromDomain}" or http.host eq "${wwwHost}")`,
    targetUrl,
    statusCode: 301,
  });

  return {
    fromDomain,
    targetUrl,
    zoneId: zone.id,
    ssl,
  };
}

export async function cmdSetupEmail(client, domain, flags) {
  if (!domain) throw new Error('Usage: setup-email <domain> --to <dest-email>');
  const destEmail = flags.to;
  if (!destEmail || !destEmail.includes('@')) {
    throw new Error('--to <destination-email> is required');
  }
  const localParts = String(flags.addresses || 'hi')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const zone = await getZoneByName(client, domain);
  const accountId = zone.account?.id;
  if (!accountId) {
    throw new Error(`Could not determine Cloudflare account ID for zone ${domain}`);
  }

  try {
    await client.post(`/zones/${zone.id}/email/routing/enable`, {});
  } catch (err) {
    const msg = String(err.message || '').toLowerCase();
    if (!msg.includes('already') && err.status !== 409) throw err;
  }

  const existingAddrs = (await client.get(`/accounts/${accountId}/email/routing/addresses?per_page=50`)) || [];
  let destRecord = existingAddrs.find((a) => String(a.email).toLowerCase() === destEmail.toLowerCase());
  let destinationCreated = false;
  if (!destRecord) {
    destRecord = await client.post(`/accounts/${accountId}/email/routing/addresses`, { email: destEmail });
    destinationCreated = true;
  }
  const verified = Boolean(destRecord && destRecord.verified);

  const existingRules = (await client.get(`/zones/${zone.id}/email/routing/rules?per_page=50`)) || [];
  const ruleResults = [];
  for (const local of localParts) {
    const fullAddr = `${local}@${domain}`;
    const existingRule = existingRules.find((r) =>
      Array.isArray(r.matchers) && r.matchers.some((m) => m.field === 'to' && String(m.value).toLowerCase() === fullAddr.toLowerCase())
    );
    const payload = {
      name: `Forward ${fullAddr}`,
      enabled: true,
      matchers: [{ type: 'literal', field: 'to', value: fullAddr }],
      actions: [{ type: 'forward', value: [destEmail] }],
    };
    if (existingRule) {
      await client.put(`/zones/${zone.id}/email/routing/rules/${existingRule.id}`, payload);
      ruleResults.push({ address: fullAddr, action: 'updated' });
    } else {
      await client.post(`/zones/${zone.id}/email/routing/rules`, payload);
      ruleResults.push({ address: fullAddr, action: 'created' });
    }
  }

  let catchAllAction = 'skipped';
  if (flags['catch-all']) {
    await client.put(`/zones/${zone.id}/email/routing/rules/catch_all`, {
      name: `Catch-all for ${domain}`,
      enabled: true,
      matchers: [{ type: 'all' }],
      actions: [{ type: 'forward', value: [destEmail] }],
    });
    catchAllAction = 'enabled';
  }

  return {
    domain,
    destination: destEmail,
    destinationCreated,
    destinationVerified: verified,
    actionNeeded: verified ? null : `Click the Cloudflare verification link sent to ${destEmail}`,
    rules: ruleResults,
    catchAll: catchAllAction,
  };
}

export async function cmdAddZone(client, domain) {
  if (!domain) throw new Error('Usage: add-zone <domain>');
  const existing = await client.get(`/zones?name=${encodeURIComponent(domain)}`);
  if (Array.isArray(existing) && existing.length > 0) {
    const z = existing[0];
    return {
      domain: z.name,
      action: 'existing',
      zoneId: z.id,
      status: z.status,
      nameServers: z.name_servers || [],
    };
  }

  const accounts = await client.get('/accounts?per_page=5');
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new Error('No Cloudflare account found for this token');
  }
  const created = await client.post('/zones', {
    name: domain,
    account: { id: accounts[0].id },
    type: 'full',
  });

  return {
    domain,
    action: 'created',
    zoneId: created?.id || null,
    status: created?.status || 'pending',
    nameServers: created?.name_servers || [],
  };
}

export async function findParentZone(client, fqdn) {
  const zones = (await client.get('/zones?per_page=50')) || [];
  const matching = zones
    .filter((z) => fqdn === z.name || fqdn.endsWith(`.${z.name}`))
    .sort((a, b) => b.name.length - a.name.length);
  if (matching.length === 0) {
    throw new Error(`No parent Cloudflare zone found for "${fqdn}"`);
  }
  return matching[0];
}

export async function cmdSetupSubdomain(client, fqdn, flags) {
  if (!fqdn) throw new Error('Usage: setup-subdomain <fqdn> --type <A|AAAA|CNAME|TXT> --content <value> [--proxied]');
  const type = String(flags.type || '').toUpperCase();
  const content = flags.content;
  if (!type || !content) throw new Error('--type and --content are required');

  const zone = await findParentZone(client, fqdn);
  const res = await upsertDnsRecord(client, zone.id, {
    type,
    name: fqdn,
    content,
    proxied: Boolean(flags.proxied),
  });
  return { fqdn, zone: zone.name, type, content, proxied: Boolean(flags.proxied), action: res.action };
}

export async function cmdConnectSpaceship(cfClient, spClient, domain) {
  if (!domain) throw new Error('Usage: connect-spaceship <domain>');
  const zone = await cmdAddZone(cfClient, domain);
  const hosts = zone.nameServers || [];
  if (hosts.length < 2) {
    throw new Error(`Cloudflare returned fewer than 2 nameservers for ${domain}`);
  }
  await spClient.put(`/domains/${encodeURIComponent(domain)}/nameservers`, {
    provider: 'custom',
    hosts,
  });
  return {
    domain,
    zoneId: zone.zoneId,
    zoneStatus: zone.status,
    nameServers: hosts,
    spaceshipUpdated: true,
  };
}

export async function cmdActivateZone(cfClient, domain) {
  if (!domain) throw new Error('Usage: activate-zone <domain>');
  const zone = await getZoneByName(cfClient, domain);
  await cfClient.put(`/zones/${zone.id}/activation_check`, {});
  const refreshed = await getZoneByName(cfClient, domain);
  return {
    domain: refreshed.name,
    zoneId: refreshed.id,
    status: refreshed.status,
    nameServers: refreshed.name_servers || [],
  };
}

export async function cmdAttachWorkerDomain(cfClient, hostname, flags) {
  if (!hostname) throw new Error('Usage: attach-worker-domain <hostname> --service <worker-name> [--environment production]');
  const service = flags.service;
  if (!service) throw new Error('--service <worker-name> is required');
  const environment = flags.environment || 'production';

  const zone = await findParentZone(cfClient, hostname);
  const accountId = zone.account?.id;
  if (!accountId) {
    throw new Error(`Could not determine Cloudflare account ID for zone ${zone.name}`);
  }

  const res = await cfClient.put(`/accounts/${accountId}/workers/domains`, {
    environment,
    hostname,
    service,
    zone_id: zone.id,
  });

  return {
    hostname: res?.hostname || hostname,
    service: res?.service || service,
    environment: res?.environment || environment,
    zoneId: zone.id,
    domainId: res?.id || null,
  };
}

function toZoneFqdn(recordName, zoneName) {
  const clean = String(recordName || '').replace(/\.+$/, '');
  if (!clean || clean === '@') return zoneName;
  if (clean === zoneName || clean.endsWith(`.${zoneName}`)) return clean;
  return `${clean}.${zoneName}`;
}

export async function cmdSetupResend(cfClient, resendClient, domain, flags = {}) {
  if (!domain) throw new Error('Usage: setup-resend <domain> [--no-dmarc]');
  const zone = await findParentZone(cfClient, domain);

  const list = await resendClient.get('/domains');
  const existing = (list?.data || []).find((d) => String(d.name).toLowerCase() === domain.toLowerCase());
  let resendDomain = existing;
  if (!resendDomain) {
    resendDomain = await resendClient.post('/domains', { name: domain });
  }
  const detail = resendDomain?.id && !resendDomain.dryRun
    ? await resendClient.get(`/domains/${resendDomain.id}`)
    : resendDomain;

  const existingRecords = await listDnsRecords(cfClient, zone.id);
  const dnsActions = [];
  for (const rec of detail?.records || []) {
    const fqdn = toZoneFqdn(rec.name, zone.name);
    const desired = {
      type: String(rec.type).toUpperCase(),
      name: fqdn,
      content: rec.value,
      proxied: false,
      ...(rec.priority !== undefined ? { priority: rec.priority } : {}),
    };
    const res = await upsertDnsRecord(cfClient, zone.id, desired, existingRecords);
    dnsActions.push({ record: rec.record || desired.type, type: desired.type, fqdn, action: res.action });
  }

  if (!flags['no-dmarc']) {
    const dmarcFqdn = `_dmarc.${domain}`;
    const dmarcRes = await upsertDnsRecord(cfClient, zone.id, {
      type: 'TXT',
      name: dmarcFqdn,
      content: 'v=DMARC1; p=none;',
      proxied: false,
    }, existingRecords);
    dnsActions.push({ record: 'DMARC', type: 'TXT', fqdn: dmarcFqdn, action: dmarcRes.action });
  }

  let verifyTriggered = false;
  if (detail?.id) {
    await resendClient.post(`/domains/${detail.id}/verify`, {});
    verifyTriggered = true;
  }

  return {
    domain,
    zone: zone.name,
    resendDomainId: detail?.id || null,
    status: detail?.status || (cfClient.dryRun ? 'dry-run' : 'pending'),
    dnsActions,
    verifyTriggered,
  };
}

export async function cmdSendResendTest(resendClient, flags = {}) {
  const from = flags.from;
  const to = flags.to;
  if (!from || !to) throw new Error('Usage: send-resend-test --from <addr> --to <addr> [--subject <text>]');
  const subject = flags.subject || `[Test] Email verification from ${from}`;
  const res = await resendClient.post('/emails', {
    from,
    to: [to],
    subject,
    html: `<p>Test email sent from <strong>${from}</strong>.</p>`,
    text: `Test email sent from ${from}.\n`,
  });
  return {
    from,
    to,
    id: res?.id || null,
  };
}

function printHelp() {
  console.log(`Usage: cf-domain.mjs <command> [args] [options]

Commands:
  token-url                                Print prefilled Cloudflare API token URL
  verify                                   Verify API token & list zones
  status <domain>                          Show DNS, SSL, redirect rules, and Email Routing
  activate-zone <domain>                   Trigger Cloudflare activation check & print status
  setup-github-pages <domain> --github-user <u> [--proxied] [--ssl strict|full]
  setup-redirect <from-domain> --to <https://target>
  setup-email <domain> --to <email> [--addresses hi,contact] [--catch-all]
  add-zone <domain>                        Add external domain (e.g. Spaceship) & print nameservers
  connect-spaceship <domain>               Add zone in Cloudflare and update Spaceship nameservers via API
  setup-subdomain <fqdn> --type <TYPE> --content <VAL> [--proxied]
  attach-worker-domain <hostname> --service <worker> [--environment production]
  setup-resend <domain> [--no-dmarc]       Create/fetch Resend domain, add DNS-only records on CF, trigger verify
  send-resend-test --from <a> --to <b>     Send one bounded test email via Resend API

Global options:
  --dry-run                                Print planned API writes without executing them
  --token-file <path>                      Read Cloudflare token from custom file (default: ~/.config/cloudflare/api-token)
  --spaceship-creds <path>                 Read Spaceship JSON {apiKey, apiSecret} (default: ~/.config/spaceship/credentials.json)
  --resend-key-file <path>                 Read Resend API key from custom file (default: ~/.config/resend/api-key)
  --json                                   Emit compact JSON output`);
}

export async function main(argv = process.argv.slice(2)) {
  const { command, args, flags } = parseArgs(argv);
  if (!command || flags.help) {
    printHelp();
    return 0;
  }
  if (command === 'token-url') {
    console.log(buildTokenUrl(flags.name || 'Agent-Domain-Setup'));
    return 0;
  }

  const token = loadToken(flags);
  if (!token) {
    console.error(`Missing Cloudflare API token.`);
    console.error(`Save it to ${DEFAULT_TOKEN_PATH} (or set CLOUDFLARE_API_TOKEN).`);
    console.error(`Create one here: ${buildTokenUrl()}`);
    return 1;
  }

  const dryRun = Boolean(flags['dry-run']);
  const client = createClient({ token, dryRun });
  let result;
  switch (command) {
    case 'verify':
      result = await cmdVerify(client);
      break;
    case 'status':
      result = await cmdStatus(client, args[0]);
      break;
    case 'setup-github-pages':
      result = await cmdSetupGithubPages(client, args[0], flags);
      break;
    case 'setup-redirect':
      result = await cmdSetupRedirect(client, args[0], flags);
      break;
    case 'setup-email':
      result = await cmdSetupEmail(client, args[0], flags);
      break;
    case 'add-zone':
      result = await cmdAddZone(client, args[0]);
      break;
    case 'activate-zone':
      result = await cmdActivateZone(client, args[0]);
      break;
    case 'connect-spaceship': {
      const creds = loadSpaceshipCreds(flags);
      if (!creds) {
        console.error(`Missing Spaceship API credentials (needs domains:write scope).`);
        console.error(`Save JSON {"apiKey":"...","apiSecret":"..."} to ${DEFAULT_SPACESHIP_CREDS_PATH}`);
        console.error(`Create one here: https://www.spaceship.com/application/api-manager/`);
        return 1;
      }
      const spClient = createSpaceshipClient({ ...creds, dryRun });
      result = await cmdConnectSpaceship(client, spClient, args[0]);
      break;
    }
    case 'setup-subdomain':
      result = await cmdSetupSubdomain(client, args[0], flags);
      break;
    case 'attach-worker-domain':
      result = await cmdAttachWorkerDomain(client, args[0], flags);
      break;
    case 'setup-resend': {
      const apiKey = loadResendKey(flags);
      if (!apiKey) {
        console.error(`Missing Resend API key.`);
        console.error(`Save it to ${DEFAULT_RESEND_KEY_PATH} (or set RESEND_API_KEY).`);
        console.error(`Create one here: https://resend.com/api-keys`);
        return 1;
      }
      const resendClient = createResendClient({ apiKey, dryRun });
      result = await cmdSetupResend(client, resendClient, args[0], flags);
      break;
    }
    case 'send-resend-test': {
      const apiKey = loadResendKey(flags);
      if (!apiKey) {
        console.error(`Missing Resend API key.`);
        console.error(`Save it to ${DEFAULT_RESEND_KEY_PATH} (or set RESEND_API_KEY).`);
        console.error(`Create one here: https://resend.com/api-keys`);
        return 1;
      }
      const resendClient = createResendClient({ apiKey, dryRun });
      result = await cmdSendResendTest(resendClient, flags);
      break;
    }
    default:
      throw new Error(`Unknown command "${command}". Run with --help for usage.`);
  }

  console.log(JSON.stringify(result, null, flags.json ? 0 : 2));
  return 0;
}

export function isEntrypoint(metaUrl, argv1) {
  if (!argv1) return false;
  try {
    return fs.realpathSync(fileURLToPath(metaUrl)) === fs.realpathSync(argv1);
  } catch {
    return metaUrl === pathToFileURL(path.resolve(argv1)).href;
  }
}

if (isEntrypoint(import.meta.url, process.argv[1])) {
  main().then((code) => {
    process.exitCode = code;
  }).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
