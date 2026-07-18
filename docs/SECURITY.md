# Security Model — Public Chamber

## Responsible Disclosure

If you discover a security vulnerability in Public Chamber, please report it by emailing **security@publicchamber.uk** (not via GitHub Issues). We will respond within 48 hours and aim to resolve confirmed vulnerabilities within 30 days.

Please do not publicly disclose the vulnerability until we have had a chance to address it.

---

## Threat Model

### Assets We Protect

| Asset | Sensitivity | Consequence of breach |
|-------|-------------|----------------------|
| Citizen identity data | Critical | Deanonymisation, chilling effect on democratic participation |
| Vote-to-identity mapping | Critical | Vote coercion, intimidation |
| Vote tallies (aggregate) | High | Public trust in the platform |
| Bill summaries | Medium | Misinformation, manipulation |
| Personal account data | Medium | Privacy breach |

### Threats We Consider

- **Sybil attacks** — bot swarms creating fake votes
- **Vote buying / coercion** — voter identity linked to vote
- **AI manipulation** — biased or false bill summaries
- **Insider threats** — staff with DB access identifying voters
- **State actor interference** — targeted disruption of a democratic tool
- **DDoS** — rendering the platform unavailable during key votes

---

## Security Controls

### Identity Verification
- Citizens must authenticate via **GOV.UK One Login** (OIDC)
- Electoral roll verification confirms UK citizenship and voting eligibility
- Rate limiting on all authentication endpoints
- Multi-factor authentication enforced for GOV.UK One Login

### Cryptographic Ballot Separation

The ballot system uses **blind signatures** to ensure:

1. The **Identity Service** verifies the citizen is eligible
2. It issues a **blinded credential** — signed without knowing the vote
3. The citizen unblinds the credential
4. The **Ballot Service** accepts only the anonymous unblinded credential
5. The Ballot Service cannot link the credential to any citizen identity

This is equivalent to putting a ballot paper in a carbon-copy envelope: the notary sees you sign the envelope but never sees the ballot inside.

### Database Security
- **Supabase Row-Level Security (RLS)** enforced on all tables
- No service role keys exposed to the frontend
- Identity DB and Ballot DB are in **separate GCP projects**
- No cross-project IAM bindings between identity and ballot services
- All data encrypted at rest (AES-256) and in transit (TLS 1.3)

### Application Security
- All dependencies scanned with `pnpm audit` in CI
- Dependabot enabled for automated security patches
- Content Security Policy (CSP) headers on all pages
- CORS restricted to known origins
- All user inputs sanitised and validated with Zod
- No `eval()` or dynamic code execution

### AI Security
- The AI explainer operates in **retrieval-only mode**
- It cannot access external URLs or APIs beyond Hansard
- All AI outputs are logged and auditable
- Prompt injection mitigation: user input is never interpolated directly into system prompts
- Outputs are tested against adversarial inputs before deployment

### Infrastructure
- All production services run in private VPCs
- Identity and Ballot services have no public DNS
- WAF (Cloud Armor) on public-facing services
- Audit logs enabled for all GCP resources
- Principle of least privilege for all service accounts

---

## Audits & Reviews Required Before Voting Goes Live

- [ ] External legal review (Electoral Commission consultation)
- [ ] Privacy Impact Assessment (ICO guidance)
- [ ] Accessibility audit (WCAG 2.2 AA — RNIB / AbilityNet)
- [ ] Penetration test (CREST-accredited firm)
- [ ] Cryptographic review of ballot scheme (academic/NCSC)
- [ ] GOV.UK One Login integration approval

---

## Known Limitations (MVP / Phase 1)

- Phase 1 is **read-only** (no voting)
- GOV.UK One Login is not yet integrated
- The ballot cryptographic scheme is designed but not implemented
- No formal penetration test has been conducted yet

These limitations are **intentional and acknowledged**. The platform will not accept votes until all Phase 2 security requirements are met.
