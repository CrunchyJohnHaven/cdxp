# Twitter / X thread — CDXP launch

**Posts from John's account. I cannot post for you.**

10-tweet thread, optimized for the AI engineering audience. Best timing: Tuesday-Wednesday 9 AM ET.

---

**1/**
I shipped a thing today.

CDXP Proxy: Anthropic-compatible API gateway that auto-applies 4-breakpoint prompt caching + wire-format compression. Drop into your SDK in one config change. Bring your own Anthropic key. $50/mo flat.

🧵

**2/**
Why a thread instead of just a launch post: I want to lead with the negative findings. Most AI tooling launches don't.

Here's what didn't work in the v1 of this product:

**3/**
The "2× velocity" claim I started with — I ran a controlled 5-task experiment.

CDXP body-fill was 4.21× SLOWER than asking Sonnet directly. 60% test-pass vs 100% baseline. Single-function scope (50-200 LOC).

The architecture only pays at sustained throughput. Small scope, it loses.

**4/**
The "$0 per line" framing — I built a TCO model. At mid-team scale (25 engineers, 10K lines/month codegen), CDXP is $1,300/yr MORE expensive than Sonnet baseline once you count hardware amortization.

Break-even vs Sonnet: 4,400 lines/month per team. Vs Haiku: 13,000.

**5/**
The 130× compression headline — that was a single-tree dogfood number on the toolkit's own Python.

On code I didn't write (FastAPI, Flask, Requests, SQLAlchemy): 3.24× to 5.90×. Median 4.08×. Real, but smaller.

**6/**
What survived the hostile-review:

— 100% strict-tool-use compliance measured (50/50 in 15 seconds for $0.15)
— 86% dictionary-tax reduction at 50 calls/hr via 4-bp cache layout
— Working open-source toolkit, Apache-2.0/MIT, 4,200 LOC

**7/**
The proxy MVP makes ONE claim:

30-60% savings on long-context, repetitive, codebase-heavy Anthropic traffic.

Not "10× faster." Not "revolutionary." Not "the future of AI engineering."

Just: drop the URL into your config, run for 24 hours, see if your bill goes down.

**8/**
Why flat $50/mo and not % of savings?

% of savings creates perverse incentive — I'd want to inflate the "before" number.

Flat = my incentive is to ship optimization that's actually worth the subscription on your traffic. If it's not, you should churn and I should know.

**9/**
Honest about what this isn't:

— Not Cognition Devin (no SWE-bench scores, no enterprise customers)
— Not Aider (different layer — IDE-side vs pipeline middleware)
— Not Magic.dev's 100M-token context (different mechanism)

It's a 30-60% optimization on a specific class of traffic. That's all.

**10/**
If you run agent infra on Anthropic with long-context system prompts or repetitive codebase contexts, the trial tells you in 24 hours whether this is worth $50.

If you don't fit, please don't subscribe.

🔗 proxy.credexai.org
📄 credexai.org/whitepaper
💻 github.com/CrunchyJohnHaven/cdxp

---

## Mentions to consider including

In the relevant tweet (don't stack them all):
- Tweet 6: @anthropic
- Tweet 7: @swyx @latent_space @philschmid
- Tweet 9: @cognitionlabs @cursor_ai @replit @magicdotdev (only if positioning as composable, not competitive)
- Tweet 10: @halevals (the Holistic Agent Leaderboard) — they amplify cost-aware tooling

## Engagement plan

- Pin the thread for 48 hours
- Reply to every quote-tweet within 30 min for the first 4 hours
- If a major account engages, reply with specific data not generic thanks
- DM the people who sign up in the first 24 hours with a personalized welcome
