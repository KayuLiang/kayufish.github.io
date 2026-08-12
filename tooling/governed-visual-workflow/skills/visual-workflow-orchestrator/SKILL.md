---
name: visual-workflow-orchestrator
description: Route a raw visual request to the smallest sufficient delivery mode before loading the governed workflow, or deterministically inspect an existing Visual Product Contract and return its one legal next Skill, terminal handoff, or blockers. Use at the start of visual product work, after any governed stage, or when resuming an interrupted contract. Do not perform design work, mutate contracts, waive failures, or call downstream Skills itself.
---

# Visual Workflow Orchestrator

Choose the route before loading its rules. For an existing governed contract, resolve the next boundary action locally instead of reconstructing the state machine on every handoff.

## Required reference

For a raw request, read [references/request-routing-protocol.md](references/request-routing-protocol.md) and run `scripts/route_visual_request.py` on a compact request profile. For an existing Visual Product Contract, read [references/routing-protocol.md](references/routing-protocol.md) and run `scripts/resolve_next_action.py`. Do not create or hand-edit a contract merely to obtain a preferred route.

## Workflow

1. Detect whether a schema-4 Visual Product Contract already exists for the active work. If it does, skip request routing and run the contract resolver on the exact current contract.
2. Otherwise, compile only known request facts into the compact request profile and run the request router. Do not ask the user to complete the profile.
3. If the request result is `NEXT_ACTION`, invoke only its returned `next_skill` and `skill_mode`. A direct implementation result must not be expanded into a reference-and-approval workflow.
4. If the request result is `NEEDS_CLARIFICATION`, ask only its one returned question.
5. For a contract result, use `--run-integrity` for every non-draft real handoff; omit it only for incomplete drafts or isolated resolver tests.
6. If contract status is `COMPLETE`, stop. If it is `EXTERNAL_HANDOFF_REQUIRED`, use only the separately authorized production discipline. If it is `BLOCKED`, return blocker codes and owners without guessing from prose.
7. Re-run the appropriate router only when its input state changes.

```powershell
python -X utf8 scripts/route_visual_request.py request-profile.json
python -X utf8 scripts/resolve_next_action.py contract.json --run-integrity --verify-files
```

## Guarantees

- Return at most one `next_skill`.
- Prefer direct implementation for a clear, authorized frontend change with sufficient target, function, boundaries, and visual evidence.
- Treat supplied references as usable implementation evidence; do not force generation of another reference.
- Ask at most one routing question and only for deliverable or authority ambiguity.
- Route Lite/Standard Gate A to the generator and Strict frozen Gate A to independent Reviewer A.
- Route Standard Gate B to the executor and Strict frozen Gate B to independent Reviewer B.
- End a successful static-artifact route after Gate A.
- Never send `other_implementation` to the frontend executor.
- Never route past a failed or pending upstream gate.
- Block stale lifecycle/gate combinations, unsupported waivers, profile-below-floor states, missing current style persistence, and user-requested corrections whose owner is not structurally encoded.

## Output

Return the selected router's JSON unchanged, followed by no speculative alternative route. Core statuses:

- `NEXT_ACTION`
- `NEEDS_CLARIFICATION`
- `COMPLETE`
- `EXTERNAL_HANDOFF_REQUIRED`
- `BLOCKED`

`BLOCKED` is a successful deterministic result when the contract lacks enough structured authority to name a safe next owner.
