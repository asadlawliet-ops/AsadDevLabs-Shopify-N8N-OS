<div align="center">

# AsadDevLabs — Connected Commerce OS (Shopify + Mail/CRM + MCP + n8n)

**Event-driven n8n v2 automation architecture connecting Shopify OS 2.0 storefronts, custom Next.js Mail+CRM apps via Streamable HTTP MCP, Apify enrichment, and Claude AI — paired with an official Google Material Design 3 interactive simulator.**

Built and maintained by **[AsadDevLabs](https://www.asaddevlabs.site/)** · MIT License

![n8n](https://img.shields.io/badge/n8n-v2.49.9-DE9763)
![Shopify OS 2.0](https://img.shields.io/badge/Shopify-OS%202.0%20Webhooks-0E0E0E)
![MCP](https://img.shields.io/badge/Protocol-MCP%20JSON--RPC%202.0-7E4D2D)
![Material Design 3](https://img.shields.io/badge/UI-Material%20Design%203-0E0E0E)
![License](https://img.shields.io/badge/license-MIT-0E0E0E)

**[Live Interactive Material 3 Simulator →](https://asadlawliet-ops.github.io/AsadDevLabs-Shopify-MCP-n8n-OS/)** · **[AsadDevLabs](https://www.asaddevlabs.site/)**

</div>

<br/>

### Live Interaction Preview (Google Material Design 3 Showcase)

![Interactive Material Design 3 walkthrough](preview/demo.gif)

> **Try it live:** Open the **[Interactive GitHub Pages Simulator](https://asadlawliet-ops.github.io/AsadDevLabs-Shopify-MCP-n8n-OS/)** built with Google's official `@material/web` v2.5.0 Web Components & AsadDevLabs' Swiss-Bauhaus Obsidian/Sandstone (`#0E0E0E` / `#DE9763` / `#7E4D2D` / `#FFFBF0`) palette, or import the 3 `.json` workflows into any local, Docker, or Cloud n8n instance and run `node scripts/simulate-webhooks.mjs`.

---

## Authentic Live n8n Studio Captures

### 1. Hero Pipeline — 20 Nodes · 5 Expanded Visual Stage Groups (Live n8n Studio)

![Original n8n Studio capture of Shopify to Mail/CRM MCP Ops Pipeline](preview/n8n-canvas-pipeline.jpg)

### 2. Bi-Directional MCP Server Trigger & Live Error Guardian Execution

| Claude MCP Commerce Playbooks (`MCP Server Trigger`) | Global Ops Error Guardian (Live n8n Execution) |
| :---: | :---: |
| ![Original n8n Studio capture of Claude MCP Commerce Playbooks](preview/n8n-mcp-playbooks.png) | ![Live execution of Global Ops Error Guardian in n8n Studio](preview/n8n-error-guardian-live.gif) |

### 3. Material Design 3 Interactive Simulator — Dark & Light Schemes

| Material Design 3 — Dark Obsidian (`#0E0E0E` / `#DE9763`) | Material Design 3 — Warm Alabaster Light (`#F7F3EA` / `#7E4D2D`) |
| :---: | :---: |
| ![Material 3 Simulator Dark Mode](preview/simulator-dark.png) | ![Material 3 Simulator Light Mode](preview/simulator-light.png) |

---

## Why Pair Claude + MCP With n8n?

A common question from modern Shopify founders and engineering teams: *"If our custom Next.js Mail+CRM app already exposes an MCP server to Claude, why do we still need n8n?"*

- **Claude + MCP is the Pull Layer (on-demand intelligence):** Great when a human opens chat to ask questions, audit VIP threads, or draft bespoke founder replies — but it does not wake up at 3:14 AM when a Shopify webhook fires.
- **n8n is the Push Layer (24/7 autonomous nervous system):** Handles real-time `orders/paid` webhooks, HMAC-SHA256 verification, SQLite/Data Table idempotency deduplication, LTV/risk math at **`$0` LLM token cost**, retries with backoff, and dead-letter incident capture.
- **Bi-Directional Closed Loop:** n8n's native **MCP Server Trigger** (`workflows/02-claude-mcp-commerce-playbooks.json`) exposes audited ledger queries and dead-letter incident inspection *back* to Claude — complementing a custom Mail+CRM MCP server so AI copilots inspect clean, verified operational state without hallucinating raw API chains.

---

## Architecture

```mermaid
flowchart LR
    Shopify["Shopify OS 2.0 Storefront (orders/paid webhook)"]
    WH["n8n Stage 1: Verify HMAC & LTV/Risk Score"]
    Dedup["n8n Stage 2: Data Table Idempotency Check"]
    Route["n8n Stage 3: 4-Way Tier Switch & MCP Sync"]
    Ledger["n8n Stage 4: commerce_ops_ledger + 200 OK Telemetry"]
    Error["Global Ops Error Guardian (Error Trigger -> Dead Letter)"]
    MailCRM["Custom Next.js Mail + CRM + Campaigns (POST /api/mcp)"]
    McpServer["n8n MCP Server Trigger (/mcp/commerce-ops-playbooks)"]
    Claude["Claude / Antigravity Copilot"]

    Shopify --> WH --> Dedup --> Route --> Ledger
    Route -- "JSON-RPC 2.0: upsert_and_enrich_crm_leads & enroll" --> MailCRM
    Route -. "Unhandled runtime error" .-> Error --> Ledger
    Claude <-- "Pull: live CRM & inbox threads" --> MailCRM
    Claude <-- "Pull: audited ledger & incident triage" --> McpServer --> Ledger
```

---

## What It Solves

- **Zero Dropped Orders & Zero Double-Emails:** Every Shopify event is checked against `commerce_ops_ledger` by `event_id`; webhook retries short-circuit with an idempotent `200 OK` (`DUPLICATE_SKIPPED`) before touching the CRM or outbound campaigns.
- **$0 Token Spend on Deterministic Logic:** HMAC header validation, billing/shipping mismatch risk checks, VIP LTV scoring (`>= $250` or `>= 3` repeat orders), and JSON-RPC payload assembly run deterministically in n8n without burning AI credits.
- **Zero Silent Failures:** Every unclassified order routes to `FALLBACK_MANUAL_AUDIT`, live MCP HTTP dispatches retry up to `3x` with backoff, and any unhandled exception is captured by the published **Global Ops Error Guardian** workflow.
- **1-Click Demo → Production Switch:** Defaults to `demo_mode: true` so teams can test all 5 scenarios immediately with zero paid credentials, while preserving the exact Streamable HTTP MCP JSON-RPC 2.0 contract (`POST /api/mcp`) for live production switchover.

---

## Included Workflows & Verified Test Coverage

| Artifact | Purpose | Verified Behavior |
| :--- | :--- | :--- |
| [01-shopify-crm-mcp-ops-pipeline.json](workflows/01-shopify-crm-mcp-ops-pipeline.json) | 20-node, 5-group primary Shopify → Mail/CRM MCP pipeline | **5/5 live webhook tests passed** (`VIP_WHALE`, `DUPLICATE_SKIPPED`, `STANDARD_BUYER`, `HIGH_RISK_REVIEW`, `FALLBACK_MANUAL_AUDIT`) |
| [02-claude-mcp-commerce-playbooks.json](workflows/02-claude-mcp-commerce-playbooks.json) | Bi-directional `MCP Server Trigger` with 3 Data Table tools | Exposes `/mcp/commerce-ops-playbooks` JSON-RPC 2.0 tools to Claude/Antigravity |
| [03-global-ops-error-guardian.json](workflows/03-global-ops-error-guardian.json) | Dedicated shared `Error Trigger` dead-letter logger | Verified live capturing node exceptions into `commerce_ops_ledger` (`ERROR_DEAD_LETTER`) |
| [simulate-webhooks.mjs](scripts/simulate-webhooks.mjs) | Zero-dependency Node HMAC-SHA256 webhook test harness | Fires all 4 buyer tiers + duplicate retry check against local n8n |

---

## File Structure

```text
AsadDevLabs-Shopify-MCP-n8n-OS/
├── workflows/
│   ├── 01-shopify-crm-mcp-ops-pipeline.json
│   ├── 02-claude-mcp-commerce-playbooks.json
│   ├── 03-global-ops-error-guardian.json
│   └── sample-payloads/
│       ├── 01-vip-whale-order.json
│       ├── 02-standard-buyer-order.json
│       ├── 03-high-risk-order.json
│       └── 04-fallback-audit-order.json
├── demo/
│   ├── vendor/material-web.bundle.mjs
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── preview/
│   ├── demo.gif
│   ├── n8n-canvas-pipeline.jpg
│   ├── n8n-mcp-playbooks.png
│   ├── n8n-error-guardian.png
│   ├── n8n-error-guardian-live.gif
│   ├── n8n-error-guardian-live.mp4
│   ├── simulator-dark.png
│   ├── simulator-light.png
│   └── why-mcp-n8n.png
├── scripts/
│   └── simulate-webhooks.mjs
├── docs/
│   └── contra-and-linkedin-kit.md
├── index.html
├── .nojekyll
├── LICENSE
└── README.md
```

---

## Quick Start (Import & Live Test in 2 Minutes)

1. **Create the n8n Data Table:** Inside n8n, create a built-in Data Table named `commerce_ops_ledger` with columns:
   `event_id` (string), `order_number` (string), `customer_email` (string), `customer_name` (string), `order_total` (number), `tier` (string), `crm_sync_status` (string), `campaign_action` (string), `mcp_tool_called` (string), `notes` (string).
2. **Import & Publish the 3 Workflows** from `workflows/`:
   - Import & publish `03-global-ops-error-guardian.json` first.
   - Import & publish `02-claude-mcp-commerce-playbooks.json`.
   - Import `01-shopify-crm-mcp-ops-pipeline.json`, point its **Settings → Error Workflow** to your published Error Guardian, and publish it.
3. **Run the Live HMAC Webhook Test Suite:**
   ```bash
   node scripts/simulate-webhooks.mjs --url http://localhost:5678/webhook/shopify-order-ops
   ```
4. **Switch to Live Production Mail+CRM MCP:** Send `"demo_mode": false` (or configure `mcp_endpoint_url` + Bearer Auth credential on `Dispatch Mail-CRM MCP`) to dispatch live JSON-RPC 2.0 `tools/call` requests directly into your Next.js Mail+CRM app's `/api/mcp` endpoint.

---

## About AsadDevLabs

**[AsadDevLabs](https://www.asaddevlabs.site/)** designs and ships connected commerce systems end-to-end: fast native Shopify OS 2.0 Liquid themes, custom Next.js web applications & Mail+CRM platforms, Chrome extensions, MCP servers, and production n8n automations.

Need a connected commerce & AI operations stack built for your brand? **[Get in touch →](https://www.asaddevlabs.site/)**

## License

[MIT](LICENSE) © 2026 AsadDevLabs
