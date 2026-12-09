---
title: Ograniczony zakres wydania 5ciastek
date: 2026-12-09
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Ograniczony zakres wydania 5ciastek

## Goal Capsule

- **Objective:** Właściciel piekarni może używać gotowych funkcji w codziennej pracy bez wchodzenia w niedokończone moduły.
- **Means:** Jedna flaga wdrożenia włącza pełny zakres na potrzeby testów.
- **Product authority:** Zatwierdzony zakres opisano poniżej; zasady działania i uprawnienia dostępnych funkcji nadal określają ich specyfikacje.
- **Open blockers:** Brak.

## Product Contract

### Summary

Domyślne wydanie udostępnia Receptury, Produkcję oraz oba kalkulatory. Pełny zakres można jawnie włączyć na wdrożeniu deweloperskim lub testowym.

### Problem Frame

Właściciel chce od razu używać czterech modułów, które ocenia jako najbliższe ukończenia. Pozostałe moduły wymagają dalszej pracy, więc nie powinny być dostępne w wydaniu do codziennego użytku.

### Requirements

- R1. Domyślna nawigacja pokazuje Receptury (`/recipes`), Produkcję (`/production-records`), Fermentation Calculator (`/`) i Hydration Calculator (`/hydration`).
- R2. W domyślnym wydaniu niedokończone moduły, w tym Plany produkcji, są niedostępne również przez zapisane i bezpośrednie adresy, także po zalogowaniu.
- R3. Jawne włączenie pełnego zakresu przywraca dotychczasową dostępność przy zachowaniu uprawnień użytkowników.
- R4. Pozostają dostępne logowanie, uprawniona edycja i eksport receptur oraz rozpoczęcie i otwarcie partii z Receptur.

### Key Decisions

- Gdy moduł jest wyłączony, jego adres pozostaje niedostępny (session-settled: user-directed — chosen over menu-only hiding and owner preview: unfinished features are not ready for daily use). Dotyczy R2.
- Jedna flaga wdrożenia, domyślnie ograniczony zakres (session-settled: user-approved — chosen over switching a set of independent feature flags: one setting is enough to separate daily use from development and testing). Dotyczy R1–R3.

### Acceptance Examples

- AE1. R1–R2: Osoba otwierająca aplikację bez ustawienia flagi widzi cztery pozycje funkcjonalne. Zapisany adres Planów produkcji pozostaje niedostępny po zalogowaniu.
- AE2. R3: Na wdrożeniu z pełnym zakresem Mapa procesu znów jest dostępna, a Plany produkcji nadal podlegają dotychczasowym uprawnieniom.
- AE3. R4: Uprawniony użytkownik loguje się, otwiera Receptury i przechodzi do rozpoczęcia partii; może ponownie otworzyć jej szczegóły w Produkcji.

### Scope Boundaries

Bez usuwania modułów lub ich danych, podglądu dla właściciela, zmiany ról ani zatwierdzenia użycia rzeczywistych danych.

## Planning Contract

**Product Contract preservation:** Doprecyzowano R2 zgodnie z AE1; zakres bez zmian.

### Key Technical Decisions

- KTD1. Serwer odczytuje `ENABLE_UNFINISHED_FEATURES`; tylko `true` włącza pełny zakres. Układ aplikacji przekazuje wynik do nawigacji. Dotyczy R1 i R3.
- KTD2. Zapora żądań Next.js stosuje zamkniętą listę ścieżek w ograniczonym wydaniu. Brak dostępności daje 404 niezależnie od sesji. Zachowuje logowanie, zasoby aplikacji i redakcyjny zakres Payload; wyłącza niewydane kolekcje w panelu i przez ich adresy REST. Konfiguracja nie usuwa kolekcji z Payload ani nie zmienia schematu. Dotyczy R2 i R4.

### High-Level Technical Design

| Tryb | Menu i panel | Żądania |
| --- | --- | --- |
| Ograniczony | Cztery moduły i narzędzia potrzebne do ich obsługi | Dopuszczone ścieżki przechodzą do dotychczasowych kontroli; pozostałe zwracają 404 |
| Pełny | Dotychczasowy zakres | Dotychczasowe kontrole |

## Implementation Units

### U1. Zastosuj zakres w aplikacji i panelu

**Goal:** Udostępnić cztery moduły i odciąć niedokończone funkcje na poziomie żądań.

**Requirements:** R1–R4, KTD1–KTD2.

**Dependencies:** Brak.

**Files:** `src/features/release/scope.ts`, `src/proxy.ts`, `src/app/(app)/layout.tsx`, `src/components/Header/index.tsx`, `src/payload.config.ts`, `src/features/auth/navigation.ts` (jeśli potrzebne), `src/tests/focused-release.test.ts`.

**Approach:** Zostawić pojedyncze źródło decyzji dla flagi i jawnej listy. Dopuścić cztery moduły, zagnieżdżone szczegóły partii, logowanie, zasoby statyczne oraz adresy Payload potrzebne do kont, składników, receptur, publikacji i preferencji panelu. Wyłączyć inne adresy kolekcji w zaporze i ukryć ich wpisy w panelu. Zachować role i migracje.

**Patterns to follow:** Układ odczytuje sesję; konfiguracja Payload utrzymuje rejestr kolekcji.

**Test scenarios:**

- Covers AE1. Brak flagi i błędna wartość blokują strony dodatkowe, zagnieżdżone adresy, zdjęcia fermentacji i niedostępne kolekcje REST.
- Covers AE2. Jawna flaga pomija ograniczenia wydania.
- Covers AE3. Polityka dopuszcza logowanie, kalkulatory, szczegóły partii, redakcję i eksport.

### U2. Uruchom i udokumentuj oba tryby

**Goal:** Dostarczyć instrukcję przełączenia i sprawdzić oba tryby na serwerze z danymi demo.

**Requirements:** R1–R4.

**Dependencies:** U1.

**Files:** `.env.example`, `README.md`, `.github/workflows/verify.yml`, `scripts/focused-release-smoke.mjs`, `package.json`.

**Approach:** Dotychczasowe scenariusze CI funkcji dodatkowych jawnie uruchamiać w trybie pełnym. Dodać sprawdzenie ograniczonego wydania na serwerze z odrębną bazą testową.

**Patterns to follow:** Migracje i dane syntetyczne jak w `scripts/production-smoke.mjs`.

**Test scenarios:**

- W trybie ograniczonym wejść do Receptur jako uprawniony użytkownik, sprawdzić menu, eksport i ochronę adresu Planów produkcji.
- Uruchomić pełny zakres; potwierdzić dostęp do publicznej Mapy procesu i dotychczasową ochronę Planów produkcji.
- W obu trybach sprawdzić panel Payload na tej samej kompilacji, w tym listę kolekcji i adres kolekcji niedokończonego modułu.

## Verification Contract

Uruchomić `git diff --check`, lint, testy, integracje, kompilację i weryfikację typów. Wykonać nowy test produkcyjny obu trybów i sprawdzić główne przejścia w przeglądarce. Dane do weryfikacji są syntetyczne.

## Definition of Done

- Oba tryby udokumentowano i zweryfikowano.
- Domyślna odmowa obejmuje także bezpośrednie i zagnieżdżone adresy niedokończonych funkcji.
- Ograniczenie nie zmienia istniejących uprawnień, schematu ani danych.
