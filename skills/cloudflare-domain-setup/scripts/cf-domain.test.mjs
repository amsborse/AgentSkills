import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  GITHUB_PAGES_A,
  GITHUB_PAGES_AAAA,
  buildTokenUrl,
  cmdActivateZone,
  cmdAddZone,
  cmdAttachWorkerDomain,
  cmdConnectSpaceship,
  cmdSendResendTest,
  cmdSetupEmail,
  cmdSetupGithubPages,
  cmdSetupRedirect,
  cmdSetupResend,
  createClient,
  createResendClient,
  createSpaceshipClient,
  isEntrypoint,
  parseArgs,
} from './cf-domain.mjs';

function makeMockFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const method = (init.method || 'GET').toUpperCase();
    const path = url.replace('https://api.cloudflare.com/client/v4', '');
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, body });

    for (const r of routes) {
      const matchMethod = !r.method || r.method === method;
      const matchPath = typeof r.path === 'string' ? r.path === path : r.path.test(path);
      if (matchMethod && matchPath) {
        const resObj = typeof r.handle === 'function' ? r.handle({ method, path, body }) : r.response;
        const status = resObj?.status ?? 200;
        const payload = resObj?.body ?? { success: true, result: resObj?.result ?? null, errors: resObj?.errors ?? [] };
        return {
          ok: status >= 200 && status < 300,
          status,
          text: async () => JSON.stringify(payload),
        };
      }
    }
    throw new Error(`Unexpected fetch: ${method} ${path}`);
  };
  return { fetchImpl, calls };
}

test('parseArgs parses commands, positionals, boolean flags, and value flags', () => {
  const parsed = parseArgs([
    'setup-github-pages',
    'amsborse.com',
    '--github-user',
    'amsborse',
    '--dry-run',
    '--ssl=full',
  ]);
  assert.equal(parsed.command, 'setup-github-pages');
  assert.deepEqual(parsed.args, ['amsborse.com']);
  assert.equal(parsed.flags['github-user'], 'amsborse');
  assert.equal(parsed.flags['dry-run'], true);
  assert.equal(parsed.flags.ssl, 'full');

  assert.throws(() => parseArgs(['setup-redirect', 'a.com', '--to']), /requires a value/);
});

test('buildTokenUrl includes expected Cloudflare permission keys', () => {
  const raw = buildTokenUrl('Test-Token');
  const u = new URL(raw);
  assert.equal(u.origin, 'https://dash.cloudflare.com');
  assert.equal(u.pathname, '/profile/api-tokens');
  assert.equal(u.searchParams.get('name'), 'Test-Token');
  const perms = JSON.parse(u.searchParams.get('permissionGroupKeys'));
  const keys = perms.map((p) => p.key);
  assert.deepEqual(keys, [
    'zone',
    'dns',
    'zone_settings',
    'dynamic_redirect',
    'email_routing_rule',
    'email_routing_address',
    'account_settings',
  ]);
});

test('setup-github-pages syncs 4 A + 4 AAAA DNS-only, www proxy, redirect rule preserving existing, and SSL', async () => {
  let putRulesBody = null;
  const { fetchImpl, calls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=amsborse.com',
      response: { result: [{ id: 'z1', name: 'amsborse.com', account: { id: 'acc1' } }] },
    },
    {
      method: 'GET',
      path: '/zones/z1/dns_records?per_page=100',
      response: {
        result: [
          { id: 'old-cname', type: 'CNAME', name: 'amsborse.com', content: 'amsborse.github.io', proxied: true },
          { id: 'old-a', type: 'A', name: 'amsborse.com', content: '1.2.3.4', proxied: false },
          { id: 'keep-a', type: 'A', name: 'amsborse.com', content: '185.199.108.153', proxied: true },
        ],
      },
    },
    { method: 'DELETE', path: /^\/zones\/z1\/dns_records\//, response: { result: {} } },
    { method: 'POST', path: '/zones/z1/dns_records', response: { result: { id: 'new' } } },
    { method: 'PUT', path: /^\/zones\/z1\/dns_records\//, response: { result: { id: 'keep-a' } } },
    {
      method: 'GET',
      path: '/zones/z1/rulesets/phases/http_request_dynamic_redirect/entrypoint',
      response: {
        result: {
          id: 'rs1',
          rules: [{ description: 'Keep existing rule', expression: '(http.host eq "old.amsborse.com")' }],
        },
      },
    },
    {
      method: 'PUT',
      path: '/zones/z1/rulesets/phases/http_request_dynamic_redirect/entrypoint',
      handle: ({ body }) => {
        putRulesBody = body;
        return { result: { id: 'rs1', rules: body.rules } };
      },
    },
    { method: 'PATCH', path: /^\/zones\/z1\/settings\//, response: { result: {} } },
  ]);

  const client = createClient({ token: 'secret-tok', fetchImpl });
  const res = await cmdSetupGithubPages(client, 'amsborse.com', { 'github-user': 'amsborse' });

  assert.equal(res.domain, 'amsborse.com');
  assert.equal(res.ssl.ssl, 'strict');

  const postRecords = calls.filter((c) => c.method === 'POST' && c.path === '/zones/z1/dns_records').map((c) => c.body);
  // 3 missing A + 4 missing AAAA + 1 www AAAA
  assert.equal(postRecords.length, 8);
  for (const a of postRecords.filter((r) => r.type === 'A')) {
    assert.equal(a.proxied, false);
    assert.ok(GITHUB_PAGES_A.includes(a.content));
  }
  for (const aaaa of postRecords.filter((r) => r.type === 'AAAA' && r.name === 'amsborse.com')) {
    assert.equal(aaaa.proxied, false);
    assert.ok(GITHUB_PAGES_AAAA.includes(aaaa.content));
  }
  const wwwRec = postRecords.find((r) => r.name === 'www.amsborse.com');
  assert.equal(wwwRec.type, 'AAAA');
  assert.equal(wwwRec.content, '100::');
  assert.equal(wwwRec.proxied, true);

  assert.equal(putRulesBody.rules.length, 2);
  assert.equal(putRulesBody.rules[0].description, 'Keep existing rule');
  assert.equal(putRulesBody.rules[1].action_parameters.from_value.status_code, 301);
});

test('--dry-run issues zero mutating HTTP requests', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=amsborse.com',
      response: { result: [{ id: 'z1', name: 'amsborse.com', account: { id: 'acc1' } }] },
    },
    { method: 'GET', path: '/zones/z1/dns_records?per_page=100', response: { result: [] } },
    {
      method: 'GET',
      path: '/zones/z1/rulesets/phases/http_request_dynamic_redirect/entrypoint',
      response: { status: 404, body: { success: false, errors: [{ code: 10003, message: 'not found' }] } },
    },
  ]);

  const logs = [];
  const client = createClient({ token: 'secret-tok', fetchImpl, dryRun: true, log: (m) => logs.push(m) });
  await cmdSetupRedirect(client, 'amsborse.com', { to: 'https://akshayborse.com' });

  const mutatingCalls = calls.filter((c) => c.method !== 'GET');
  assert.equal(mutatingCalls.length, 0);
  assert.ok(logs.some((l) => l.startsWith('[dry-run] PUT /zones/z1/rulesets/')));
});

test('setup-redirect sets placeholder AAAA 100:: and 301 dynamic redirect preserving path & query', async () => {
  let putRulesBody = null;
  const { fetchImpl, calls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=akshayborse.com',
      response: { result: [{ id: 'z2', name: 'akshayborse.com', account: { id: 'acc1' } }] },
    },
    { method: 'GET', path: '/zones/z2/dns_records?per_page=100', response: { result: [] } },
    { method: 'POST', path: '/zones/z2/dns_records', response: { result: { id: 'rec' } } },
    {
      method: 'GET',
      path: '/zones/z2/rulesets/phases/http_request_dynamic_redirect/entrypoint',
      response: { status: 404, body: { success: false, errors: [{ code: 10003, message: 'not found' }] } },
    },
    {
      method: 'PUT',
      path: '/zones/z2/rulesets/phases/http_request_dynamic_redirect/entrypoint',
      handle: ({ body }) => {
        putRulesBody = body;
        return { result: { id: 'rs2', rules: body.rules } };
      },
    },
    { method: 'PATCH', path: /^\/zones\/z2\/settings\//, response: { result: {} } },
  ]);

  const client = createClient({ token: 'secret-tok', fetchImpl });
  await cmdSetupRedirect(client, 'akshayborse.com', { to: 'https://amsborse.com/' });

  const posts = calls.filter((c) => c.method === 'POST').map((c) => c.body);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts.map((p) => [p.name, p.type, p.content, p.proxied]), [
    ['akshayborse.com', 'AAAA', '100::', true],
    ['www.akshayborse.com', 'AAAA', '100::', true],
  ]);

  const rule = putRulesBody.rules[0];
  assert.equal(rule.expression, '(http.host eq "akshayborse.com" or http.host eq "www.akshayborse.com")');
  assert.equal(rule.action_parameters.from_value.status_code, 301);
  assert.equal(rule.action_parameters.from_value.preserve_query_string, true);
  assert.equal(
    rule.action_parameters.from_value.target_url.expression,
    'concat("https://amsborse.com", http.request.uri.path)'
  );
});

test('setup-email enables routing, adds destination, flags unverified, and creates rules idempotently', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=example.com',
      response: { result: [{ id: 'z1', name: 'example.com', account: { id: 'acc1' } }] },
    },
    { method: 'POST', path: '/zones/z1/email/routing/enable', response: { result: { enabled: true } } },
    {
      method: 'GET',
      path: '/accounts/acc1/email/routing/addresses?per_page=50',
      response: { result: [] },
    },
    {
      method: 'POST',
      path: '/accounts/acc1/email/routing/addresses',
      response: { result: { id: 'd1', email: 'owner@example.org', verified: null } },
    },
    {
      method: 'GET',
      path: '/zones/z1/email/routing/rules?per_page=50',
      response: {
        result: [
          {
            id: 'r-existing',
            matchers: [{ type: 'literal', field: 'to', value: 'hi@example.com' }],
          },
        ],
      },
    },
    { method: 'PUT', path: '/zones/z1/email/routing/rules/r-existing', response: { result: { id: 'r-existing' } } },
    { method: 'POST', path: '/zones/z1/email/routing/rules', response: { result: { id: 'r-new' } } },
  ]);

  const client = createClient({ token: 'secret-tok', fetchImpl });
  const res = await cmdSetupEmail(client, 'example.com', {
    to: 'owner@example.org',
    addresses: 'hi,contact',
  });

  assert.equal(res.destinationCreated, true);
  assert.equal(res.destinationVerified, false);
  assert.match(res.actionNeeded, /owner@example\.org/);
  assert.deepEqual(res.rules, [
    { address: 'hi@example.com', action: 'updated' },
    { address: 'contact@example.com', action: 'created' },
  ]);
  assert.ok(calls.some((c) => c.method === 'PUT' && c.path === '/zones/z1/email/routing/rules/r-existing'));
});

test('add-zone returns existing nameservers or creates a new zone', async () => {
  const { fetchImpl: existingFetch } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=sutra.run',
      response: { result: [{ id: 'zs1', name: 'sutra.run', status: 'pending', name_servers: ['ns1.cf.com', 'ns2.cf.com'] }] },
    },
  ]);
  const existing = await cmdAddZone(createClient({ token: 'tok', fetchImpl: existingFetch }), 'sutra.run');
  assert.equal(existing.action, 'existing');
  assert.deepEqual(existing.nameServers, ['ns1.cf.com', 'ns2.cf.com']);

  const { fetchImpl: createFetch } = makeMockFetch([
    { method: 'GET', path: '/zones?name=sutra.run', response: { result: [] } },
    { method: 'GET', path: '/accounts?per_page=5', response: { result: [{ id: 'acc1', name: 'Personal' }] } },
    {
      method: 'POST',
      path: '/zones',
      response: { result: { id: 'zs2', name: 'sutra.run', status: 'pending', name_servers: ['amy.ns.cloudflare.com', 'bob.ns.cloudflare.com'] } },
    },
  ]);
  const created = await cmdAddZone(createClient({ token: 'tok', fetchImpl: createFetch }), 'sutra.run');
  assert.equal(created.action, 'created');
  assert.deepEqual(created.nameServers, ['amy.ns.cloudflare.com', 'bob.ns.cloudflare.com']);
});

test('API error messages redact the token string', async () => {
  const secret = 'cf_super_secret_token_12345';
  const { fetchImpl } = makeMockFetch([
    {
      method: 'GET',
      path: '/user/tokens/verify',
      response: {
        status: 403,
        body: { success: false, errors: [{ code: 10000, message: `Invalid token ${secret}` }] },
      },
    },
  ]);
  const client = createClient({ token: secret, fetchImpl });
  await assert.rejects(
    () => client.get('/user/tokens/verify'),
    (err) => !err.message.includes(secret) && err.message.includes('[REDACTED]')
  );
});

test('isEntrypoint resolves junctions/symlinks and rejects non-matching paths', () => {
  const realScript = path.resolve('D:/1 - Projects/Projects/AgentSkills/skills/cloudflare-domain-setup/scripts/cf-domain.mjs');
  const metaUrl = pathToFileURL(realScript).href;
  const junctionScript = path.join(os.homedir(), '.agents', 'skills', 'cloudflare-domain-setup', 'scripts', 'cf-domain.mjs');

  assert.equal(isEntrypoint(metaUrl, realScript), true);
  assert.equal(isEntrypoint(metaUrl, junctionScript), true);
  assert.equal(isEntrypoint(metaUrl, path.resolve('other-script.mjs')), false);
  assert.equal(isEntrypoint(metaUrl, undefined), false);
});

test('connect-spaceship adds zone in Cloudflare and sets custom nameservers on Spaceship', async () => {
  const { fetchImpl: cfFetch } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=example.org',
      response: {
        result: [{ id: 'z9', name: 'example.org', status: 'pending', name_servers: ['ns1.cf.example.com', 'ns2.cf.example.com'] }],
      },
    },
  ]);

  const spCalls = [];
  const spFetch = async (url, init = {}) => {
    spCalls.push({ url, method: init.method, headers: init.headers, body: JSON.parse(init.body) });
    return { ok: true, status: 200, text: async () => '' };
  };

  const cfClient = createClient({ token: 'cf-tok', fetchImpl: cfFetch });
  const spClient = createSpaceshipClient({ apiKey: 'sp-key-123', apiSecret: 'sp-sec-456', fetchImpl: spFetch });
  const res = await cmdConnectSpaceship(cfClient, spClient, 'example.org');

  assert.equal(res.spaceshipUpdated, true);
  assert.deepEqual(res.nameServers, ['ns1.cf.example.com', 'ns2.cf.example.com']);
  assert.equal(spCalls.length, 1);
  assert.equal(spCalls[0].url, 'https://spaceship.dev/api/v1/domains/example.org/nameservers');
  assert.equal(spCalls[0].method, 'PUT');
  assert.equal(spCalls[0].headers['X-API-Key'], 'sp-key-123');
  assert.equal(spCalls[0].headers['X-API-Secret'], 'sp-sec-456');
  assert.deepEqual(spCalls[0].body, {
    provider: 'custom',
    hosts: ['ns1.cf.example.com', 'ns2.cf.example.com'],
  });
});

test('connect-spaceship --dry-run makes zero mutating Spaceship calls and errors redact secrets', async () => {
  const { fetchImpl: cfFetch } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=example.org',
      response: {
        result: [{ id: 'z9', name: 'example.org', status: 'pending', name_servers: ['ns1.cf.example.com', 'ns2.cf.example.com'] }],
      },
    },
  ]);

  let called = 0;
  const spDryFetch = async () => {
    called++;
    return { ok: true, status: 200, text: async () => '' };
  };

  const logs = [];
  const cfClient = createClient({ token: 'cf-tok', fetchImpl: cfFetch, dryRun: true, log: (m) => logs.push(m) });
  const spDryClient = createSpaceshipClient({ apiKey: 'k-secret', apiSecret: 's-secret', fetchImpl: spDryFetch, dryRun: true, log: (m) => logs.push(m) });
  await cmdConnectSpaceship(cfClient, spDryClient, 'example.org');
  assert.equal(called, 0);
  assert.ok(logs.some((l) => l.startsWith('[dry-run] SPACESHIP PUT /domains/example.org/nameservers')));

  const spErrClient = createSpaceshipClient({
    apiKey: 'sp_key_xyz',
    apiSecret: 'sp_sec_abc',
    fetchImpl: async () => ({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ detail: 'Denied for sp_key_xyz and sp_sec_abc' }),
    }),
  });
  await assert.rejects(
    () => spErrClient.put('/domains/example.org/nameservers', { provider: 'custom', hosts: ['a', 'b'] }),
    (err) => !err.message.includes('sp_key_xyz') && !err.message.includes('sp_sec_abc') && err.message.includes('[REDACTED]')
  );
});

test('activate-zone and attach-worker-domain call Cloudflare endpoints cleanly', async () => {
  const { fetchImpl, calls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?name=example.com',
      response: {
        result: [{ id: 'z1', name: 'example.com', status: 'pending', account: { id: 'acc1' }, name_servers: ['ns1.cf', 'ns2.cf'] }],
      },
    },
    { method: 'PUT', path: '/zones/z1/activation_check', response: { result: { id: 'z1' } } },
    {
      method: 'GET',
      path: '/zones?per_page=50',
      response: {
        result: [{ id: 'z1', name: 'example.com', status: 'active', account: { id: 'acc1' } }],
      },
    },
    {
      method: 'PUT',
      path: '/accounts/acc1/workers/domains',
      response: { result: { id: 'wd1', hostname: 'app.example.com', service: 'my-worker', environment: 'production' } },
    },
  ]);

  const cfClient = createClient({ token: 'cf-tok', fetchImpl });
  const act = await cmdActivateZone(cfClient, 'example.com');
  assert.equal(act.zoneId, 'z1');
  assert.ok(calls.some((c) => c.method === 'PUT' && c.path === '/zones/z1/activation_check'));

  const attached = await cmdAttachWorkerDomain(cfClient, 'app.example.com', { service: 'my-worker' });
  assert.equal(attached.hostname, 'app.example.com');
  assert.equal(attached.service, 'my-worker');
  const putDomain = calls.find((c) => c.method === 'PUT' && c.path === '/accounts/acc1/workers/domains');
  assert.deepEqual(putDomain.body, {
    environment: 'production',
    hostname: 'app.example.com',
    service: 'my-worker',
    zone_id: 'z1',
  });
});

test('setup-resend adds DNS-only DKIM/SPF/DMARC records on Cloudflare and triggers Resend verify', async () => {
  const { fetchImpl: cfFetch, calls: cfCalls } = makeMockFetch([
    {
      method: 'GET',
      path: '/zones?per_page=50',
      response: { result: [{ id: 'z1', name: 'example.com', account: { id: 'acc1' } }] },
    },
    { method: 'GET', path: '/zones/z1/dns_records?per_page=100', response: { result: [] } },
    { method: 'POST', path: '/zones/z1/dns_records', response: { result: { id: 'rec1' } } },
  ]);

  const rsCalls = [];
  const rsFetch = async (url, init = {}) => {
    const method = (init.method || 'GET').toUpperCase();
    const p = url.replace('https://api.resend.com', '');
    rsCalls.push({ method, path: p, body: init.body ? JSON.parse(init.body) : undefined });
    if (method === 'GET' && p === '/domains') {
      return { ok: true, status: 200, text: async () => JSON.stringify({ data: [] }) };
    }
    if (method === 'POST' && p === '/domains') {
      return { ok: true, status: 200, text: async () => JSON.stringify({ id: 'dom1', name: 'mail.example.com' }) };
    }
    if (method === 'GET' && p === '/domains/dom1') {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          id: 'dom1',
          status: 'not_started',
          records: [
            { record: 'DKIM', name: 'resend._domainkey.mail', type: 'TXT', value: 'p=KEY123' },
            { record: 'SPF', name: 'send.mail', type: 'CNAME', value: 'send.forge.rmta.net' },
          ],
        }),
      };
    }
    if (method === 'POST' && p === '/domains/dom1/verify') {
      return { ok: true, status: 200, text: async () => JSON.stringify({ id: 'dom1' }) };
    }
    throw new Error(`Unexpected Resend fetch ${method} ${p}`);
  };

  const cfClient = createClient({ token: 'cf-tok', fetchImpl: cfFetch });
  const rsClient = createResendClient({ apiKey: 're_tok', fetchImpl: rsFetch });
  const res = await cmdSetupResend(cfClient, rsClient, 'mail.example.com');

  assert.equal(res.verifyTriggered, true);
  assert.equal(res.dnsActions.length, 3);
  const createdRecords = cfCalls.filter((c) => c.method === 'POST').map((c) => c.body);
  assert.deepEqual(createdRecords.map((r) => [r.type, r.name, r.proxied]), [
    ['TXT', 'resend._domainkey.mail.example.com', false],
    ['CNAME', 'send.mail.example.com', false],
    ['TXT', '_dmarc.mail.example.com', false],
  ]);
});

test('send-resend-test sends bounded email and redacts Resend API key on errors', async () => {
  const sent = [];
  const rsClient = createResendClient({
    apiKey: 're_super_secret',
    fetchImpl: async (url, init = {}) => {
      sent.push({ url, body: JSON.parse(init.body) });
      return { ok: true, status: 200, text: async () => JSON.stringify({ id: 'email-123' }) };
    },
  });
  const res = await cmdSendResendTest(rsClient, { from: 'daily@example.com', to: 'user@example.org' });
  assert.equal(res.id, 'email-123');
  assert.equal(sent.length, 1);

  const rsErrClient = createResendClient({
    apiKey: 're_secret_999',
    fetchImpl: async () => ({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ message: 'Forbidden key re_secret_999' }),
    }),
  });
  await assert.rejects(
    () => cmdSendResendTest(rsErrClient, { from: 'daily@example.com', to: 'user@example.org' }),
    (err) => !err.message.includes('re_secret_999') && err.message.includes('[REDACTED]')
  );
});
