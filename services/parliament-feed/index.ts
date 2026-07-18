/**
 * Parliament Feed Service
 *
 * Ingests Bills and amendments from the UK Parliament API (bills.parliament.uk)
 * and the Hansard API, normalises them to the internal Bill schema,
 * and writes them to the Supabase database.
 *
 * This service runs on a schedule (GCP Cloud Scheduler — every 15 minutes during
 * Parliamentary sitting hours) and on webhook triggers from Parliament's API.
 *
 * Security: This service has READ-ONLY access to Parliament APIs and
 * WRITE access to the content/bills tables only.
 * It has NO access to the identity or ballot databases.
 */

import { createClient } from '@supabase/supabase-js'

// --- Types ---

export interface Bill {
  id: string
  parliament_bill_id: number
  title: string
  short_description: string
  long_title: string
  bill_type: 'government' | 'private_members' | 'private'
  current_stage: BillStage
  introduced_date: string
  last_updated: string
  originating_house: 'Commons' | 'Lords'
  sponsors: BillSponsor[]
  sessions: string[]
  hansard_url: string
  full_text_url: string
  is_active: boolean
}

export type BillStage =
  | 'first_reading'
  | 'second_reading'
  | 'committee'
  | 'report'
  | 'third_reading'
  | 'royal_assent'
  | 'defeated'
  | 'withdrawn'

export interface BillSponsor {
  name: string
  party: string
  constituency?: string
  is_lead_sponsor: boolean
}

// --- Parliament API Client ---

const PARLIAMENT_API_BASE = process.env.PARLIAMENT_API_BASE || 'https://bills-api.parliament.uk/api/v1'
const HANSARD_API_BASE = process.env.HANSARD_API_BASE || 'https://hansard-api.parliament.uk/search'

async function fetchActiveBills(skip = 0, take = 25): Promise<any[]> {
  const url = `${PARLIAMENT_API_BASE}/Bills?CurrentHouse=All&IsDefeated=false&skip=${skip}&take=${take}`
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    next: { revalidate: 900 } // 15 mins
  })

  if (!res.ok) {
    throw new Error(`Parliament API error: ${res.status} ${res.statusText}`)
  }

  const data = await res.json()
  return data.items || []
}

async function fetchBillDetails(billId: number): Promise<any> {
  const url = `${PARLIAMENT_API_BASE}/Bills/${billId}`
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } })
  if (!res.ok) throw new Error(`Bill detail fetch failed: ${billId}`)
  return res.json()
}

// --- Schema Normalisation ---

function normaliseBill(raw: any): Omit<Bill, 'id'> {
  return {
    parliament_bill_id: raw.billId,
    title: raw.shortTitle || raw.longTitle,
    short_description: raw.summary || '',
    long_title: raw.longTitle || '',
    bill_type: normaliseBillType(raw.billType?.name),
    current_stage: normaliseStage(raw.currentStage?.description),
    introduced_date: raw.introducedSessionId?.startDate || '',
    last_updated: new Date().toISOString(),
    originating_house: raw.originatingHouse === 'Lords' ? 'Lords' : 'Commons',
    sponsors: (raw.sponsors || []).map((s: any) => ({
      name: s.member?.name || 'Unknown',
      party: s.member?.party?.abbreviation || 'Unknown',
      constituency: s.member?.memberFrom,
      is_lead_sponsor: s.isLead,
    })),
    sessions: raw.sessionIds || [],
    hansard_url: `https://hansard.parliament.uk/search?startDate=${raw.introducedSessionId?.startDate}&searchTerm=${encodeURIComponent(raw.shortTitle)}`,
    full_text_url: `https://bills.parliament.uk/bills/${raw.billId}`,
    is_active: !raw.isDefeated && !raw.billWithdrawn,
  }
}

function normaliseBillType(type?: string): Bill['bill_type'] {
  if (!type) return 'government'
  if (type.toLowerCase().includes('private members')) return 'private_members'
  if (type.toLowerCase().includes('private')) return 'private'
  return 'government'
}

function normaliseStage(stage?: string): BillStage {
  if (!stage) return 'first_reading'
  const s = stage.toLowerCase()
  if (s.includes('royal assent')) return 'royal_assent'
  if (s.includes('third')) return 'third_reading'
  if (s.includes('report')) return 'report'
  if (s.includes('committee')) return 'committee'
  if (s.includes('second')) return 'second_reading'
  return 'first_reading'
}

// --- Database Upsert ---

async function upsertBill(bill: Omit<Bill, 'id'>): Promise<void> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  const { error } = await supabase
    .from('bills')
    .upsert(
      { ...bill },
      { onConflict: 'parliament_bill_id' }
    )

  if (error) {
    console.error(`Failed to upsert bill ${bill.parliament_bill_id}:`, error)
    throw error
  }
}

// --- Main Ingestion Job ---

export async function ingestParliamentFeed(): Promise<{ ingested: number; errors: number }> {
  console.log('[parliament-feed] Starting ingestion...')

  let skip = 0
  const take = 25
  let ingested = 0
  let errors = 0
  let hasMore = true

  while (hasMore) {
    const rawBills = await fetchActiveBills(skip, take)
    if (rawBills.length < take) hasMore = false

    for (const raw of rawBills) {
      try {
        const details = await fetchBillDetails(raw.billId)
        const normalised = normaliseBill(details)
        await upsertBill(normalised)
        ingested++
      } catch (err) {
        console.error(`Error processing bill ${raw.billId}:`, err)
        errors++
      }
    }

    skip += take
  }

  console.log(`[parliament-feed] Done. Ingested: ${ingested}, Errors: ${errors}`)
  return { ingested, errors }
}

// Entry point for Cloud Run job
if (require.main === module) {
  ingestParliamentFeed()
    .then(({ ingested, errors }) => {
      console.log(`Ingestion complete: ${ingested} bills, ${errors} errors`)
      process.exit(errors > 0 ? 1 : 0)
    })
    .catch((err) => {
      console.error('Fatal error:', err)
      process.exit(1)
    })
}
