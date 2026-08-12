---
name: visual-preference-tracker
description: Record explicit user-requested visual changes, resolve whether each change was retained or reverted, aggregate repeated directions, and produce compact evidence-bound suggestions for a current contract amendment or a new Style Memory version. Use after the user requests a concrete visual correction and again when its outcome becomes known, or when visual-intent-compiler needs to check whether repeated retained preferences merit a proposed contract update. Do not count model self-corrections, infer preferences from silence, edit contracts, mutate Style Memory, or apply a suggestion without an explicit user decision.
---

# Visual Preference Tracker

Turn repeated, retained user corrections into auditable suggestions without allowing the workflow to teach itself silently.

## Required reference

Read [references/preference-learning-protocol.md](references/preference-learning-protocol.md) before writing events or presenting a suggestion. Use `scripts/preference_tracker.py`; never hand-edit its journal.

## Boundary

- Record only a user's explicit change request, with its authority source ID and exact contract/style binding.
- Resolve the request as `kept`, `reverted`, or `superseded`. Unresolved requests do not count.
- Count the latest resolution only. A later explicit reversal may change the outcome.
- Treat a direction count as evidence, not as permission.
- Never edit `intent_contract`, `visual_contract`, `implementation_contract`, P0-P4, or `style_memory`.
- Never infer a preference from approval silence, Gate findings, model edits, or general popularity.

## Workflow

1. After an explicit user correction, run `record-change` with a stable event ID, contract/style versions, project context, target JSON path, direction, before/after values when known, and the user authority source ID.
2. After the user keeps, reverts, or replaces that correction, run `resolve-change`. Do not mark a change `kept` merely because an executor implemented it.
3. At intent clarification or after a retained change, run `suggest`. Load only its compact result into context.
4. Present a suggestion only when it meets its threshold and is not already closed:
   - two retained same-direction changes in one contract version may propose a current-contract amendment;
   - three retained same-direction changes across at least two projects and two contracts may propose a new Style Memory version.
5. Ask the user whether to accept, decline, or defer the exact suggestion. Run `decide-suggestion` to record the response.
6. If accepted, return to `visual-intent-compiler`. That skill creates and confirms the new contract or Style Memory version; this tracker never writes it.
7. Run `validate` before relying on counts.

## Commands

```powershell
python -X utf8 scripts/preference_tracker.py record-change --event-id change-42 --contract-id contract-7 --contract-version intent-v3 --style-id minimal-zine --style-version 1.0.0 --project-key poster-a --product-type poster --delivery-route static_artifact --target-path /style_memory/quantitative_metrics/negative-space --direction increase --from-json 72 --to-json 80 --source-id user-msg-42
python -X utf8 scripts/preference_tracker.py resolve-change --event-id resolution-42 --change-event-id change-42 --resolution kept --source-id user-approval-44
python -X utf8 scripts/preference_tracker.py suggest --style-id minimal-zine
python -X utf8 scripts/preference_tracker.py decide-suggestion --event-id decision-9 --suggestion-key sha256:... --decision accept_current_contract --authority-source-id user-msg-50
python -X utf8 scripts/preference_tracker.py validate
```

Use `--root` for project/test journals; otherwise resolve `CODEX_VISUAL_PREFERENCE_STORE`, then `~/.codex/visual-preferences`. All mutations are atomic and event IDs are idempotent.

## Handoff

- `PREFERENCE_CHANGE_RECORDED`
- `PREFERENCE_CHANGE_RESOLVED`
- `CONTRACT_CHANGE_SUGGESTIONS`
- `SUGGESTION_DECISION_RECORDED`
- `PREFERENCE_STORE_VALID`
- `PREFERENCE_STORE_CONFLICT`

An accepted suggestion hands off to `visual-intent-compiler` as a proposal with evidence IDs, never as an already approved rule.
