#!/usr/bin/env node
// Reusable 9-view WebGL2 Playwright audit harness template (run on compute VM, never local PC).
import { chromium } from 'playwright';

const BASE_URL = process.env.STUDIO_URL || 'http://127.0.0.1:5188';
const VIEWS = ['front', 'rear', 'side', 'top', 'iso60', 'closeup', 'light', 'dark', 'lightsOff'];

export async function runVisualAudit(assetId = 'arsenal.infrastructure.cloud-server') {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    for (const view of VIEWS) {
      const theme = view === 'dark' ? 'midnight-graphite' : 'champagne-industrial';
      const lightsOff = view === 'lightsOff' ? '1' : '0';
      const cam = ['light', 'dark', 'lightsOff'].includes(view) ? 'iso60' : view;
      await page.goto(`${BASE_URL}/asset-studio.html?asset=${encodeURIComponent(assetId)}&cam=${cam}&theme=${theme}&lightsOff=${lightsOff}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      await page.screenshot({ path: `/tmp/qa-${assetId}-${view}.png` });
    }
    await page.close();
    if (errors.length) throw new Error(`Console/page errors: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
  }
}
