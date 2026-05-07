# LinkedIn post — CDXP launch

**Posts from John's account. I cannot post for you.**

Three variants. Pick one.

---

## Variant A — The launch post (lead with the negative finding)

I shipped something today and I want to start by telling you what it doesn't do.

CDXP is an Anthropic-compatible API proxy I built over the last week. You point your Anthropic SDK at it, you bring your own Anthropic key, and on long-context agent workloads it auto-applies prompt caching + wire-format compression to drop your bill 30-60%. $50/mo flat, 30-day free trial.

Here's what I learned along the way that most launch posts wouldn't tell you:

→ I ran a controlled 5-task experiment to test the "2× velocity" claim I started with. CDXP body-fill was 4.21× SLOWER than asking Sonnet directly at single-function scope. 60% test-pass vs 100% baseline. The architecture only pays at sustained throughput (4,400+ lines/month per team) — small scope, it loses cleanly.

→ The "$0 per line" framing I'd been quoting erodes once you count hardware amortization. At mid-team scale CDXP is actually $1,300/yr MORE expensive than Sonnet baseline.

→ The 130× compression headline was a single-tree dogfood number. On code I didn't write (FastAPI, Flask, Requests, SQLAlchemy) it's 3-6×.

Why am I telling you this? Because every other AI-tooling launch post claims "10× faster, 90% cheaper, revolutionary" and the numbers fall apart in the first hostile review. CDXP catches its own overclaims before shipping — and shipped 4 versions of the whitepaper getting more honest with each iteration.

What survived the hostile review: 100% strict-tool-use compliance measured (50/50, 15 seconds, $0.15). 4-breakpoint Anthropic prompt cache layout that delivers 86% dictionary-tax reduction at 50 calls/hr. Working open-source toolkit (Apache-2.0/MIT) that the proxy is built on.

If you run agent traffic on Anthropic and your bill has long-context system prompts or repetitive codebase contexts, the free trial will tell you in 24 hours whether this is worth $50/mo.

Free trial: proxy.credexai.org · Whitepaper: credexai.org/whitepaper · Source: github.com/CrunchyJohnHaven/cdxp

#AIengineering #LLMOps #Anthropic #FinOps #OpenSource

---

## Variant B — The honest founder post (lead with the journey)

A week ago I was claiming CDXP delivers 2× development velocity.

This morning I published the controlled experiment that says it doesn't — at least not at the scope I tested. CDXP body-fill was 4.21× SLOWER than asking Sonnet directly on five matched tasks. The architecture only pays at sustained throughput (4,400+ lines/month per team), and the "$0 per line" framing erodes once you count hardware amortization.

I shipped the negative finding as the v4 paper's headline, not as a footnote.

Here's what I learned:

1. **The honest publish is the moat.** Most agent-coordination vendors couldn't run a velocity experiment that fails and then publish the failure. The methodology that produces this self-discipline is more defensible than any specific number.

2. **The customer profile narrows when you measure honestly.** CDXP isn't for "anyone who uses LLMs." It's for: long-context inter-agent coordination at sustained throughput, where tokens-per-decision matter, and where the customer wants open-source + air-gappable + IP-retentive. That's a real customer profile, just smaller than the v1 paper claimed.

3. **The product had to ship anyway.** I built CDXP Proxy — Anthropic-compatible API proxy that auto-applies prompt caching + compression. $50/mo flat, 30-day free trial. Bring your own Anthropic key.

If you're running agent traffic and your bill has long-context patterns, the free trial will tell you in 24 hours whether the optimization is worth the subscription.

If you don't fit that profile, please don't subscribe. I'd rather have an honest churn signal than a paying customer who shouldn't be one.

proxy.credexai.org

---

## Variant C — The technical post (lead with the architecture)

I shipped CDXP Proxy this week — an Anthropic-compatible API gateway that's nothing fancy: auto-applies 4-breakpoint prompt caching, detects long-context blocks for cache_control, and forwards to Anthropic with the customer's own API key.

The interesting thing isn't the engineering (it's a Cloudflare Worker, ~400 LOC). It's the discipline.

The whitepaper that documents this stack (54 pages, 85 claim_ids) publishes every negative finding I encountered:

- Velocity experiment FAIL: 4.21× slower, 60% test-pass vs 100% baseline, at single-function scope (5 tasks measured)
- TCO erodes the "$0/line" framing: $1,300/yr MORE expensive than Sonnet at mid-team scale
- 130× compression on dogfood Python; 3-6× on third-party Python
- Wire-format pays a measurable token tax: 37% glyphs ≤2 tokens on Anthropic native (vs 58% on cl100k_base proxy)

What survived: 100% strict-tool-use compliance measured at scale (50/50, 15s, $0.15). 86% dictionary-tax reduction at 50 calls/hr via cache layout. Working open-source toolkit.

The proxy MVP makes one specific claim: 30-60% savings on long-context, repetitive Anthropic traffic. Flat $50/mo, no % of savings (which would create perverse incentive). 30-day free trial that tells you in 24 hours whether your traffic fits.

If you run agent infrastructure that fits this profile, try it. If you don't fit, don't subscribe — I'd rather have an honest churn signal than a misfit customer.

Whitepaper: credexai.org/whitepaper
Source: github.com/CrunchyJohnHaven/cdxp
Free trial: proxy.credexai.org

---

## Posting plan

- Pick one variant. Variant A is the most "launch-post" shape. Variant B is the most "founder-narrative" shape. Variant C is the most "engineer-talking-to-engineers" shape.
- Best timing: Tuesday or Wednesday morning Eastern.
- Tag relevant accounts: @anthropic, @AnthropicAI, @cognitionlabs, @replit, @cursor_ai, @philschmid (he runs the agent-benchmark compendium), @swyx (Latent Space), @hwchase17 (LangChain).
- Have John respond to every comment for the first 4 hours.
