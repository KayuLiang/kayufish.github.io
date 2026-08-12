# Visual Request Routing Protocol

Route the request before compiling a Visual Product Contract, loading the full governed workflow, or asking discovery questions. Choose the smallest mode that can safely deliver what the user asked for.

## Request profile

Compile only facts already present into a `visual-request-route-1.0.0` JSON profile. Do not ask the user to fill out this structure.

Required fields:

- `schema_version`: `visual-request-route-1.0.0`
- `request_id`: a stable non-empty identifier
- `requested_outcome`: `frontend_change`, `reference_first`, `style_analysis`, `static_visual`, or `unclear`
- `implementation_authorized`: whether the user explicitly asked to build, modify, execute, or apply the change
- `target_exists`: whether a concrete repository, page, component, or surface is available
- `functional_scope_known`: whether functions and content that must remain are known enough to avoid product invention
- `boundaries_known`: whether affected surfaces, devices, and excluded areas are known enough to work safely
- `visual_direction_sufficient`: whether explicit constraints, supplied references, an existing design system, or delegated craft authority give enough direction to implement without a concept-selection round
- `direction_evidence`: zero or more of `explicit_constraints`, `supplied_references`, `existing_style`, `approved_style_memory`, `delegated_craft`
- `material_route_ambiguity`: whether two different deliverable types remain equally plausible
- `full_governance_requested`: whether the user explicitly requested the full governed reference-and-approval workflow
- `independent_assurance_required`: whether policy, risk, or the user requires independent visual review

## Modes

| Mode | Use when | Next Skill | Deliberately omitted |
|---|---|---|---|
| `direct_implementation` | The user authorized a concrete frontend change; target, function, boundaries, and visual direction are sufficient; no full-governance trigger applies | `frontend-design` | VPC compilation, reference candidate, Gate A, reference approval, Gate B contract audit, final approval card |
| `reference_then_implementation` | The user requests concepts/reference approval first, visual direction is materially underspecified, or full/independent governance is required | `visual-intent-compiler` | Nothing from the governed chain |
| `analysis_only` | The deliverable is analysis, extraction, comparison, or a reusable style brief—not an artifact or code change | `visual-intent-compiler` in analysis-only mode | Candidate generation, implementation, approval gates |
| `static_visual` | The finished deliverable is a bitmap visual and the request is sufficiently clear | `imagegen` | Frontend contracts and implementation gates |

## Routing principles

1. The user's explicit outcome wins. “Modify,” “implement,” “execute,” and “build it” authorize direct implementation when the target and boundaries are already known.
2. Supplied references are implementation evidence, not an automatic reason to generate another reference image.
3. Do not create a Visual Product Contract merely to decide whether one is needed.
4. Defaults come before questions. Use direct implementation when all direct-route conditions are satisfied.
5. Ask at most one concise question, and only when the deliverable itself is ambiguous or implementation authority is missing. Missing aesthetic detail routes to reference discovery or delegated craft; it does not justify a questionnaire.
6. A direct route is a real route, not a waiver inside a governed contract. Once a schema-4 Visual Product Contract exists, use the contract-state resolver instead.
7. High-risk or independently audited work uses the full governed route even when the visual direction is clear.
8. For every static-image handoff, compile text through the pixel relevance test: include only properties that can change visible pixels. Pass reference images as image inputs; keep reference labels, filenames, style names, IDs, provenance, and workflow vocabulary out of the prompt.

## Direct-route handoff

Pass a compact handoff containing the target, requested change, must-keep behavior/content, reference roles, device scope, exclusions, and verification expectations. Do not expose the request-profile JSON unless it helps diagnose a routing dispute.

## Re-routing

During direct implementation, re-route to `reference_then_implementation` only if inspection reveals a genuinely material visual/product choice that cannot be resolved from the user's evidence or delegated craft authority. Report the concrete fork; do not restart discovery from zero.
