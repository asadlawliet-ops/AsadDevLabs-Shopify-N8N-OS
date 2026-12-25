#!/usr/bin/env node
/**
 * AsadDevLabs Connected Commerce OS — Live Shopify Webhook Test Harness
 * Fires HMAC-SHA256-signed test events across all 4 pipeline branches + duplicate idempotency check.
 *
 * Usage:
 *   node scripts/simulate-webhooks.mjs [--url http://localhost:5678/webhook/shopify-order-ops]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PAYLOAD_DIR = path.join(REPO_ROOT, 'workflows', 'sample-payloads');

const args = process.argv.slice(2);
const urlIdx = args.indexOf('--url');
const WEBHOOK_URL =
  (urlIdx >= 0 && args[urlIdx + 1]) ||
  process.env.N8N_WEBHOOK_TARGET ||
  'http://localhost:5678/webhook/shopify-order-ops';
const DEMO_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET || 'asaddevlabs-demo-shopify-secret';

function signBody(rawBody) {
  return crypto.createHmac('sha256', DEMO_SECRET).update(rawBody, 'utf8').digest('base64');
}

async function fireEvent(label, payload) {
  const rawBody = JSON.stringify(payload);
  const hmac = signBody(rawBody);
  const started = Date.now();
  const res = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Topic': 'orders/paid',
      'X-Shopify-Shop-Domain': 'velour-botanicals.example.com',
      'X-Shopify-Hmac-Sha256': hmac,
      'X-Demo-Mode': 'true',
    },
    body: rawBody,
  });
  const text = await res.text();
  let parsed = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // keep raw text
  }
  const ms = Date.now() - started;
  console.log(`\n[${label}] HTTP ${res.status} (${ms}ms)`);
  console.log(JSON.stringify(parsed, null, 2));
  return { status: res.status, data: parsed };
}

async function main() {
  const vip = JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, '01-vip-whale-order.json'), 'utf8'));
  const standard = JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, '02-standard-buyer-order.json'), 'utf8'));
  const risk = JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, '03-high-risk-order.json'), 'utf8'));
  const fallback = JSON.parse(fs.readFileSync(path.join(PAYLOAD_DIR, '04-fallback-audit-order.json'), 'utf8'));

  const results = [];
  results.push(['1. VIP Whale Order', await fireEvent('VIP_WHALE', vip)]);
  results.push(['2. Duplicate Retry (Same VIP ID)', await fireEvent('DUPLICATE_RETRY', vip)]);
  results.push(['3. Standard Buyer Order', await fireEvent('STANDARD_BUYER', standard)]);
  results.push(['4. High-Risk Review Order', await fireEvent('HIGH_RISK_REVIEW', risk)]);
  results.push(['5. Fallback Manual Audit Order', await fireEvent('FALLBACK_AUDIT', fallback)]);

  const failed = results.filter(([, r]) => r.status !== 200 || !r.data?.ok);
  console.log(`\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED ===`);
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Webhook simulation error:', err);
  process.exit(1);
});
