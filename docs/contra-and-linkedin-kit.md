# Contra & LinkedIn Showcase Kit — Connected Commerce OS

---

## 1. Contra Portfolio Project Copy (Client-Facing)

### Project Title
**Connected Commerce OS — Shopify OS 2.0, Custom Next.js Mail+CRM (MCP) & n8n Automation Stack**

### One-Line Hook
Built a 3-workflow production n8n automation architecture with HMAC webhook verification, idempotency deduplication, 4-way buyer routing, dead-letter error recovery, and a bi-directional MCP server loop for Claude.

### Role & Deliverables
- **Role:** Full-Stack Commerce & n8n Automation Architect
- **Deliverables:**
  - 20-node, 5-stage Shopify → Mail/CRM MCP operations pipeline (`01-shopify-crm-mcp-ops-pipeline.json`)
  - Bi-directional n8n `MCP Server Trigger` exposing audited ledger & incident triage playbooks to Claude (`02-claude-mcp-commerce-playbooks.json`)
  - Dedicated published `Error Trigger` dead-letter guardian (`03-global-ops-error-guardian.json`)
  - Interactive Dark/Light architecture & event simulator hosted on GitHub Pages
  - Automated HMAC-SHA256 webhook verification test harness (`5/5` live branches passing)

### Case Study Narrative (Problem → Solution → Impact)
**The Problem:** Growing Shopify brands often stitch together fragile Zapier zaps, bloated SaaS CRMs, and disconnected AI chat tools. Even when a team connects their CRM to Claude via MCP, Claude only acts when prompted — it cannot listen to 3 AM Shopify webhooks, prevent duplicate campaign enrollments on webhook retries, or safely recover from transient HTTP 503 errors.

**The Solution:** Engineered a 4-layer Connected Commerce OS where each tool does what it is best at:
1. **Shopify OS 2.0** fires signed real-time `orders/paid` webhooks.
2. **n8n (Push Layer)** verifies signatures, deduplicates events against a built-in `commerce_ops_ledger` Data Table, scores VIP vs High-Risk vs Standard buyers at `$0` LLM cost, and dispatches Streamable HTTP MCP JSON-RPC 2.0 payloads (`upsert_and_enrich_crm_leads`, `enroll_and_send_campaign_leads`, `send_or_draft_email`) into a unified Next.js Mail+CRM app.
3. **Global Ops Error Guardian** catches unhandled runtime failures and writes `ERROR_DEAD_LETTER` records so zero orders drop silently.
4. **Claude + n8n MCP Server Trigger (Pull Layer)** lets founders query the audited ledger, inspect failed syncs, and log operator overrides directly from chat.

**Links to Attach on Contra:**
- **GitHub Repo:** `https://github.com/asadlawliet-ops/AsadDevLabs-Shopify-MCP-n8n-OS`
- **Live Interactive Demo:** `https://asadlawliet-ops.github.io/AsadDevLabs-Shopify-MCP-n8n-OS/`

---

## 2. LinkedIn Launch Post (Casual Human Voice)

been thinkin about a question that keeps comin up whenever i talk to shopify founders about ai automation rn.

if u already connected ur custom crm or mail app to claude over mcp, do u even still need n8n

ngl at first glance it kinda feels like mcp replaces workflow tools, like why build a whole pipeline if claude can just call ur crm tools directly. but once u actually run a real store stack u hit the wall pretty fast

mcp + claude is pull. someone has to sit down, open a chat, and ask it to do somethin. claude isnt gonna wake up at 3am when a $680 shopify order lands with a billing/shipping country mismatch, verify the hmac signature, check if shopify retried the webhook twice so u dont double email a vip buyer, and hold outreach before ur fulfillment team loses money

thats where n8n actually earns its keep. deterministic plumbing runs at $0 token cost 24/7, routes vip vs standard vs risk orders straight into ur next.js mail+crm over json-rpc mcp, logs every single run to an audit ledger, and catches crashes in a dead-letter error guardian instead of droppin orders silently

and the coolest part imo is flippin it back around w/ n8ns mcp server trigger so claude can query that exact audited ledger whenever u do open chat. push handles the 3am ops, pull handles the human judgment

put the whole 3-workflow n8n setup + a live browser simulator together as an open portfolio repo so anyone can test all 5 webhook paths (including duplicate retry blocking) right in the browser without needin api keys

repo + live simulator link in the comments if u wanna poke around it
