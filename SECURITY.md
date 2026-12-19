# Security Policy

## Supported versions

Security fixes are applied to the latest code on the `main` branch.

## Reporting a vulnerability

Do not publish exploit details, credentials, personal data, or an unpatched vulnerability in a public issue. Use GitHub's private vulnerability reporting feature for this repository if it is enabled. Otherwise contact the repository maintainers privately through GitHub.

Include the affected file or feature, impact, reproduction conditions, and a suggested mitigation. Do not include real customer booking information or secrets.

## Secret handling

- Never commit `.env`, access tokens, passwords, private keys, or service-account files.
- Values prefixed with `VITE_` are compiled into public browser assets and must be treated as public.
- A public Apps Script deployment URL is not an authentication secret. Protect the receiver with validation and abuse controls rather than relying on URL secrecy.
- Rotate any credential that has been committed or exposed; removing it from the latest commit is not sufficient.
- Review Git history as well as the current working tree when investigating possible secret exposure.

## Booking data and endpoint security

- Treat all browser-submitted booking fields as untrusted. Client-side validation is for usability only; validate types, lengths, formats, consent, and allowed values again at the receiving endpoint.
- Apply server-side rate limiting or abuse controls at the receiving endpoint. Do not rely on hidden fields, browser checks, CORS, or an obscure endpoint URL as access control.
- The current browser submission uses an opaque `no-cors` request. The browser cannot inspect the Apps Script response, so an attempted submission is not proof of spreadsheet acceptance. Do not present it as a confirmed server-side booking unless a verifiable acknowledgement is implemented.
- Keep booking data out of URLs, analytics events, console logs, and public issue reports.
- Browser session storage is accessible to JavaScript running on the same origin. Store the minimum necessary data and clear it when the user resets the booking flow or leaves the completed flow.
- Spreadsheet writes must neutralize formula-leading input, prevent duplicate submissions, validate dates in the intended timezone, and restrict spreadsheet sharing.
- Define a retention period for booking personal data and delete records when no longer needed.
- The Google Apps Script implementation is external to this repository. Its validation, authorization, rate limiting, retention, deployment version, and spreadsheet sharing settings must be reviewed and secured separately. See [docs/BOOKING_ENDPOINT_OPERATIONS.md](docs/BOOKING_ENDPOINT_OPERATIONS.md).
