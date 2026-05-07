# CDXP

> **Codebase-map compression + wire-format encoding + local-LLM body-fill for inter-agent coordination.**

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![MCP Server](https://img.shields.io/badge/MCP-Server-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Anthropic-compatible Proxy](https://img.shields.io/badge/Anthropic-Compatible-1F3864)](https://proxy.credexai.org)

CDXP is open-source middleware for multi-agent LLM coordination. Three things ship from this repo:

1. **`cdxp-mcp-server/`** — Model Context Protocol server. Exposes 4 CDXP tools (`cdxp_codemap_measure`, `cdxp_compress_handoff`, `cdxp_estimate_savings`, `cdxp_compile_metacode`) that any MCP client (Claude Desktop, Cursor, Continue, Cline, Goose) can call.
2. **`cdxp-proxy/`** — Anthropic-compatible API gateway (Cloudflare Worker). Drop-in replacement for `api.anthropic.com`. Auto-applies 4-breakpoint prompt caching + wire-format compression. Customer brings their own Anthropic key. $50/mo flat subscription, 30-day free trial.
3. **`cdxp-launch/`** — Launch runbook + announcement drafts. Public for anyone who wants to run the same playbook on their own open-source middleware.

## What's measured

Every quantified claim has a `claim_id` from the [evidence ledger](https://credexai.org/whitepaper). Headlines:

- **100% strict-tool-use compliance** via `cdxp_emit` schema (50/50, $0.15, 15s) — `[C-CMP-03]`
- **3.24×–5.90× codebase-map compression** on third-party Python (FastAPI/Flask/Requests/SQLAlchemy) — `[C-MAP-10]`
- **130× compression** on dense single-tree Python (favorable case, dogfood toolkit) — `[C-MAP-08]`
- **86% dictionary-tax reduction** at 50 calls/hr on Opus 4.7 via 4-breakpoint cache — `[C-CACHE-03]`
- **$0 marginal API cost** body-fill via local Ollama (with TCO honestly accounted: break-even at 4,400 lines/mo per team vs Sonnet) — `[C-FILL-01, C-TCO-01]`

## What's measured AND failed (the honest part)

- **Velocity experiment FAIL** at single-function scope: 4.21× SLOWER than Sonnet baseline, 3.0× more expensive, 60% test-pass vs 100% — `[C-VEL-01]`. Architecture pays at sustained throughput, not at small scope.
- **TCO erodes "$0/line" framing**: $1,300/yr more expensive than Sonnet at mid-team scale once hardware amortized — `[C-TCO-04]`.
- **Wire format pays a measurable token tax**: 37% of glyphs ≤2 tokens on Anthropic native tokenizer (vs 58% on cl100k_base proxy) — `[C-WIRE-12]`.
- **Loses cleanly to** Cognition Devin (customer scale), Replit Agent ($3B valuation), Magic.dev LTM-2 (100M-token context).

The full whitepaper publishes these as headlines, not footnotes. See [`v4 paper`](https://credexai.org/whitepaper) (54 pages, 85 claim_ids).

## Quickstart

### Install the MCP server

```bash
cd cdxp-mcp-server
pip install -e .
# Then add to your MCP client config (e.g. Claude Desktop):
#   { "mcpServers": { "cdxp": { "command": "python3", "args": ["-m", "cdxp_mcp_server"] } } }
```

### Use the proxy

```javascript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: 'https://proxy.credexai.org',  // <-- the only change
});

// Use as normal. Check x-cdxp-savings-estimate-pct in response headers.
```

### Reproduce the headline numbers

```bash
python3 scripts/cdxp_benchmark.py --quick --out benchmark.json
# 21s, 5/5 categories, 20 claim_ids validated, $0 API cost
```

## Pricing (cdxp-proxy)

| Tier | Price | Includes |
|---|---:|---|
| Free trial | $0 | First 30 days, no card |
| Pulse | $50/mo | Unlimited optimization, savings dashboard, email support |
| Pulse Pro | $250/mo | Pulse + custom codebook tuning, monthly review, escalation channel |
| Enterprise | Bespoke | Self-hosted, on-prem, SLA |

We charge a flat subscription rather than % of savings — explicit anti-pattern avoidance. If our optimization doesn't pay for the subscription on your traffic, you should churn.

## Repo layout

```
cdxp-mcp-server/     MCP server (Python)
  src/server.py      4 tools exposed via MCP stdio
  server.json        Official MCP Registry submission
  smithery.yaml      Smithery marketplace submission
  pyproject.toml     PyPI package config
  README.md          Install instructions
cdxp-proxy/          Anthropic-compatible API gateway (Cloudflare Worker)
  src/index.ts       Worker code with cache-control auto-apply
  wrangler.toml      Cloudflare deploy config
  package.json       Node deps (wrangler)
  README.md          Deploy + customer drop-in instructions
  STRIPE_PAYMENT_LINK_CONFIG.md   Stripe setup
cdxp-launch/         Launch playbook
  RUNBOOK.md         10-step deploy + go-live checklist
  announcements/     Pre-drafted HN, LinkedIn, Twitter, email
LICENSE              Apache-2.0
```

## License

Apache 2.0. The CDXP toolkit, the MCP server, and the proxy are all open source.

## Reach

- Maintainer: hello@credexai.org
- Whitepaper: https://credexai.org/whitepaper
- HAL leaderboard submission (queued): https://hal.cs.princeton.edu/
