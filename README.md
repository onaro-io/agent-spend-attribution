# Open Agent Spend Attribution (OASA)

**An open specification for attributing AI-agent spend to the agent, task, and cost object responsible for it.** Onaro Meridian is [FinOps for agentic AI](https://www.onaro.io/finops-for-agentic-ai): the system of record that attributes, controls and books what AI agents spend.

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

AI agents are already spending money — on model tokens, third-party APIs, compute, and increasingly on autonomous payment rails. Three kinds of record describe that spend, and none of them answers the question a finance team actually has:

- **Settlement** records (x402, card, wire) prove that money moved.
- **Billing** records (FOCUS-normalized invoices) state what a vendor charged.
- **Attribution** records — which agent spent it, on what task, for which cost object, and whether it produced value — have no standard at all.

OASA is that third layer. It defines a canonical record format that joins runtime telemetry, normalized billing, and payment settlement into a single auditable ledger row.

**Read the spec: [SPEC.md](SPEC.md)** · Canonical HTML version: <https://www.onaro.io/spec>

**Companion documents:** [OASA and FOCUS 1.4 mapping](docs/focus-mapping.md) (draft 0.1): column-by-column join between FOCUS Cost and Usage / Invoice Detail and OASA records. [OASA and FOCUS 1.5](docs/focus-1-5.md): the 1.5 release scope read against OASA 0.2.0.

## What OASA is not

- Not a payment protocol. It does not move money or replace x402.
- Not a billing format. It is additive to [FOCUS](https://focus.finops.org/), not a competitor.
- Not a telemetry standard. It maps to [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) rather than redefining them.

It is the join between those three.

## Design principles

- **Hub-and-spoke** — canonical middle, adapters at the edges.
- **Settlement-agnostic** — invoice, card, wire, and on-chain rails reconcile into the same spine.
- **Additive, never competing** — upstream specifications own their layers.
- **Partial records are valid** — every field outside the envelope is optional, so adapters emit what they know and reconcile later.
- **Additive-only within a major version.**

## Status

Version 0.1.3 — early public draft. The schema is expected to change based on implementation feedback. It is published openly so that the attribution layer gets defined in the open rather than inside one vendor's product.

Mapping tables were verified against upstream documentation on 2026-09-15. OpenTelemetry GenAI conventions are still experimental and may drift; corrections are welcome.

## Versions

| Version | Date | HTML |
| --- | --- | --- |
| v0.1.3 | 2026-10-22 | <https://oasaspec.org/spec/v0.1.3> |
| v0.1.2 | 2026-10-08 | <https://oasaspec.org/spec/v0.1.2> |
| v0.1.1 | 2026-09-15 | <https://oasaspec.org/spec/v0.1.1> |
| v0.1 | 2026-09-14 | <https://www.onaro.io/spec/v0.1> |

Pinned version URLs do not change. `https://oasaspec.org/` renders the current specification. Version 0.1 was not committed in this repository, so its HTML remains on `www.onaro.io` until that text is added here.

Schema files are served at their `$id` URLs, including `https://oasaspec.org/schema/0.1/oasa-record.schema.json` and `https://oasaspec.org/schema/0.1.3/oasa-record.schema.json`. The same site renders this specification, the [best-practices guide](docs/guides/attribution-best-practices.md), [The Agent Record](docs/guides/agent-record.md), the [FOCUS 1.4 mapping](docs/focus-mapping.md), [OASA and FOCUS 1.5](docs/focus-1-5.md), the [glossary](docs/glossary.md), and [Contributing](docs/contributing.md). DNS, the other-domain forwards, and the `www.onaro.io` redirects are in [Schema hosting](docs/schema-hosting.md).

## Guides

- [Attributing agent spend](docs/guides/attribution-best-practices.md) — which identity to use, the tag keys, what never goes in a tag, how to record provenance, and, for each platform, what to configure and what the bill can attribute.
- [The Agent Record](docs/guides/agent-record.md) — best practices for owning and accounting for AI agents. Published at [oasaspec.org/agent-record](https://oasaspec.org/agent-record). Brian Diamond, CC BY 4.0.
- [OASA and FOCUS 1.5](docs/focus-1-5.md) — how the FOCUS 1.5 release scope meets OASA 0.2.0. Published at [oasaspec.org/focus-1-5](https://oasaspec.org/focus-1-5/).

## Implementations

| Implementation | What it does | License |
| --- | --- | --- |
| [oasa-otel-exporter](https://github.com/onaro-io/oasa-otel-exporter) | OpenTelemetry Collector exporter. Turns `gen_ai.*` spans into OASA `usage` records and writes them to an NDJSON file or POSTs them as OASA batches to an HTTP endpoint. Version 0.1.0 follows the 0.1.2 agent-id row (`gen_ai.agent.id` → `agent_id`) and deterministic record IDs. The [0.1.3 mapping](SPEC.md#oasa--opentelemetry-genai) reads `agent_id` from `oasa.agent.id`. | Apache-2.0 |

Built something that emits or consumes OASA records? Open a pull request adding it here.

## Contributing

Corrections, mapping errors, and field proposals are welcome:

- **Open an issue** for anything wrong, missing, or ambiguous — especially an upstream attribute name that has drifted.
- **Open a pull request** against `SPEC.md` for concrete changes. Include the upstream source for any mapping you add or correct.
- **General comments:** hello@onaro.io

Implementation reports are the most useful contribution of all. If you have tried to map real agent spend with this schema, what broke is what the next version needs to fix.

## License

The specification text is licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) — free to use, adapt, and implement, with attribution. The JSON Schema (`schema/`), golden examples (`examples/`), and scripts (`scripts/`) are licensed [Apache-2.0](LICENSE-APACHE).

## Cite this specification

> Open Agent Spend Attribution (OASA) Specification, version 0.1.3. Onaro, 2026-09-14 (revised 2026-10-22). https://www.onaro.io/spec

## Background

The argument behind the specification: [The Missing Ledger](https://www.onaro.io/missing-ledger).

---

Published by [Onaro](https://www.onaro.io/) (BrianOnAI LLC). Onaro builds Meridian, a FinOps system of record for AI labor. The specification is published independently of that product and carries no dependency on it.
