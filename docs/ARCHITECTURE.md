# Architecture — Public Chamber

## Overview

Public Chamber is built as a **pnpm monorepo** with strict service boundaries between its three main concerns:

1. **Information / Content Layer** — Bills, AI summaries, party statements, live feed
2. **Identity Lane** — GOV.UK One Login, electoral roll verification
3. **Ballot Lane** — Anonymous vote collection and cryptographic counting

Lanes 2 and 3 are technically isolated: they cannot communicate directly and share no database, no runtime, and no secrets.

---

## Repository Structure

```
public-chamber/
├── apps/
│   └── web/                         # Next.js 14 App Router frontend
├── packages/
│   ├── ui/                          # Shared shadcn/ui component library
│   ├── ai-explainer/                # Hansard-grounded RAG pipeline
│   └── types/                       # Shared TypeScript types + Supabase gen types
├── services/
│   ├── parliament-feed/             # Hansard ingestion + bill parser
│   ├── identity/ [ISOLATED]         # GOV.UK One Login gateway
│   └── ballot-api/ [ISOLATED]       # Anonymous ballot collection
├── infra/
│   ├── supabase/                    # Schema, migrations, RLS policies
│   └── terraform/                   # GCP + Vercel IaC
└── docs/
```

---

## Two-Lane Architecture (Security Model)

```
                    CITIZEN
                      │
            ┌────────────────────────────┐
            │       PUBLIC CHAMBER WEB      │
            │    (Next.js • Vercel Edge)     │
            └────────┬───────────┬────────┘
                     │           │
          ┌─────────┴───┐   ┌───┴─────────┐
          │  CONTENT LAYER  │   │  IDENTITY LANE  │
          │  (Supabase DB)  │   │ (GOV.UK Login)  │
          └───────────────┘   └──────┬─────────┘
                                       │
                               Anonymous credential
                                       │
                              ┌───────┴───────┐
                              │  BALLOT LANE    │
                              │  (Isolated DB)  │
                              └───────────────┘
```

### Key Security Properties

- The Identity Lane **cannot** write to the Ballot Lane database
- The Ballot Lane **cannot** read citizen identity data
- The only crossing point is a **short-lived anonymous credential** (blind signature)
- Even a full database breach of the ballot service reveals zero voter identities

---

## Data Flow — Bill Lifecycle

```
Hansard API
    │
    ▼
parliament-feed service
    │  Ingests new bills, amendments, readings
    │  Strips PII, normalises to Bill schema
    ▼
Supabase (bills table)
    │
    ▼
ai-explainer package
    │  RAG pipeline: chunks bill text
    │  Embeds via OpenAI text-embedding-3-small
    │  Stores vectors in pgvector
    │  Generates summary grounded ONLY in official sources
    ▼
Supabase (bill_summaries table)
    │
    ▼
Next.js web app
    │  Displays bill + summary + party positions
    │  Forces read-through before vote unlocks
    ▼
[Phase 2] Ballot pipeline
```

---

## Frontend Architecture (apps/web)

Built with **Next.js 14 App Router**:

```
apps/web/
├── app/
│   ├── (public)/
│   │   ├── page.tsx              # Homepage / live dashboard
│   │   ├── bills/
│   │   │   ├── page.tsx          # Bill index
│   │   │   └── [id]/page.tsx     # Individual bill + vote UI
│   │   └── companion/
│   │       └── page.tsx          # Live Parliament Companion dashboard
│   ├── (auth)/
│   │   └── verify/page.tsx       # GOV.UK One Login callback
│   ├── api/
│   │   ├── bills/route.ts        # Bill CRUD endpoints
│   │   ├── feed/route.ts         # Parliament TV feed proxy
│   │   └── vote/route.ts         # Vote submission (Phase 2)
│   └── layout.tsx
├── components/
│   ├── companion/
│   │   ├── LiveFeed.tsx          # Parliament TV embed
│   │   └── VoteTally.tsx         # Real-time vote display
│   ├── bills/
│   │   ├── BillCard.tsx
│   │   ├── BillReader.tsx        # Forced read-through component
│   │   └── VoteButton.tsx        # Unlocks after full read
│   └── ui/                       # shadcn/ui components
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   └── hansard.ts            # Hansard API client
└── types/
    └── index.ts
```

---

## Realtime Architecture

Vote tallies update live using **Supabase Realtime** (Postgres Changes):

1. Ballot API writes anonymous vote to `vote_tallies` table
2. Supabase broadcasts the change via WebSocket channel
3. `VoteTally.tsx` subscribes to the channel and updates state
4. No polling — pure push

---

## AI Explainer Design Principles

- **Retrieval-only:** No generative hallucination. Every claim must be traceable to a Hansard source chunk.
- **Citation-mandatory:** Every summary paragraph includes a citation to the source document and page.
- **Read-only access:** The AI has no write access to any database.
- **No opinion:** Summaries are factual. Party positions come from party-submitted statements, not AI inference.
- **Adversarial testing:** The prompt is tested against jailbreak attempts before every deployment.

---

## Deployment Architecture

| Service | Platform | Notes |
|---------|----------|-------|
| `apps/web` | Vercel Edge | Global CDN, ISR for bill pages |
| `services/parliament-feed` | GCP Cloud Run | Scheduled ingestion jobs |
| `services/identity` | GCP Cloud Run (VPC) | Private, not public-facing |
| `services/ballot-api` | GCP Cloud Run (VPC) | Isolated VPC, no public DNS |
| Database (content) | Supabase (managed Postgres) | Row-level security enforced |
| Database (ballot) | GCP Cloud SQL (isolated) | Separate project, no shared secrets |
| Vectors | Supabase pgvector | Bill text embeddings |
