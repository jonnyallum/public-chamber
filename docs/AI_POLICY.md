# AI Policy — Public Chamber

## Principles

Public Chamber uses AI exclusively as an **explainer** — never as a decision-maker, opinion-former, or moderator. This document defines the permitted and prohibited uses of AI within the platform.

---

## What AI Does

### Permitted Uses

| Use | Description |
|-----|-------------|
| Bill summarisation | Generating neutral, factual plain-English summaries of Bills |
| Clause extraction | Identifying key clauses, definitions, and affected legislation |
| Impact mapping | Listing groups or sectors affected based on bill text |
| Question generation | Surfacing common questions citizens might have about a bill |
| Search / retrieval | Answering citizen questions about a bill using Hansard sources only |

### Prohibited Uses

| Use | Reason |
|-----|--------|
| Expressing political opinions | Undermines neutrality |
| Recommending how to vote | Constitutes influence / manipulation |
| Generating party statements | Parties write their own — AI cannot speak for them |
| Summarising social media or news | Creates echo chamber risk; only official sources permitted |
| Accessing external URLs | Prevents hallucination and scope creep |
| Moderating comments | AI moderation introduces bias; human moderators only |

---

## Source Constraints

The AI Explainer operates in **strict retrieval mode**. It may only retrieve from:

- Hansard (official parliamentary record)
- UK Parliament Bills website (bills.parliament.uk)
- Parliament's Explanatory Notes
- Party-submitted position statements (stored verbatim in DB)

It may **not** access:
- News websites
- Social media
- Wikipedia
- External commentary or opinion pieces
- Any URL not on the allowlist

---

## Citation Requirements

Every AI-generated output **must** include:

1. The source document name and date
2. The specific page, clause, or section referenced
3. A direct quote of the source text (max 50 words)
4. A link to the official source

If the AI cannot cite a source for a claim, it must not make the claim. It should respond: "I could not find a reliable source for this in the official bill documentation."

---

## Neutrality Enforcement

### System Prompt Constraints

The AI system prompt includes:
- Explicit prohibition on value judgements
- Required use of neutral language (e.g. "the Bill would...", not "the Bill will...")
- Required equal treatment of all parties
- Prohibition on loaded language (e.g. "controversial", "radical", "common sense")

### Red-Team Testing

Before each deployment, the AI explainer is tested against:
- Leading questions designed to elicit opinions
- Prompts attempting to get it to recommend a vote
- Prompts asking it to characterise a party negatively
- Jailbreak attempts

Outputs that fail red-team testing block the deployment.

---

## Logging & Auditing

- All AI inputs and outputs are logged with timestamp and bill reference
- Logs are retained for 12 months
- Logs are accessible to internal auditors and, on request, the Electoral Commission
- No personally identifiable information is included in AI logs

---

## Model Selection

| Stage | Model | Reason |
|-------|-------|--------|
| Embedding | `text-embedding-3-small` | Cost-efficient, accurate for legal text |
| Summarisation | `gpt-4o` | Best accuracy on dense legislative text |
| Fallback | `gpt-4o-mini` | Cost management for high-traffic periods |

All models are accessed via the OpenAI API. No fine-tuning on political content is permitted.

---

## Governance

- AI policy is reviewed every 6 months or before any major AI capability change
- Changes to permitted uses require sign-off from two project maintainers
- Material changes are disclosed in the changelog and on the platform's transparency page
