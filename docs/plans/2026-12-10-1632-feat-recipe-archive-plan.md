---
title: Archiwizacja receptur
date: 2026-12-10
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Archiwizacja receptur

## Goal Capsule

- **Objective:** Administrator może wycofać recepturę z katalogu roboczego i przywrócić ją bez utraty historii.
- **Product authority:** Zlecenie użytkownika i `docs/specs/recipes.md`.
- **Open blockers:** Brak.

## Product Contract

- R1. Administrator zaznacza „Archiwizuj recepturę” w Payload i zapisuje formularz. Odznaczenie pola przywraca recepturę.
- R2. Archiwizacja wyklucza wszystkie wersje receptury z katalogu i jego eksportu niezależnie od roli. Przywrócenie stosuje dotychczasowe zasady widoczności wersji.
- R3. Archiwizacja nie zmienia publikacji ani wcześniej zapisanych odwołań. Odwołania historyczne pozostają dostępne według dotychczasowych uprawnień.

## Planning Contract

- KTD1. Przechowywać odwracalną flagę na recepturze, bez zmian w publikacjach. Migracja domyślnie pozostawia istniejące receptury aktywne.
- KTD2. Użyć wspólnego odczytu `/api/publications/catalog`, zdefiniowanego w kolekcji publikacji, dla katalogu, wyboru wersji w katalogu i eksportu. Serwer po uwierzytelnieniu odczytuje wyłącznie identyfikatory archiwizowanych receptur, następnie filtruje odczyt publikacji z dotychczasową kontrolą dostępu. Dotychczasowy endpoint publikacji nadal obsługuje odwołania do historii.

## Implementation Units

### U1. Dodaj archiwizację w panelu i zastosuj ją w katalogu

**Requirements:** R1–R3. **Dependencies:** Brak.

**Files:** `src/collections/recipes.ts`, `src/features/recipes/components/Catalog.tsx`, `src/migrations/`, `payload-types.ts`, `scripts/production-smoke.mjs`, `docs/specs/recipes.md`.

**Approach:** Dodać pole z uprawnieniami administratora i filtrować katalog po ID receptury przed wyborem najnowszej dostępnej wersji. Odczyty historyczne nie korzystają z tego filtra.

**Test scenarios:** Przegląd anonimowy odrzucony; piekarz widzi opublikowaną recepturę przed archiwizacją i po przywróceniu. Wszystkie wersje znikają z katalogu i eksportu po archiwizacji; historyczny odczyt zachowuje migawkę. Redaktor nie może zmienić stanu.

## Verification Contract

Kompilacja, lint, testy katalogu i test HTTP na migrowanej bazie. Sprawdzić kontrolkę Payload w przeglądarce.

## Definition of Done

Archiwizacja odwracalna przez administratora; zachowane wersje historyczne, uprawnienia i dane istniejących rekordów.
