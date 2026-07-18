import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      {/* Navigation */}
      <nav className="border-b border-border bg-background px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">Public Chamber</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              Alpha
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/bills" className="text-sm text-muted-foreground hover:text-foreground">
              Bills
            </Link>
            <Link href="/companion" className="text-sm text-muted-foreground hover:text-foreground">
              Live Companion
            </Link>
            <Link
              href="/verify"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Verify &amp; Vote
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mx-auto max-w-3xl">
          <h1 className="mb-6 text-5xl font-bold tracking-tight sm:text-6xl">
            Your voice,{' '}
            <span className="text-primary">inside Parliament</span>
          </h1>
          <p className="mb-10 text-xl text-muted-foreground">
            Every bill. Every vote. Every MP accountable.
            Public Chamber connects the British public directly to Parliament
            — in real time.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/companion"
              className="rounded-md bg-primary px-8 py-3 text-base font-semibold text-primary-foreground shadow-sm"
            >
              Watch Live Debate
            </Link>
            <Link
              href="/bills"
              className="rounded-md border border-input bg-background px-8 py-3 text-base font-semibold"
            >
              Browse Bills
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="bg-muted/50 px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <h2 className="mb-12 text-center text-3xl font-bold">How it works</h2>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-xl border bg-background p-6">
              <div className="mb-4 text-3xl">📊</div>
              <h3 className="mb-2 text-lg font-semibold">Read the bill</h3>
              <p className="text-muted-foreground">
                Every bill comes with a neutral AI summary from Hansard, party positions,
                and key clauses — in plain English.
              </p>
            </div>
            <div className="rounded-xl border bg-background p-6">
              <div className="mb-4 text-3xl">✅</div>
              <h3 className="mb-2 text-lg font-semibold">Vote Yes or No</h3>
              <p className="text-muted-foreground">
                After reading, cast your verified vote. GOV.UK One Login ensures
                only real British citizens vote — anonymously.
              </p>
            </div>
            <div className="rounded-xl border bg-background p-6">
              <div className="mb-4 text-3xl">🏛️</div>
              <h3 className="mb-2 text-lg font-semibold">Watch Parliament respond</h3>
              <p className="text-muted-foreground">
                See public votes displayed live alongside the Parliamentary debate.
                MPs know what the country thinks — in real time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mandate Banner */}
      <section className="px-6 py-16 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="mb-4 text-2xl font-bold">
            When 72.5% of Britain agrees, Parliament must listen.
          </h2>
          <p className="text-muted-foreground">
            Our Mandate Model means a supermajority isn't just advisory —
            it creates a formal parliamentary obligation.
          </p>
          <Link href="/docs/mandate" className="mt-6 inline-block text-sm text-primary underline">
            Learn how the Mandate Model works →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © 2025 Public Chamber. Built in Nottingham, England.
          </p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/docs/privacy">Privacy</Link>
            <Link href="/docs/security">Security</Link>
            <a href="https://github.com/jonnyallum/public-chamber" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </main>
  )
}
