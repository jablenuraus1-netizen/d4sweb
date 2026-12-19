# Repository security and workflow configuration

Audit snapshot: 2026-12-19  
Repository: `jablenuraus1-netizen/d4sweb`  
Default branch: `main`

This document separates settings verified through the connected GitHub API from settings that were not visible to that integration. A listed setting is not marked verified unless an actual response or repository file supports it.

## Verified repository configuration

| Control | Observed evidence | State |
|---|---|---|
| Default branch protection | Branch API returned `"protected":true` | Verified |
| Required status checks | Branch API returned contexts `["deploy","CodeQL"]` | Verified |
| Required-check enforcement | Branch API returned `"enforcement_level":"non_admins"` | Verified |
| Repository rulesets | `GET /repos/jablenuraus1-netizen/d4sweb/rulesets` returned `[]` | Verified: no rulesets |
| Dependabot update policy | `.github/dependabot.yml` configures weekly npm and Actions updates, a five-PR cap, and ignores npm semver-major updates | Verified in repository |
| Pages workflow | `.github/workflows/deploy-pages.yml` uses least-privilege build/deploy job permissions, immutable action SHAs, checkout credential persistence disabled, dependency audit, typecheck, build, and artifact deployment | Verified in repository |
| CodeQL workflow | `.github/workflows/codeql.yml` runs JavaScript/TypeScript analysis on pushes, pull requests, weekly schedule and manual dispatch; action references are immutable SHAs | Verified in repository |
| Secret exclusion | `.gitignore` excludes `.env` and `.env.*`, except `.env.example` | Verified in repository |
| Security reporting guidance | `SECURITY.md` describes private reporting and secret handling | Verified in repository |

### Required checks

The branch API response exposed:

```json
{
  "protected": true,
  "required_status_checks": {
    "enforcement_level": "non_admins",
    "contexts": ["deploy", "CodeQL"]
  }
}
```

The full branch-protection endpoint was not readable by the connected integration (see visibility gaps below). This snapshot does not claim review-count, conversation-resolution, force-push, deletion, or signed-commit enforcement.

## GitHub settings not independently visible

The following settings were reported as enabled in the project handoff, but the connected integration could not independently inspect their current values. They are intentionally **not marked verified** here:

- Private vulnerability reporting
- Dependabot alerts
- Dependabot security updates
- Dependency graph
- Secret scanning
- Push protection
- Repository-level Actions default token permissions

Exact API limitations encountered:

```text
GET /repos/jablenuraus1-netizen/d4sweb/branches/main/protection
403 Forbidden
{"message":"Resource not accessible by integration"}
```

```text
GET /repos/jablenuraus1-netizen/d4sweb/actions/permissions
400
GitHub Fetch URL is not an allowed public GitHub repository or search endpoint.
```

```text
GET /repos/jablenuraus1-netizen/d4sweb/code-security-and-analysis
400
GitHub Fetch URL is not an allowed public GitHub repository or search endpoint.
```

A repository administrator should periodically compare these entries with **Settings → Security → Code security and analysis** and **Settings → Actions → General**. Update this document only from the settings page or an authorized API response.

## Commit-signing policy

Maintainers should sign commits intended for `main` and confirm GitHub marks them **Verified**. Setup and local verification instructions are in [CONTRIBUTING.md](../CONTRIBUTING.md).

The current `main` tip commit was returned by GitHub with:

```json
{
  "verification": {
    "verified": false,
    "reason": "unsigned"
  }
}
```

This proves the tip commit is unsigned; it does not establish the signing state of every historical commit. The integration could not inspect the full branch-protection configuration, so server-side **Require signed commits** enforcement remains unverified. Repository administrators must enable that option in branch protection to make the policy mandatory.

## Branch hygiene snapshot

At the audit snapshot, the branches endpoint returned:

```text
fix/booking-topic-reset         8cf8e0df78ba28878b195e82a8c83e9c3176b8ab
fix/booking-topic-sanitization  27897e83dc6ff441ccc6c41570a49ecac876179f
main                            0989e859126115713a278f5a957df7383541fbdc
```

Comparison with `main` showed:

- `fix/booking-topic-sanitization`: zero commits ahead; 27 behind. No unique commits to preserve.
- `fix/booking-topic-reset`: one commit ahead; 26 behind. This branch contains unmerged work and must not be deleted without reviewing or preserving that commit.

The available GitHub integration is read-only for branch deletion. These branches therefore remain until a repository administrator removes the fully merged branch and reviews the unique commit on the other branch.

## Audit maintenance

Recheck branch protection, repository Actions permissions, code-security settings, branch heads, and commit verification after any repository settings change. Never record a control as enabled solely because a workflow file or policy document mentions it.
