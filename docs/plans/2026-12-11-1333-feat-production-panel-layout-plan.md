---
title: 'feat: Simplify production panels'
date: 2026-12-11
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

## Goal Capsule

**Objective:** Bakers can spot the board actions and the next step for a batch without scanning through equally prominent boxes.

**Means:** Use the approved board toolbar and guided-batch action strip. Keep the existing confirmed recorder behavior and use the repository design tokens. Deliver an open PR after verification.

## Product Contract

### Problem Frame

The production list wraps its actions in a shadowed panel separate from the site information. In the guided batch view the stage, actions, and durations compete as boxed panels.

### Requirements

- R1. Combine site, access and confirmed-read information with refresh and the permitted recipe link in a frameless toolbar above the status lanes. Keep a clear divider and retain loading, error and pending messages.
- R2. Give the guided batch a plain stage summary, a ruled duration list and a dedicated action strip. Keep the existing primary and secondary controls, confirmations, timing, and batch details. The summary and durations sit side by side where space allows and stack on phones.
- R3. Keep Polish copy, visible focus, and comfortable touch controls. The site picker, legacy batch form, and production record contracts are outside this redesign.

### Key Decisions

- A · Bez ramki for the toolbar (session-settled: user-approved — chosen over the combined bordered work card and action-first toolbar: a simple divider puts the useful controls next to the read information). Governs R1.
- C · Pasek akcji for the guided batch (session-settled: user-approved — chosen over the gray stage strip and bold enclosed work card: stage facts and actions have separate visual roles). Governs R2.

## Planning Contract

- KTD1. Reuse existing callbacks, conditionals, preview content hierarchy, and CSS Module. Scope overrides to the relevant toolbar and guided components, leaving the shared panel treatment intact elsewhere.

## Implementation Units

### U1. Separate production information and actions

**Requirements:** R1–R3. **Dependencies:** none beyond current main.

**Files:** `src/features/production-records/BatchCard.tsx`, `src/features/production-records/BatchCard.module.css`. Regression suite: `src/features/production-records/BatchCard.test.tsx`.

**Approach:** Render the list metadata and controls together. Preserve the existing detail feedback panel, including focus and recovery actions. Place the guided summary and action strip in the same column at every width, with durations alongside on wider screens and below on phones. A long duration list must not displace the primary action. No new recorder behavior.

**Test scenarios:** Run the existing tests for refresh, denial, prefill, duration and guided transitions. In the browser check regular list, guided current stage, a long duration label, and the action strip at narrow and wide sizes.

## Verification Contract

- Run focused BatchCard tests, lint and typecheck. Exercise the listed routes in Chromium using a private synthetic fixture at 390, 820 and desktop widths; check no page overflow, visible keyboard focus and the existing action destinations.

## Definition of Done

- The toolbar and guided batch match the accepted hierarchy; relevant tests and browser evidence support the change; the branch is reviewed and CI is decided in an open PR.

## Sources

- Session prototype and user's approval of A for the toolbar and C inside the batch.
- `docs/design-system.md` and `docs/specs/production-records.md` (EVT-REQ-014/015).
