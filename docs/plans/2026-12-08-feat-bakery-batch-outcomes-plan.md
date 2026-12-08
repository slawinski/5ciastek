---
title: Rozliczenie partii w rejestrze produkcji
date: 2026-12-08
type: feat
artifact_contract: ce-unified-plan/v1
execution: code
---

## Goal Capsule

Piekarz przechodzi z wybranej publikacji do partii i rozlicza jej wynik albo odrzuca ją w całości, zachowując historię pracy.

## Product Contract

- R1. Tworzenie z Receptur przekazuje dokładną publikację i wybraną skalę do istniejącej ścieżki zakładu. Serwer nadal zatwierdza dostęp i skaluje publikację.
- R2. Otwartą partię można rozliczyć, podając sztuki przed wypiekiem, po wypieku i dobre, lub odrzucić z uzasadnieniem i opcjonalną ilością pozostałego odpadu. Potwierdzone zamknięcie kończy aktywności, nie uruchamia kolejnych i nie usuwa historii.
- R3. Rejestr odróżnia pomiar masy wejściowej, stratę ciasta i resztkę odłożoną osobno. Sumuje zmierzone straty w tej samej jednostce; brak pomiaru nie jest zerem. Procent masowej straty wymaga porównywalnego wejścia.
- R4. Karta pokazuje bieżący etap i krótkie akcje na telefonie, a na desktopie pełnoszeroką oś, pomiary i wynik. Odrzucenie pozostaje osobną akcją partii.
- R5. Rozszerzenie stosuje przyjętą DEC-002 oraz zachowuje źródło zdarzenia. Zakres dostarczenia pozostaje syntetyczny jak w PR #77, który wdrożył pierwszy wycinek aktywności. Uprawnione korekty, automatyczne źródła, ruchy magazynowe i dopuszczenie danych rzeczywistych pozostają odrębnymi etapami OBS.

## Planning Contract

Rozszerzyć istniejący rejestr i jego projekcję, nie wprowadzać drugiego magazynu danych. Użyć nowych typów poleceń i zdarzeń zachowujących odczyt i ponowienia istniejącej historii. Obsłużyć terminalny stan w tej samej walidacji przed zapisem i podczas odtwarzania. Masy stosują DEC-001; jednostki nie są konwertowane na sztuki na podstawie planu.

## Implementation Units

- U1. Schemat, polecenia i projekcja w `src/features/production-records/`. Dodać pomiar/stratę i dwa terminalne wyniki. Sprawdzić stare grupy, konflikt rewizji, odrzucenie w trakcie etapu, zero sztuk do użycia, znane 18,18 kg i częściowe 180 g.
- U2. Link z `src/features/recipes/components/RecipeWorkbench.tsx`, prefill w `src/app/(app)/production-records/page.tsx` i karta oraz formularze w `src/features/production-records/BatchCard.tsx`. Sprawdzić obsługę obu szerokości, odmowę, oczekiwanie na potwierdzenie i brak akcji zapisu po zamknięciu.

## Verification Contract

Testy projekcji, karty i integracji rejestru; lint, typecheck oraz przegląd w przeglądarce na izolowanych danych.

## Definition of Done

Zatwierdzony wynik ma jednoznaczny stan i spójną historię po odświeżeniu; karta pokazuje pomiary razem z kwalifikacją braków. Dowody i pozostające etapy są jawne w PR.
