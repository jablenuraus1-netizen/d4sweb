# Contributing

## Development requirements

Use Node.js 20 or newer and npm.

## Required local checks

Run these before opening or updating a pull request:

```sh
npm ci
npm test
npm run typecheck
npm run build
npm audit --audit-level=high
```

The test suite uses Node's built-in test runner. Tests exercise the same booking-text sanitization and subject-formatting module imported by the production booking submission code. A passing build does not replace review of the booking endpoint or a browser-based booking-flow test.

## Branch and pull-request workflow

1. Start from an up-to-date `main`.
2. Create a focused branch for the change.
3. Keep the diff minimal; do not mix UI changes with security or deployment changes without a clear reason.
4. Never commit credentials, `.env` files, customer booking data, or private signing keys.
5. Run all required local checks.
6. Open a pull request and inspect every changed file, including generated files and GitHub Actions workflows.
7. Wait for required status checks and preview the affected user flow before merging.
8. Do not force-push shared branches, bypass branch protection, or delete branches containing unique commits.

AI-generated changes (including changes created in Google AI Studio) follow the same review process. Do not grant an AI tool broad repository-settings or secrets access for ordinary source edits.

## Commit signing policy

Commits intended for `main` should be cryptographically signed and GitHub-verified. Unsigned commits are not considered compliant with this maintainer policy.

### SSH signing setup

1. Generate or select an SSH signing key. Do not commit the private key.
2. Add the public key to GitHub under **Settings → SSH and GPG keys → New SSH key**, selecting **Signing key** as the key type.
3. Configure Git:

```sh
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

4. Create a signed commit and verify it locally:

```sh
git commit -S -m "your message"
git verify-commit HEAD
```

5. Confirm GitHub displays the commit as **Verified**.

Repository administrators should enable **Settings → Branches → main → Require signed commits** to enforce this policy server-side. Documentation alone does not enforce signature requirements. The connected repository integration could not inspect or change that setting; see [docs/REPOSITORY_SECURITY.md](docs/REPOSITORY_SECURITY.md).

Never upload or paste a private signing key into GitHub issues, pull requests, CI logs, AI prompts, or ChatGPT.
