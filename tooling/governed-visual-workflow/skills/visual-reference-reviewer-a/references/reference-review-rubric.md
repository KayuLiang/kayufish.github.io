# Reference Review A Rubric

Use this rubric only after inspecting the actual candidate pixels. A prompt, contract, or generator self-check is supporting evidence, never a substitute for the image.

## Evidence validity

- `EVIDENCE-01`: Candidate opens and matches its recorded artifact locator and evidence ID.
- `EVIDENCE-02`: Full-size inspection supports readability and detail findings.
- `EVIDENCE-03`: Small-size inspection supports hierarchy, focal point, silhouette, and density findings.
- `EVIDENCE-04`: Viewport and representative state are identified; unsupported behavior is not claimed.

## Governance and truth

- `P0-INTEGRITY`: No deception, unsafe dark pattern, fabricated authority, rights violation, or protected-expression imitation.
- `P1-PRODUCT`: Product function, required content, usability, accessibility, and truthful state remain legible.
- `P2-PROJECT`: Approved project constraints, brand rules, exclusions, and user-confirmed decisions are honored.
- `P3-REFERENCE`: Direct reference observations are used only in their declared roles and remain distinct from inference.
- `P4-CRAFT`: Evaluate only active advisory-library IDs. General guidance may improve delegated craft without overriding P0-P3; a P4-only issue is never above `minor`.

## Intent fidelity

- `INTENT-PRODUCT`: The pixels read as the intended product and delivery surface.
- `INTENT-AUDIENCE`: Density, language, tone, and visual literacy fit the audience.
- `INTENT-JOB`: The primary user job and first focal point are unmistakable.
- `INTENT-CONTENT`: Required content is present, owned by one clear visual location, and not displaced by decoration.
- `INTENT-EMOTION`: The emotional direction is visible without compromising function.

## Visual-contract fidelity

- `VC-COMPOSITION`: Hierarchy, anchor, grid, rhythm, spatial ownership, and deliberate asymmetry match the contract.
- `VC-TYPE`: Type roles, scale contrast, line length, readability, exact-copy requirements, and fallback behavior are credible.
- `VC-COLOR`: Semantic roles, contrast, dominant/support/accent balance, and state distinctions match the color contract.
- `VC-IMAGERY`: Subject, crop, role, rights, focal behavior, and replacement rules match the imagery contract.
- `VC-MATERIAL`: Light, depth, texture, borders, shadows, and surfaces form one coherent material system.
- `VC-STATE`: The shown state is truthful, internally consistent, and does not imply unavailable functionality.
- `VC-FEASIBILITY`: The candidate can serve its declared completion route: a static artifact is complete and usable at the requested frame, while an implementation reference can guide the declared production workflow without unreadable generated text, impossible assets, or unrecorded behavior.

## Design intervention

Evaluate transformation coverage explicitly across `shell`, `stage_layers`, `components`, `real_states`, `motion`, `responsive_recomposition`, and `asset_production`. Judge coherent orchestration, not ornament count. High intervention depth does not excuse noise, fake telemetry, weak contrast, tiny text, excess color, or inaccessible density.

## Distinctiveness and anti-style

- `DISTINCT-01`: The candidate has a defensible visual thesis rather than familiar template defaults.
- `DISTINCT-02`: Every persistent decorative element serves information, direction, grouping, state, or world-building.
- `DISTINCT-03`: Approved anti-traits and forbidden motifs are absent.
- `DISTINCT-04`: Borrowed traits show family resemblance without copying logos, characters, key art, screenshots, or proprietary type.

## Severity and result

- `blocking`: P0 breach, invalid decision evidence, or a defect that makes the reference unsafe or unusable.
- `major`: Material intent, P1/P2, contract-fidelity, truth, or feasibility failure requiring regeneration.
- `minor`: Nonblocking P3/P4 mismatch that can be carried as an explicit note.
- `advisory`: Optional craft improvement that does not alter acceptance.

Return `FAIL` for any open blocking or major issue. Return `PASS_WITH_NOTES` only when all issues are minor/advisory and the gate has no blocking issue IDs. Return `PASS` when there are no material issues.
