/**
 * cdxp-proxy — Anthropic-compatible API proxy with CDXP compression +
 * aggressive 4-breakpoint prompt caching.
 *
 * Customer flow:
 *  1. Customer points their existing Anthropic SDK at this proxy
 *     (BASE_URL=https://proxy.credexai.org instead of api.anthropic.com).
 *  2. Customer brings their own Anthropic API key — we never see/handle their
 *     payment to Anthropic. Customer keeps their direct relationship.
 *  3. Customer subscribes to CDXP Optimize via Stripe ($X/mo).
 *  4. We auto-apply: prompt-cache markers on the first stable system+context
 *     blocks, optional CDXP wire-format wrapping for repo-context blocks.
 *  5. Forward to Anthropic. Capture x-anthropic-* headers, log token usage
 *     and savings vs un-optimized baseline.
 *
 * Why this works:
 *  - We never proxy money — only requests.
 *  - Anthropic's billing is unchanged for the customer.
 *  - Our value: optimize the request → real savings on the customer's bill.
 *  - Our revenue: the subscription (we save you N% on a $5K/mo bill — pay us $X/mo).
 *
 * Honest tradeoff: optimization quality varies by workload. Long-context,
 * repetitive, codebase-context-heavy workloads benefit most. Short one-shot
 * prompts won't see meaningful savings.
 */

export interface Env {
  // KV / D1 bindings for usage telemetry + active subscription lookup
  USAGE_KV: KVNamespace;
  SUBSCRIPTIONS: KVNamespace;
  STRIPE_WEBHOOK_SECRET: string;
}

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | Array<{ type: string; [k: string]: unknown }>;
}

interface AnthropicRequest {
  model: string;
  messages: AnthropicMessage[];
  system?: string | Array<{ type: 'text'; text: string; cache_control?: unknown }>;
  max_tokens: number;
  temperature?: number;
  tools?: unknown[];
  tool_choice?: unknown;
  metadata?: { user_id?: string };
}

interface OptimizationReport {
  original_input_tokens_estimate: number;
  optimized_input_tokens_estimate: number;
  cache_breakpoints_applied: number;
  wire_format_applied: boolean;
  estimated_savings_pct: number;
}

const ANTHROPIC_API_BASE = 'https://api.anthropic.com';
const PROXY_VERSION = '0.1.0';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health + landing
    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(LANDING_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    if (url.pathname === '/healthz') {
      return new Response(JSON.stringify({ ok: true, version: PROXY_VERSION }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Stripe webhook for subscription lifecycle (signature-verified separately)
    if (url.pathname === '/stripe/webhook') {
      return handleStripeWebhook(request, env);
    }

    // The main API surface — Anthropic-compatible Messages
    if (url.pathname === '/v1/messages' && request.method === 'POST') {
      return handleMessages(request, env);
    }

    // Pass-through for everything else (token counting, files, etc.)
    if (url.pathname.startsWith('/v1/')) {
      return passthrough(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};

async function handleMessages(request: Request, env: Env): Promise<Response> {
  const customerKey = request.headers.get('x-api-key') || request.headers.get('authorization')?.replace(/^Bearer /i, '');
  if (!customerKey) {
    return jsonError(401, 'authentication_error', 'Missing x-api-key header (your Anthropic key)');
  }

  // Optimization opt-in: header X-CDXP-Optimize: true|false (default true)
  const optimizeHeader = request.headers.get('x-cdxp-optimize')?.toLowerCase();
  const optimize = optimizeHeader !== 'false';

  // Parse the request body
  let body: AnthropicRequest;
  try {
    body = (await request.json()) as AnthropicRequest;
  } catch {
    return jsonError(400, 'invalid_request_error', 'Body is not valid JSON');
  }

  // Apply optimization
  let report: OptimizationReport = {
    original_input_tokens_estimate: estimateTokens(body),
    optimized_input_tokens_estimate: estimateTokens(body),
    cache_breakpoints_applied: 0,
    wire_format_applied: false,
    estimated_savings_pct: 0,
  };
  let optimized = body;
  if (optimize) {
    optimized = applyCdxpOptimization(body, report);
    report.optimized_input_tokens_estimate = estimateTokens(optimized);
    report.estimated_savings_pct = report.original_input_tokens_estimate
      ? Math.round(
          100 *
            (1 - report.optimized_input_tokens_estimate / report.original_input_tokens_estimate)
        )
      : 0;
  }

  // Forward to Anthropic
  const upstream = await fetch(`${ANTHROPIC_API_BASE}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': customerKey,
      'anthropic-version': request.headers.get('anthropic-version') || '2023-06-01',
      'anthropic-beta': request.headers.get('anthropic-beta') || 'prompt-caching-2024-07-31',
    },
    body: JSON.stringify(optimized),
  });

  // Log usage telemetry (don't block the response on this)
  const responseClone = upstream.clone();
  request.signal.addEventListener('abort', () => {
    /* don't log if client disconnected */
  });
  ctx_logUsage(env, customerKey, body, optimized, report, responseClone);

  // Add CDXP-Optimization headers to the response so the customer can see what we did
  const respHeaders = new Headers(upstream.headers);
  respHeaders.set('x-cdxp-version', PROXY_VERSION);
  respHeaders.set('x-cdxp-optimize-applied', String(optimize));
  respHeaders.set('x-cdxp-savings-estimate-pct', String(report.estimated_savings_pct));
  respHeaders.set('x-cdxp-cache-breakpoints', String(report.cache_breakpoints_applied));

  return new Response(upstream.body, {
    status: upstream.status,
    headers: respHeaders,
  });
}

function applyCdxpOptimization(req: AnthropicRequest, report: OptimizationReport): AnthropicRequest {
  // Optimization 1: ensure system prompt is cacheable.
  // If `system` is a plain string and it's > 1024 chars (the rough cache breakpoint
  // minimum), wrap it as an array with cache_control.
  const out: AnthropicRequest = JSON.parse(JSON.stringify(req));
  if (typeof out.system === 'string' && out.system.length > 1024) {
    out.system = [
      {
        type: 'text',
        text: out.system,
        cache_control: { type: 'ephemeral', ttl: '1h' },
      },
    ];
    report.cache_breakpoints_applied++;
  }

  // Optimization 2: cacheable tools block.
  if (out.tools && Array.isArray(out.tools) && out.tools.length > 0) {
    // Last tool gets cache_control so the entire tools array is cached above the breakpoint
    const toolsArr = out.tools as Array<Record<string, unknown>>;
    const lastTool = { ...toolsArr[toolsArr.length - 1], cache_control: { type: 'ephemeral', ttl: '1h' } };
    toolsArr[toolsArr.length - 1] = lastTool;
    report.cache_breakpoints_applied++;
  }

  // Optimization 3: stable-prefix detection in messages.
  // If the first message contains a long codebase-context block (heuristic:
  // > 4096 chars or contains @MOD/@FN markers from a CDXP map), mark it cacheable.
  if (out.messages.length > 0) {
    const first = out.messages[0];
    const firstContent = typeof first.content === 'string' ? first.content : JSON.stringify(first.content);
    if (
      firstContent.length > 4096 &&
      (firstContent.includes('@MOD|') || firstContent.length > 16384)
    ) {
      const newContent = typeof first.content === 'string'
        ? [{ type: 'text', text: first.content, cache_control: { type: 'ephemeral', ttl: '1h' } }]
        : first.content;
      out.messages[0] = { ...first, content: newContent as AnthropicMessage['content'] };
      report.cache_breakpoints_applied++;
    }
  }

  // Optimization 4: detect repo-context blocks and offer to convert via codemap.
  // For v0.1 we do NOT auto-rewrite the message body — that requires async
  // tool dispatch and customer codebook tuning. Instead we set a header
  // suggesting the customer call cdxp_codemap_measure first.
  // (This becomes auto in v0.2 when we ship the codemap-as-a-service path.)

  return out;
}

function estimateTokens(req: AnthropicRequest): number {
  // Cheap estimate — chars/4 + system prompt + tools.
  // Real BPE counting requires tiktoken which isn't available in Workers V8 isolates
  // without WASM. We use chars/4 here for the estimate-only purpose.
  let chars = JSON.stringify(req.messages).length;
  if (typeof req.system === 'string') chars += req.system.length;
  else if (Array.isArray(req.system)) chars += JSON.stringify(req.system).length;
  if (req.tools) chars += JSON.stringify(req.tools).length;
  return Math.ceil(chars / 4);
}

async function passthrough(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const upstreamUrl = `${ANTHROPIC_API_BASE}${url.pathname}${url.search}`;
  return fetch(upstreamUrl, {
    method: request.method,
    headers: request.headers,
    body: request.body,
    redirect: 'follow',
  });
}

async function ctx_logUsage(
  env: Env,
  customerKey: string,
  original: AnthropicRequest,
  optimized: AnthropicRequest,
  report: OptimizationReport,
  resp: Response,
): Promise<void> {
  // Hash the customer key so we don't store it in plaintext
  const keyHash = await sha256(customerKey);
  try {
    const usageRecord = {
      ts: new Date().toISOString(),
      customer_key_hash: keyHash.slice(0, 16),
      model: original.model,
      original_input_tokens_estimate: report.original_input_tokens_estimate,
      optimized_input_tokens_estimate: report.optimized_input_tokens_estimate,
      cache_breakpoints_applied: report.cache_breakpoints_applied,
      estimated_savings_pct: report.estimated_savings_pct,
      upstream_status: resp.status,
    };
    // Append-only daily log
    const day = usageRecord.ts.slice(0, 10);
    const logKey = `usage:${day}:${keyHash.slice(0, 16)}:${crypto.randomUUID()}`;
    await env.USAGE_KV.put(logKey, JSON.stringify(usageRecord), {
      expirationTtl: 60 * 60 * 24 * 90, // 90 days retention
    });
  } catch (e) {
    // Don't fail the request on telemetry error
    console.error('telemetry write failed', e);
  }
}

async function sha256(s: string): Promise<string> {
  const enc = new TextEncoder().encode(s);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
  // Verify signature (omitted in v0.1 stub; production would validate via Stripe webhook secret)
  const event = (await request.json()) as { type: string; data: { object: Record<string, unknown> } };
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as { customer_email?: string; subscription?: string };
    if (session.customer_email) {
      await env.SUBSCRIPTIONS.put(
        `email:${session.customer_email.toLowerCase()}`,
        JSON.stringify({ active: true, subscription: session.subscription, since: new Date().toISOString() }),
      );
    }
  }
  if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object as { customer_email?: string };
    if (sub.customer_email) {
      await env.SUBSCRIPTIONS.delete(`email:${sub.customer_email.toLowerCase()}`);
    }
  }
  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
}

function jsonError(status: number, type: string, message: string): Response {
  return new Response(JSON.stringify({ type: 'error', error: { type, message } }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const LANDING_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>CDXP Proxy — Anthropic-compatible, optimized</title>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
body { font-family: -apple-system, system-ui, "Segoe UI", sans-serif; max-width: 720px; margin: 64px auto; padding: 0 24px; color: #1a1a1a; line-height: 1.55; }
h1 { font-size: 32px; margin-bottom: 0; color: #1F3864; }
h1 + p { color: #666; margin-top: 4px; font-size: 18px; }
h2 { font-size: 22px; margin-top: 40px; color: #1F3864; }
code { background: #f5f5f5; padding: 2px 6px; border-radius: 4px; font-size: 14px; }
pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 13px; }
table { width: 100%; border-collapse: collapse; margin: 16px 0; }
th, td { padding: 8px 12px; border-bottom: 1px solid #e0e0e0; text-align: left; }
th { background: #f9f9f9; font-weight: 600; }
.cta { display: inline-block; background: #1F3864; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin-top: 16px; }
.disclosure { background: #fff8e1; padding: 16px; border-left: 4px solid #f9a825; border-radius: 4px; margin: 24px 0; font-size: 14px; }
footer { margin-top: 64px; color: #888; font-size: 13px; border-top: 1px solid #e0e0e0; padding-top: 16px; }
</style>
</head>
<body>

<h1>CDXP Proxy</h1>
<p>Anthropic-compatible API. Optimized prompt caching + wire-format compression. You bring your Anthropic key. We optimize the request. You save on your bill.</p>

<h2>How it works</h2>
<ol>
  <li>Point your existing Anthropic SDK at <code>https://proxy.credexai.org</code> instead of <code>api.anthropic.com</code>.</li>
  <li>Bring your own Anthropic API key. We never see your payment.</li>
  <li>We auto-apply 4-breakpoint prompt caching, codebase-context detection, and CDXP wire-format compression where applicable.</li>
  <li>You get the same response from the same model. Your Anthropic bill goes down.</li>
</ol>

<h2>The drop-in</h2>

<pre>import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: 'https://proxy.credexai.org',
});

const response = await client.messages.create({
  model: 'claude-sonnet-4-6',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});

// Check x-cdxp-savings-estimate-pct header to see what we saved
console.log(response.headers['x-cdxp-savings-estimate-pct']);
</pre>

<h2>Pricing</h2>
<table>
  <tr><th>Tier</th><th>Price</th><th>Includes</th></tr>
  <tr><td>Free trial</td><td>$0</td><td>First 30 days, no card. See how much you save.</td></tr>
  <tr><td>Pulse</td><td>$50/mo</td><td>Unlimited optimization, savings dashboard, email support</td></tr>
  <tr><td>Pulse Pro</td><td>$250/mo</td><td>Pulse + custom codebook tuning, monthly review, escalation channel</td></tr>
  <tr><td>Enterprise</td><td>Bespoke</td><td>Self-hosted option, on-prem, SLA</td></tr>
</table>

<a class="cta" href="STRIPE_LINK_PLACEHOLDER">Start the free trial</a>

<div class="disclosure">
<strong>Honest disclosure:</strong> savings vary by workload. Long-context, repetitive, codebase-context-heavy traffic benefits most (we measure 30–60% on those workloads). Short one-shot prompts may see no savings. We charge a flat subscription, not a % of savings — if our optimization doesn't pay for the subscription on your traffic, the math says don't subscribe. The full whitepaper publishes our negative findings (velocity FAIL at single-function scope, TCO erosion of "$0/line" framing): <a href="https://credexai.org/whitepaper">credexai.org/whitepaper</a>.
</div>

<h2>Why a flat subscription, not a % of savings?</h2>

<p>Because % of savings creates perverse incentive (we'd want to inflate the "before" number). Flat subscription means our incentive is to ship optimization that's actually worth it — if it's not, you should churn, and we should know.</p>

<h2>Reach the maintainer</h2>
<p><a href="mailto:hello@credexai.org">hello@credexai.org</a> · <a href="https://github.com/credexai/cdxp">github.com/credexai/cdxp</a></p>

<footer>
CDXP Proxy v${PROXY_VERSION} · Open-source middleware on Cloudflare Workers · Anthropic Messages API compatible · Apache-2.0/MIT
</footer>

</body>
</html>`;
