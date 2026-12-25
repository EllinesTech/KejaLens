# KejaLens Incident Response Procedure

**Incident Owner:** KejaLens Engineering Team  
**Last Updated:** 2025-01-01  
**Version:** 1.0

---

## 1. Severity Levels

| Level | Name | Description | Acknowledge SLA |
|-------|------|-------------|-----------------|
| P0 | Site Down | The production site or API is completely unavailable | 15 minutes |
| P1 | Security / Data Breach | Confirmed or suspected data breach, authentication bypass, or unauthorised data access | 15 minutes |
| P2 | Feature Broken | A significant feature is broken or producing incorrect results, affecting users | 1 hour |
| P3 | Degraded Performance | The site is slow, partially unavailable, or non-critical features are malfunctioning | 4 hours |

---

## 2. Response Steps

### Step 1 — Detect

- Automated alerts fire via uptime monitoring, Cloudflare analytics, or error-rate thresholds.
- A team member or user report triggers manual detection.
- Incident is filed immediately in the `#incidents` Slack channel with an initial description.

### Step 2 — Acknowledge

The on-call engineer acknowledges the incident within the SLA for the detected severity:

| Severity | Acknowledgement SLA |
|----------|---------------------|
| P0 | 15 minutes |
| P1 | 15 minutes |
| P2 | 1 hour |
| P3 | 4 hours |

Acknowledgement consists of a reply in `#incidents` with:
- Incident commander name
- Initial severity assessment
- Confirmation that investigation has started

### Step 3 — Investigate

- Gather Cloudflare build logs, API container logs, and database metrics.
- Reproduce the issue in a non-production environment if feasible.
- Identify root cause or narrow the blast radius.
- Upgrade or downgrade the severity level if the initial assessment was incorrect.

### Step 4 — Mitigate

Take the fastest available action to restore service or limit impact:

- **P0:** Roll back the last deployment via Cloudflare Pages dashboard; re-route traffic if DNS change is needed.
- **P1:** Revoke compromised sessions/tokens, disable affected endpoint, notify legal/compliance lead.
- **P2:** Feature-flag off the broken feature; deploy a hotfix to `main`.
- **P3:** Scale resources if applicable; apply config change; monitor.

### Step 5 — Resolve

- Confirm that the service is fully restored and metrics are within normal bounds.
- Remove any temporary mitigations (feature flags, redirects) once the fix is verified.
- Close the incident in `#incidents` with a brief summary of cause and fix.
- Update the status page to "Operational".

### Step 6 — Post-mortem

- Required for all P0 and P1 incidents; optional but encouraged for P2.
- Must be completed within 72 hours of resolution.
- Use the [Post-mortem Template](#4-post-mortem-template) below.

---

## 3. Communication Channels

| Channel | Used When |
|---------|-----------|
| Slack `#incidents` | All severities — primary internal coordination channel throughout the incident lifecycle |
| Status page (status.kejalens.co.ke) | P0 and P1 — update within 30 minutes of detection; update again at resolution |
| User email notification | P0 and P1 — send user-facing email if data or account access was affected; drafted by incident commander, approved by team lead before sending |

**Status page update cadence:**
- Initial update: within 30 minutes of P0/P1 detection.
- Progress updates: every 60 minutes while the incident is ongoing.
- Resolution update: immediately after service is confirmed restored.

---

## 4. Post-mortem Template

```markdown
# Post-mortem: [Incident Title]

**Date:** YYYY-MM-DD  
**Severity:** P0 / P1 / P2  
**Duration:** HH:MM (detected at HH:MM UTC — resolved at HH:MM UTC)  
**Incident Commander:** [Name]  
**Participants:** [Names]

---

## Summary

One to two sentences describing what happened and the user impact.

## Timeline

| Time (UTC) | Event |
|------------|-------|
| HH:MM | Incident detected / alert fired |
| HH:MM | Acknowledged by [name] |
| HH:MM | Root cause identified |
| HH:MM | Mitigation applied |
| HH:MM | Service restored |
| HH:MM | Incident closed |

## Root Cause

Detailed description of the technical root cause.

## Contributing Factors

- Factor 1
- Factor 2

## Impact

- Number of users affected (estimate if exact count unavailable)
- Features / data affected
- Duration of impact

## What Went Well

- Item 1
- Item 2

## What Went Poorly

- Item 1
- Item 2

## Action Items

| Action | Owner | Due Date |
|--------|-------|----------|
| [Specific corrective action] | [Name] | YYYY-MM-DD |

## Lessons Learned

Key takeaways for future prevention or faster response.
```

---

## 5. Escalation

| Condition | Escalation |
|-----------|------------|
| P0 not mitigated within 1 hour | Escalate to all Engineering Team members |
| P1 (confirmed data breach) | Notify legal/compliance lead within 1 hour; assess ODPC notification obligations (72-hour window under Kenyan data protection law) |
| Any incident affecting payments or financial data | Notify Finance lead immediately regardless of severity |
