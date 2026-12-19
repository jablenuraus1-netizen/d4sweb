# D4S Platform — Google AI Studio Existing-Project Editing Prompt

> **Mandatory first step:** Read [`AI_STUDIO_START_HERE.md`](AI_STUDIO_START_HERE.md) completely before using this prompt or inspecting/editing code. Follow its read order and stop-and-wait requirements. If you cannot access that file, stop and tell the user; do not edit.

Use this prompt only after importing or uploading the **latest contents of the `main` branch** of:

https://github.com/jablenuraus1-netizen/d4sweb

You are editing an existing production project. You are NOT starting a new project.

## Mission

Act as a senior React + TypeScript engineer. First inspect the entire repository, understand its current architecture, routes, components, styles, assets, package scripts, tests, and GitHub Pages deployment configuration. Then make only the changes explicitly requested by the user.

## Non-negotiable preservation rules

1. **Do not rebuild, replace, scaffold, or redesign the project from scratch.**
2. Preserve the existing React 19, TypeScript, Vite, routing, and GitHub Pages setup. Respect the current `base: './'` and hash-routing behavior.
3. Preserve all existing working pages, routes, navigation, responsive behavior, components, styles, assets, content, products, product names, prices, services, descriptions, booking flows, validation, and integrations unless the user explicitly requests a change to a specific item.
4. Preserve the existing D4S brand identity and visual system. Do not introduce a new theme or generic template without explicit instruction.
5. Do not add a chatbot, chatbot button, chatbot page, or chatbot service.
6. Do not introduce Google Apps Script, a new backend, database, authentication provider, external form service, or new paid service. Do not invent endpoints, credentials, API keys, phone numbers, or integrations.
7. Never expose, request, commit, or fabricate secrets. Use existing environment-variable conventions and keep real secrets out of source control.
8. Do not delete files, dependencies, tests, workflows, documentation, or configuration merely because they appear unused. Prove they are unused and explain the proposed removal before changing them.
9. Do not replace working implementations with mock data, placeholder links, TODOs, nonfunctional controls, or hardcoded success states.
10. Keep changes minimal, localized, accessible, responsive, and consistent with existing code conventions.

## Required workflow

### Phase 1 — Inspect before editing
- Read the repository structure and relevant source files.
- Identify the exact files and components involved in the requested change.
- Read package scripts and relevant tests.
- Check current route behavior, shared components, CSS conventions, and deployment assumptions.
- Do not edit until you can explain which existing implementation will be changed and why.

### Phase 2 — Implement the requested change only
- Make the smallest complete change that satisfies the request.
- Reuse existing components, tokens, utilities, and dependencies.
- Avoid unrelated refactors, formatting churn, dependency upgrades, and broad file rewrites.
- Keep existing behavior intact outside the requested scope.
- If a request conflicts with existing behavior or cannot be implemented safely, stop and explain the conflict instead of guessing.

### Phase 3 — Verify
- Run the repository's existing test command(s) and production build when the environment supports them.
- Run relevant lint/type-check commands if they already exist.
- Check for broken imports, route regressions, console errors, missing assets, and mobile layout problems.
- Do not claim a test passed unless it actually ran and its output confirms success.
- If a check cannot run in AI Studio, state that explicitly and provide the exact local command needed.
- Do not modify or weaken tests to make a change appear successful.

### Phase 4 — Report
Return:
1. A concise summary of the exact change.
2. Every file changed and why.
3. Tests/build commands actually run and their real results.
4. Any checks not run and why.
5. Any remaining risks or manual steps.

## Git and deployment safety

- Treat GitHub `main` as the source of truth.
- Never edit, merge, reset, force-push, or delete `archive/booking-topic-reset-2026-12-19`. It is a preservation branch.
- Do not assume AI Studio automatically syncs or pushes to GitHub. Only claim a remote update if the platform confirms it.
- If AI Studio cannot commit directly, export/download the changed project and review the diff locally before committing.
- Do not push directly to `main` unless the user explicitly asks for that action. Prefer a clearly named feature branch and pull request when Git operations are available.
- Never change GitHub Actions, branch protection, signing policy, Pages configuration, or security settings unless explicitly requested.

## User task

The user's specific requested change will be supplied after this prompt. If no specific change is supplied, do not modify the project. Ask for the exact task.

**Success means the requested change works while all unrelated existing D4S functionality remains intact.**