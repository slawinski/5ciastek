---
title: Full-width desktop recipe workspace
date: 2026-12-08
type: feat
artifact_contract: ce-unified-plan/v1
execution: code
product_contract_source: ce-plan-bootstrap
---

## Goal Capsule

Read and scale a published recipe without leaving the catalog on desktop while keeping the focused weighing screen on mobile.

## Problem Frame

The focused recipe workbench on `main` hides the catalog when a recipe opens, caps the workspace at 55rem, and puts process and publication details behind disclosures at every width. The investment scenario workspace demonstrates using the full page area and putting related content side by side.

## Product Contract

- **R1.** On desktop, use the full content width: keep the catalog visible alongside an explicit selection prompt or the selected recipe. Show weighing controls and results, process, version selector, description and base yield without opening disclosures.
- **R2.** On narrow screens, preserve the existing catalog → focused recipe → catalog flow, including browser Back, filter and focus restoration, and secondary disclosures.
- **R3.** Use the same publication, scaling, and display-unit state across viewport changes. Preserve read-only behavior, status states, and existing access checks ([TASK-REC-004/005](../projects/recipes.md#task-rec-004), [REC-REQ-007](../specs/recipes.md#rec-req-007)).

**Key decisions:** Desktop full-width overview (session-settled: user-directed — chosen over the narrow separate-screen layout to show recipe information together; governs R1). Mobile separate screens (session-settled: user-directed — chosen over squeezing desktop panels into a narrow viewport; governs R2).

Out of scope: editing, production checkpoints, data/API changes, and changes to Scenario Workspace.

## Planning Contract

- Work from current `origin/main`, which includes the focused workbench and the shared full-width `PageLayout`.
- Use `--laptop` (1024 CSS px) as the layout transition. Use a scoped media subscription when semantics differ, with the narrow server snapshot. Keep one catalog and one workbench; keep existing weighing calculations and publication selection outside viewport-specific markup.
- The first selection opens the existing recipe history entry; desktop recipe switches update that entry rather than stacking selections. Preserve desktop focus on the catalog row; narrow opening focuses the workbench heading and Back restores the list position.
- Process/version sections use native disclosures on narrow screens and static sections on desktop. Keep the existing unit-dependent analytic results; “show all” refers to the content sections, not simultaneous unit modes.

## Implementation Units

- [ ] **U1. Responsive catalog/workbench (R1–R3).** Update `src/features/recipes/components/Catalog.tsx`, `RecipeWorkbench.tsx`, and `Catalog.module.css`. Use a catalog column plus flexible detail column, with weighing alongside process/publication content where room permits. Present current selection on the catalog row and an empty-selection message only when there are matches. Retain the mobile ordering, labels, and disclosures.
  - **Scenarios:** At desktop width select A, then B, and change B's version: search stays visible, the current row is marked, and version, description, process, table, and scaling are reachable without expanding anything. At mobile width, results replace the list, disclosures start closed, and Back restores search and keyboard focus. Resize while at 30 pieces after changing units and confirm the same selection, scale, and unit remain usable. Confirm long labels, empty filters and errors do not overflow or show stale details as current.
  - **Verification:** Run existing `src/features/recipes/components/Catalog.test.tsx` regression tests and exercise the layout in a real browser at phone, tablet, laptop threshold and wide desktop widths.

## Verification Contract

Run the catalog tests, lint, typecheck and a production build. Exercise the affected page on a disposable synthetic dataset in the browser, including focus and layout at narrow and wide widths.

## Definition of Done

The desktop workspace shows the catalog and full recipe in one page, the mobile flow passes its existing regression checks, viewport transitions retain the active scale, and the branch is reviewed and ready for the shipping workflow.
