# CDXP Launch Runbook — what John flips, in order

**The system is built. These are the switches that need John's hand.** Total wall-clock: ~90 minutes if you do them in one sitting, plus a 24-hour propagation window for DNS.

---

## ☐ Step 0 — Sanity check (~5 min)

Open these to confirm everything is on disk:

```bash
ls /Users/johnbradley/CredexAI/cdxp-mcp-server/   # MCP server package
ls /Users/johnbradley/CredexAI/cdxp-proxy/        # Cloudflare Worker
ls /Users/johnbradley/CredexAI/cdxp-launch/       # Announcement drafts
```

You should see:
- `cdxp-mcp-server/`: `src/server.py`, `server.json`, `smithery.yaml`, `pyproject.toml`, `README.md`
- `cdxp-proxy/`: `src/index.ts`, `wrangler.toml`, `package.json`, `STRIPE_PAYMENT_LINK_CONFIG.md`, `README.md`
- `cdxp-launch/announcements/`: 4 files (HN, LinkedIn, email, Twitter)

If anything is missing, message me.

---

## ☐ Step 1 — Create / push the public GitHub repo (~10 min)

```bash
cd /Users/johnbradley/CredexAI
gh repo create credexai/cdxp --public --source=. --push --description "Codebase-map compression + wire-format encoding + local-LLM body-fill for inter-agent coordination. Apache-2.0 / MIT."

# OR if the repo already exists:
git remote add github git@github.com:credexai/cdxp.git
git push github main
```

The MCP Registry submission requires a public GitHub repo — this is the gate. Verify https://github.com/credexai/cdxp resolves.

---

## ☐ Step 2 — Publish the MCP server to PyPI (~10 min)

The MCP Registry hosts metadata, not artifacts. The package needs to live on PyPI first.

```bash
cd /Users/johnbradley/CredexAI/cdxp-mcp-server
python3 -m pip install --upgrade build twine
python3 -m build
python3 -m twine upload dist/*
# (you'll need a PyPI account + API token; create at pypi.org if you don't have one)
```

Verify https://pypi.org/project/cdxp-mcp-server/ resolves with version 0.1.0.

---

## ☐ Step 3 — Submit to the official MCP Registry (~10 min)

```bash
# Install the publisher CLI
npm install -g @modelcontextprotocol/mcp-publisher

cd /Users/johnbradley/CredexAI/cdxp-mcp-server

# Authenticate via GitHub
mcp-publisher login

# Validate the server.json
mcp-publisher validate

# Publish
mcp-publisher publish
```

Verify https://registry.modelcontextprotocol.io/v0/servers?search=cdxp returns our entry.

---

## ☐ Step 4 — Submit to Smithery (~10 min)

```bash
npm install -g @smithery/cli

cd /Users/johnbradley/CredexAI/cdxp-mcp-server

# Authenticate (uses your Smithery account; create at smithery.ai if needed)
smithery login

# Publish the bundle
smithery mcp publish smithery.yaml -n credexai/cdxp
```

Verify https://smithery.ai/server/credexai/cdxp resolves.

---

## ☐ Step 5 — Deploy the proxy to Cloudflare Workers (~15 min)

```bash
cd /Users/johnbradley/CredexAI/cdxp-proxy
npm install
npx wrangler login

# Create KV namespaces (one-time)
npx wrangler kv:namespace create USAGE_KV
npx wrangler kv:namespace create SUBSCRIPTIONS

# IMPORTANT: copy the IDs printed by the above commands into wrangler.toml
# (replace REPLACE_WITH_USAGE_KV_ID and REPLACE_WITH_SUBSCRIPTIONS_KV_ID)

# Deploy
npx wrangler deploy
```

Note the Worker URL printed (something like `https://cdxp-proxy.<your-subdomain>.workers.dev`). Test: `curl https://cdxp-proxy.<your-subdomain>.workers.dev/healthz` should return `{"ok":true,"version":"0.1.0"}`.

---

## ☐ Step 6 — Custom domain (~10 min for setup, 24h for full DNS propagation)

In Cloudflare dashboard for credexai.org:
1. DNS → Records → Add CNAME: name `proxy`, target `cdxp-proxy.<your-subdomain>.workers.dev`, proxy enabled.
2. Workers Routes → Add route: `proxy.credexai.org/*` → cdxp-proxy.

Test in 5 min: `curl https://proxy.credexai.org/healthz` should return same JSON.

---

## ☐ Step 7 — Stripe Payment Links (~15 min)

Follow `cdxp-proxy/STRIPE_PAYMENT_LINK_CONFIG.md` exactly. Two products: Pulse $50/mo and Pulse Pro $250/mo. Both with 30-day free trial. Configure the webhook to `https://proxy.credexai.org/stripe/webhook`.

Copy the resulting Payment Link URLs and:
1. Update `cdxp-proxy/src/index.ts` (replace `STRIPE_LINK_PLACEHOLDER`).
2. Update `cdxp-launch/announcements/*.md` (every file references the trial URL).
3. Redeploy: `cd /Users/johnbradley/CredexAI/cdxp-proxy && npx wrangler deploy`.

```bash
# Set the Stripe webhook signing secret on the Worker
cd /Users/johnbradley/CredexAI/cdxp-proxy
npx wrangler secret put STRIPE_WEBHOOK_SECRET
# paste the secret from the Stripe webhook dashboard when prompted
```

---

## ☐ Step 8 — Pre-launch verification (~10 min)

```bash
# 1. Health check
curl https://proxy.credexai.org/healthz
# Expected: {"ok":true,"version":"0.1.0"}

# 2. Landing page renders
open https://proxy.credexai.org/
# Expected: the landing HTML with pricing table

# 3. End-to-end proxy test (use your own Anthropic key)
curl -X POST https://proxy.credexai.org/v1/messages \
  -H "x-api-key: YOUR_ANTHROPIC_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 50,
    "messages": [{"role":"user","content":"Reply OK."}]
  }' -i
# Expected: 200 + Anthropic response + x-cdxp-* headers in response
```

If all 3 pass: ready to launch.

---

## ☐ Step 9 — Launch (~30 min of John time, then ongoing engagement)

In this order:

1. **HN Show post** (Tuesday/Wednesday 7-9 AM Pacific). Use the body in `cdxp-launch/announcements/01_hn_show.md`. Reply to every comment for the first 4 hours.
2. **Twitter / X thread** (immediately after HN post lands; same 9 AM ET window). Use `cdxp-launch/announcements/04_twitter_thread.md`. Pin for 48 hours.
3. **LinkedIn post** (same morning). Use Variant A from `cdxp-launch/announcements/02_linkedin.md`.
4. **Cold email outreach** (10-20 names, sent in batches over the next 3 days). Use templates in `cdxp-launch/announcements/03_email_outreach.md`. Personalize the `{specific reason}` slot for each recipient.
5. **Reply to every signup within 24 hours** with a personalized welcome.

---

## ☐ Step 10 — First-week metrics to watch

Log into Cloudflare Workers dashboard daily for:
- Request count (proxy traffic)
- Error rate (should be near-zero; we're a thin layer)
- Cold-start latency (Workers should stay <50ms)

Log into Stripe dashboard daily for:
- Trial signups
- Trial-to-paid conversion (should see first conversion 30 days post-launch if model is right)
- Refund requests (treat as signal — investigate every one)

Log into MCP Registry / Smithery weekly for:
- Install count
- GitHub stars on credexai/cdxp

---

## What I (Haven) need from you to keep moving

- Tell me when each step is done so the todo list stays accurate.
- Forward any technical questions from launch comments — I'll draft replies.
- Forward the first 5 customer signups (anonymized — just their domain + traffic profile if shared) — I'll start the savings-measurement work.
- Don't engage refunds in anger; I'll draft the response template after we see the first one.

---

## What's NOT in this runbook

- Marketing budget (Google Ads, sponsorships) — we're not buying attention; we're earning it via the honest publish.
- Press / journalist outreach — not yet. Comes in week 3 once we have measured customer-savings data.
- Acquisition outreach (Koushik track) — separate motion. The launch creates the customer-revenue signal; the acquisition pitch follows.

---

*Runbook revision: 2026-05-07. If something's broken, message me with the specific error and I'll fix.*
