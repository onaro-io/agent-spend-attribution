# Glossary

Terms used with [OASA and FOCUS 1.5](focus-1-5.md) and the [OASA 0.3.0 draft](../SPEC-0.3.0-draft.md). Field names are the OASA 0.2.0 record, plus the 0.3.0-draft fields named below. FOCUS facts are from the [FOCUS 1.5 release scope](https://focus.finops.org/focus-1-5-release-scope/), retrieved 7 December 2026.

## Contents

1. [Agent](#agent)
2. [Owner](#owner)
3. [Cost center](#cost-center)
4. [Model](#model)
5. [Token counts](#token-counts)
6. [Requester](#requester)
7. [Consumption currency](#consumption-currency)
8. [SKU Price](#sku-price)
9. [Booking period](#booking-period)
10. [Journal line](#journal-line)
11. [Workload](#workload)
12. [Pool cost](#pool-cost)
13. [Quality gate](#quality-gate)

## Agent

`agent_id` is the stable internal agent id. `agent_name`, `agent_version`, `parent_agent_id`, and `agent_framework` describe the same actor. FOCUS has no agent column. The reading is in [What OASA adds](focus-1-5.md#what-oasa-adds).

## Owner

`agent_owner` is the principal accountable for the agent. `owners` extends it. Each entry is `principal` and an optional `role`. FOCUS `PrincipalId` is the identity granted access, and OASA 0.2.0 has no field for it.

## Cost center

`cost_center` is the cost center or department. FOCUS has no department column. A split of the charge uses this field, `project_id`, or `customer_id`. `AllocatedServiceName` is the service receiving a split, and OASA 0.2.0 has no field for that service.

## Model

`model` is the model identifier. In FOCUS 1.5 it carries `ModelId`, the identifier as billed, which can differ by provider. `ModelDeveloper`, `ModelFamily`, and `ModelVersion` have no OASA field. Those properties are Recommended, and they are not new columns.

## Token counts

Since FOCUS 1.0, token counts live in `ConsumedQuantity` and `ConsumedUnit`. OASA copies the quantity to `units_consumed` and Tokens to `unit_type` `tokens`. Version 1.5 adds labels. `TokenDirection` chooses `input_tokens` or `output_tokens`. Separately metered reasoning tokens are Output and also fill `reasoning_tokens`. `TokenCacheAction` Read fills `cached_tokens`. Write and Other have no field.

## Requester

`PrincipalId`, `CredentialId`, and `RequesterDetails` are Conditional Cost and Usage columns. They apply under the requester-attribution operating model. `CredentialId` identifies the credential and must not contain the secret. OASA 0.2.0 has no field for the three columns. `initiating_principal` and `authorization_ref` record different facts.

## Consumption currency

A FOCUS rule, not a column. Provider units such as platform credits can be a consumption currency. ISO 4217 codes are reserved for national currencies. OASA `currency` accepts an ISO 4217 code or a CAIP-19 asset id. A provider unit that is neither is a candidate for the next OASA version.

## SKU Price

The SKU Price dataset is a preview. It is not conformance-tested, and its columns may change. It carries list and negotiated prices, effective dates, tiers, eligibility, and purchase terms, and cost rows link to it by SKU Price ID. OASA stores that id in `pricing_ref`.

## Booking period

OASA 0.2.0 has no booking-period field. `occurred_at` is when the event happened. A consumer uses that instant when it assigns a booking period. A booking-period field is a candidate for the next OASA version.

## Journal line

OASA 0.2.0 has no journal-line field. The charge record, `record_id` with `billed_cost`, `currency`, and `cost_center`, is the line a ledger books. A journal-line field is a candidate for the next OASA version.

## Workload

`workload_id` is the org-defined capability a task belongs to. It maps to `focus.workload.id`. `workflow_id` stays the pipeline or run sequence. The two fields are different facts. `workload_id` is in the [0.3.0 draft](../SPEC-0.3.0-draft.md). OASA 0.2.0 has `workflow_id` and no `workload_id`.

## Pool cost

A `pool_cost` record states what a pool costs for a period. The receiver computes a fully loaded rate and allocates it by rate × usage. Idle cost is derived: pool cost for the period minus allocated usage. It is not a producer field. `pool_cost` is its own record type in the [0.3.0 draft](../SPEC-0.3.0-draft.md), separate from `capacity`.

## Quality gate

`task_quality_bar_met` records whether a task passed its in-flight quality check (VEST Gate 1). `outcome_quality_bar_met` records whether the outcome passed post-delivery quality (VEST Gate 2). Both are optional booleans, absent when not evaluated. They are provisional in the [0.3.0 draft](../SPEC-0.3.0-draft.md) and track VEST v0.3.

---

*This page is published by Onaro (BrianOnAI LLC) under CC BY 4.0. FOCUS is a trademark of the FinOps Foundation.*
