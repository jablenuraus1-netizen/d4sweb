# Security Policy

## Supported versions

Security fixes are applied to the latest code on the `main` branch.

## Reporting a vulnerability

Do not publish exploit details, credentials, personal data, or an unpatched vulnerability in a public issue. Use GitHub's private vulnerability reporting feature for this repository if it is enabled. Otherwise contact the repository maintainers privately through GitHub.

Include the affected file or feature, impact, reproduction conditions, and a suggested mitigation. Do not include real customer booking information or secrets.

## Secret handling

- Never commit `.env`, access tokens, passwords, private keys, or service-account files.
- Values prefixed with `VITE_` are compiled into public browser assets and must be treated as public.
- Rotate any credential that has been committed or exposed; removing it from the latest commit is not sufficient.
