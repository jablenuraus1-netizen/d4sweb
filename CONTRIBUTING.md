# Contributing

## Development checks

Use Node.js 20 or newer and npm.

```sh
npm ci
npm test
npm run typecheck
npm run build
```

The test suite uses Node's built-in test runner. Tests exercise the same booking-text sanitization and subject-formatting module imported by the production booking submission code.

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

Repository administrators should enable **Settings → Branches → main → Require signed commits** to enforce this policy server-side. Documentation alone does not enforce signature requirements. The current repository integration could not inspect or change that setting; see `docs/REPOSITORY_SECURITY.md`.

Never upload or paste a private signing key into GitHub issues, pull requests, CI logs, or ChatGPT.
