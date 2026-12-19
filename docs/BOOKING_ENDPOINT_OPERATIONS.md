# Booking endpoint operations and security

**Scope:** D4S Platform website booking form and its external Google Apps Script receiver.  
**Last reviewed:** 2026-12-19.

## Data flow

1. The visitor submits the booking form in the browser.
2. The frontend validates fields for usability and prepares a booking payload.
3. If `VITE_APPS_SCRIPT_URL` is configured, the browser posts to the Apps Script web-app URL using `mode: 'no-cors'`.
4. Because the response is opaque, browser code cannot confirm that Apps Script accepted the request or wrote a spreadsheet row.
5. If no endpoint is configured, the app's local fallback stores the booking data in the visitor's browser. This is not a server-side submission.

**Operational meaning:** a network attempt is not a confirmed booking. Verify the receiver's records or implement a response channel that provides a verifiable acknowledgement before describing a booking as confirmed.

## Receiver version and deployment status

A hardened Apps Script receiver revision labelled **v1.2.0** was prepared and syntax-checked outside this repository. It is a proposed artifact, not proof of a live deployment. The current production deployment version was not verified in this repository review.

The proposed v1.2.0 revision includes:
- An alias for the frontend's `preferredDateDhaka` field.
- Email normalization.
- Dhaka-date validation.
- Spreadsheet timezone configuration.
- A per-email hourly throttle using a hashed cache key instead of one global visitor-shared throttle.
- Optional honeypot field checks.
- Validation before acquiring the spreadsheet write lock.

### Known limitations of the proposed revision

- It has **not** been confirmed deployed to the live Apps Script web app.
- The frontend does not yet send the honeypot field, so that check is not active against normal website submissions.
- Cache-based throttling is best-effort and is not a substitute for a robust abuse-control layer.
- There is no CAPTCHA or equivalent challenge in the described implementation.
- The throttle is consumed before duplicate-reference detection, so repeated retries can count against the hourly allowance.
- Apps Script does not expose a dependable visitor IP to this handler; do not document IP-based throttling as implemented.
- The client-generated booking reference is an identifier, not proof of authenticity.

## Deployment checklist

Before promoting any receiver revision:

- [ ] Confirm the exact source in the Apps Script project.
- [ ] Review field aliases against the frontend payload, especially `preferredDateDhaka`.
- [ ] Confirm server-side validation for every field, maximum lengths, consent, allowed values, date/time semantics, and required fields.
- [ ] Confirm formula-injection neutralization for every value written to Sheets.
- [ ] Confirm duplicate handling and concurrent-write behavior.
- [ ] Confirm abuse controls and their limits; do not rely on a hidden field alone.
- [ ] Restrict spreadsheet access to the minimum required people and services.
- [ ] Set and document the personal-data retention period.
- [ ] Deploy a new Apps Script version and record the deployment/version identifier.
- [ ] Submit a controlled test booking and verify the actual spreadsheet row.
- [ ] Confirm that the website's user-facing status does not claim verified acceptance when the browser cannot read the response.
- [ ] Keep credentials and private data out of source control and logs.

## Frontend/repository controls

- `VITE_APPS_SCRIPT_URL` is a public endpoint URL embedded in the browser build; it must not be treated as a secret.
- Never place passwords, tokens, private keys, or service-account credentials in `VITE_*` variables.
- The current workflow performs tests, dependency audit, typecheck, build, and GitHub Pages deployment from the configured default branch. Pull requests are built but not deployed by that workflow.
- PR #8 (`security/hardening-review`) contains booking-draft cleanup and expanded security guidance. At the time of this review it was open and draft, with build, tests, typecheck, dependency audit, and CodeQL checks reported successful. It had not been merged into `main`.
- The source receiver remains external; repository CI cannot verify its live deployment or spreadsheet permissions.

## Verification boundaries

This document records the observed repository state and explicitly separates it from external configuration. It is not a penetration-test report, a live Apps Script deployment attestation, or a guarantee that the public site is secure. Recheck the live receiver and GitHub settings after configuration changes.
