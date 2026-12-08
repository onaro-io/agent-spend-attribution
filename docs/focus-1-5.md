# OASA and FOCUS 1.5

**Status:** Companion to OASA 0.2.0 · 8 December 2026 · License CC BY 4.0

**Source:** [FOCUS 1.5 release scope](https://focus.finops.org/focus-1-5-release-scope/), retrieved 7 December 2026

**Schema read:** [OASA 0.2.0 record schema](../schema/0.2.0/oasa-record.schema.json) and the field tables in [SPEC.md](../SPEC.md)

## Contents

1. [Summary](#summary)
2. [Crosswalk](#crosswalk)
3. [What OASA adds](#what-oasa-adds)
4. [Worked example](#worked-example)
5. [Status notes](#status-notes)
6. [Source](#source)

## Summary

FOCUS standardizes the bill. OASA carries each line to an agent, an owner, a cost center, and the charge record a ledger books as a journal entry.

FOCUS 1.5 was ratified by the Steering Committee on 3 December 2026. The release candidate was completed on 2 November 2026, and the intellectual-property review ran from 2 November through 1 December 2026. The public announcement is 10 December 2026. The release is additive: no existing column is renamed or removed, and the new Cost and Usage columns are Conditional. Token counts are the same counts FOCUS has carried since 1.0 in `ConsumedQuantity` and `ConsumedUnit`. Version 1.5 adds labels for those counts.

## Crosswalk

OASA names below are the 0.2.0 record fields. Where 0.2.0 has no field, the row says so and marks the item as a candidate for the next OASA version. This table reads the published release scope. It does not add FOCUS columns to OASA.

| FOCUS 1.5 | OASA 0.2.0 | How they work together |
| --- | --- | --- |
| Additive release. No existing column is renamed or removed. New Cost and Usage columns are Conditional. | No 0.1 field is renamed or removed. | A FOCUS 1.4 file stays valid, and an OASA 0.1 record stays valid. New FOCUS columns appear only when their condition holds. |
| Token counts, in `ConsumedQuantity` and `ConsumedUnit` since FOCUS 1.0. Version 1.5 adds labeling. | `units_consumed`, `unit_type`. The labeled split is `input_tokens`, `output_tokens`, `cached_tokens`, and `reasoning_tokens`. | The row quantity is copied to `units_consumed`. `ConsumedUnit` Tokens maps to `unit_type` `tokens`. The 1.5 labels choose which of the four counts that quantity also fills. |
| `ModelDeveloper`, a Recommended SkuPriceDetails property. No new column. | No field. Candidate for the next OASA version. | `provider` is the service provider (`ServiceProviderName`). The model developer is a different party when the seller and the developer differ. |
| `ModelFamily`, a Recommended SkuPriceDetails property. | No field. Candidate for the next OASA version. | Family is a catalog grouping. OASA keeps the billed identifier on `model` and has no family field. |
| `ModelId`, a Recommended SkuPriceDetails property. The identifier as billed, which can differ by provider. | `model` | `model` carries the identifier as billed. A requested name that differs from the billed id can sit in `tags`. |
| `ModelVersion`, a Recommended SkuPriceDetails property. | No field. Candidate for the next OASA version. | When the billed identifier includes the version, that whole string is `model`. A version stored beside the id has no field of its own. |
| `TokenDirection`: Input or Output. Separately metered reasoning tokens are Output. | `input_tokens` or `output_tokens`. A reasoning meter also fills `reasoning_tokens`. | Input fills `input_tokens`. Output fills `output_tokens`. A separately metered reasoning row is Output, and its quantity also fills `reasoning_tokens`. `TokenDirection` alone does not mark reasoning; the meter still does. Where the provider already includes reasoning inside the output total, `reasoning_tokens` is that portion and the same tokens are not added a second time. |
| `TokenCacheAction`: Uncached, Read, Write, or Other. A cached token counted on a Read or Write row is not counted again. | Uncached uses `input_tokens` or `output_tokens`. Read uses `cached_tokens`. Write and Other have no field. Both are candidates for the next OASA version. | A Read quantity is `cached_tokens` and is not also added to `input_tokens`. A Write quantity is a cache write; 0.2.0 has a count for reads and none for writes. Other has no field. |
| `PrincipalId` (Conditional). The user, service account, or other identity granted access. Stable when credentials rotate. | No field. Candidate for the next OASA version. | `initiating_principal` is the human or agent that authorized the run. That is a different fact from the identity that was granted access. |
| `CredentialId` (Conditional). The credential used, such as an API key or a session. The value must not contain the secret. | No field. Candidate for the next OASA version. | `authorization_ref` is a mandate or verifiable-intent credential id. That is a different fact from the API key or session that called the model. |
| `RequesterDetails` (Conditional). A JSON array of published principal and credential attributes, validated by a published JSON schema. | No field. Candidate for the next OASA version. | `external_identities` stores `identity_type` and `identity_value`. `attribution` stores provenance for `agent_id`, `agent_owner`, `cost_center`, and `project_id`. Neither is the requester array. |
| `AllocatedServiceName`. The service receiving a split-allocated charge. Present only on split rows. The original `ServiceName` stays. | `service` keeps `ServiceName`. No field for the receiving service. Candidate for the next OASA version. | A split in OASA lands on `cost_center`, `project_id`, or `customer_id`, with `allocation_method`, `allocation_rule_id`, and `split_fraction`. The original service name stays in `service`. |
| Consumption currency. A rule, not a column. Provider units such as platform credits can be recorded as a consumption currency. ISO 4217 codes are reserved for national currencies. | `currency`, when the value is an ISO 4217 code or a CAIP-19 asset id. A provider unit that is neither has no matching form. Candidate for the next OASA version. | A national-currency code copies to `currency`. An on-chain asset uses a CAIP-19 id in the same field. Platform credits are a FOCUS consumption currency and do not fit either pattern. |
| SKU Price dataset (preview). List and negotiated prices, effective dates, tiers, eligibility, and purchase terms. Cost rows link to it by SKU Price ID. Columns may change. Not conformance-tested. | `pricing_ref` holds the SKU Price ID. `list_cost` carries `ListCost` on the cost row. The preview dataset itself has no OASA counterpart. Candidate for the next OASA version. | The cost row points at the price row. OASA does not store the price sheet. The preview columns stay out of the record until they are stable. |
| Recommended units `Character`, `Image`, `Job`, `Message`, `Page`, and `Session`, together with `Token` and `Request`. | `unit_type` `tokens` and `requests`. `request_count` holds a request count. The other six units have no enum value. Candidate for the next OASA version. | `ConsumedUnit` Tokens maps to `tokens`. Request maps to `requests`. `custom` is the existing escape and does not name the unit. `session_id` is a runtime session, not a consumption unit. |
| Six AI billing worked examples, and an AI Model Billing supported feature. | No feature of that name. | The worked example on this page is one FOCUS 1.5 row becoming one OASA charge. The six examples and the feature name are FOCUS conformance scope. |
| Reasoning tokens not returned. Filed, and not taken up. | `reasoning_tokens` stores a count when a provider reports one. A charge for reasoning tokens that were not returned has no further field. | OASA can record the count. The unreturned case has no place in FOCUS 1.5 and no extra OASA field. |
| Context-cache standing charges. Filed, and not taken up. | No field. `cached_tokens` is a count. Candidate for the next OASA version. | A standing charge for keeping a cache is a different fact from a count of cached tokens. |
| Input modality. Filed, and not taken up. | No field. Candidate for the next OASA version. | Text, image, audio, and other inputs share `input_tokens` today. |
| Context-window pricing. Filed, and not taken up. | No field. Candidate for the next OASA version. | Price that changes with the context window has no OASA field. |
| Inference tiers. Filed, and not taken up. | No field. Candidate for the next OASA version. | A tier name has no OASA field. |
| Provisioned throughput. Filed, and not taken up. | `hosting` value `dedicated_capacity` is the nearest signal. A provisioned-throughput price is a candidate for the next OASA version. | `dedicated_capacity` says a vendor public price list may not apply. It does not store a provisioned-throughput charge. |
| Agentic AI subcategories. Filed, and not taken up. | `task_type` is free text. `operation` is a closed enum. | Neither field is a FOCUS service subcategory. FOCUS 1.5 adds no agentic subcategory for OASA to copy. |
| Recommendation dataset. Deferred. | No dataset. Candidate for the next OASA version when FOCUS defines it. | OASA points at a price row with `pricing_ref` and does not define a recommendation dataset. |

## What OASA adds

These are the facts a bill does not carry. FOCUS 1.5 still has no column for them.

| What the bill leaves open | What OASA 0.2.0 adds |
| --- | --- |
| Agent | `agent_id`, with `agent_name`, `agent_version`, `parent_agent_id`, and `agent_framework` |
| Owner | `agent_owner`, the principal accountable for the agent. `owners` extends it: each entry is `principal` and an optional `role`. |
| Department or cost center | `cost_center`. The schema describes it as the cost center or department. |
| Booking period | No booking-period field. `occurred_at` is when the event happened, and a consumer uses that instant when it assigns a booking period. A booking-period field is a candidate for the next OASA version. |
| Journal line | No journal-line field. The charge record, `record_id` with `billed_cost`, `currency`, and `cost_center`, is the line a ledger books. A journal-line field is a candidate for the next OASA version. |

## Worked example

One FOCUS 1.5 cost row for an input-token charge, and the OASA charge it becomes. Amounts, identifiers, and the model string are illustrative. They are not a provider's current price.

**FOCUS 1.5 Cost and Usage, one row (abridged)**

| Column or property | Value |
| --- | --- |
| `ServiceProviderName` | OpenAI |
| `ServiceName` | API |
| `ConsumedQuantity` | 1200 |
| `ConsumedUnit` | Tokens |
| `SkuPriceId` | price_01HABC |
| `SkuPriceDetails` `ModelId` | gpt-4.1 |
| `SkuPriceDetails` `TokenDirection` | Input |
| `PrincipalId` | user_8f3a2c |
| `CredentialId` | key_01HABC |
| `BilledCost` | 0.0048 |
| `BillingCurrency` | USD |
| `ChargePeriodStart` | 2026-12-01T15:04:05Z |

`CredentialId` here is an identifier. It is not the secret.

**OASA charge**

```json
{
  "record_id": "0193f0a0-0000-7000-8000-00000000015a",
  "record_type": "charge",
  "schema_version": "0.1",
  "occurred_at": "2026-12-01T15:04:05Z",
  "recorded_at": "2026-12-02T06:00:00Z",
  "source_system": "focus-export",
  "source_record_id": "INV-2026-12-01/L-15001",
  "currency": "USD",
  "provider": "OpenAI",
  "service": "API",
  "model": "gpt-4.1",
  "unit_type": "tokens",
  "units_consumed": 1200,
  "input_tokens": 1200,
  "billed_cost": 0.0048,
  "cost_source": "invoiced",
  "pricing_ref": "price_01HABC",
  "focus_charge_ref": "focus:openai-2026-12:L-15001",
  "invoice_id": "INV-2026-12-01",
  "agent_id": "agent-support-47",
  "agent_owner": "Support",
  "cost_center": "Customer Success"
}
```

`ModelId` becomes `model`. `TokenDirection` Input, with `ConsumedUnit` Tokens, fills `input_tokens` and `units_consumed`, and sets `unit_type` to `tokens`. `SkuPriceId` becomes `pricing_ref`. `BillingCurrency` USD is an ISO 4217 code, so it becomes `currency`. `ChargePeriodStart` becomes `occurred_at`. `ServiceProviderName` becomes `provider`. `ServiceName` becomes `service`. `BilledCost` becomes `billed_cost`.

`PrincipalId` and `CredentialId` are not copied. OASA 0.2.0 has no field for either. `agent_id`, `agent_owner`, and `cost_center` are what OASA adds. They come from attribution, not from the requester columns. The charge record is what a ledger books. The record has no journal-line field and no booking-period field.

## Status notes

- The SKU Price dataset is a preview. It is not conformance-tested, and its columns may change. OASA links a cost row to a price id through `pricing_ref` and does not copy the preview columns.
- `ModelDeveloper`, `ModelFamily`, `ModelId`, `ModelVersion`, `TokenDirection`, and `TokenCacheAction` are Recommended SkuPriceDetails properties. They are not required, and they are not new columns.
- `PrincipalId`, `CredentialId`, and `RequesterDetails` are Conditional Cost and Usage columns, under the requester-attribution operating model. A file that does not meet that condition omits them and remains valid.
- The release adds no rename and no removal. Token counts remain `ConsumedQuantity` and `ConsumedUnit`.
- Reasoning tokens not returned, context-cache standing charges, input modality, context-window pricing, inference tiers, provisioned throughput, and Agentic AI subcategories were filed and were not taken up. The Recommendation dataset is deferred.

## Source

The FOCUS facts on this page are taken from the [FOCUS 1.5 release scope](https://focus.finops.org/focus-1-5-release-scope/), retrieved 7 December 2026. This page is Onaro's companion to OASA. FOCUS is a trademark of the FinOps Foundation.

The column-by-column join for FOCUS 1.4 remains the [OASA and FOCUS 1.4 mapping](focus-mapping.md).

---

*This page is published by Onaro (BrianOnAI LLC) under CC BY 4.0.*
