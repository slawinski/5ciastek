---
title: 'feat: Show a production status board'
date: 2026-12-11
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

## Goal Capsule

**Objective:** Bakers can see where batches stand and open the right batch at a glance, on phones as well as desktops.

**Means:** The selected status-board prototype (R1). Follow the repository's recorder and design contracts. Stop if preserving authorized, confirmed data requires changing recorder semantics. Deliver via an independently reviewable PR against `main`.

## Product Contract

### Problem Frame

The production list groups work today but has no consistent overview when statuses are empty. The user chose B · Tablica after comparing it with recipe-style cards and an active-batch-first view.

### Requirements

- R1. Show active, retarder, waiting, and closed lanes in that order. Each has a text heading, count, and Polish empty message when applicable. Use the existing bold borders, typography, and yellow / blue / neutral / pink accents. Show one column on phone, two on tablet and laptop, and four at the desktop breakpoint.
- R2. Keep the existing status membership, per-lane ordering, recipe label, planned pieces, current activity and live time when available, and links to the same batch detail. Show explicit per-batch status when a lane combines different statuses. Keep navigation keyboard-accessible and controls at least 44 px high.
- R3. Keep the batch list in the existing protected workspace; place the writer's recipe link near the refresh action on the ordinary list. Preserve the site's identity, synthetic/read-only labels, pending and error handling, exact destinations, and prefilled start behavior.

### Key Decisions

- Board as the default list (session-settled: user-directed — chosen over the recipe-card grid and active-batch-first shift view: the selected design organizes the overview by status). Governs R1.

### Scope Boundaries

- The site chooser and individual batch card keep their current layouts; no drag-and-drop, filters, persistence, changes to the recorder or release settings, or preview switcher.

## Planning Contract

- KTD1. Restyle the existing `BatchOverview` and list toolbar in their feature CSS Module. The read result and timer already provide the required information. Use named shared breakpoints and a single markup order with CSS reflow.

## Implementation Units

### U1. Render and style the status lanes

**Goal:** Put the accepted layout on the actual `/production-records` list.

**Requirements:** R1–R3. **Dependencies:** none beyond current main.

**Files:** `src/features/production-records/BatchCard.tsx`, `src/features/production-records/BatchCard.module.css`. Regression suite: `src/features/production-records/BatchCard.test.tsx`.

**Approach:** Render all four lanes whenever a confirmed view exists, including after a transient refresh failure. Keep each lane a named region with a semantic heading and list. Use compact white tickets and a distinct active-ticket link. Move the existing recipe link into the standard list's refresh area without touching the read, write, or prefill branches. Keep board CSS scoped so the site chooser's shared card classes retain their appearance.

**Verification scenarios:** Run the existing DOM tests for active versus closed links, prefill, retry, and access denial. In a seeded browser, check populated and empty lanes, navigate from an active ticket to its exact batch, and verify refresh and writer-only recipe entry. Inspect all four headings, visible focus, and reflow at phone, tablet, laptop, and desktop widths. Existing DOM coverage and direct browser inspection suffice for this presentation change.

## Verification Contract

- Run focused `BatchCard` tests, lint, and typecheck. Exercise the real list in Chromium with an isolated synthetic database. Inspect 390, 820, 1280, and 1440 CSS pixels; confirm lane order, column counts, no horizontal overflow, and 44 px controls.

## Definition of Done

- The selected design is visible in the actual app, navigation and confirmed-data behavior still work, and verification evidence accompanies the PR.

## Sources

- User selection of B · Tablica in the responsive comparison.
- `docs/design-system.md`, `docs/specs/production-records.md` (EVT-REQ-014), `docs/architecture/production-recording.md` (synthetic verification).
