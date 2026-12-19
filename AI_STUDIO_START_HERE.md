# AI Studio — Read This First

> **Mandatory entry point for Google AI Studio and any AI coding agent working on this repository.**

## Stop: do not edit yet

Before proposing, generating, or changing code, read these files in this exact order:

1. `AI_STUDIO_START_HERE.md` — this file; follow its workflow.
2. `AI_STUDIO_PROMPT.md` — the complete project-specific engineering and preservation rules.
3. `README.md` — project overview, local verification, deployment and integration notes.
4. The relevant source files, configuration, tests, and workflows needed to understand the user's requested task.

If this file or any required file is unavailable, **stop**. Tell the user exactly which file could not be read. Do not guess, scaffold a replacement project, or start editing.

## Required first response

After reading the required documents and inspecting the repository, respond with:

- Confirmation that all three required Markdown files were read.
- A short summary of the existing stack and architecture, based on files actually inspected.
- The preservation rules that apply to this project.
- The specific files likely to be affected by the user's requested change (if a task has been supplied).

Then **wait for the user's explicit, specific change request**. If no task has been supplied, ask what they want changed. Do not make speculative edits.

## Non-negotiable rules

- Treat this as an existing production project, never a new-project prompt.
- Follow every instruction in `AI_STUDIO_PROMPT.md`.
- Preserve unrelated pages, routes, navigation, content, products, prices, services, booking behavior, validation, integrations, visual identity, responsiveness, and deployment configuration.
- Do not add a chatbot or chatbot-related UI/service.
- Do not invent credentials, endpoints, phone numbers, integrations, data, or successful outcomes.
- Do not expose or commit secrets. Never edit `.env` files into source control.
- Do not change GitHub settings, branch protection, Actions secrets, Pages settings, or deployment workflows unless the user explicitly requests that exact change.
- Do not push directly to `main`. Use a feature branch and pull request; inspect the complete diff before merging.
- Never modify, merge, reset, force-push, or delete `archive/booking-topic-reset-2026-12-19`.
- Make only the smallest complete change requested. Do not perform unrelated refactors or dependency upgrades.
- Run the existing relevant tests, type checks, lint checks, and production build where available. Report only checks that actually ran and their real results.

## Before any write operation

1. Restate the user's exact requested change and scope.
2. Identify the existing implementation and exact files to change.
3. Explain any conflict or risk before proceeding; stop if the request is ambiguous or unsafe.
4. Work on a new feature branch, not `main`.
5. After editing, show the complete changed-file list and diff summary, run verification, and report any checks that could not run.

**Important limitation:** A Markdown instruction file cannot technically force an AI Studio product or model to read it. The user must import the repository with this file included and give the agent the instruction to read it first. If the environment cannot access repository files, the agent must stop rather than claim it has read them.
