# cdxp-proxy

> **Anthropic-compatible API. Optimized prompt caching + wire-format compression. You bring your key, you keep your Anthropic relationship, we charge a flat $/mo for the optimization layer.**

## Architecture

```
Customer's Anthropic SDK
       │  (BASE_URL = https://proxy.credexai.org)
       ▼
┌──────────────────────────┐
│  cdxp-proxy (Cloudflare  │
│  Worker)                 │
│                          │
│  • 4-bp prompt caching   │
│  • CDXP wire compression │
│  • Telemetry             │
└────────────┬─────────────┘
             │  (forwards with customer's x-api-key)
             ▼
        Anthropic API
             │
             ▼
   Customer's bill goes down
```

## What we optimize

| Optimization | Trigger | Typical savings |
|---|---|---|
| Cache system prompt at 1h TTL | system > 1024 chars | 90% on cache reads after warmup |
| Cache tools block at 1h TTL | tools array non-empty | 90% on cache reads after warmup |
| Cache stable-prefix message context | first message > 4096 chars or contains `@MOD\|` markers | 90% on cache reads after warmup |
| Detect repo-context, suggest CDXP codemap | first message looks like raw source | -30 to -60% on input via wire format (queued for v0.2) |

## Customer-facing pricing

- **Free trial**: 30 days, no card.
- **Pulse**: $50/mo unlimited optimization + savings dashboard.
- **Pulse Pro**: $250/mo + custom codebook tuning + monthly review.
- **Enterprise**: bespoke (self-hosted, on-prem, SLA).

## Install / deploy

```bash
cd cdxp-proxy
npm install
npx wrangler login
npx wrangler kv:namespace create USAGE_KV
npx wrangler kv:namespace create SUBSCRIPTIONS
# Copy the IDs into wrangler.toml
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler deploy
```

After deploy, in Cloudflare dashboard:
- Add `proxy.credexai.org` as a Worker route on the credexai.org zone.
- Create the Stripe Payment Link per `STRIPE_PAYMENT_LINK_CONFIG.md`.
- Set the success URL to `https://proxy.credexai.org/welcome`.

## Customer drop-in

```javascript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,        // their key, unchanged
  baseURL: 'https://proxy.credexai.org',        // proxy URL — the only change
});

const response = await client.messages.create({
  model: 'claude-sonnet-4-6',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});

// Optimization report in response headers
console.log(response.headers['x-cdxp-savings-estimate-pct']);
console.log(response.headers['x-cdxp-cache-breakpoints']);
```

## Honest disclosures

- The Worker estimates savings via chars/4 (BPE proxy in V8 isolate without tiktoken WASM).  Real measurement from server logs after a week of customer traffic will replace the estimate.
- v0.1 does NOT auto-rewrite repo-context blocks via CDXP wire format — that requires customer codebook tuning. v0.1 detects them and emits a header recommending the customer call `cdxp_codemap_measure` first. v0.2 ships the auto-rewrite.
- We charge a flat subscription, not a % of savings — explicit anti-pattern avoidance. If our optimization doesn't pay for the subscription on a customer's traffic, they should churn.

## Reach

- Maintainer: hello@credexai.org
- Source: this repo
- White paper: https://credexai.org/whitepaper
