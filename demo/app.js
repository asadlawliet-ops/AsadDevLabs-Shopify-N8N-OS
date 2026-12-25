const SCENARIOS = {
  vip: {
    eventId: 'shopify_order_9104200101',
    orderNumber: '#VB-1042',
    customerName: 'Claire Voss',
    customerEmail: 'claire.voss@maison-voss.example.com',
    country: 'United States',
    orderTotal: 420,
    tier: 'VIP_WHALE',
    pillClass: 'pill-vip',
    enrichment: 'B2B domain maison-voss.example.com queued for Apify enrichment',
    campaignAction: 'ENROLL_VIP_CONCIERGE_AND_FOUNDER_DRAFT',
    mcpTool: 'upsert_and_enrich_crm_leads + enroll_and_send_campaign_leads + send_or_draft_email',
    database: 'Shopify VIP Buyers',
    latencyMs: 218,
  },
  standard: {
    eventId: 'shopify_order_9104200102',
    orderNumber: '#VB-1043',
    customerName: 'Hannah Miller',
    customerEmail: 'hannah.miller@example.com',
    country: 'United Kingdom',
    orderTotal: 78,
    tier: 'STANDARD_BUYER',
    pillClass: 'pill-std',
    enrichment: 'Direct D2C consumer profile (United Kingdom)',
    campaignAction: 'ENROLL_POST_PURCHASE_CARE_SEQUENCE',
    mcpTool: 'upsert_and_enrich_crm_leads + enroll_and_send_campaign_leads',
    database: 'Shopify Buyers',
    latencyMs: 184,
  },
  risk: {
    eventId: 'shopify_order_9104200103',
    orderNumber: '#VB-1044',
    customerName: 'Alex Chen',
    customerEmail: 'alex.chen.ops@example.com',
    country: 'Canada',
    orderTotal: 680,
    tier: 'HIGH_RISK_REVIEW',
    pillClass: 'pill-risk',
    enrichment: 'Held from automated outreach · Ops alert draft created',
    campaignAction: 'HOLD_OUTREACH_AND_ESCALATE_OPS',
    mcpTool: 'upsert_and_enrich_crm_leads + send_or_draft_email(ops_alert)',
    database: 'Shopify Risk Queue',
    latencyMs: 196,
  },
  fallback: {
    eventId: 'shopify_order_9104200104',
    orderNumber: '#VB-1045',
    customerName: 'Walk-In Guest',
    customerEmail: 'missing@unknown.invalid',
    country: 'United States',
    orderTotal: 0,
    tier: 'FALLBACK_MANUAL_AUDIT',
    pillClass: 'pill-warn',
    enrichment: 'Zero silent drop guarantee · Queued for manual audit',
    campaignAction: 'QUEUE_MANUAL_AUDIT',
    mcpTool: 'manual_audit_queue',
    database: 'Manual Audit Queue',
    latencyMs: 162,
  },
};

const state = {
  processed: 0,
  dupes: 0,
  lastKey: null,
  seenEvents: new Map(),
  ledger: [],
  busy: false,
};

const el = {
  kpiProcessed: document.getElementById('kpiProcessed'),
  kpiDupes: document.getElementById('kpiDupes'),
  kpiLatency: document.getElementById('kpiLatency'),
  traceStatus: document.getElementById('traceStatus'),
  stageVerify: document.getElementById('stageVerifyDetail'),
  stageDedup: document.getElementById('stageDedupDetail'),
  stageRoute: document.getElementById('stageRouteDetail'),
  stageAudit: document.getElementById('stageAuditDetail'),
  mcpPayloadOut: document.getElementById('mcpPayloadOut'),
  webhookResponseOut: document.getElementById('webhookResponseOut'),
  mcpToolTag: document.getElementById('mcpToolTag'),
  ledgerBody: document.getElementById('ledgerBody'),
  ledgerCount: document.getElementById('ledgerCount'),
  replayBtn: document.getElementById('replayBtn'),
  resetBtn: document.getElementById('resetBtn'),
  mainTabs: document.getElementById('mainTabs'),
  themeSwitch: document.getElementById('themeSwitch'),
  themeIcon: document.getElementById('themeIcon'),
  themeLabel: document.getElementById('themeLabel'),
};

const stageCards = {
  verify: document.querySelector('[data-stage="verify"]'),
  dedup: document.querySelector('[data-stage="dedup"]'),
  route: document.querySelector('[data-stage="route"]'),
  audit: document.querySelector('[data-stage="audit"]'),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function resetStages() {
  Object.values(stageCards).forEach((card) => {
    card.classList.remove('active', 'done', 'skipped');
  });
}

function renderLedger() {
  while (el.ledgerBody.firstChild) {
    el.ledgerBody.removeChild(el.ledgerBody.firstChild);
  }
  el.ledgerCount.textContent = `${state.ledger.length} row${state.ledger.length === 1 ? '' : 's'}`;

  if (state.ledger.length === 0) {
    const tr = document.createElement('tr');
    tr.className = 'm3-empty-row';
    const td = document.createElement('td');
    td.colSpan = 7;
    td.textContent = 'No events recorded yet — click any Shopify webhook card above to populate the audit ledger.';
    tr.appendChild(td);
    el.ledgerBody.appendChild(tr);
    return;
  }

  for (const row of state.ledger) {
    const tr = document.createElement('tr');
    const cells = [
      { text: `#${row.rowId}`, cls: 'num' },
      { text: row.orderNumber, cls: 'num' },
      { text: `${row.customerName} (${row.customerEmail})`, cls: '' },
      { text: `$${row.orderTotal.toFixed(2)}`, cls: 'num' },
    ];
    for (const c of cells) {
      const td = document.createElement('td');
      if (c.cls) td.className = c.cls;
      td.textContent = c.text;
      tr.appendChild(td);
    }

    const tierTd = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = `m3-pill ${row.pillClass}`;
    pill.textContent = row.tier;
    tierTd.appendChild(pill);
    tr.appendChild(tierTd);

    const statusTd = document.createElement('td');
    statusTd.textContent = row.status;
    tr.appendChild(statusTd);

    const actionTd = document.createElement('td');
    actionTd.textContent = row.campaignAction;
    tr.appendChild(actionTd);

    el.ledgerBody.appendChild(tr);
  }
}

async function runScenario(key) {
  if (state.busy) return;
  const sc = SCENARIOS[key];
  if (!sc) return;

  state.busy = true;
  state.lastKey = key;
  el.replayBtn.disabled = false;

  document.querySelectorAll('.m3-scenario-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.scenario === key);
  });

  resetStages();
  el.traceStatus.textContent = `Processing ${sc.orderNumber}...`;

  stageCards.verify.classList.add('active');
  el.stageVerify.textContent = `HMAC-SHA256 verified · ${sc.tier} ($${sc.orderTotal.toFixed(2)})`;
  await sleep(150);
  stageCards.verify.classList.remove('active');
  stageCards.verify.classList.add('done');

  stageCards.dedup.classList.add('active');
  const existingRowId = state.seenEvents.get(sc.eventId);
  await sleep(150);
  stageCards.dedup.classList.remove('active');
  stageCards.dedup.classList.add('done');

  if (existingRowId) {
    state.dupes += 1;
    state.processed += 1;
    el.kpiProcessed.textContent = String(state.processed);
    el.kpiDupes.textContent = String(state.dupes);
    el.kpiLatency.textContent = '112ms';
    el.stageDedup.textContent = `Duplicate event_id matched row #${existingRowId} — short-circuited!`;
    el.stageRoute.textContent = 'Skipped (idempotent guard prevented double CRM write)';
    el.stageAudit.textContent = 'Returned 200 OK DUPLICATE_SKIPPED immediately';
    stageCards.route.classList.add('skipped');
    stageCards.audit.classList.add('done');
    el.traceStatus.textContent = `Idempotent Guard: ${sc.orderNumber} skipped`;
    el.mcpToolTag.textContent = 'NO-OP (DEDUPED)';

    el.mcpPayloadOut.textContent = JSON.stringify(
      {
        skipped: true,
        reason: 'Event already persisted in commerce_ops_ledger',
        event_id: sc.eventId,
        existingLedgerId: existingRowId,
      },
      null,
      2,
    );
    el.webhookResponseOut.textContent = JSON.stringify(
      {
        ok: true,
        idempotent: true,
        status: 'DUPLICATE_SKIPPED',
        eventId: sc.eventId,
        orderNumber: sc.orderNumber,
        tier: sc.tier,
        existingLedgerId: existingRowId,
      },
      null,
      2,
    );
    state.busy = false;
    return;
  }

  el.stageDedup.textContent = `Fresh event · ${sc.enrichment}`;

  stageCards.route.classList.add('active');
  el.stageRoute.textContent = `${sc.tier} → ${sc.campaignAction}`;
  const rpcPayload = {
    jsonrpc: '2.0',
    id: sc.eventId,
    method: 'tools/call',
    params: {
      name: 'upsert_and_enrich_crm_leads',
      arguments: {
        database_name: sc.database,
        leads: [
          {
            name: sc.customerName,
            email: sc.customerEmail,
            country: sc.country,
            tier: sc.tier,
            order_total: sc.orderTotal,
            order_number: sc.orderNumber,
          },
        ],
      },
    },
  };
  el.mcpToolTag.textContent = sc.tier === 'FALLBACK_MANUAL_AUDIT' ? 'audit/queue' : 'POST /api/mcp';
  el.mcpPayloadOut.textContent = JSON.stringify(rpcPayload, null, 2);
  await sleep(170);
  stageCards.route.classList.remove('active');
  stageCards.route.classList.add('done');

  stageCards.audit.classList.add('active');
  const rowId = state.ledger.length + 1;
  state.seenEvents.set(sc.eventId, rowId);
  state.processed += 1;
  state.ledger.unshift({
    rowId,
    orderNumber: sc.orderNumber,
    customerName: sc.customerName,
    customerEmail: sc.customerEmail,
    orderTotal: sc.orderTotal,
    tier: sc.tier,
    pillClass: sc.pillClass,
    status: 'SIMULATED_MCP_OK',
    campaignAction: sc.campaignAction,
  });

  el.kpiProcessed.textContent = String(state.processed);
  el.kpiDupes.textContent = String(state.dupes);
  el.kpiLatency.textContent = `${sc.latencyMs}ms`;
  el.stageAudit.textContent = `Row #${rowId} saved to commerce_ops_ledger · 200 OK sent`;

  el.webhookResponseOut.textContent = JSON.stringify(
    {
      ok: true,
      idempotent: false,
      ledgerRowId: rowId,
      eventId: sc.eventId,
      orderNumber: sc.orderNumber,
      tier: sc.tier,
      crmSyncStatus: 'SIMULATED_MCP_OK',
      campaignAction: sc.campaignAction,
      mcpToolCalled: sc.mcpTool,
      demoMode: true,
    },
    null,
    2,
  );

  await sleep(130);
  stageCards.audit.classList.remove('active');
  stageCards.audit.classList.add('done');
  el.traceStatus.textContent = `Synced ${sc.orderNumber} (${sc.tier})`;
  renderLedger();
  state.busy = false;
}

document.querySelectorAll('.m3-scenario-item').forEach((btn) => {
  btn.addEventListener('click', () => runScenario(btn.dataset.scenario));
});

el.replayBtn.addEventListener('click', () => {
  if (state.lastKey) runScenario(state.lastKey);
});

el.resetBtn.addEventListener('click', () => {
  state.processed = 0;
  state.dupes = 0;
  state.lastKey = null;
  state.seenEvents.clear();
  state.ledger = [];
  el.kpiProcessed.textContent = '0';
  el.kpiDupes.textContent = '0';
  el.kpiLatency.textContent = '—';
  el.replayBtn.disabled = true;
  el.traceStatus.textContent = 'Waiting for Shopify event';
  resetStages();
  renderLedger();
});

document.querySelectorAll('.m3-seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab || 'simulator';
    document.querySelectorAll('.m3-seg-btn').forEach((b) => {
      const on = b.dataset.tab === target;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.m3-view').forEach((v) => {
      v.classList.toggle('active', v.dataset.view === target);
    });
  });
});

function applyTheme(isLight) {
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  el.themeIcon.textContent = isLight ? 'light_mode' : 'dark_mode';
  el.themeLabel.textContent = isLight ? 'Light' : 'Dark';
}

el.themeSwitch.addEventListener('change', () => {
  applyTheme(Boolean(el.themeSwitch.selected));
});

renderLedger();
