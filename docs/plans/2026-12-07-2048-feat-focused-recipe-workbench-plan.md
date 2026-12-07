---
title: Focused Recipe Workbench - Plan
type: feat
date: 2026-12-07
topic: focused-recipe-workbench
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Focused Recipe Workbench - Plan

## Goal Capsule

- **Objective:** Piekarz szybko znajduje opublikowaną recepturę, odczytuje masy dla wybranej liczby sztuk i wraca do przeglądania od miejsca, w którym skończył.
- **Product authority:** [REC](../specs/recipes.md), [TASK-REC-004](../projects/recipes.md#task-rec-004), [TASK-REC-005](../projects/recipes.md#task-rec-005) i [design system](../design-system.md#ui-design).
- **Open blockers:** Brak.

## Product Contract

### Summary and decisions

- **Osobny widok roboczy** (session-settled: user-directed — chosen over inline expansion and a split layout: podczas ważenia wyniki nie konkurują z katalogiem). Governs R2, R3, R4.
- **Szybki odczyt listy i bezpośrednia odpowiedź na zmianę skali** (session-settled: user-approved — chosen over the combined browse/detail hierarchy: piekarz widzi zmianę tam, gdzie jej potrzebuje). Governs R1, R4, R5.

<!-- ce-section: work-relationships -->
### How This Work Fits Together

Pierwszy etap obejmuje katalog i skalowanie receptur. Kalkulator fermentacji i historia wypieków są wzorcami, nie ekranami objętymi zmianą. Pozostałe formularze, logowanie i panel redakcyjny pozostają poza zakresem.

### Requirements

- R1. Wyszukiwanie po nazwie zwraca zwięzłe wiersze z nazwą, istniejącym kodem i najnowszą opublikowaną wersją.
- R2. Otwarcie wyniku przenosi piekarza do osobnego widoku receptury.
- R3. Powrót zachowuje zapytanie i pozycję przewijania; przy obsłudze klawiaturą przywraca fokus pozycji, jeśli nadal istnieje.
- R4. Główny obszar prowadzi od nazwy i aktywnej wersji przez wybór liczby sztuk do podsumowania i mas do odważenia.
- R5. Zmiana liczby sztuk natychmiast aktualizuje podsumowanie i listę mas, bez zatwierdzania.
- R6. Wersje, jednostki g/kg/% i instrukcje procesu pozostają łatwo dostępne bez zasłaniania ważenia.
- R7. Dostęp, wersje, skalowanie i braki pozostają zgodne z REC. Przeliczenie nie zapisuje receptury, planu ani partii.
- R8. Widoki spełniają [wytyczne dostępności i języka](../design-system.md#ui-accessibility) i odróżniają wynik pusty, awarię i odmowę dostępu.

### Acceptance Examples

- AE1. Na telefonie wyszukaj po nazwie, otwórz recepturę, wybierz 15 szt. i odczytaj podsumowanie oraz masę bez zatwierdzania. Wynik odpowiada [REC-AC-010](../specs/recipes.md#rec-ac-010). Covers R1, R2, R4, R5.
- AE2. Otwórz pozycję z przewiniętej listy. Powrót zachowuje zapytanie, przewinięcie i przywraca fokus klawiatury. Covers R3, R8.
- AE3. Wybierz starszą publikację: wersja i przeliczenie pozostają spójne. Zmiana skali lub jednostki nie zapisuje danych. Covers R6, R7.
- AE4. Brak składu nie ukrywa znanych mas ani nie potwierdza nieznanych wartości. Awaria nie wygląda jak brak wyników, a odmowa nie ujawnia danych publikacji. Covers R7, R8.

### Scope Boundaries

- Bez zmian uprawnień, edycji i publikowania receptur, nowych obliczeń ani tworzenia planów i partii.
- Zachować styl KoPieC OS bez mechanik gry i animacji odwracających uwagę.

## Planning Contract

- Keep both views mounted under the existing protected `/recipes` route in the same client controller, showing only the active view. Keep the existing no-store publications request, schema, stale-response suppression and shared sign-in redirects.
- Push one same-document entry per workbench visit with the numeric publication ID in a namespaced state field, and replace that field on version switches. Both Back controls return in one step. Snapshot the outer PageLayout scroll container (identified via `containerClassName`) and opener before hiding the list; restore after render with non-scrolling keyboard focus. Keep search in component memory. A fresh entry defaults to browse. An unavailable selection never renders data.
- Extract the recipe workbench presentation; use the existing scaling and formatting functions. Give scaled mass priority in the weighing table and keep baseline values, composition qualifiers, process and controls available. Use CSS Modules and existing tokens.

## Implementation Units

### U1. Separate browsing from weighing

- **Files:** `src/features/recipes/components/Catalog.tsx`, `Catalog.module.css`, new feature-local workbench component and `Catalog.test.tsx` in the same directory.
- **Verification:** extend existing component tests for the 15-piece flow, focus/scroll return, and pinned historic version. Retain the existing request and access coverage. Verify narrow phone and desktop in the actual app, including browser Back, no page overflow, and recipe arithmetic unchanged.

## Verification Contract

- Run `npm run lint`, `npm run typecheck`, `npm test` and a production build on the repository's specified Node version.
- Exercise authenticated synthetic browser data on mobile and desktop. Record which flows and keyboard interactions ran. Preserve authorization and loading/error/empty states.

## Definition of Done

- AE1–AE4 pass, review is complete, and verification evidence accompanies the implementation.
