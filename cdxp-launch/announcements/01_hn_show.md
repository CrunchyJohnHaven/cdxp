# HN Show post — CDXP Proxy + MCP Server

**Submit to**: https://news.ycombinator.com/submit (Show HN)
**Best timing**: Tuesday or Wednesday, 7-9 AM Pacific (peak HN front-page window).
**John posts under his own account**. I don't have permission to post for you.

---

## Title (80 char limit)

```
Show HN: CDXP – Anthropic-compatible proxy that compresses prompts, $50/mo
```

Alternative titles:
- `Show HN: I built an Anthropic proxy that auto-applies prompt caching + compression`
- `Show HN: CDXP – open-source agent-coordination middleware (with a velocity FAIL)`

## URL

`https://proxy.credexai.org` (after deploy)

## Post body

I built CDXP, an Anthropic-compatible API proxy that auto-applies 4-breakpoint prompt caching and CDXP wire-format compression to your existing Anthropic traffic. You point your Anthropic SDK at proxy.credexai.org instead of api.anthropic.com, bring your own Anthropic API key (we never see your payment), and your bill on long-context workloads typically drops 30-60%. Flat $50/mo, 30-day free trial, no % of savings.

Why I'm posting: I've spent the last week running an evidence-ledger discipline against this — every quantified claim has a `claim_id`, every measurement is reproducible. Including the negative findings:

- The "2× velocity" claim I started with: I ran a controlled 5-task experiment. CDXP body-fill was 4.21× SLOWER than asking Sonnet directly at single-function scope (50-200 LOC), 3.0× more expensive, 60% test-pass vs 100% baseline. Architecture pays at sustained throughput (>4,400 lines/month per team) — single-function scope, it loses cleanly.
- The "$0 per line" framing erodes once you count hardware amortization. At mid-team scale (25 engineers, 10K lines/month codegen), CDXP TCO is $61,300/yr vs Sonnet baseline $60,005 — actually $1,300/yr MORE expensive once you count the M4 Max amortization.
- The 130× compression headline was a single-tree dogfood number. On code I didn't write (FastAPI, Flask, Requests, SQLAlchemy) it's 3.24×–5.90×.

What still survives: 100% strict-tool-use compliance measured (50/50 in 15s for $0.15), 4-breakpoint cache layout that hits 86% dictionary-tax reduction at 50 calls/hr, working open-source toolkit at ~4,200 LOC under Apache-2.0/MIT.

The proxy MVP charges a flat subscription — explicitly not a % of savings — because % of savings creates perverse incentive (we'd want to inflate the before number). If our optimization doesn't pay for the subscription on your traffic, you should churn. We'd rather know.

The full whitepaper (54 pages, 85 claim_ids, includes the velocity FAIL methodology) is at credexai.org/whitepaper. The MCP server (so any Claude Desktop / Cursor / Continue user can use the underlying compression tools) is published at the official MCP Registry.

Honest about what this isn't: it's not Cognition Devin (I don't have their customer scale or their SWE-bench scores). It's not Aider (different layer — Aider is IDE-side codegen, CDXP is pipeline middleware). It's not a 10× breakthrough — it's a 30-60% optimization on a specific class of long-context, repetitive traffic.

If you run agent traffic on Anthropic and your bill has long-context system prompts or repetitive codebase contexts, the free trial will tell you in 24 hours whether this is worth the $50.

Source: github.com/CrunchyJohnHaven/cdxp · whitepaper: credexai.org/whitepaper · me: hello@credexai.org

---

## Why this post lands on HN

- Title leads with the concrete artifact ("Anthropic-compatible proxy") + the price ($50/mo) — HN likes specific.
- Body leads with WHAT IT DOES, not why-you-should-believe-me.
- The negative findings paragraph is the differentiator. HN respects honest publish more than vague claims.
- Closes with explicit non-claims ("not Devin, not Aider, not 10×") — pre-empts the snark.
- Single concrete CTA: "free trial will tell you in 24 hours."

## Expected outcomes

- Best case: front page, several hundred signups, some technical critique that we engage with publicly (which becomes more content).
- Median case: 30-60 points, ~20 signups, a few technical comment threads we respond to.
- Worst case: drops off page in 4 hours, 5 signups. Still worth the post.

## Engagement plan post-launch

- John replies to every comment within 30 min for the first 4 hours. Honest answers, no spin. Cite claim_ids.
- If someone asks for the velocity-experiment data, link the file in the repo.
- If someone says "this is just a wrapper around prompt caching" — agree, point out we publish the negative findings most wrappers don't.
