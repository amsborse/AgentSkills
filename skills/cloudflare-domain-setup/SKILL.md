---
name: cloudflare-domain-setup
description: Configure Cloudflare domains via official REST APIs — DNS, GitHub Pages, 301 redirects, Email Routing, Resend outbound SMTP, Workers custom domains, and Spaceship nameservers.
metadata:
  aliases: "cloudflare domain, setup domain, domain dns, email routing, domain redirect, spaceship cloudflare"
  keywords: "cloudflare, domain, dns, github pages, redirect, email routing, resend, workers, spaceship, nameservers, ssl, subdomain"
  risk: "medium"
---

# Cloudflare Domain Setup

Configure domains, DNS records, SSL, 301 redirects, Cloudflare Workers custom domains, Spaceship nameservers, inbound Email Routing, and outbound Resend SMTP via `scripts/cf-domain.mjs` (official REST APIs, zero external dependencies).

## One-Time Token Setup

1. Print the prefilled scoped Cloudflare API token URL:
   ```bash
   node ~/.agents/skills/cloudflare-domain-setup/scripts/cf-domain.mjs token-url
   ```
2. On Windows, open URLs visibly in Chrome via `Invoke-CimMethod -ClassName Win32_Process -MethodName Create` (never plain `Start-Process`, which inherits `SW_HIDE`).
3. Verify the scopes (**Zone:Edit**, **DNS:Edit**, **Zone Settings:Edit**, **Dynamic URL Redirects:Edit**, **Email Routing Rules:Edit**, **Email Routing Addresses:Edit**, **Account Settings:Read**), create the token, and save it privately to `~/.config/cloudflare/api-token` (or set `CLOUDFLARE_API_TOKEN`).
   - For `attach-worker-domain`, also grant **Workers Routes:Edit** (or use an existing Workers deployment token).
   - For `connect-spaceship`, save `{"apiKey":"...","apiSecret":"..."}` (`domains:write`) to `~/.config/spaceship/credentials.json`.
   - For `setup-resend` / `send-resend-test`, save your Resend API key to `~/.config/resend/api-key` (or `RESEND_API_KEY`).
4. Verify token & list zones:
   ```bash
   node ~/.agents/skills/cloudflare-domain-setup/scripts/cf-domain.mjs verify
   ```

## Commands

Run with `--dry-run` first to preview writes without mutating anything.

- **Inspect a zone:** `cf-domain.mjs status example.com`
- **Trigger zone activation check:** `cf-domain.mjs activate-zone example.org`
- **Connect apex domain to GitHub Pages (+ `www` 301 redirect + SSL Strict):**
  `cf-domain.mjs setup-github-pages example.com --github-user octocat`
- **301-redirect an entire domain (+ `www`) to another origin:**
  `cf-domain.mjs setup-redirect alias.example.org --to https://example.com`
- **Enable free inbound Email Routing (`hi@example.com` -> destination inbox):**
  `cf-domain.mjs setup-email example.com --to owner@example.org --addresses hi`
- **Add external domain (e.g. Spaceship) to Cloudflare & switch nameservers via API:**
  `cf-domain.mjs connect-spaceship example.org` *(or `add-zone example.org` to print NS only)*
- **Attach apex or subdomain to a Cloudflare Worker:**
  `cf-domain.mjs attach-worker-domain app.example.org --service my-worker`
- **Point a custom subdomain DNS record:**
  `cf-domain.mjs setup-subdomain app.example.org --type CNAME --content my-app.pages.dev --proxied`
- **Wire Resend outbound SMTP (`daily@` / `weekly@` / etc.) + SPF/DKIM/DMARC:**
  `cf-domain.mjs setup-resend mail.example.org`
- **Send one bounded verification email via Resend:**
  `cf-domain.mjs send-resend-test --from daily@example.org --to owner@example.com`

## Debugging & Lessons Learned

- **Official APIs beat Chrome CDP:** Chrome's remote-debugging consent prompt can time out `connectOverCDP`; prefer Cloudflare, Spaceship (`connect-spaceship`), and Resend REST APIs over UI automation.
- **Windows Junction entrypoint check:** Calling a junction path (`~/.agents/skills/...`) makes `import.meta.url` differ from `process.argv[1]`. Compare `fs.realpathSync(...)` paths (`isEntrypoint`), never raw `path.resolve`.
- **Negative DNS cache after adding records:** If `1.1.1.1` returns `NXDOMAIN` right after creating DKIM/SPF/DMARC records, verify directly against the authoritative Cloudflare nameserver (`Resolve-DnsName <fqdn> -Type TXT -Server <cf-ns> -DnsOnly`), then re-trigger Resend `/verify` once public resolvers clear (~1–2 min).
- **Resend DNS must be DNS-only (`proxied: false`):** Never proxy Resend DKIM/SPF CNAME/TXT records; pace Resend `POST /emails` calls (>=500ms apart, max 2 req/s) and never retry failed sends blindly.
- **Inbound vs. outbound email limits:** Cloudflare Email Routing is **receive-only**; Cloudflare Email Sending Free only sends to **verified recipient addresses**. For arbitrary recipients over standard SMTP, use **Resend Free** (`smtp.resend.com`, port `465` TLS, username `resend`, 3,000/mo, 100/day).
- **GitHub Pages TLS before proxying:** Keep apex `A`/`AAAA` DNS-only until GitHub Pages issues its Let's Encrypt cert; wait before flipping `PUBLIC_ORIGIN` on OAuth apps until Google Cloud Console redirect URIs include the new domain.
- **Never print, log, or commit secrets.** `cf-domain.mjs` redacts Cloudflare, Spaceship, and Resend credentials from all errors and `--dry-run` logs.
