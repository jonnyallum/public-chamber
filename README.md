# Public Chamber

> A real-time conversation between the British public and Parliament.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-alpha-orange.svg)
![Stack](https://img.shields.io/badge/stack-Next.js%20%7C%20Supabase%20%7C%20Vercel-black)

---

## What is Public Chamber?

Public Chamber is a civic technology platform that turns every Parliamentary sitting into a live, structured dialogue between lawmakers and the British public. It is not a petition site, a social network, or a polling tool — it is a **verified, cryptographically secure, bias-resistant advisory system** built to hold Parliament accountable to the people it serves.

For every Bill introduced in Parliament, citizens receive:
- A push notification
- A neutral AI-generated summary (sourced exclusively from Hansard and official documents)
- Equal-length statements from all major parties
- A single Yes / No vote — unlocked only after reading the above

The aggregated result streams live alongside Parliament TV and YouTube, overlaying the debate in real time.

---

## Core Features

### Parliament Companion (Live Dashboard)
A split-screen interface showing:
- **Left panel:** Live Parliament TV / YouTube debate feed
- **Right panel:** Real-time public vote split, updating every few seconds
- Party position indicators and bill status tracker
- Historical vote archive with searchable bill index

### Structured Deliberation (No Echo Chambers)
- Users must scroll through official bill text, AI summary, and party statements before the Yes/No button unlocks
- No open comment feeds — replaced with moderated **Pros / Cons / Questions** cards
- No virality-driven algorithms
- AI acts strictly as an **explainer**, never as a decision-maker

### The Mandate Model
- All votes are advisory by default
- A **binding threshold** (70–75% supermajority) triggers a formal parliamentary obligation to pass the Bill as drafted — preventing amendments that dilute public intent
- Threshold logic is fully auditable and open source

### Verified Identity + Secret Ballot
- Citizens authenticate via **GOV.UK One Login** or electoral roll verification
- Identity service validates eligibility, then issues an anonymous cryptographic credential
- Ballot service receives **only the anonymous credential** — it cannot link a vote to a voter
- End-to-end verifiability using public-key cryptography and threshold decryption
- Independent auditors can verify the count without server-side trust

---

## Architecture Overview

```
public-chamber/
├── apps/
│   ├── web/                  # Next.js 14 frontend (App Router)
│   └── mobile/               # React Native (Expo) — future
├── packages/
│   ├── ui/                   # Shared component library
│   ├── ballot/               # Cryptographic ballot engine
│   └── ai-explainer/         # RAG pipeline (Hansard-grounded)
├── services/
│   ├── identity/             # GOV.UK One Login / electoral roll gateway
│   ├── ballot-api/           # Anonymous voting API (isolated)
│   └── parliament-feed/      # Hansard + Parliament TV ingestion
├── infra/
│   ├── supabase/             # DB schema, RLS policies, migrations
│   └── terraform/            # Cloud infrastructure (GCP + Vercel)
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   ├── AI_POLICY.md
│   └── MANDATE_MODEL.md
└── .github/
    └── workflows/            # CI/CD pipelines
```

### Two-Lane Architecture

The platform enforces strict **technical separation** between two lanes:

| Lane | Responsibility | Can identify voter? |
|------|---------------|---------------------|
| **Information / Content** | Bills, summaries, party statements, live feed | N/A |
| **Ballot** | Anonymous vote collection and counting | No |

This "blast radius" containment ensures that even a full compromise of the ballot service reveals **zero voter identities**.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), Tailwind CSS, shadcn/ui |
| Mobile | React Native / Expo (Phase 2) |
| Backend / DB | Supabase (PostgreSQL + RLS + Realtime) |
| Auth | GOV.UK One Login (primary), Supabase Auth (secondary) |
| AI / RAG | LangChain + OpenAI GPT-4o, Hansard-only retrieval |
| Hosting | Vercel (frontend), GCP Cloud Run (services) |
| Cryptography | blind signatures / threshold decryption (TBD: ZK proofs) |
| CI/CD | GitHub Actions |

---

## Roadmap

### Phase 1 — Parliament Companion (MVP)
- [ ] Hansard ingestion pipeline
- [ ] Bill index + AI summary generation
- [ ] Parliament TV live feed integration
- [ ] Read-only public dashboard (no voting yet)
- [ ] Party position display

### Phase 2 — Verified Voting
- [ ] GOV.UK One Login integration
- [ ] Anonymous credential issuance
- [ ] Ballot API with cryptographic separation
- [ ] Live vote tally with Supabase Realtime
- [ ] End-to-end verifiability audit trail

### Phase 3 — Mandate Engine
- [ ] Threshold binding logic
- [ ] Independent auditor access portal
- [ ] Public cryptographic proof export
- [ ] Parliamentary API integration (formal submission)

### Phase 4 — Mobile & Scale
- [ ] React Native / Expo app (iOS + Android)
- [ ] Push notification pipeline
- [ ] Multi-language support
- [ ] Accessibility audit (WCAG 2.2 AA)

---

## Security & Legal Status

> **The ballot and identity services are NOT included in this repository.**
> They remain isolated architecture boundaries pending:
> - External legal review
> - Privacy impact assessment
> - Accessibility audit (WCAG 2.2 AA)
> - Penetration testing
> - Cryptographic review

The read-only Parliament Companion is the safe starting point. Voting infrastructure will be released separately once the above reviews are complete.

---

## Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+
- Supabase CLI
- A Supabase project
- A Vercel account

### Installation

```bash
git clone https://github.com/jonnyallum/public-chamber.git
cd public-chamber
pnpm install
cp .env.example .env.local
# Fill in your environment variables
pnpm dev
```

### Environment Variables

See `.env.example` for the full list. Key variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
HANSARD_API_BASE_URL=
PARLIAMENT_TV_FEED_URL=
```

---

## Contributing

Public Chamber is open source and contributions are welcome. Please read the docs before submitting a PR:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System design decisions
- [`docs/SECURITY.md`](docs/SECURITY.md) — Security model and responsible disclosure
- [`docs/AI_POLICY.md`](docs/AI_POLICY.md) — AI usage constraints

All contributors must agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Licence

MIT — see [LICENSE](LICENSE)

---

*Built in Nottingham, England. Designed to fix British democracy.*
