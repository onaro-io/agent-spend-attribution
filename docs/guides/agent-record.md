---
title: The Agent Record — Best Practices for Owning and Accounting for AI Agents
version: 1.0 (draft)
date: 2026-12-04
license: CC BY 4.0
author: Brian Diamond
---

# The Agent Record

**Best practices for owning and accounting for AI agents**

Every AI agent in your organization should have a person who answers for it, a budget that pays for it, and a record that says what it is for. This guide describes that record, who keeps it, and how to keep it current. It works with any agent registry, any AI vendor and any accounting system.

## Contents

1. [Why the agent record matters](#1-why-the-agent-record-matters)
2. [Six principles](#2-six-principles)
3. [The minimum agent record](#3-the-minimum-agent-record)
4. [Roles](#4-roles)
5. [The agent lifecycle](#5-the-agent-lifecycle)
6. [Identity: one agent, one ID, everywhere](#6-identity-one-agent-one-id-everywhere)
7. [Budgets and alerts](#7-budgets-and-alerts)
8. [Keeping the record current](#8-keeping-the-record-current)
9. [Measuring readiness](#9-measuring-readiness)
10. [Approval checklist](#10-approval-checklist)
11. [Applying this in your registry](#11-applying-this-in-your-registry)

---

## 1. Why the agent record matters

AI agents now do work that people used to do: answer customers, process invoices, write code, screen candidates. They also spend money, on model calls, on platform credits, on the compute they run on.

Most organizations already track that work in an agent registry. The registry knows the agent exists. What it usually doesn't know is who is accountable for it, which department pays for it, and what it was approved to do. When those fields are blank, three things happen:

- **Spend goes unowned.** The bill arrives, and nobody can say whose it is.
- **Agents outlive their purpose.** Pilots keep running after the project ends.
- **Risk has no owner.** When an agent misbehaves, there is no one to call.

A complete agent record fixes all three. It takes a few minutes per agent, and it is far easier to do at approval than to reconstruct later.

## 2. Six principles

1. **Every agent has a person.** Not a team mailbox, not a service account: a named individual who answers for what the agent does and what it costs.
2. **Register before it runs.** An agent goes into the registry, with a complete record, before it touches production data or spends money.
3. **Cost follows ownership.** The owner's department or cost center pays for the agent's spend unless the record says otherwise.
4. **One agent, one identity.** An agent keeps the same stable ID everywhere it appears: registries, usage data, invoices and the ledger.
5. **Records are reviewed, not just created.** Owners confirm their agents on a regular cadence, and agents without a current owner are paused.
6. **Retire on purpose.** An agent that is no longer needed is archived with a date and a reason, not left running.

## 3. The minimum agent record

These are the fields every agent should carry. Use your registry's built-in field where one exists, and add a custom field where it doesn't.

| Field | What it holds | Why it matters |
|---|---|---|
| **Name** | A clear, unique name people recognize | Finds the agent in reports and conversations |
| **Stable ID** | The registry's permanent identifier for the agent | Joins the agent to its usage, its bills and its ledger lines |
| **Owner** | One named person | The single point of accountability |
| **Department or cost center** | Who pays | Puts the agent's cost in the right budget |
| **Business purpose** | One sentence: what the agent does and for whom | Lets reviewers judge whether it is still needed |
| **Environment** | Production, test or development | Keeps test spend out of production budgets |
| **Provider and model** | Which AI services the agent calls | Explains the cost and the risk profile |
| **Monthly budget** | The amount the owner expects it to spend | The basis for alerts and variance |
| **Status** | Proposed, active, paused or retired | Shows what should be running |
| **Approval** | Who approved it, and when | Proves it went through review |
| **Next review date** | When the owner confirms the record again | Keeps the record from going stale |

If you can only start with three, start with **owner**, **department or cost center**, and **stable ID**. Those three are enough to put every dollar in the right place.

## 4. Roles

| Role | Responsible for |
|---|---|
| **Agent owner** | The agent's purpose, its behavior and its spend. Confirms the record at every review. Retires the agent when it is no longer needed. |
| **Approver** | Checks the record is complete before the agent runs. Often the owner's manager, or a governance or architecture board. |
| **Cost center owner** | Accepts the agent's cost against their budget. Usually a department head or budget holder. |
| **Platform administrator** | Keeps the registry configured: required fields, custom fields, permissions, and the link to cost data. |
| **Finance** | Reconciles agent spend to the ledger each month, and follows up on anything without an owner. |

One person can hold more than one role in a small organization. The owner and the approver should be different people.

## 5. The agent lifecycle

1. **Propose.** The future owner fills in the minimum record.
2. **Approve.** The approver checks the record against the checklist in section 10.
3. **Register.** The agent goes into the registry with its stable ID, status set to active.
4. **Run.** Usage and cost flow against that ID. The budget is watched.
5. **Review.** On the review date, the owner confirms the owner, department, purpose and budget, or changes them.
6. **Retire.** The owner sets the status to retired, records the date and the reason, and turns off the agent's access and keys.

An agent that changes owner, department or purpose goes back through approval.

## 6. Identity: one agent, one ID, everywhere

An agent often appears in several places at once: a platform's registry, an identity directory, an AI provider's usage data, an invoice, and eventually the ledger. Accounting only works when those places agree that they are describing the same agent.

- **Use the registry's stable ID as the agent's identity.** Never use the display name as the key; names change.
- **Carry the ID onto usage.** Configure the agent so that every call it makes carries its ID, for example as a tag, project, key or metadata field that the provider records. Untagged usage cannot be traced back to an agent.
- **Record other IDs the agent has.** When the same agent is registered in more than one system, store each system's ID on the record, so the agent can be recognized everywhere.
- **Give each agent its own credentials.** Shared keys make spend impossible to split.

## 7. Budgets and alerts

- **Every active agent has a monthly budget**, even an estimate. A budget of zero is a decision, and it should be recorded as one.
- **Alert the owner before the money is gone**: a warning at a set share of the budget, and a second alert when it is exceeded.
- **Review variance monthly.** An agent consistently far under budget may be unused; one consistently over may need a new budget or a different model.
- **Watch the spend with no agent.** Cost that cannot be traced to any registered agent usually means an unregistered agent, a shared key, or missing tags. Treat it as a finding, not a rounding error.

## 8. Keeping the record current

| Cadence | What to do |
|---|---|
| **Monthly** | Finance reconciles agent spend to the ledger and follows up on spend without an owner or a department. |
| **Quarterly** | Each owner confirms their agents: still needed, still the owner, correct department, correct budget. |
| **On change** | When an owner changes role or leaves, their agents are reassigned before the move is final. |
| **On retirement** | Status set to retired, access and keys revoked, final spend closed out. |

An agent whose owner has left, or whose review is overdue, is paused until someone takes it on.

## 9. Measuring readiness

Four numbers tell you how healthy your agent records are:

- **Owner coverage:** the share of active agents with a named person as owner.
- **Cost center coverage:** the share of active agents with a department or cost center.
- **Attributed spend:** the share of AI spend that traces to a registered agent with an owner and a cost center.
- **Unregistered spend:** the AI spend that traces to no registered agent at all.

Aim for 100% on the first three and zero on the fourth. Report them to the same audience that sees your cloud spend.

## 10. Approval checklist

Use this once per agent, before it runs.

- [ ] The agent has a clear, unique name.
- [ ] The agent has a stable ID in the registry.
- [ ] The owner is one named person, and that person has accepted the role.
- [ ] A department or cost center is recorded, and its owner has accepted the cost.
- [ ] The business purpose is written in one sentence.
- [ ] The environment is recorded: production, test or development.
- [ ] The provider and model are recorded.
- [ ] A monthly budget is set, with an alert.
- [ ] The agent has its own credentials, and its usage carries its ID.
- [ ] The approver and approval date are recorded.
- [ ] A next review date is set.

## 11. Applying this in your registry

Every registry can hold this record, whether it is a platform's own agent registry, an IT service management system, an HR or finance system, or a spreadsheet to start.

- **Use built-in fields first.** Most registries already have a name, ID, description, status and some form of owner or manager.
- **Add custom fields for the rest.** Department or cost center, environment, budget and review date are often missing; add them as required fields.
- **Make the record required at registration.** A registry that allows blank owners will collect blank owners.
- **Keep values consistent across registries.** Use the same department and cost center codes your finance system uses, so cost lands in the right place without translation.
- **Connect the registry to your cost data.** The record is most useful when the spend each agent generates is matched to it automatically, every month.

---

*This guide is published under the Creative Commons Attribution 4.0 license (CC BY 4.0). You may adopt, adapt and share it with attribution. It complements the Open Agent Spend Attribution (OASA) specification at oasaspec.org.*
