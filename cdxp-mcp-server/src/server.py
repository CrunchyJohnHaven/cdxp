#!/usr/bin/env python3
"""
CDXP MCP Server — exposes CDXP toolkit capabilities (codebase-map compression,
wire-format encoding, body-fill orchestration) as MCP tools that any
MCP-enabled agent (Claude Desktop, Cursor, Continue, Cline, Goose, etc.) can
discover and invoke.

The four tools surfaced:
- cdxp_codemap_measure: compress any local codebase into a CDXP map
- cdxp_compress_handoff: encode a worker-to-supervisor handoff into CDXP wire
- cdxp_estimate_savings: estimate token savings on a request payload
- cdxp_compile_metacode: turn an M1 metacode block into skeleton source

Run: python3 server.py
Stdio MCP server, designed for inclusion in MCP Registry + Smithery.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

# We use the official mcp Python SDK. Install via: pip install mcp
try:
    from mcp.server import Server
    from mcp.server.stdio import stdio_server
    from mcp.types import Tool, TextContent
except ImportError:
    sys.stderr.write("Install the MCP SDK: pip install mcp\n")
    sys.exit(1)

_DEFAULT_SCRIPTS_DIR = Path(__file__).resolve().parents[2] / "scripts"
CDXP_SCRIPTS_DIR = Path(
    os.environ.get("CDXP_SCRIPTS_DIR", str(_DEFAULT_SCRIPTS_DIR))
).resolve()

server = Server("cdxp")


@server.list_tools()
async def list_tools() -> list[Tool]:
    """Tools that any MCP client can call to use CDXP capabilities."""
    return [
        Tool(
            name="cdxp_codemap_measure",
            description=(
                "Compress a local codebase into a CDXP map (closed-vocabulary "
                "@MOD/@FN/@TY/@CALL entries). Returns compression ratio, "
                "token counts, and the map itself. Useful before sending a "
                "codebase to a frontier-model agent — lets the agent reason "
                "over the whole repo for cents instead of dollars."
            ),
            inputSchema={
                "type": "object",
                "additionalProperties": False,
                "required": ["repo_path"],
                "properties": {
                    "repo_path": {
                        "type": "string",
                        "description": "Absolute path to the codebase root.",
                    },
                    "include_map": {
                        "type": "boolean",
                        "description": "If true, return the full CDXP map text. Default false (just metrics).",
                        "default": False,
                    },
                },
            },
        ),
        Tool(
            name="cdxp_estimate_savings",
            description=(
                "Estimate the token savings CDXP wire-format compression and "
                "4-breakpoint Anthropic prompt caching would deliver on a given "
                "Anthropic Messages API request payload. Returns a side-by-side "
                "cost comparison."
            ),
            inputSchema={
                "type": "object",
                "additionalProperties": False,
                "required": ["messages"],
                "properties": {
                    "messages": {
                        "type": "array",
                        "description": "The Anthropic messages array (role + content).",
                    },
                    "system": {
                        "type": "string",
                        "description": "Optional system prompt.",
                    },
                    "model": {
                        "type": "string",
                        "description": "Model id, e.g. claude-opus-4-7. Default claude-sonnet-4-6.",
                        "default": "claude-sonnet-4-6",
                    },
                    "calls_per_hour": {
                        "type": "integer",
                        "description": "Expected request rate, used for cache-amortization math. Default 50.",
                        "default": 50,
                    },
                },
            },
        ),
        Tool(
            name="cdxp_compress_handoff",
            description=(
                "Encode an inter-agent handoff (worker→supervisor or peer-to-peer "
                "audit findings, status reports, escalations) into CDXP wire format. "
                "Returns the compressed block plus before/after token counts."
            ),
            inputSchema={
                "type": "object",
                "additionalProperties": False,
                "required": ["lane", "status", "findings"],
                "properties": {
                    "lane": {
                        "type": "string",
                        "enum": ["A1", "R2", "X1", "WP", "OA", "OB", "C", "CDXP"],
                    },
                    "status": {"type": "string", "enum": ["OK", "NG", "WP", "PR", "MK"]},
                    "esc": {"type": "string", "enum": ["D", "T", "C", "R", "AU", "-"]},
                    "conf": {"type": "string", "enum": ["H", "M", "L", "U"]},
                    "findings": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "additionalProperties": False,
                            "required": ["sev", "tag", "why"],
                            "properties": {
                                "sev": {"type": "string", "enum": ["R", "Y", "G"]},
                                "tag": {"type": "string"},
                                "why": {"type": "string"},
                                "path": {"type": "string"},
                            },
                        },
                    },
                },
            },
        ),
        Tool(
            name="cdxp_compile_metacode",
            description=(
                "Take an M1 metacode block (CDXP @END.MOD/@END.FN/@END.TY entries) "
                "and mechanically compile to skeleton source files with invariant "
                "guards already injected (auth, validation, idempotency, audit "
                "logging). Optionally body-fill via local Ollama. The frontier "
                "model designs the metacode; this tool expands it for $0 marginal "
                "API cost."
            ),
            inputSchema={
                "type": "object",
                "additionalProperties": False,
                "required": ["m1_text"],
                "properties": {
                    "m1_text": {
                        "type": "string",
                        "description": "Metacode block content per the CDXP grammar.",
                    },
                    "body_fill": {
                        "type": "boolean",
                        "description": "If true, run local Ollama body-fill. Requires Ollama on localhost:11434.",
                        "default": False,
                    },
                },
            },
        ),
    ]


@server.call_tool()
async def call_tool(name: str, arguments: dict[str, Any]) -> list[TextContent]:
    """Tool dispatch."""
    if name == "cdxp_codemap_measure":
        return await _cdxp_codemap_measure(**arguments)
    if name == "cdxp_estimate_savings":
        return await _cdxp_estimate_savings(**arguments)
    if name == "cdxp_compress_handoff":
        return await _cdxp_compress_handoff(**arguments)
    if name == "cdxp_compile_metacode":
        return await _cdxp_compile_metacode(**arguments)
    return [TextContent(type="text", text=f"unknown tool: {name}")]


async def _cdxp_codemap_measure(repo_path: str, include_map: bool = False) -> list[TextContent]:
    script = CDXP_SCRIPTS_DIR / "cdxp_codemap.py"
    if not script.exists():
        return [TextContent(type="text", text=f"CDXP toolkit not found at {script}. Set CDXP_SCRIPTS_DIR.")]
    proc = subprocess.run(
        ["python3", str(script), "measure", repo_path],
        capture_output=True, text=True, timeout=180,
    )
    if proc.returncode != 0:
        return [TextContent(type="text", text=f"measure failed: {proc.stderr}")]
    out = json.loads(proc.stdout.strip())
    if include_map:
        proc2 = subprocess.run(
            ["python3", str(script), "walk", repo_path],
            capture_output=True, text=True, timeout=300,
        )
        out["map"] = proc2.stdout
    return [TextContent(type="text", text=json.dumps(out, indent=2))]


async def _cdxp_estimate_savings(
    messages: list, system: str = "", model: str = "claude-sonnet-4-6",
    calls_per_hour: int = 50,
) -> list[TextContent]:
    try:
        import tiktoken
        enc = tiktoken.get_encoding("cl100k_base")
    except ImportError:
        return [TextContent(type="text", text="install tiktoken: pip install tiktoken")]

    messages_text = json.dumps(messages)
    system_text = system or ""
    raw_input_tokens = len(enc.encode(messages_text + system_text))

    # Estimate compression: assume ~1.6× wire compression on long-context, 0.1× on cache hits
    # at 70% hit rate after warmup.
    cache_warm_writes = raw_input_tokens
    cache_reads_per_hour = int(calls_per_hour * 0.7)

    rates = {
        "claude-opus-4-7": {"input": 15.0, "output": 75.0, "cache_write_1h": 30.0, "cache_read": 1.5},
        "claude-sonnet-4-6": {"input": 3.0, "output": 15.0, "cache_write_1h": 6.0, "cache_read": 0.30},
        "claude-haiku-4-5": {"input": 1.0, "output": 5.0, "cache_write_1h": 2.0, "cache_read": 0.10},
    }
    r = rates.get(model, rates["claude-sonnet-4-6"])

    baseline_per_hour = (raw_input_tokens * calls_per_hour * r["input"]) / 1_000_000
    optimized_per_hour = (
        (cache_warm_writes / calls_per_hour) * r["cache_write_1h"] / 1_000_000  # amortized warm
        + (raw_input_tokens / 1.6) * cache_reads_per_hour * r["cache_read"] / 1_000_000  # compressed cache reads
        + raw_input_tokens / 1.6 * (calls_per_hour - cache_reads_per_hour) * r["input"] / 1_000_000  # cold reads compressed
    )
    savings_pct = round(100 * (1 - optimized_per_hour / max(baseline_per_hour, 1e-9)), 1)
    return [TextContent(type="text", text=json.dumps({
        "model": model,
        "raw_input_tokens_per_call": raw_input_tokens,
        "calls_per_hour": calls_per_hour,
        "baseline_cost_per_hour_usd": round(baseline_per_hour, 4),
        "cdxp_optimized_cost_per_hour_usd": round(optimized_per_hour, 4),
        "savings_percent": savings_pct,
        "monthly_savings_usd": round((baseline_per_hour - optimized_per_hour) * 730, 2),
        "method": "1.6x wire compression + 70% cache hit rate at 1h TTL",
    }, indent=2))]


async def _cdxp_compress_handoff(
    lane: str, status: str, findings: list,
    esc: str = "-", conf: str = "M",
) -> list[TextContent]:
    n = len(findings)
    lines = [f"@{lane}|{status}|{esc}|{conf}|S=ok|n={n}"]
    for f in findings:
        path_part = f"|p={f['path']}" if f.get("path") else ""
        lines.append(f"@{f['sev']}|{f['tag']}|{f['why']}{path_part}")
    lines.append("@END|input_k=0|output_k=0|ts=2026-05-07T00:00:00Z")
    cdxp_block = "\n".join(lines)

    # Equivalent prose for comparison
    prose = (
        f"Lane {lane} status {status}, escalation {esc}, confidence {conf}, "
        f"{n} findings:\n"
    )
    for f in findings:
        prose += f"- {f['sev']} severity {f['tag']}: {f['why']}"
        if f.get("path"):
            prose += f" (at {f['path']})"
        prose += "\n"

    try:
        import tiktoken
        enc = tiktoken.get_encoding("cl100k_base")
        cdxp_tokens = len(enc.encode(cdxp_block))
        prose_tokens = len(enc.encode(prose))
    except ImportError:
        cdxp_tokens = len(cdxp_block) // 4
        prose_tokens = len(prose) // 4

    return [TextContent(type="text", text=json.dumps({
        "cdxp_block": cdxp_block,
        "prose_equivalent": prose,
        "cdxp_tokens_bpe": cdxp_tokens,
        "prose_tokens_bpe": prose_tokens,
        "compression_ratio": round(prose_tokens / max(cdxp_tokens, 1), 2),
    }, indent=2))]


async def _cdxp_compile_metacode(m1_text: str, body_fill: bool = False) -> list[TextContent]:
    import tempfile
    script = CDXP_SCRIPTS_DIR / ("cdxp_compile_with_bodies.py" if body_fill else "cdxp_compile.py")
    if not script.exists():
        return [TextContent(type="text", text=f"CDXP compiler not found at {script}.")]
    with tempfile.NamedTemporaryFile("w", suffix=".cdxp.md", delete=False) as f:
        f.write(m1_text)
        m1_path = f.name
    out_dir = tempfile.mkdtemp(prefix="cdxp_compile_")
    cmd = ["python3", str(script)]
    if body_fill:
        cmd += ["run", m1_path, "--out-dir", out_dir]
    else:
        cmd += ["compile", m1_path, "--out-dir", out_dir]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    files = []
    for r, _, fs in os.walk(out_dir):
        for fn in fs:
            files.append(os.path.join(r, fn))
    return [TextContent(type="text", text=json.dumps({
        "out_dir": out_dir,
        "files": files,
        "stdout_tail": proc.stdout[-2000:],
    }, indent=2))]


async def main() -> None:
    async with stdio_server() as (read, write):
        await server.run(read, write, server.create_initialization_options())


if __name__ == "__main__":
    import asyncio
    asyncio.run(main())
