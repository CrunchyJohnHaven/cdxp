# cdxp-mcp-server

> **Codebase-map compression + wire-format encoding + local-LLM body-fill for inter-agent coordination.**
>
> Drop-in MCP middleware. Lets any MCP-enabled agent (Claude Desktop, Cursor, Continue, Cline, Goose, ChatGPT) compress repo context 3-6× before sending to a frontier model, encode worker handoffs in a closed-vocabulary wire format, and expand metacode designs into source code at **$0 remote API cost** via local Ollama.

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

## What this server gives your agent

Four tools, all exposed via MCP:

| Tool | What it does | Typical savings |
|---|---|---|
| `cdxp_codemap_measure` | Compresses a local repo into a structured map (`@MOD`/`@FN`/`@TY`/`@CALL`) | 3–6× chars on third-party Python (FastAPI 5.9×, Flask 3.24×, Requests 3.69×, SQLAlchemy 4.46×); up to 130× on dense single-tree Python |
| `cdxp_compress_handoff` | Encodes inter-agent handoffs (audit findings, status reports, escalations) in CDXP wire format | ~1.6–1.8× input-token reduction on Anthropic native tokenizer; 100% strict-tool-use compliance (50/50 measured) |
| `cdxp_estimate_savings` | Side-by-side cost comparison on any Anthropic Messages API payload | Tells you BEFORE you commit |
| `cdxp_compile_metacode` | Mechanically compiles M1 metacode → skeleton source with invariant guards; optional local-Ollama body-fill | $0 marginal API cost (versus ~$0.04 / product M1 expansion at Sonnet rates) |

## Honest disclosures (read before installing)

CDXP is published under an **evidence-ledger discipline** that catches its own overclaims. Negative findings:

- **Velocity FAIL at single-function scope**: at 50–200 LOC scope, CDXP body-fill is **4.21× SLOWER** and **3.0× more expensive** than asking Sonnet directly. The architecture pays at sustained throughput (4,400+ lines/month per team), not at small scope.
- **TCO erodes the "$0 per line" framing**: once hardware amortization (~$0.05–$0.23/hr) and engineer time on M1 authoring (~$60K/yr at mid-team scale) are included, CDXP is roughly cost-competitive with Sonnet baseline at mid scale and slightly more expensive than Haiku at small volumes.
- **Wire format pays a measurable token tax**: 23/62 wire glyphs (37%) encode to ≤2 tokens on Anthropic native tokenizer; the `@->ROUTE` and `~PATH/` glyph families take 3–4 tokens each.

The full whitepaper with 85 claim_ids and reproducible benchmarks is at https://credexai.org/whitepaper.

## Install

### Via Smithery (recommended)

```bash
npm install -g @smithery/cli
smithery install cdxp --client claude
```

### Via pip

```bash
pip install cdxp-mcp-server
```

Then add to your MCP client config (e.g. Claude Desktop's `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "cdxp": {
      "command": "python3",
      "args": ["-m", "cdxp_mcp_server"],
      "env": {
        "CDXP_SCRIPTS_DIR": "/path/to/cdxp/scripts"
      }
    }
  }
}
```

### From source

```bash
git clone https://github.com/CrunchyJohnHaven/cdxp.git
cd cdxp
pip install -e cdxp-mcp-server
```

## Usage from Claude Desktop / Cursor / any MCP client

Once installed, your agent can call:

```
> Use cdxp_codemap_measure on /Users/me/myrepo. Then use the map context to answer:
> what's the architecture of the payment module, and what does it call?
```

The MCP client will invoke the tool, get back a ~100KB structured map (vs 13MB raw source), pass that as compressed context to its frontier model, and answer for cents instead of dollars.

## Reproduce the headline numbers

```bash
git clone https://github.com/CrunchyJohnHaven/cdxp.git
cd cdxp
python3 scripts/cdxp_benchmark.py --quick --out benchmark.json
```

Total cost: ~$10 of Anthropic API spend (live T2 + glyph battery), ~5 hours wall-clock. The `--quick` mode runs in 21 seconds for $0 and validates 20 distinct claim_ids.

## License

Apache 2.0. See `LICENSE`.

## Links

- White paper (54 pages, 85 claim_ids, includes velocity FAIL): [link in repo `deliverables/aiperf_pulse/whitepaper/v2/CDXP_Whitepaper_v4.pdf`]
- HAL leaderboard submission (queued): https://hal.cs.princeton.edu/
- Reach the maintainer: hello@credexai.org
