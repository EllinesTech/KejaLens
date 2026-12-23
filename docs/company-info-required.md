# KejaLens — Company Information Required Before Publication

**Status:** INCOMPLETE — legal pages MUST NOT be published to production until all items below are confirmed.

This document lists every legal entity detail that is unknown or unconfirmed at implementation time. Each item must be supplied by the business owner, confirmed by a Kenyan advocate, and recorded in `apps/web/lib/company-info.ts` before legal pages go live.

---

## 1. Operating Entity

| Item | Required | Current Value |
|---|---|---|
| Registered legal name | Yes — required for all legal pages | `[COMPANY LEGAL NAME — pending confirmation]` |
| Company type | Yes (e.g. private company limited by shares, sole proprietorship, partnership) | Unknown |
| Company Registration Number (BRS / Companies Act) | Yes | `[COMPANY REGISTRATION NUMBER — pending confirmation]` |
| Registered physical address | Yes | `[REGISTERED ADDRESS — pending confirmation]` |
| Director(s) full name(s) | Yes | Unknown |
| Beneficial owner(s) | Required under POCAMLA | Unknown |

**BRS:** Business Registration Service (brs.go.ke) — required for private companies registered in Kenya under the Companies Act 2015 or the Business Names Act.

---

## 2. Tax

| Item | Required | Current Value |
|---|---|---|
| KRA Tax PIN | Yes — required on invoices and financial dealings | Unknown |
| VAT registration number | Required if annual taxable turnover exceeds KES 5 million | Unknown |

---

## 3. Data Protection (ODPC)

| Item | Required | Current Value |
|---|---|---|
| ODPC Data Controller Registration Number | Required under DPA 2019 s.19 for any person processing personal data | Unknown |
| ODPC Registration Date | For disclosure in Privacy Policy | Unknown |
| Data Protection Officer (DPO) name or contact | Required if ODPC registration mandates one | Unknown |

**ODPC:** Office of the Data Protection Commissioner — odpc.go.ke

---

## 4. Estate Agency Regulation (EARB)

| Item | Required | Current Value |
|---|---|---|
| EARB licence / registration number | Required if the platform acts as an estate agent under the Estate Agents Act Cap 533 | Unknown |
| Licence expiry date | For disclosure | Unknown |

**EARB:** Estate Agents Registration Board — earb.go.ke

A Kenyan advocate must confirm whether KejaLens operates as a platform (marketplace) or as an estate agent. If it falls under Cap 533, EARB registration is mandatory before listing services can be provided.

---

## 5. Payments

| Item | Required | Current Value |
|---|---|---|
| M-PESA Paybill number | If M-PESA payments are accepted | Unknown |
| M-PESA Till number | If M-PESA payments are accepted | Unknown |
| Bank account details (for refund processing) | For the Subscription and Refund Policy | Unknown |

---

## 6. Consumer Protection

| Item | Required | Current Value |
|---|---|---|
| Complaints escalation contact (Consumer Protection Act 2012) | Yes — email and phone for formal complaints | Partial: `kejalens@ellines.co.ke` confirmed; postal address not confirmed |

---

## 7. Action Required

Before legal pages are published to production:

1. Business owner confirms all items in this document with supporting documentary evidence.
2. Kenyan advocate reviews all six legal pages for compliance with DPA 2019, Cap 533, Consumer Protection Act 2012, and any sector-specific regulations.
3. `apps/web/lib/company-info.ts` is updated with confirmed values.
4. All `[COMPANY LEGAL NAME]`, `[COMPANY REGISTRATION NUMBER]`, `[REGISTERED ADDRESS]` placeholders in legal pages are replaced.
5. The flag `legalNamePending: true` in `company-info.ts` is removed.

---

*Last updated: 2024-12-23 — implementation phase. Do not remove this file.*
