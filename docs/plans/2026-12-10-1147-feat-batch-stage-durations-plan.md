---
title: Czas etapów na karcie partii
date: 2026-12-10
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Czas etapów na karcie partii

## Goal Capsule

- **Objective:** Operator widzi bieżący etap, kolejną akcję i czasy wykonanych etapów bez czytania znaczników czasu.
- **Product authority:** Zatwierdzony zakres rozmowy i specyfikacja rejestru produkcji.
- **Open blockers:** Brak.

## Product Contract

- R1. Karta pokazuje bieżący etap i jego upływający czas, a niżej wykonane etapy wraz z czasem trwania. Pozycje wynikają z historii danej partii.
- R2. Znaczniki czasu, pełna historia, pomiary i wynik są dostępne po rozwinięciu sekcji „Szczegóły”.
- R3. Sposób zapisu i kolejność etapów pozostają zgodne z dotychczasowym przebiegiem (session-settled: user-directed — chosen over adding standard recorded stages: simplify the view without changing what operators record).

## Planning Contract

- KTD1. Użyć czasu z projekcji ukończonych aktywności, nie sumować odcinków pracy osób. Czas w chłodni wynika z zapisanych granic wstawienia i wznowienia lub odrzucenia; otwarty okres pokazuje upływający czas na karcie. Nie szacować nieznanych granic.
- KTD2. Zachować istniejące akcje i komunikaty błędów. Na komputerze podsumowanie jest obok operacji, na telefonie po nich. Wspólna sekcja szczegółów działa na obu szerokościach.

## Implementation Units

### U1. Pokaż czasy i zwiń szczegóły

**Requirements:** R1–R3.

**Files:** `src/features/production-records/BatchCard.tsx`, `src/features/production-records/BatchCard.module.css`, `src/features/production-records/BatchCard.test.tsx`.

**Approach:** Dodać listę wykonanych etapów, zachować dokładne zdarzenia w szczegółach i zmieścić obie sekcje na telefonie i komputerze bez zmiany zapisu.

**Test scenarios:** Pokaż czas wykonanych etapów bez zegarowych znaczników, pomiń etapy niezarejestrowane, pokaż szczegółowe czasy po rozwinięciu. Sprawdź okres chłodni z pełnymi granicami oraz okres otwarty.

## Verification Contract

Uruchomić testy karty i projekcji, lint, kompilację i weryfikację w przeglądarce przy szerokości telefonu i komputera.

## Definition of Done

- Widok podstawowy pokazuje czasy trwania, a rozwinięcie szczegółów pokazuje pełną historię.
- Zapis i odczyt danych przebiegają bez zmian.
