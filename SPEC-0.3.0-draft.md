# Open Agent Spend Attribution (OASA) Specification

**Version 0.3.0-draft** · Initial public draft 2026-09-14 · Draft 2026-12-18
Published by Onaro (BrianOnAI LLC) · Licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

This is a draft. The current specification on oasaspec.org remains [OASA 0.2.0](https://oasaspec.org/spec/v0.2.0). This text is additive: no 0.2.0 field is renamed or removed.

Draft HTML: <https://oasaspec.org/spec/v0.3.0-draft/>
Current version: <https://oasaspec.org/spec>
Pinned 0.2.0: <https://oasaspec.org/spec/v0.2.0>

---

## Abstract

OASA defines a canonical record format that attributes AI-agent resource consumption and spend to agent identity, task, and cost object, and joins runtime telemetry, normalized billing, and payment settlement into a single auditable ledger row. It is designed to interoperate with OpenTelemetry GenAI semantic conventions (telemetry), the FOCUS specification (billing), and x402 payment-rail records (settlement). It is not a payment protocol and not a billing format; it is the join between them.

Partial records are valid. Every field outside the envelope is optional so adapters can emit what they know and reconcile later. Within a major version, the schema is additive-only.

## Design principles

- Hub-and-spoke: canonical middle, adapters at the edges.
- Settlement-agnostic: invoice, card, wire, and on-chain rails reconcile into the same spine.
- Additive to FOCUS and OpenTelemetry — never competing with them.
- Envelope required; all other groups optional so partial records remain valid.
- Versioned; additive-only within a major version.

## The three-layer model

```
        ┌───────────────────────────────┐
        │  Telemetry — OTel GenAI       │
        └───────────────┬───────────────┘
                        │  trace_id
        ┌───────────────┴───────────────┐
        │  Attribution — OASA           │
        │  (canonical)                  │
        └───────────────┬───────────────┘
                        │  invoice_id + source_record_id
                        │  settlement_ref
        ┌───────────────┴───────────────┐
        │  Billing — FOCUS              │
        │  + Settlement — x402          │
        └───────────────────────────────┘
```

Join keys on the edges; attribution in the middle.

---

## Record schema v0.1.3

### Group 1 — Envelope (required)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `record_id` | string (UUIDv7) | Yes | Globally unique record identifier. Adapters with a stable source key SHOULD derive it deterministically (see Deterministic record IDs) so that a retried export produces the same ID. |
| `record_type` | enum: `usage` \| `charge` \| `settlement` \| `allocation` \| `outcome` \| `mapping` | Yes | One row = one event class. `mapping` binds a native identifier to common attribution fields for a validity window. |
| `schema_version` | string | Yes | Schema version string; `"0.1"` for this draft. |
| `occurred_at` | timestamp (RFC 3339, UTC) | Yes | When the event happened. |
| `recorded_at` | timestamp (RFC 3339, UTC) | Yes | When the record was ingested. |
| `source_system` | string | Yes | e.g. `otel-collector`, `openai-billing`, `x402-facilitator`. |
| `source_record_id` | string | Yes | Key in the source system. |
| `currency` | string | Yes | ISO 4217, or CAIP-19 asset ID for on-chain assets. |

`source_system` = `otel-collector` is the value emitted by [oasa-otel-exporter](https://github.com/onaro-io/oasa-otel-exporter), an OpenTelemetry Collector exporter that turns GenAI spans into OASA `usage` records.

### Group 2 — Agent identity

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `agent_id` | string | No | Stable internal agent ID. |
| `agent_name` | string | No | Human-readable agent name. |
| `agent_version` | string | No | Agent build or prompt version. |
| `agent_owner` | string | No | Team or principal accountable. |
| `parent_agent_id` | string | No | Parent in a sub-agent chain. |
| `agent_framework` | string | No | e.g. `langgraph`, `crewai`, `custom`. |
| `identity_scheme` | enum: `internal` \| `erc8004` \| `other` | No | How external identity is named. |
| `external_identity_ref` | string | No | e.g. ERC-8004 registration reference. |

### Group 3 — Task & session context

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `session_id` | string | No | Runtime session identifier. |
| `trace_id` | string | No | W3C Trace Context / OpenTelemetry trace id. |
| `span_id` | string | No | Span id within the trace. |
| `task_id` | string | No | Org-defined task identifier. |
| `task_type` | string | No | Free taxonomy; org-defined. |
| `workflow_id` | string | No | Workflow or pipeline id. |
| `trigger` | enum: `human` \| `scheduled` \| `agent` \| `event` | No | What started the run. |
| `initiating_principal` | string | No | Human or agent that authorized the run. |

### Group 4 — Consumption

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `provider` | string | No | Model or API provider. |
| `service` | string | No | Service product name. |
| `model` | string | No | Model identifier. |
| `operation` | enum: `chat` \| `completion` \| `embeddings` \| `tool_call` \| `inference` \| `storage` \| `api_call` \| `other` | No | Operation class. |
| `input_tokens` | integer | No | Input token count. |
| `output_tokens` | integer | No | Output token count. |
| `cached_tokens` | integer | No | Cached / reused tokens when reported. |
| `reasoning_tokens` | integer | No | Reasoning tokens when reported. |
| `unit_type` | enum: `tokens` \| `requests` \| `seconds` \| `gb` \| `custom` | No | Unit of consumption. |
| `units_consumed` | decimal | No | Quantity in `unit_type`. |
| `tool_name` | string | No | Tool invoked, if any. |
| `request_count` | integer | No | Request count for the event. |

### Group 5 — Cost

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `list_cost` | decimal | No | List price; mirrors FOCUS `ListCost` semantics. |
| `billed_cost` | decimal | No | Billed amount; mirrors FOCUS `BilledCost`. |
| `effective_cost` | decimal | No | Effective cost after discounts; mirrors FOCUS `EffectiveCost`. |
| `cost_source` | enum: `measured` \| `rated` \| `invoiced` \| `allocated` | No | How cost was derived. `allocated` means the cost was assigned from a shared cost by an allocation rule rather than metered, rated, or invoiced for this record. |
| `pricing_ref` | string | No | Price-sheet row ID. |
| `invoice_id` | string | No | Vendor invoice identifier. |
| `focus_charge_ref` | string | No | Pointer into a FOCUS dataset row. |

### Group 6 — Allocation

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `cost_center` | string | No | Cost center or department. |
| `project_id` | string | No | Project identifier. |
| `customer_id` | string | No | Customer or account identifier. |
| `product_line` | string | No | Product line. |
| `environment` | enum: `prod` \| `staging` \| `dev` \| `other` | No | Runtime environment. |
| `tags` | map<string,string> | No | Free-form tags. |
| `allocation_method` | enum: `direct` \| `rule` \| `split` | No | How cost was allocated. |
| `allocation_rule_id` | string | No | Rule that produced the allocation. |
| `split_fraction` | decimal (0–1) | No | Share of a split allocation. |
| `attribution` | attribution | No | Per-field provenance for `agent_id`, `agent_owner`, `cost_center`, and `project_id`. Present only alongside at least one of those fields. Each entry has `method`, `source_system`, `identity_type`, and `identity_value`. See Attribution. |
| `attribution_unattributed_reason` | enum: `no_identity` \| `identity_not_mapped` \| `tag_missing` \| `seat_without_owner` \| `not_on_bill` \| `mapping_conflict` | No | Why none of the four common attribution fields is set. MUST be absent when any of them is set. A producer that attributes a record and sets none of the four MUST set this. A record MAY omit it. |
| `attribution_identity_type` | string | No | On a `mapping` record, the native identifier name. MUST be absent on every other record type. |
| `attribution_identity_value` | string | No | On a `mapping` record, the native identifier value. MUST be absent on every other record type. |
| `valid_from` | timestamp (RFC 3339, UTC) | No | On a `mapping` record, inclusive start of the window. MUST be absent on every other record type. |
| `valid_to` | timestamp (RFC 3339, UTC) | No | On a `mapping` record, exclusive end of the window. Absent means still in force. MUST be absent on every other record type. |

### Group 7 — Settlement join

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `settlement_rail` | enum: `invoice` \| `card` \| `ach` \| `wire` \| `x402` \| `other_onchain` | No | How money moved. |
| `settlement_network` | string | No | CAIP-2 chain ID where applicable. |
| `settlement_asset` | string | No | CAIP-19 asset identifier. |
| `settlement_amount` | decimal | No | Settled amount. |
| `settlement_ref` | string | No | Tx hash, statement line, or remittance ID. |
| `settled_at` | timestamp | No | Settlement timestamp. |
| `reconciliation_status` | enum: `unmatched` \| `matched` \| `partial` \| `disputed` | No | Join status against billing/telemetry. |

### Group 8 — Control & governance

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `budget_id` | string | No | Budget that constrained or funded the spend. |
| `policy_id` | string | No | Policy identifier. |
| `authorization_ref` | string | No | Mandate / verifiable-intent credential ID. |
| `approval_type` | enum: `policy_auto` \| `pre_authorized` \| `human_approved` | No | How spend was authorized. |

### Group 9 — Outcome (optional, forward-looking)

Outcome capture is intentionally minimal in v0.1; it exists so cost-per-outcome queries have a landing zone.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `outcome_event_id` | string | No | Linked outcome event. |
| `outcome_type` | string | No | Outcome class (org-defined). |
| `outcome_value` | decimal | No | Numeric outcome value. |
| `outcome_unit` | string | No | Unit for `outcome_value`. |
| `business_metric_ref` | string | No | Pointer to a business metric definition. |

---

## Attribution

`agent_id`, `agent_owner`, `cost_center`, and `project_id` are the common attribution fields. Each stays optional and keeps the definition in its field group. This section says how a producer records the source of each field, the order of sources, and how a native identifier becomes one of those fields.

`customer_id`, `product_line`, `environment`, `tags`, task, session, and trace fields stay on the record. They are not common attribution fields and they do not get an `attribution` entry. Setting `customer_id` alone does not clear `attribution_unattributed_reason`.

### Per-field provenance

`attribution` is an object. Its keys are common fields. Each value has four members:

| Member | Meaning |
| --- | --- |
| `method` | `declared`, `manual`, `mapped`, `inherited`, or `rule`. |
| `source_system` | The system that minted the native identity. This is distinct from the envelope `source_system`, which is who emitted the OASA record, and from `provider`, which is the model provider. |
| `identity_type` | The native identifier name. Form below. |
| `identity_value` | The native identifier value. For a convention tag or label, this is the tag key. The tag's value is the common field. |

When `attribution` is present, its keys MUST be exactly the common fields that are set on the record, and each entry MUST include all four members. A lower-precedence source MAY fill a field a higher-precedence source left empty, and that field gets its own entry.

A record MAY omit `attribution`. Every 0.1.2 record omits it and remains valid. Producers of new attributed records SHOULD include it whenever a common field is set.

`attribution_unattributed_reason` is record-level. It MUST be absent when any common field is set. There is no per-field unattributed method. A producer that attributes a record and sets none of the four common fields MUST set the reason. A record MAY omit the reason; 0.1.2 records that name no common field omit it and remain valid.

### Methods

| Method | Meaning |
| --- | --- |
| `declared` | The source stated this field. No mapping record was consulted. A convention-key tag or label already on a billing row is declared: `identity_type` is the tag mechanism, and `identity_value` is the tag key. An accepted alias is declared the same way, and `identity_value` is the key that was on the row. An `oasa.*` span attribute is declared: `identity_type` is the attribute name and `identity_value` is the attribute value. A provider id copied straight into the common field of the same meaning is declared: `identity_type` is the platform identity type and `identity_value` is that id. |
| `manual` | A person assigned this field. `identity_type` is `oasa.manual`. `identity_value` is the ticket or actor id recorded for the assignment. |
| `mapped` | A mapping record translated one native identifier into this field. `identity_type` and `identity_value` are the native pair that matched, and the mapping's validity window contained this record's `occurred_at`. `mapped` is recorded only when a mapping record supplied the field. |
| `inherited` | This field was copied from another OASA record. `identity_type` names that parent (`oasa.trace_id` or `oasa.record_id`). A tag the provider already copied onto the billing row is `declared`. |
| `rule` | An allocation rule assigned this field. `allocation_rule_id` MUST be that rule. `identity_type` is `oasa.allocation_rule` and `identity_value` equals `allocation_rule_id`. |

`cost_source` says how the money was derived. `allocation_method` says how a split was calculated. `method` says how the actor and the cost object were chosen.

### Resolution order

Each common field is resolved on its own. The first source that supplies that field sets it:

1. `declared`
2. `manual`
3. `mapped`
4. `inherited`
5. `rule`
6. `unattributed`

`unattributed` applies to the record only when none of the four fields was set.

A manual assignment overrides `mapped`, `inherited`, and `rule` for the fields it names. A field already stored as one of those three MAY be replaced by a manual assignment; its provenance becomes `manual`.

A declared value on a stored record is left as declared. To correct it, publish an allocation record, or a charge with `tags.adjustment` = `true` as the FOCUS mapping describes for `ChargeCategory = Adjustment`. The new record carries its own per-field provenance.

A usage record and the charge that bills it stay two records. They join on `trace_id` when both have one. Inheritance MAY fill a field the charge left empty. It does not replace a field the charge declared.

When two mapping records match the same identity type, the same value, and overlapping windows, neither is applied. If the record then has no common field, the reason is `mapping_conflict`. If another field was set, the conflicted field stays empty and the record-level reason stays absent. Publishers SHOULD treat overlapping windows for one pair as an invalid mapping set.

`occurred_at` selects the mapping. A mapping that changes later does not rewrite a record whose `occurred_at` is already inside an earlier window.

### Unattributed reasons

Closed enum. A new reason is a minor spec revision. The reason is set only when none of the four common fields is set.

| Reason | When it is used |
| --- | --- |
| `no_identity` | No native identifier and no declared common field. |
| `identity_not_mapped` | A native identifier is present, and no mapping record covers that type and value at `occurred_at`. |
| `tag_missing` | The billing channel is a tag or label, and no convention key and no accepted alias is present. |
| `seat_without_owner` | The native identity is a person or a seat, and no mapping assigns an `agent_owner` or `cost_center`. |
| `not_on_bill` | This is a charge. The only identity sits on request metadata, a gateway log, or a span, and there is no join key to the record that holds it. |
| `mapping_conflict` | Two mapping records cover the same identity at `occurred_at`, and applying neither leaves the record with no common field. |

### Mapping records

A `mapping` record says: this native identifier means these common fields, from this time to this time. It carries the envelope. `occurred_at` is when the mapping was recorded. `valid_from` is when it takes effect.

| Field | Normative strength | Role |
| --- | --- | --- |
| `attribution_identity_type` | SHOULD | Native identifier name. |
| `attribution_identity_value` | SHOULD | Native value. |
| `valid_from` | SHOULD | Inclusive start. |
| `valid_to` | MAY | Exclusive end. Absent means still in force. |
| One or more of `agent_id`, `agent_owner`, `cost_center`, `project_id` | SHOULD | Fields the identifier maps to. `customer_id` MAY be set. It is not required. |

`attribution` and `attribution_unattributed_reason` MUST be absent on a mapping record. `attribution_identity_type`, `attribution_identity_value`, `valid_from`, and `valid_to` MUST be absent on every other record type. On those records the identity pair lives inside the per-field entry.

The envelope stays the only schema-required group. A partial mapping still validates. Receivers MAY refuse to apply a mapping that lacks a type, a value, or `valid_from`.

Applying a mapping fills each still-empty target field with `method` = `mapped`, the mapping's identity pair, and `source_system` set to the system that minted that identity. A field already declared is left declared. A manual assignment for that field wins over the mapping.

### Identity type names

`identity_type` is a string, not a closed enum. Receivers MUST match the names below as case-sensitive strings. Unknown types are allowed. They match a row only when a mapping record uses them.

Form: lowercase segments separated by dots. Each segment starts with a letter and otherwise contains `[a-z0-9_]`.

The initial vocabulary, by the shape of the native identity. Platform grain is recorded in [Attribution identity by platform](docs/research/attribution-identity-by-platform.md).

| Pattern | Identity type | What a producer writes |
| --- | --- | --- |
| Account partition | `anthropic.workspace_id` | `project_id` is `declared` when that id is the organization's project. Other common fields come from a mapping record. A null workspace id is `no_identity`. |
| Account partition | `anthropic.api_key_id` | A mapping record MAY set `agent_id`. |
| Account partition | `openai.project_id` | `project_id` is `declared` when that id is the organization's project. |
| Account partition | `openai.api_key_id` | A mapping record MAY set `agent_id`. |
| Account partition | `gcp.project_id` | `project_id` is `declared` when that id is the organization's project. |
| Account partition | `azure.resource_id` | A mapping record MAY set `project_id`. It is not assumed to be `agent_id`. |
| Account partition | `copilot_studio.environment_id` | `project_id` is `declared` when that id is the organization's project. |
| Resource tag | `aws.bedrock.inference_profile_tag`, `aws.bedrock.project_tag`, `azure.tag`, `gcp.label` | A convention key on the billing row is `declared`. `identity_value` is the key. |
| Resource tag | `aws.bedrock.workspace_id` | Carries the same convention keys, declared the same way. |
| Resource tag | `azure.foundry_project` | The provider-written tag key is `project`. An implementation MAY configure `project` as an alias of `oasa_project`. When that alias is accepted, `project_id` is `declared` and `identity_value` is `project`. A second user tag named `project` is not written on that usage. |
| Per-request metadata | `oasa.agent.id`, `oasa.cost_center`, `oasa.agent.owner`, `oasa.project.id` | Declares the matching common field on a usage record. `identity_value` is the attribute value. |
| Per-request metadata | `anthropic.metadata.user_id`, `anthropic.user_profile_id`, `openai.safety_identifier`, `openai.metadata` | Fills no common field. |
| Per-request metadata | `aws.bedrock.request_metadata` | A usage record MAY apply a mapping record to a low-cardinality key. Per-request ids MUST NOT be mapping keys. |
| Caller or seat | `openai.user_id` | A mapping record MAY set `agent_owner`. |
| Caller or seat | `aws.bedrock.iam_principal` | A mapping record MAY set `agent_owner` or `cost_center`. |
| Caller or seat | `microsoft365.copilot_user` | A mapping record MAY set `agent_owner` or `cost_center`. With no mapping, the reason is `seat_without_owner`. |
| Caller or seat | `copilot_studio.agent_id`, `microsoft365.credit_agent` | `agent_id` is `declared` when the app id is the organization's agent id. |
| Caller or seat | `copilot_studio.user_id` | A mapping record MAY set `agent_owner`. The all-zero user id is `no_identity`. |
| Caller or seat | `microsoft365.credit_user` | A mapping record MAY set `agent_owner`. |
| Gateway key | `litellm.virtual_key`, `kong.consumer_id`, `portkey.virtual_key` | A mapping record MAY set `agent_id` or `cost_center` on the gateway's usage record. |
| Gateway key | `litellm.team_id` | A mapping record MAY set `cost_center` or `agent_owner`. |
| Gateway key | `litellm.end_user` | Fills no common field. |
| Gateway key | `portkey.metadata` | A convention key in metadata MAY be `declared` on the gateway's usage record. |

A gateway identity reaches the provider invoice only when the upstream call also sets a provider partition, tag, or label. Otherwise a provider charge with no join key is `not_on_bill`.

### Tagging convention

One set of keys, written so a Google Cloud request label will accept them. Keys and values are lowercase letters, digits, underscores, and dashes. A key starts with a lowercase letter. Key and value are at most 63 characters. Empty values are not used. Those limits are the Google Cloud request-label rules read on 2026-10-22 from [Custom metadata labels](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/add-labels-to-api-calls). A label key can be dropped after 1,000 distinct values for that key over the life of the billing account.

| Tag or label key | Copies into |
| --- | --- |
| `oasa_cost_center` | `cost_center` |
| `oasa_agent` | `agent_id` |
| `oasa_owner` | `agent_owner` |
| `oasa_project` | `project_id` |
| `environment` | `environment` |

`environment` is not a common attribution field and has no provenance entry. The tag value should be `prod`, `staging`, or `dev` when the environment is one of those.

These four `oasa_` keys are the names this specification defines. An implementation MAY accept configured aliases for keys a customer already writes. An alias fills the same field as the convention key it stands in for. The field is `declared`. `identity_value` SHOULD be the key that was present on the row.

`trace_id`, `span_id`, `session_id`, `task_id`, request id, message id, end-user id, email, and timestamp MUST NOT be tag or label keys or values. An agent catalog larger than 1,000 distinct `oasa_agent` values on one Google billing account MUST NOT put `oasa_agent` on Google labels. Bind those agents with a mapping record from the profile or project id.

---

## Record schema v0.2.0

`schema_version` `"0.2"` or `"0.2.0"` is required on a record that uses a field or record type defined in this section. A record that uses only 0.1 fields keeps `schema_version` `"0.1"` and stays valid under the 0.1.3 schema. Receivers that advertise known-minor `0.2` MUST reject `infrastructure.*` keys and `record_type: capacity` on `schema_version` &lt; `0.2`.

### Migration from 0.1.3

No 0.1 field is renamed or removed. `external_identity_ref`, `identity_scheme`, `agent_owner`, `agent_name`, `attribution_identity_type`, `attribution_identity_value`, `valid_from`, and `valid_to` keep their 0.1.3 meanings. The 0.1.3 schema at `https://oasaspec.org/schema/0.1.3/oasa-record.schema.json` is unchanged. Records that use a 0.2 feature validate against `https://oasaspec.org/schema/0.2.0/oasa-record.schema.json`.

Every timestamp on a 0.2 record is RFC 3339 in UTC (`Z` or a zero offset). `record_id` remains a hyphenated UUIDv7. A deterministic v7, timestamp from `occurred_at` and the remaining bits from a hash of a stable source key, is conforming. The procedure is Deterministic record IDs. `currency` is an ISO 4217 code or a CAIP-19 asset id. `split_fraction` is a decimal from 0 to 1. `tags` is a map of string to string. Integer fields are integers. The 0.2 schema rejects unknown fields, including `organization_id`, `org_id`, and any key whose name starts with `oasa.`. Those `oasa.` names are OpenTelemetry attribute names, not record keys.

`cost_source` includes `allocated`. `gpu_seconds` is forbidden on every record type other than `capacity`. `gpu_busy_seconds` and `energy_wh` are capacity-only, and `gpu_busy_seconds` MUST be ≤ `gpu_seconds`.

### Extended `record_type`

| Value | Meaning |
| --- | --- |
| `capacity` | Endpoint-level capacity observation over an interval (no caller). Agent and session/task fields MUST be absent. |

`mapping` remains the 0.1.3 record type. This version adds identities, owners, and `supersedes` to it. It does not define a second mapping type.

### Fields added in 0.2.0

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `external_identities` | external_identities | No | Additional native identities. Each entry is `identity_type` and `identity_value`. The same `identity_type` MUST NOT appear twice. |
| `owners` | owners | No | Accountable parties. Each entry is `principal` and an optional `role`. |
| `supersedes` | string (UUIDv7) | No | On a `mapping` record, the `record_id` of the mapping this record replaces. MUST be absent on every other record type. |

`identity_type` uses the 0.1.3 form: lowercase dotted segments, not a closed enum. Initial types for the identities this version calls out:

| Identity | `identity_type` |
| --- | --- |
| Entra agent identity | `entra.agent_id` |
| Hosted agent id from OpenTelemetry | `gen_ai.agent.id` |
| Amazon Bedrock agent id | `aws.bedrock.agent_id` |
| Platform API key, when no finer type is defined | `platform.api_key` |

`openai.api_key_id`, `anthropic.api_key_id`, and the other 0.1.3 names stay in use. `identity_scheme` stays `internal`, `erc8004`, or `other`. It does not take these platform names.

`external_identity_ref` plus `identity_scheme` remains the single-identity shorthand. When a record sets both the shorthand and `external_identities`, the ref MUST equal one `identity_value` in the array.

`agent_owner` remains one string, the principal accountable for the agent. `owners` extends it. `oasa_owner` still copies into `agent_owner` only. `initiating_principal` remains the actor who started the run.

When `owners` is present:

- At most one entry has `role` `owner`.
- A missing `role` means `owner` only when that entry is the only one.
- If `agent_owner` is also set, it MUST equal the principal of that owner entry.

When `owners` is absent, `agent_owner` stands on its own.

Documented role examples are `owner`, `sponsor`, and `technical_contact`. Other role strings are allowed.

### Group 10 — Infrastructure

Wire names are flat (same style as token/cost fields). OTLP attribute reservations use the `oasa.infrastructure.*` namespace and map onto these wire names.

| Field | Type | Cardinality | Description |
| --- | --- | --- | --- |
| `pool_id` | string, ≤128 | Optional on `usage`; **required** on `capacity` | Customer-defined cost pool / cluster identity. Opaque to the spec; org-scoped at the receiver. |
| `endpoint_id` | string, ≤128 | Optional on `usage`; **required** on `capacity` | Serving endpoint identity (e.g. deployment / NAI endpoint name). Opaque. |
| `gpu_seconds` | number ≥ 0 | **Forbidden** on every non-`capacity` record; **required** on `capacity` | GPU time consumed over the record's interval. Endpoint grain only — not per-request. |
| `gpu_busy_seconds` | number ≥ 0 | **Forbidden** on non-`capacity` records; optional on `capacity` | Portion of `gpu_seconds` during which the GPUs were busy. MUST be ≤ `gpu_seconds`. |
| `energy_wh` | number ≥ 0 | **Forbidden** on non-`capacity` records; optional on `capacity` | Energy consumed by the endpoint over the record's interval, in watt-hours. |
| `hosting` | enum: `provider_api` \| `self_hosted` \| `dedicated_capacity` | Optional on any record type | Signals that a vendor public price list may not apply. |
| `interval_seconds` | number > 0 | Optional | Observation window length. `occurred_at` is the interval **end**. Added because `usage` has no interval/window fields. |

Token and cost groups remain permitted (not required) on `capacity` records. On `capacity`, every field in Group 2 (Agent identity) and Group 3 (Task and session context) MUST be absent, and so must `external_identities` and `owners`.

### Mapping records in 0.2.0

A 0.2 `mapping` record still carries the envelope. It MUST include at least one identity: the 0.1.3 pair `attribution_identity_type` and `attribution_identity_value`, or one or more `external_identities` entries. When both are present, the pair MUST be one of those entries. `valid_from` and `valid_to` keep their 0.1.3 meanings. `agent_name` MAY be set. `owners` MAY be set, and `agent_owner` stays consistent with `owners` as above.

Each `external_identities` entry is bound on its own to that record's target fields (`agent_id`, `agent_owner`, `owners`, `agent_name`, `cost_center`, `project_id`). The singular pair is one binding of the same kind. Overlap and `mapping_conflict` are checked per `identity_type` and `identity_value`. A conflict on one entry does not remove another entry on the same record.

Cost fields, token counts, `request_count`, `units_consumed`, `gpu_seconds`, `gpu_busy_seconds`, and `energy_wh` MUST be absent on a `mapping` record. A mapping record carries no money.

In 0.1.3, a mapping whose `valid_to` is absent stays in force, and there is no way to end it after publication. Receivers deduplicate on `record_id`, so a second document with the same `record_id` is that record again, not a replacement. A later mapping for the same identity overlaps the open window, and 0.1.3 applies neither. The only 0.1.3 bound is a `valid_to` written on the record before it is published.

`supersedes` is the 0.2 way to close that window. It names the earlier mapping's `record_id`. `valid_from` MUST be set on the new record. For resolution, the named record's window ends at the new record's `valid_from` when its `valid_to` is absent or later than that instant. The new record and the record it names are not an overlapping pair. Any other mapping that covers the same identity in the same window is still a conflict, checked per identity. A mapping does not rewrite a usage record whose `occurred_at` is already stored. Re-attribution of stored usage is the consumer's job.

### OTLP attribute reservations

| OASA wire field | Reserved OTLP attribute |
| --- | --- |
| `pool_id` | `oasa.infrastructure.pool_id` |
| `endpoint_id` | `oasa.infrastructure.endpoint_id` |
| `gpu_seconds` | `oasa.infrastructure.gpu_seconds` |
| `gpu_busy_seconds` | `oasa.infrastructure.gpu_busy_seconds` |
| `energy_wh` | `oasa.infrastructure.energy_wh` |
| `hosting` | `oasa.infrastructure.hosting` |
| `interval_seconds` | `oasa.infrastructure.interval_seconds` |

These names MUST NOT collide with OpenTelemetry GenAI semantic conventions. `gpu_busy_seconds` and `energy_wh` were added from the capacity-metric ruling in [spec pull request 4](https://github.com/onaro-io/agent-spend-attribution/pull/4).

---

## Record schema v0.3.0

This section is the 0.3.0 draft. `schema_version` `"0.3"` or `"0.3.0"` is required on a record that uses a field or record type defined here. A record that uses only 0.2 fields keeps `schema_version` `"0.2"` or `"0.2.0"` and stays valid under the 0.2.0 schema. A record that uses only 0.1 fields keeps `schema_version` `"0.1"` and stays valid under the 0.1.3 schema.

OASA records one event and links it. Value Evidence for Spend and Telemetry (VEST) datasets aggregate counts and value. This draft carries the identifiers that join an event to a task, an outcome, and a workload, and leaves period counts to those datasets. The quality-gate booleans track VEST v0.3. They are optional and provisional: a later VEST revision MAY change their names or meaning, and this draft will follow that revision.

### Migration from 0.2.0

No 0.2.0 field is renamed or removed. `task_id`, `workflow_id`, `outcome_event_id`, `pool_id`, `product_line`, and every other 0.2.0 field keep their meanings. `workflow_id` remains the pipeline or run sequence. The 0.2.0 schema at `https://oasaspec.org/schema/0.2.0/oasa-record.schema.json` is unchanged. Records that use a 0.3 feature validate against `https://oasaspec.org/schema/0.3.0/oasa-record.schema.json`.

Receivers that advertise known-minor `0.3` MUST reject a 0.3 field or `record_type: pool_cost` on `schema_version` &lt; `0.3`.

Every timestamp on a 0.3 record is RFC 3339 in UTC. `record_id` remains a hyphenated UUIDv7. `currency` is an ISO 4217 code or a CAIP-19 asset id. The 0.3 schema rejects unknown fields, including `organization_id`, `org_id`, and any key whose name starts with `oasa.`.

### Extended `record_type`

| Value | Meaning |
| --- | --- |
| `pool_cost` | What a pool costs for a period. A receiver uses it to compute a fully loaded rate and allocate that rate by usage. Agent and session fields MUST be absent. GPU capacity fields MUST be absent. |

`capacity` remains the 0.2.0 endpoint observation. `pool_cost` is its own record type. It is not an extension of `capacity`.

### Fields added in 0.3.0

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `workload_id` | string, ≤128 | No | Org-defined capability the task belongs to. Maps to `focus.workload.id`. `workflow_id` stays the pipeline or run sequence; the two fields are different facts. |
| `task_quality_bar_met` | boolean | No | Provisional. Whether this task passed its in-flight quality check (VEST Gate 1). Absent when not evaluated. Tracks VEST v0.3. |
| `upstream_outcome_id` | string | No | An outcome that triggered this task, for chained work such as a qualified lead triggering outreach. |
| `outcome_status` | string | No | Org-defined status of the linked outcome, for example `pending`, `verified`, `reversed`. |
| `outcome_quality_bar_met` | boolean | No | Provisional. Whether the outcome passed post-delivery quality (VEST Gate 2). Absent when not evaluated. Tracks VEST v0.3. |
| `product_id` | string, ≤128 | No | Org-defined product identity, scoped to the organization at the receiver. Total Cost of AI measures cost where value is claimed, at the product. `product_line` stays a free-text label. |
| `period_start` | timestamp (RFC 3339, UTC) | No | On a `pool_cost` record, inclusive start of the period the cost covers. MUST be absent on every other record type. |
| `period_end` | timestamp (RFC 3339, UTC) | No | On a `pool_cost` record, exclusive end of the period the cost covers. MUST be absent on every other record type. MUST be later than `period_start`. |
| `cost_category` | enum: `compute` \| `storage` \| `network` \| `software` \| `platform_labor` \| `facilities` \| `energy` \| `commitment` \| `other` | No | On a `pool_cost` record, the cost pool category. Names will be aligned with the published Total Cost of AI cost pools when that list is final. MUST be absent on every other record type. |
| `amount` | decimal | No | On a `pool_cost` record, the cost for the period. MUST be absent on every other record type. |

### Group 3 — Task and session, added in 0.3.0

`workload_id`, `task_quality_bar_met`, and `upstream_outcome_id` belong with Group 3. On `capacity` and `pool_cost`, every Group 3 field MUST be absent, including these three.

### Group 6 — Allocation, added in 0.3.0

`product_id` belongs with Group 6. It is optional on `usage`, `charge`, `settlement`, `allocation`, and `outcome`. A `mapping` record MAY set `product_id` when the native identifier maps to a product. `capacity` and `pool_cost` MUST leave it absent.

### Group 9 — Outcome, added in 0.3.0

`outcome_status` and `outcome_quality_bar_met` belong with Group 9. They MAY sit on a usage, charge, allocation, or outcome record that already carries `outcome_event_id`. They MUST be absent on `mapping`, `capacity`, and `pool_cost`.

### Pool cost records

A `pool_cost` record states what a pool costs for a period, so a receiver can compute a fully loaded rate per pool and allocate it by rate × usage.

| Field | Required | Meaning |
| --- | --- | --- |
| `pool_id` | yes | The pool this cost belongs to. |
| `period_start`, `period_end` | yes | The period the cost covers. `period_end` is exclusive and MUST be later than `period_start`. |
| `cost_category` | yes | `compute`, `storage`, `network`, `software`, `platform_labor`, `facilities`, `energy`, `commitment`, or `other`. |
| `amount`, `currency` | yes | The cost for the period. `currency` is the envelope field. |
| `cost_source` | yes | Same values as on usage records: `measured`, `rated`, `invoiced`, or `allocated`. |
| `invoice_id`, `focus_charge_ref` | no | Links to the bill when the cost came from one. |

`occurred_at` on a `pool_cost` record SHOULD be `period_end`. Idle cost is derived by the receiver: pool cost for the period minus allocated usage. It is not a producer field.

On `pool_cost`, every field in Group 2 (Agent identity) and Group 3 (Task and session context) MUST be absent, and so must `external_identities`, `owners`, `gpu_seconds`, `gpu_busy_seconds`, and `energy_wh`. Token counts MUST be absent. `list_cost`, `billed_cost`, and `effective_cost` MUST be absent; the period cost is `amount`.

### OTLP attribute reservations added in 0.3.0

The existing `oasa.*` and `gen_ai.*` mappings stay. This draft adds the VEST `focus.*` join keys and `oasa.*` names for the new wire fields.

| OASA wire field | OTLP attribute | Notes |
| --- | --- | --- |
| `task_id` | `focus.task.id` | Same meaning: the unit of work that required the activity. The existing `oasa.*` mapping, if a producer also sends one, MUST agree. |
| `outcome_event_id` | `focus.outcome.id` | The outcome the activity contributed to. |
| `workload_id` | `focus.workload.id` | VEST workload is a capability. `workflow_id` stays for a pipeline or run sequence. |
| `workload_id` | `oasa.workload.id` | Same value as `focus.workload.id` when both are sent. |
| `task_quality_bar_met` | `oasa.task.quality_bar_met` | Provisional. Tracks VEST v0.3. |
| `upstream_outcome_id` | `oasa.upstream_outcome.id` | |
| `outcome_status` | `oasa.outcome.status` | |
| `outcome_quality_bar_met` | `oasa.outcome.quality_bar_met` | Provisional. Tracks VEST v0.3. |
| `product_id` | `oasa.product.id` | |
| `period_start` | `oasa.pool_cost.period_start` | `pool_cost` records. |
| `period_end` | `oasa.pool_cost.period_end` | `pool_cost` records. |
| `cost_category` | `oasa.pool_cost.cost_category` | `pool_cost` records. |
| `amount` | `oasa.pool_cost.amount` | `pool_cost` records. |

Where a producer sends both `oasa.*` and `focus.*` for the same value, they MUST agree.

---

## Deterministic record IDs

Receivers deduplicate on `record_id`. An adapter that generates a fresh random ID on every attempt turns each retry into a duplicate row. Adapters whose source has a stable key SHOULD derive `record_id` from it with the procedure below; two implementations given the same inputs then produce the same ID, and the result is still a valid UUIDv7 under RFC 9562.

Inputs: `occurred_at` and `source_record_id` of the record being emitted.

1. `ms` = `occurred_at` as Unix time in milliseconds, truncated (not rounded) to the millisecond.
2. `h` = SHA-256 of the UTF-8 bytes of `source_record_id`.
3. Build 16 bytes `b`:
   - `b[0..5]` = `ms` as a 48-bit big-endian integer.
   - `b[6]` = `0x70 | (h[0] & 0x0F)` (version 7).
   - `b[7]` = `h[1]`.
   - `b[8]` = `0x80 | (h[2] & 0x3F)` (RFC 9562 variant).
   - `b[9..15]` = `h[3..9]`.
4. Format `b` as a lowercase hyphenated UUID string (8-4-4-4-12).

For OpenTelemetry spans, `source_record_id` is `<trace_id>/<span_id>` in lowercase hex and `occurred_at` is the span end time.

Test vector: `occurred_at` = `2026-09-01T15:04:05Z`, `source_record_id` = `4bf92f3577b34da6a3ce929d0e0e4736/00f067aa0ba902b7` → `record_id` = `01a05d7f-b288-7532-8207-8cb53896d9e1`.

Derived IDs are predictable from their inputs. They are identifiers, not secrets, and MUST NOT be used as access tokens.

---

## Machine-readable schema

The record tables above are published as JSON Schema (draft 2020-12) for adapters to validate their output:

- [`schema/oasa-record.schema.json`](schema/oasa-record.schema.json): the 0.1.2 record schema. `$id` `https://oasaspec.org/schema/0.1/oasa-record.schema.json`. This document is unchanged in 0.1.3.
- [`schema/oasa-batch.schema.json`](schema/oasa-batch.schema.json): the 0.1.2 batch schema. `$id` `https://oasaspec.org/schema/0.1/oasa-batch.schema.json`.
- [`schema/0.1.3/oasa-record.schema.json`](schema/0.1.3/oasa-record.schema.json): the 0.1.3 record schema. `$id` `https://oasaspec.org/schema/0.1.3/oasa-record.schema.json`.
- [`schema/0.1.3/oasa-batch.schema.json`](schema/0.1.3/oasa-batch.schema.json): the 0.1.3 batch schema. `$id` `https://oasaspec.org/schema/0.1.3/oasa-batch.schema.json`.
- [`examples/`](examples/): golden records, one per file. Current examples validate against the 0.1.3 record schema. The six records published with 0.1.2 also validate against the unchanged 0.1.2 schema.

A published `$id` never changes, and the document at that identifier never changes. 0.1.3 has its own identifier. `schema_version` inside a record stays `"0.1"`. The 0.1.3 schema is generated from this document by `scripts/generate-schema.mjs` and never edited by hand. A field change is a pull request against SPEC.md first; the schema is regenerated from it, and CI fails if the committed 0.1.3 schema drifts from these tables. Run `npm run validate` to check every example, including the six golden records published with 0.1.2.

Decimal fields, including every money field, are JSON numbers. Consumers SHOULD parse them with decimal precision rather than binary floating point.

0.2.0 has its own schema, generated from the 0.1.3 tables plus the fields in Record schema v0.2.0:

- [`schema/0.2.0/oasa-record.schema.json`](schema/0.2.0/oasa-record.schema.json): `$id` `https://oasaspec.org/schema/0.2.0/oasa-record.schema.json`.
- [`schema/0.2.0/oasa-batch.schema.json`](schema/0.2.0/oasa-batch.schema.json): `$id` `https://oasaspec.org/schema/0.2.0/oasa-batch.schema.json`.
- [`examples/0.2.0/`](examples/0.2.0/): conformance records for 0.2.0. Valid records pass the schema. Invalid records fail it, or fail a cross-record rule the schema cannot express.

JSON Schema draft 2020-12 cannot compare two numeric properties, cannot require one object in an array to equal another field, and cannot compare windows across records. The 0.2.0 schema therefore enforces types, enums, presence, and absence. The conformance suite enforces `gpu_busy_seconds` ≤ `gpu_seconds`, one `identity_type` per array, `agent_owner` consistent with `owners`, the shorthand ref matching an entry, and `supersedes` resolution. The schema files, examples, and scripts are licensed Apache-2.0 (see [LICENSE-APACHE](LICENSE-APACHE)); the specification text remains CC BY 4.0.

0.3.0-draft has its own schema, generated from the 0.2.0 schema plus the fields in Record schema v0.3.0:

- [`schema/0.3.0/oasa-record.schema.json`](schema/0.3.0/oasa-record.schema.json): `$id` `https://oasaspec.org/schema/0.3.0/oasa-record.schema.json`.
- [`schema/0.3.0/oasa-batch.schema.json`](schema/0.3.0/oasa-batch.schema.json): `$id` `https://oasaspec.org/schema/0.3.0/oasa-batch.schema.json`.
- [`examples/0.3.0/`](examples/0.3.0/): draft records for 0.3.0, including a `pool_cost` record and a usage record that carries `task_id`, `outcome_event_id`, and `workload_id`.

The 0.3.0 schema enforces types, enums, presence, and absence, including the `pool_cost` required fields. The conformance suite enforces `period_end` later than `period_start`.

### Batch envelope

Adapters that send records in bulk wrap them in this header. Every record in `records` is validated independently; the header carries no attribution.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `schema_version` | string | Yes | Schema version of the records in the batch; `"0.1"` for this draft. |
| `source_system` | string | Yes | System that emitted the batch, e.g. `otel-collector`. |
| `emitted_at` | timestamp (RFC 3339, UTC) | Yes | When the batch was sent. |
| `count` | integer | Yes | Number of records in `records`. |
| `records` | array of records | Yes | OASA records, each valid against the record schema. |

---

## Mapping tables

Verified against upstream docs on 2026-09-15. The `oasa.*` rows and the `gen_ai.agent.id` row were revised on 2026-10-22, when the GenAI registry defined `gen_ai.agent.id` as a hosted agent resource id. OpenTelemetry GenAI conventions are still experimental and may drift; unmapped OASA fields are noted where no ratified equivalent exists. FOCUS token-economics columns track 1.4 (ratified) and 1.5 (ratified on 3 December 2026). x402 V2 communicates requirements via `PAYMENT-REQUIRED` payloads (network, asset, amount, payTo).

### OASA ↔ OpenTelemetry GenAI

[oasa-otel-exporter](https://github.com/onaro-io/oasa-otel-exporter) v0.1.0 implements the earlier reading of this table, in which `agent_id` is read from `gen_ai.agent.id`. Output from that version remains valid 0.1.2. The rows below are the 0.1.3 mapping.

| OASA | OTel | Notes |
| --- | --- | --- |
| `provider` | `gen_ai.provider.name` | |
| `input_tokens` | `gen_ai.usage.input_tokens` | |
| `output_tokens` | `gen_ai.usage.output_tokens` | |
| `cached_tokens` | `gen_ai.usage.cache_read.input_tokens` | Cached/reused input tokens. Where a provider reports cache reads separately, map the cache-read count here; do not double-count into `input_tokens` if the provider already reports them inclusively. OTel also defines `gen_ai.usage.cache_creation.input_tokens` for cache writes. |
| `reasoning_tokens` | `gen_ai.usage.reasoning.output_tokens` | Output tokens used for reasoning (e.g. chain-of-thought). OTel says this value SHOULD be included in `gen_ai.usage.output_tokens`. Where a provider reports reasoning only in billing payloads, populate from the provider usage object. |
| `model` | `gen_ai.request.model` | The requested model. Where a provider returns a resolved or versioned model, prefer that value and record the requested model in `tags` if both matter. |
| `operation` | `gen_ai.operation.name` | |
| `tool_name` | `gen_ai.tool.name` | Emitted on tool-execution spans. Pair with `operation = tool_call`. |
| `session_id` | `gen_ai.conversation.id` | Where a runtime emits a conversation/thread identifier. OASA `session_id` is broader — a non-conversational agent run is still a session. |
| `agent_id` | `oasa.agent.id` | Application agent id, set by the application. Method `declared`. `identity_type` is `oasa.agent.id` and `identity_value` is the attribute value. `gen_ai.agent.id` does not fill this field. |
| `cost_center` | `oasa.cost_center` | Method `declared` when the attribute is set. `identity_type` is `oasa.cost_center`. |
| `agent_owner` | `oasa.agent.owner` | Method `declared` when the attribute is set. `identity_type` is `oasa.agent.owner`. |
| `project_id` | `oasa.project.id` | Method `declared` when the attribute is set. `identity_type` is `oasa.project.id`. |
| `agent_name` | `gen_ai.agent.name` | Application-supplied display name. |
| `external_identity_ref` | `gen_ai.agent.id`, else `gen_ai.main_agent.id` | Hosted agent resource id. When either attribute is copied here, `identity_scheme` is `other`. A mapping record MAY bind that resource id to an `agent_id`; that fill is `mapped`. `gen_ai.main_agent.id` is not copied into `parent_agent_id`. |
| `trace_id` / `span_id` | W3C Trace Context / OTel `trace_id`, `span_id` | Join key to the Attribution layer; carried from W3C Trace Context. |
| `task_id` | `focus.task.id` | Same meaning: the unit of work that required the activity. Keep any `oasa.*` mapping for the same value; when both are sent they MUST agree. |
| `outcome_event_id` | `focus.outcome.id` | The outcome the activity contributed to. |
| `workload_id` | `focus.workload.id` | VEST workload is a capability. `workflow_id` stays for a pipeline or run sequence; it is a different fact. Also reserved as `oasa.workload.id`. |

### OASA ↔ FOCUS

FOCUS 1.4 is mapped in the [OASA and FOCUS 1.4 mapping](docs/focus-mapping.md). FOCUS 1.5, ratified on 3 December 2026, is mapped in [OASA and FOCUS 1.5](docs/focus-1-5.md). Token counts stay in `ConsumedQuantity` and `ConsumedUnit`. Version 1.5 adds labels for those counts.

| OASA | FOCUS |
| --- | --- |
| `list_cost` | `ListCost` |
| `billed_cost` | `BilledCost` |
| `effective_cost` | `EffectiveCost` |
| `provider` | `ServiceProviderName` (FOCUS 1.4; formerly `ProviderName`) |
| `service` | `ServiceName` |
| `tags` | `Tags` |
| charge rows (`record_type=charge`) | `ChargeCategory` / charge rows |

Full column-by-column mapping, including the Invoice Detail dataset and worked examples: [OASA ↔ FOCUS 1.4 mapping](docs/focus-mapping.md).

A convention key in FOCUS `Tags` declares the matching common field: `oasa_cost_center`, `oasa_agent`, `oasa_owner`, `oasa_project`. The provenance `identity_value` is that key. An accepted alias is declared the same way, and `identity_value` is the key on the row. Export carries the `attribution` object in the custom column `x_oasa_attribution`, and `attribution_unattributed_reason` in `x_oasa_unattributed_reason` when the reason is set. Mapping records are not FOCUS cost rows.

### OASA ↔ x402

| OASA | x402 |
| --- | --- |
| `settlement_network` | `PaymentRequired.network` (`PAYMENT-REQUIRED`) |
| `settlement_asset` | `PaymentRequired` asset / token |
| `settlement_amount` | `PaymentRequired` amount / price |
| `settlement_ref` | on-chain tx / `SettlementResponse` reference |
| (payee context) | `PaymentRequired.payTo` |

---

## Worked example

One agent tool-call as a usage row, later joined by a charge row and an x402 settlement row sharing `trace_id` / `settlement_ref`.

### 1. Usage (telemetry)

```json
{
  "record_id": "0193f0a0-0000-7000-8000-000000000001",
  "record_type": "usage",
  "schema_version": "0.1",
  "occurred_at": "2026-09-01T15:04:05Z",
  "recorded_at": "2026-09-01T15:04:06Z",
  "source_system": "otel-collector",
  "source_record_id": "span-9f2c",
  "currency": "USD",
  "agent_id": "agent-support-47",
  "agent_name": "Support Triage",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "task_type": "ticket_resolve",
  "provider": "openai",
  "model": "gpt-4.1",
  "operation": "tool_call",
  "tool_name": "crm.lookup",
  "input_tokens": 1200,
  "output_tokens": 340,
  "cached_tokens": 800,
  "session_id": "sess-2f91",
  "unit_type": "tokens",
  "units_consumed": 1540,
  "cost_source": "measured"
}
```

### 2. Charge (billing)

```json
{
  "record_id": "0193f0a0-0000-7000-8000-000000000002",
  "record_type": "charge",
  "schema_version": "0.1",
  "occurred_at": "2026-09-02T00:00:00Z",
  "recorded_at": "2026-09-02T06:12:00Z",
  "source_system": "openai-billing",
  "source_record_id": "inv_line_88421",
  "currency": "USD",
  "agent_id": "agent-support-47",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "invoice_id": "INV-2026-09-01",
  "focus_charge_ref": "focus:row:88421",
  "list_cost": 0.042,
  "billed_cost": 0.038,
  "effective_cost": 0.038,
  "cost_source": "invoiced"
}
```

### 3. Settlement (x402)

```json
{
  "record_id": "0193f0a0-0000-7000-8000-000000000003",
  "record_type": "settlement",
  "schema_version": "0.1",
  "occurred_at": "2026-09-01T15:04:07Z",
  "recorded_at": "2026-09-01T15:04:08Z",
  "source_system": "x402-facilitator",
  "source_record_id": "pay_0xabc",
  "currency": "eip155:8453/erc20:0x",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "settlement_rail": "x402",
  "settlement_network": "eip155:8453",
  "settlement_asset": "eip155:8453/erc20:0x",
  "settlement_amount": 0.038,
  "settlement_ref": "0xdeadbeef",
  "settled_at": "2026-09-01T15:04:07Z",
  "reconciliation_status": "matched"
}
```

---

## References

Upstream specifications and standards this document maps to or depends on.

| Reference | Steward | Link |
| --- | --- | --- |
| OpenTelemetry GenAI semantic conventions | OpenTelemetry (CNCF) | <https://opentelemetry.io/docs/specs/semconv/gen-ai/> |
| FOCUS™ (FinOps Open Cost and Usage Specification) | FinOps Foundation (Linux Foundation) | <https://focus.finops.org/> |
| x402 | x402 Foundation (Linux Foundation) | <https://x402.org/> |
| W3C Trace Context | W3C | <https://www.w3.org/TR/trace-context/> |
| CAIP-2 (chain ID) / CAIP-19 (asset ID) | Chain Agnostic Standards Alliance | <https://chainagnostic.org/> |
| ERC-8004 (agent identity) | Ethereum | <https://eips.ethereum.org/> |
| RFC 3339 (timestamps) | IETF | <https://www.rfc-editor.org/rfc/rfc3339> |
| ISO 4217 (currency codes) | ISO | <https://www.iso.org/iso-4217-currency-codes.html> |
| UUIDv7 (RFC 9562) | IETF | <https://www.rfc-editor.org/rfc/rfc9562> |

Referencing these specifications does not imply endorsement by their stewards. OASA is an independent publication of Onaro (BrianOnAI LLC).

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Worked example, 0.3.0-draft

A usage record that joins a task, an outcome, and a workload, and a pool cost record for the same pool.

### Usage with task, outcome, and workload

```json
{
  "record_id": "01a289ae-8288-7532-8207-8cb53896d9e1",
  "record_type": "usage",
  "schema_version": "0.3.0",
  "occurred_at": "2026-12-18T15:04:05Z",
  "recorded_at": "2026-12-18T15:04:06Z",
  "source_system": "otel-collector",
  "source_record_id": "4bf92f3577b34da6a3ce929d0e0e4736/00f067aa0ba902b7",
  "currency": "USD",
  "agent_id": "agent-support-47",
  "task_id": "task-ticket-88421",
  "workflow_id": "wf-support-triage",
  "workload_id": "wl-customer-support",
  "outcome_event_id": "out-ticket-88421",
  "product_id": "prod-support-desk",
  "provider": "openai",
  "model": "gpt-4.1",
  "operation": "chat",
  "input_tokens": 1200,
  "output_tokens": 340,
  "cost_source": "measured"
}
```

### Pool cost

```json
{
  "record_id": "01a289e1-b400-71d8-8eb6-d8b108b439fe",
  "record_type": "pool_cost",
  "schema_version": "0.3.0",
  "occurred_at": "2026-12-18T16:00:00Z",
  "recorded_at": "2026-12-18T16:00:00Z",
  "source_system": "finance-close",
  "source_record_id": "pool-cost/pool-a/2026-12",
  "currency": "USD",
  "pool_id": "pool-a",
  "period_start": "2026-12-01T00:00:00Z",
  "period_end": "2027-01-01T00:00:00Z",
  "cost_category": "compute",
  "amount": 18420.55,
  "cost_source": "invoiced",
  "invoice_id": "INV-2026-12-POOL-A",
  "focus_charge_ref": "focus:row:pool-a-2026-12"
}
```

## Cite this specification

> Open Agent Spend Attribution (OASA) Specification, version 0.3.0-draft. Onaro, 2026-09-14 (draft 2026-12-18). https://oasaspec.org/spec/v0.3.0-draft/

License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution required; adaptations allowed.
