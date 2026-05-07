# Cold email templates — CDXP Proxy

**Posts from John's email. I cannot send for you.**

Three templates: warm intro, cold technical, cold founder-to-founder.

---

## Template A — Warm intro (forwarded by Koushik or another connector)

Subject: `CDXP Proxy — Anthropic compatible, 30-60% off long-context bills`

Hi {Name},

Koushik mentioned you run agent infrastructure on Anthropic and might find this useful. I built CDXP Proxy this week — Anthropic-compatible API gateway that auto-applies prompt caching + wire-format compression. You point your existing Anthropic SDK at our proxy URL, bring your own Anthropic API key (we never touch your billing relationship with Anthropic), and on long-context agent workloads your bill drops 30-60%.

Flat $50/mo subscription. 30-day free trial. No card required to start.

Why this email and not a sales push: the trial tells you in 24 hours whether your traffic actually fits. Long-context system prompts + repetitive codebase contexts + 50+ calls/hr → savings show up. Short one-shot prompts → no savings, you should not subscribe. We charge a flat subscription specifically so we can't game the savings number.

Honest disclosure on what this isn't: I shipped the v4 whitepaper this week with negative findings prominently displayed (velocity FAIL at single-function scope, TCO erosion of the $0/line framing). If you read the paper, you'll see we don't claim "10× faster" — we claim a specific 30-60% reduction on a specific class of traffic.

If it's worth 5 minutes to point your dev environment at proxy.credexai.org and see what we save, the trial is the fastest way to find out. If it's not worth 5 minutes, this email's already too long.

— John Bradley
Founder, CredexAI
hello@credexai.org

P.S. Source: github.com/CrunchyJohnHaven/cdxp · Whitepaper: credexai.org/whitepaper

---

## Template B — Cold technical (to a head of AI infra / principal engineer running agent traffic)

Subject: `30-60% off your Anthropic bill — drop-in, $50/mo, no % of savings`

Hi {Name},

I noticed {company / team} is building agent infrastructure on Anthropic. I built a thing this week that you can drop into a dev environment in 5 minutes and see if it saves you money.

CDXP Proxy: Anthropic-compatible API gateway. Replace `api.anthropic.com` with `proxy.credexai.org` in your SDK config. Auto-applies 4-breakpoint prompt caching + wire-format compression on long-context payloads. Forwards to Anthropic with your own API key — we never see your payment.

Flat $50/mo (Pulse) or $250/mo (Pulse Pro with custom codebook tuning). 30-day free trial. No card required.

Why a flat subscription instead of % of savings: % of savings creates perverse incentive (we'd want to inflate the "before" number). Flat = our incentive is to ship optimization that's actually worth the subscription. If it's not on your traffic, you should churn, and we should know.

The honest disclosure: works best on long-context, repetitive, codebase-heavy traffic. 50+ calls/hr to break the cache breakeven. Short one-shot traffic won't see meaningful savings.

The MVP is built on the open-source CDXP toolkit (Apache-2.0/MIT, ~4,200 LOC). Whitepaper publishes our negative findings — velocity FAIL at single-function scope, TCO erosion of the $0/line framing — so when you evaluate it, you can compare against an honest published baseline.

5-minute test: point a dev project at proxy.credexai.org for one day, check the `x-cdxp-savings-estimate-pct` response header.

— John Bradley · Founder, CredexAI · hello@credexai.org

Free trial: proxy.credexai.org
Source: github.com/CrunchyJohnHaven/cdxp

---

## Template C — Cold founder-to-founder

Subject: `built a thing for Anthropic-bill-optimization, would value your read`

Hi {Name},

You probably get a lot of "would love to hop on a quick call" emails. This isn't one.

I shipped CDXP Proxy this week — an Anthropic-compatible API gateway that auto-optimizes prompts for caching + compression. $50/mo flat. The pitch is: drop-in, 30-day free trial, savings header in every response so you can verify in real-time.

I'm emailing you specifically because {one specific reason — you wrote about LLM cost-optimization, your company runs agent infra, you're known for technical-honesty in launch posts, you have a specific perspective on this market}.

Two asks, in declining priority:

1. If you have 60 seconds and the URL is open, click it: proxy.credexai.org. Tell me whether the page makes sense in 60 seconds.

2. If you actually run Anthropic traffic that fits the profile (long context, repetitive, 50+ calls/hr), the free trial gives you a real measurement in 24 hours. If you don't, please don't subscribe — I'd rather have an honest non-fit signal.

The whitepaper (credexai.org/whitepaper) publishes our velocity FAIL and TCO erosion as headline findings, not buried in an appendix. That's the discipline I'm trying to build the company around. I'd value your read on whether the pitch lands or whether I'm still over-claiming.

Thanks for the time.

— John

---

## Outreach plan

- 10-20 names per template
- Send Tuesday morning Eastern
- Followups: 1 week, 3 weeks, then drop
- Target list (suggestions, not exhaustive): heads of AI infra at series-B-and-up startups, principal engineers at SaaS companies that ship LLM features, AI engineering newsletter authors (TLDR AI, Latent Space, AlphaSignal, The Sequence), heads of FinOps for LLMs at any company > 50 engineers, anyone John has interacted with technically in the past 6 months who fits the profile.

## What NOT to email

- Anthropic / OpenAI / Google directly (acquisition targets — handle via Koushik / different channel)
- Any current CredexAI customer prospects (different motion)
- Anyone in a regulated industry (healthcare / finance) without legal review of the proxy's data-flow implications first
