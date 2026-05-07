# Stripe Payment Link config — CDXP Pulse / Pulse Pro

**Owner action: John (Stripe dashboard, ~15 min). No code change required.**

This config creates two Payment Links — one for the Pulse $50/mo subscription, one for Pulse Pro $250/mo. Both bill via Stripe Subscriptions (recurring).

---

## Step 1 — Create Product 1: CDXP Pulse

| Field | Value |
|---|---|
| Product name | `CDXP Pulse` |
| Description | `Anthropic-compatible API proxy with prompt-cache optimization. Bring your own Anthropic key. Unlimited optimization, savings dashboard, email support.` |
| Statement descriptor | `CDXP PULSE` |

## Step 2 — Create Price for CDXP Pulse

| Field | Value |
|---|---|
| Pricing model | **Recurring** |
| Billing period | Monthly |
| Price | **$50.00 USD/mo** |
| Tax behavior | Exclusive (Stripe Tax adds US sales tax on top) |
| Free trial | **30 days** |

## Step 3 — Create Payment Link for CDXP Pulse

| Field | Value |
|---|---|
| Product | (the one you just made) |
| Allow promotion codes | Yes |
| Collect customer info | **Email (required), Name (required), Company (optional)** |
| Custom field | `Anthropic API key prefix (last 6 chars only)` — text, optional. Helps us identify the customer's traffic in our usage logs without ever seeing the full key. |
| After payment | **Redirect to `https://proxy.credexai.org/welcome?email={CHECKOUT_SESSION_CUSTOMER_EMAIL}`** |
| Stripe Tax | **On** |

## Step 4 — Repeat for CDXP Pulse Pro

Same shape, but:
- Product name: `CDXP Pulse Pro`
- Description: `Pulse + custom codebook tuning + monthly review + escalation channel.`
- Price: **$250.00/mo**
- Same 30-day free trial.

## Step 5 — Configure webhook

In Stripe dashboard → Developers → Webhooks → Add endpoint:

| Field | Value |
|---|---|
| Endpoint URL | `https://proxy.credexai.org/stripe/webhook` |
| Events | `checkout.session.completed`, `customer.subscription.deleted`, `customer.subscription.updated` |

After creating the webhook, copy the signing secret and run:
```bash
cd cdxp-proxy
npx wrangler secret put STRIPE_WEBHOOK_SECRET
# paste the signing secret when prompted
```

## Step 6 — Copy URLs

After save, Stripe gives you two URLs (one per Payment Link). Paste them into:
- `cdxp-proxy/src/index.ts` (replace `STRIPE_LINK_PLACEHOLDER`)
- `cdxp-launch/announcements/*.md` (the launch posts)

Then redeploy: `npx wrangler deploy`.

## Verification

1. Stripe dashboard is in **LIVE mode** (top-right toggle, not Test).
2. One test transaction with your own card; refund from Stripe dashboard. Cost: ~$0.30 in Stripe processing fees you don't recover. Or use TEST mode with `4242 4242 4242 4242`.
3. Confirm webhook fires by completing test checkout — should see entry in Worker tail logs (`npx wrangler tail`).

---

*Source: cdxp-proxy/STRIPE_PAYMENT_LINK_CONFIG.md*
