-- =============================================================================
-- PUBLIC CHAMBER — Supabase Database Schema
-- Content/Information Layer (NOT the ballot database)
-- =============================================================================
-- This schema covers the read-only Parliament Companion and Bill Index.
-- The Ballot database is in a separate isolated GCP Cloud SQL instance.
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";

-- =============================================================================
-- BILLS
-- =============================================================================

CREATE TYPE bill_type AS ENUM ('government', 'private_members', 'private');
CREATE TYPE bill_stage AS ENUM (
  'first_reading', 'second_reading', 'committee',
  'report', 'third_reading', 'royal_assent', 'defeated', 'withdrawn'
);
CREATE TYPE originating_house AS ENUM ('Commons', 'Lords');

CREATE TABLE bills (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parliament_bill_id  INTEGER UNIQUE NOT NULL,
  title               TEXT NOT NULL,
  short_description   TEXT,
  long_title          TEXT,
  bill_type           bill_type NOT NULL DEFAULT 'government',
  current_stage       bill_stage NOT NULL DEFAULT 'first_reading',
  introduced_date     DATE,
  last_updated        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  originating_house   originating_house NOT NULL DEFAULT 'Commons',
  sponsors            JSONB NOT NULL DEFAULT '[]',
  sessions            TEXT[] NOT NULL DEFAULT '{}',
  hansard_url         TEXT,
  full_text_url       TEXT,
  is_active           BOOLEAN NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bills_parliament_bill_id ON bills (parliament_bill_id);
CREATE INDEX idx_bills_current_stage ON bills (current_stage);
CREATE INDEX idx_bills_is_active ON bills (is_active);
CREATE INDEX idx_bills_last_updated ON bills (last_updated DESC);

-- =============================================================================
-- BILL SUMMARIES (AI-generated, Hansard-grounded)
-- =============================================================================

CREATE TABLE bill_summaries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id         UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  plain_english   TEXT NOT NULL,
  key_clauses     JSONB NOT NULL DEFAULT '[]',  -- [{ clause: string, page: string, source: string }]
  impact_groups   TEXT[] NOT NULL DEFAULT '{}', -- groups affected by the bill
  faq             JSONB NOT NULL DEFAULT '[]',  -- [{ question: string, answer: string, source: string }]
  model_used      TEXT NOT NULL DEFAULT 'gpt-4o',
  sources         JSONB NOT NULL DEFAULT '[]',  -- cited source documents
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_current      BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (bill_id, is_current)
);

CREATE INDEX idx_bill_summaries_bill_id ON bill_summaries (bill_id);

-- =============================================================================
-- PARTY POSITIONS
-- Verbatim statements from parties. AI does NOT generate these.
-- =============================================================================

CREATE TABLE party_positions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id         UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  party_name      TEXT NOT NULL,
  party_slug      TEXT NOT NULL, -- e.g. 'labour', 'conservative', 'lib-dem'
  party_colour    TEXT NOT NULL DEFAULT '#666666',
  position        TEXT NOT NULL CHECK (position IN ('support', 'oppose', 'abstain', 'undecided')),
  statement       TEXT NOT NULL, -- verbatim party statement, max 500 chars
  statement_url   TEXT,
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_official     BOOLEAN NOT NULL DEFAULT false, -- true = submitted by party officially
  UNIQUE (bill_id, party_slug)
);

CREATE INDEX idx_party_positions_bill_id ON party_positions (bill_id);

-- =============================================================================
-- BILL EMBEDDINGS (pgvector for RAG)
-- =============================================================================

CREATE TABLE bill_embeddings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id     UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  chunk_text  TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  source_url  TEXT,
  embedding   vector(1536) NOT NULL, -- text-embedding-3-small dimensions
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bill_embeddings_bill_id ON bill_embeddings (bill_id);
CREATE INDEX idx_bill_embeddings_vector ON bill_embeddings USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- =============================================================================
-- VOTE TALLIES (aggregate only — no individual votes here)
-- Individual votes are in the isolated Ballot DB
-- =============================================================================

CREATE TABLE vote_tallies (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id         UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE UNIQUE,
  yes_count       INTEGER NOT NULL DEFAULT 0,
  no_count        INTEGER NOT NULL DEFAULT 0,
  total_count     INTEGER NOT NULL DEFAULT 0 GENERATED ALWAYS AS (yes_count + no_count) STORED,
  yes_percentage  NUMERIC(5, 2) GENERATED ALWAYS AS (
    CASE WHEN (yes_count + no_count) = 0 THEN 0
    ELSE ROUND((yes_count::NUMERIC / (yes_count + no_count)) * 100, 2)
    END
  ) STORED,
  mandate_reached BOOLEAN NOT NULL DEFAULT false, -- true when yes_percentage >= 72.5 AND total >= 500000
  last_updated    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_vote_tallies_bill_id ON vote_tallies (bill_id);

-- Trigger to update mandate_reached automatically
CREATE OR REPLACE FUNCTION update_mandate_status()
RETURNS TRIGGER AS $$
BEGIN
  NEW.mandate_reached := (
    NEW.total_count >= 500000 AND
    (NEW.yes_percentage >= 72.5 OR (100 - NEW.yes_percentage) >= 72.5)
  );
  NEW.last_updated := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_mandate
  BEFORE INSERT OR UPDATE ON vote_tallies
  FOR EACH ROW EXECUTE FUNCTION update_mandate_status();

-- =============================================================================
-- MPs (for scorecard feature)
-- =============================================================================

CREATE TABLE mps (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parliament_id       INTEGER UNIQUE NOT NULL,
  name                TEXT NOT NULL,
  party               TEXT NOT NULL,
  constituency        TEXT NOT NULL,
  photo_url           TEXT,
  is_active           BOOLEAN NOT NULL DEFAULT true,
  mandate_votes_with  INTEGER NOT NULL DEFAULT 0,
  mandate_votes_against INTEGER NOT NULL DEFAULT 0,
  mandate_abstentions INTEGER NOT NULL DEFAULT 0,
  last_updated        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mps_parliament_id ON mps (parliament_id);
CREATE INDEX idx_mps_party ON mps (party);

-- =============================================================================
-- ROW-LEVEL SECURITY
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_tallies ENABLE ROW LEVEL SECURITY;
ALTER TABLE mps ENABLE ROW LEVEL SECURITY;

-- Public read access for content tables
CREATE POLICY "Public read bills" ON bills FOR SELECT USING (true);
CREATE POLICY "Public read summaries" ON bill_summaries FOR SELECT USING (is_current = true);
CREATE POLICY "Public read party positions" ON party_positions FOR SELECT USING (true);
CREATE POLICY "Public read vote tallies" ON vote_tallies FOR SELECT USING (true);
CREATE POLICY "Public read MPs" ON mps FOR SELECT USING (is_active = true);

-- Service role only for writes (parliament-feed service)
CREATE POLICY "Service write bills" ON bills FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "Service update bills" ON bills FOR UPDATE USING (auth.role() = 'service_role');
CREATE POLICY "Service write summaries" ON bill_summaries FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "Service write embeddings" ON bill_embeddings FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "Service write party positions" ON party_positions FOR INSERT WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "Service update vote tallies" ON vote_tallies FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service write MPs" ON mps FOR ALL USING (auth.role() = 'service_role');

-- Embeddings: no public read (only via server-side API)
CREATE POLICY "No public read embeddings" ON bill_embeddings FOR SELECT USING (false);
