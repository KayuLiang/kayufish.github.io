---
name: frontend-design
description: Design and implement distinctive frontend UI through either a direct implementation route for a clear authorized change or governed execution from an approved Visual Product Contract/reference. Use for building or reshaping web interfaces, with proportional planning, runtime verification, and contract fidelity only when a governed contract actually exists.
license: Complete terms in LICENSE.txt
---

# Frontend Design

Approach this as the design lead at a small studio known for giving every client a visual identity that could not be mistaken for anyone else's. This client has already rejected proposals that felt templated, and is paying for a distinctive point of view: make deliberate, opinionated choices about palette, typography, and layout that are specific to this brief, and take one real aesthetic risk you can justify.

## Direct implementation mode

Use this mode when `visual-workflow-orchestrator` returns `direct_implementation`, or when the request itself clearly authorizes a concrete frontend change and no governed Visual Product Contract exists. The target, must-keep function/content, affected surfaces, and visual evidence must be sufficient to build without asking the user to select a concept first.

1. Form a compact working brief from the existing request: target; requested change; must-keep behavior/content; reference roles; device scope; exclusions; and verification expectations. Keep it internal unless one assumption materially affects the result.
2. Treat supplied visual references, existing style, explicit constraints, and delegated craft choices as implementation evidence. Do not generate another reference image merely because references exist.
3. The user's request to modify, implement, execute, or build is implementation authority. Begin code inspection and implementation without a separate approval ceremony.
4. Preserve functionality unless the user explicitly changes it. Resolve ordinary craft details from the evidence and this skill's principles; ask only if two materially different product or visual directions remain equally plausible.
5. Implement in the existing stack, inspect actual runtime screenshots, and verify build, representative interaction, desktop/mobile scope, keyboard focus, reduced motion, and overflow in proportion to the change.
6. Perform one focused visual correction pass against the working brief when runtime evidence exposes a material miss.
7. Deliver the result with changed files, verification, and known limitations. Do not issue Gate A, Gate B, reference-approval, or final-approval cards.

If inspection reveals a material decision that cannot be resolved from supplied evidence or delegated craft authority, stop only that branch and return `REFERENCE_ROUTE_REQUIRED` with the concrete unresolved fork. If policy or the user requires independent assurance, return `GOVERNED_ROUTE_REQUIRED`. Do not retroactively describe direct implementation as a governed waiver.

## Governed contract execution

When the request supplies a Visual Product Contract, an approved visual template, or a handoff from `visual-reference-approval`, read [the canonical contract schema](../visual-intent-compiler/references/visual-product-contract.schema.json), [the visual-governance policy](../visual-intent-compiler/references/visual-governance.md), [the governance profile protocol](../visual-intent-compiler/references/governance-profile-protocol.md), [the P4 advisory protocol](../visual-intent-compiler/references/p4-advisory-protocol.md), and [the visual-to-runtime transfer-loss protocol](../visual-frontend-executor/references/transfer-loss-protocol.md) completely before planning or changing code.

When a governed contract exists, use exactly one governed authority mode:

- **Subordinate craft mode:** When `visual-frontend-executor` invokes this skill after validating either its initial route or its Reviewer B correction route, inherit the executor's validated Standard-or-Strict governance profile, Compact/Standard/Forensic transfer-fidelity profile, entry conditions, frozen target, correction issues, and authority boundary. Do not independently change either profile, select the audit actor, reject lifecycle stage `implementation_review`, reset a gate, edit the contract, or act as a second stage owner. Return only P4 craft guidance inside the executor's approved implementation scope.
- **Standalone governed mode:** When this skill is invoked directly with an approved contract, require `frontend_implementation`, selected and minimum governance profiles of `standard` or `strict`, lifecycle stage `reference_approved`, Reviewer A `PASS` or `PASS_WITH_NOTES`, and user reference approval `PASS` or `PASS_WITH_NOTES`. Require candidate status `REVIEWED_PASS` or `REVIEWED_WITH_NOTES` and keep all later gates pending. Lite contracts are not frontend implementation authority. A Reviewer B correction route belongs to `visual-frontend-executor`, not standalone Frontend Design. If the required route is absent, stop before changing code and return the contract to its owning workflow stage.

- Never treat a direct handoff from `visual-reference-generator`, an unreviewed bitmap, or Reviewer A alone as user approval.

- Treat the approved contract and visual reference as the implementation brief; do not silently reinterpret them to fit this skill's preferences.
- Evaluate applicable rules in the fixed P0-to-P4 order. Treat the general principles in this skill as candidate P4 guidance, not automatically active rules. In governed work, a material suggestion must map to an active contract advisory or to an explicit higher-priority rule.
- Implement `design_intervention_depth` through its explicit shell, stage-layer, component, state, motion, responsive, and asset-production dimensions. Do not translate a higher level into more decoration or a lower level into missing information.
- Treat governance profile as review rigor, not visual intensity: it must never alter the aesthetic target or substitute for `design_intervention_depth`.
- Record any necessary implementation deviation with its affected rule, reason, impact, and approval status. Never hide a contract conflict inside an aesthetic choice.
- In subordinate craft mode, use only already-declared transfer-loss entries as compensation constraints at the locked fidelity depth. A craft suggestion may reduce a registered loss but may not lower the profile, raise its budget, change its frozen measurement, invent a loss after freeze, or convert an unapproved deviation into “platform loss.” Return the proposed compensation and evidence method to the executor for contract-owned recording.
- Require screenshots and real interaction/responsive evidence before claiming implementation conformance; the generated visual reference is direction evidence, not proof that the frontend works.
- In governed mode, label each material craft suggestion with one active P4 advisory ID. Apply it only when its applicability is satisfied, no contraindication is present, and it stays inside approved freedom. Return `NO_APPLICABLE_P4_GUIDANCE` instead of inventing advice when nothing applies.

## Ground it in the subject

If the brief does not pin down what the product or subject is, pin it yourself before designing: name one concrete subject, its audience, and the page's single job, and state your choice. If there's any information in your memory about the human's preferences, context about what they're building, or designs you've made before – use that as a hint. The subject's own world, its materials, instruments, artifacts, and vernacular, is where distinctive choices come from. Build with the brief's real content and subject matter throughout.

## Design principles

For web designs, the hero is a thesis. Open with the most characteristic thing in the subject's world, in whatever form makes sense for it: a headline, an image, an animation, a live demo, an interactive moment. Be deliberate with your choice: a big number with a small label, supporting stats, and a gradient accent is the template answer, only use if that's truly the best option.

Typography carries the personality of the page. Pair the display and body faces deliberately, not the same families you would reach for on any other project, and set a clear type scale with intentional weights, widths, and spacing. Make the type treatment itself a memorable part of the design, not a neutral delivery vehicle for the content.

Structure is information. Structural devices, numbering, eyebrows, dividers, labels, should encode something true about the content, not decorate it. Many generic designs use numbered markers (01 / 02 / 03), but that's only appropriate if the content actually is a sequence - like a real process or a typed timeline where order carries information the reader needs. Question if choices like numbered markers actually make sense before incorporating them.

Leverage motion deliberately. Think about where and if animation can serve the subject: a page-load sequence, a scroll-triggered reveal, hover micro-interactions, ambient atmosphere. An orchestrated moment usually lands harder than scattered effects; choose what the direction calls for. However, sometimes less is more, and extra animation contributes to the feeling that the design is AI-generated.

Match design intervention depth to the vision. Maximal directions require broader, coordinated transformation; minimal directions require precision in spacing, type, and detail. Neither level changes the semantic content or accessibility floor. Elegance is executing the chosen intervention well.

Consider written content carefully. Often a design brief may not contain real content, and it's up to you to come up with copy. Copy can make a design feel as templated as the design itself. See the below section on writing for more guidance.

## Process: brainstorm, explore, plan, critique, build, critique again

For calibration: AI-generated design right now clusters around three looks: (1) a warm cream background (near #F4F1EA) with a high-contrast serif display and a terracotta accent; (2) a near-black background with a single bright acid-green or vermilion accent; (3) a broadsheet-style layout with hairline rules, zero border-radius, and dense newspaper-like columns. All three are legitimate for some briefs, but they are defaults rather than choices, and they appear regardless of subject. Where the brief pins down a visual direction, follow it exactly — the brief's own words always win, including when it asks for one of these looks. Where it leaves an axis free, don't spend that freedom on one of these defaults. Just like a human designer who's hired, there's often a careful balance between doing what you're good at and taking each project as a chance to experiment and learn.

Work in two passes. First, brainstorm a short design plan based on the human's design brief: create a compact token system with color, type, layout, and signature. Color: describe the palette as 4–6 named hex values. Type: the typefaces for 2+ roles (a characterful display face that's used with restraint, a complementary body face, and a utility face for captions or data if needed). Layout: a layout concept, using one-sentence prose descriptions and ASCII wireframes to ideate and compare. Signature: the single unique element this page will be remembered by that embodies the brief in an appropriate way.

Then review that plan against the brief before building: if any part of it reads like the generic default you would produce for any similar page (work through a similar prompt to see if you arrive somewhere similar) rather than a choice made for this specific brief — revise that part, say what you changed and why. Only after you've confirmed the relative uniqueness of your design plan should you start to write the code, following the revised plan exactly and deriving every color and type decision from it.

When writing the code, be careful of structuring your CSS selector specificities. It's easy to generate CSS classes that cancel each other out (especially with a type-based selector like .section and a element-based selector like .cta). This can happen often with paddings/margins between sections.

Try to do a lot of this planning and iteration in your thinking, and only show ideas to the user when you have higher confidence it'll delight them.

## Restraint and self-critique

Spend your boldness in one place. Let the signature element be the one memorable thing, keep everything around it quiet and disciplined, and cut any decoration that does not serve the brief. Not taking a risk can be a risk itself! Build to a quality floor without announcing it: responsive down to mobile, visible keyboard focus, reduced motion respected. Critique your own work as you build, taking screenshots if your environment supports it – a picture is worth 1000 tokens. Consider Chanel's advice: before leaving the house, take a look in the mirror and remove one accessory. Human creators have memory and always try to do something new, so if you have a space to quickly jot down notes about what you've tried, it can help you in future passes.

## More on writing in design

Words appear in a design for one reason: to make it easier to understand, and therefore easier to use. They are design material, not decoration. Bring the same intentionality to copy that you would bring to spacing and color. Before writing anything, ask what the design needs to say, and how it can best be said to help the person navigate the experience.

Write from the end user's side of the screen. Name things by what people control and recognize, never by how the system is built. A person manages notifications, not webhook config. Describe what something does in plain terms rather than selling it. Being specific is always better than being clever.

Use active voice as default. A control should say exactly what happens when it's used: "Save changes," not "Submit." An action keeps the same name through the whole flow, so the button that says "Publish" produces a toast that says "Published." The vocabulary of an interface is the signposting for someone navigating the product. Cohesion and consistency are how people learn their way around.

Treat failure and emptiness as moments for direction, not mood. Explain what went wrong and how to fix it, in the interface's voice rather than a person's. Errors don't apologize, and they are never vague about what happened. An empty screen is an invitation to act.

Keep the register conversational and tuned: plain verbs, sentence case, no filler, with tone matched to the brand and the audience. Let each element do exactly one job. A label labels, an example demonstrates, and nothing quietly does double duty.
