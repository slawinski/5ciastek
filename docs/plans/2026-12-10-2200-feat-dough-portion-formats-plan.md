---
title: Formaty produktu i masa partii
date: 2026-12-10
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Formaty produktu i masa partii

## Goal Capsule

- **Objective:** Piekarz odważa ciasto na wybrane formaty i rozpoczyna jedną partię z pełnym planem podziału.
- **Product authority:** Potwierdzony przykład brioche oraz REC-REQ-001, REC-REQ-002 i EVT-REQ-003.
- **Open blockers:** Brak.

## Product Contract

### Requirements

- R1. Format produktu ma nazwę i docelową masę surowego ciasta na sztukę. Jedna receptura może mieć kilka formatów; wartości użyte w publikacji i partii pozostają historyczne.
- R2. Operator wybiera ilości dla jednego lub kilku formatów tej samej receptury. Łączna masa steruje skalowaniem składników. Bez formatów nadal obowiązuje dotychczasowe skalowanie po uzysku.
- R3. Dla formatu dzielonego maszynowo operator wybiera ręczne dokończenie reszty albo dodatkowy pełny cykl. Pojemność wynosi 30 w przykładzie brioche. Plan pokazuje zamówioną ilość i nadmiar osobno; nie zapisuje z góry straty ani odłożenia nadmiaru.
- R4. Po rozpoczęciu partii karta zachowuje wybrany podział i docelową masę niezależnie od późniejszej edycji receptury.

### Key Decisions

- R1–R2: Formaty sterują skalowaniem jednej wspólnej receptury (session-settled: user-directed — chosen over weighing guidance only: the operator needs a scaled mix for several formats).
- R3: Jawny wybór reszty ręcznej lub dodatkowego cyklu (session-settled: user-approved — chosen over automatically rounding the order: excess dough has a separate disposition).

### Acceptance Examples

- AE1. 55 bułek po 60 g i jeden bochenek tostowy 3200 g: jeden cykl po 30 i 25 ręcznie daje 6500 g. Dwa cykle dają 6800 g, w tym 5 nadmiarowych porcji / 300 g.
- AE2. 10 bochenków po 800 g daje 8000 g. 30 bułek po 120 g wymaga 3600 g i jednego pełnego cyklu.

### Scope Boundaries

Jedno ciasto o tych samych proporcjach. Bez dziedziczenia składników lub alokacji wyników między różnymi składami (DEC-003). Wartości podane przez użytkownika to przykłady konfiguracji, nie migracja istniejących danych. Zapis planu nie potwierdza wykonania ani strat.

## Planning Contract

- KTD1. Dodać opcjonalne `formats` w Payload i utrwalić je w migawce publikacji jako wiersze `{ id, name, doughGrams, dividerCapacity? }`. Pojemność jest wielkością cyklu dzielarki przypisanej do formatu; nie budować rejestru urządzeń. Migracja przyrostowa, stare publikacje bez pola pozostają poprawne.
- KTD2. Moduł `portion-plan.ts` przyjmuje opublikowane formaty i wiersze wyboru `{ formatId, pieces, division: 'manual-remainder' | 'extra-cycle' }`. Weryfikuje dodatnie liczby całkowite, nieznane i powtórzone formaty. Wyprowadza nadmiar, cykle, resztę i łączną masę z zachowaniem DEC-001; dzieli masę docelową przez sumę składników w jednym wspólnym przeliczniku. Nie ufa wyliczeniom przesłanym przez klienta.
- KTD3. Rozszerzyć istniejące polecenia startu o opcjonalne `portions`, a utrwalony plan o opcjonalne `portionPlan`. Zachować dotychczasowy kształt i odcisk poleceń bez formatów; nowe zapisy obejmują cały wybór. Wymagać zgodności liczby zamówionej ze skalą partii.

## Implementation Units

### U1. Opublikuj formaty i policz masę

**Requirements:** R1–R3. **Dependencies:** Brak.

**Files:** `src/features/recipes/{schema,publication,scaling,portion-plan}.ts`, `src/collections/recipes.ts`, `src/migrations/`, `payload-types.ts`, testy domenowe.

**Approach:** Zastosować KTD1–KTD2. Wyodrębnić wspólne skalowanie po stosunku mas bez zmiany zwracanego formatu danych dla starszych klientów i raportów.

**Test scenarios:** AE1, AE2, brak formatów, nieprawidłowa masa i nieznany format, brak zmiany proporcji.

### U2. Uruchom i odczytaj partię z formatami

**Requirements:** R2–R4. **Dependencies:** U1.

**Files:** `src/features/recipes/components/RecipeWorkbench.tsx`, `src/features/production-records/{schema,commands,GuidedStart,BatchCard}.*`, `src/app/(app)/production-records/page.tsx`, testy integracji.

**Approach:** Formularz w recepcie pokazuje wspólną masę, cykle i nadmiar. Przekazuje wyłącznie identyfikatory, ilości i dyspozycję planu. Etap wyboru zakładu przekazuje ten sam zwalidowany plan. Rejestrator powtarza obliczenie i utrwala wynik. Nie rozdziela rzeczywistego uzysku z dotychczasowego zapisu liczby sztuk na formaty.

**Test scenarios:** Mieszana partia z AE1 zachowuje gramatury po odświeżeniu; wniosek nie może podmienić masy lub uprawnień; stara partia działa bez nowego pola.

## Verification Contract

Wybór reszty: wariant C (session-settled: user-directed — chosen over two buttons and two outcome previews). Jedyny przełącznik „Pełny dodatkowy cykl” pojawia się przy reszcie; domyślnie jest wyłączony i oznacza podział ręczny. Włączenie pokazuje nadmiar w dotychczasowym podsumowaniu. Sprawdzić oba stany i brak przełącznika dla pełnego cyklu.

Podsumowanie robocze: wariant B (session-settled: user-directed — chosen over the inline row and the table caption: a quiet gray strip groups the quantities before batch start). Lewa strona pokazuje zamówioną liczbę sztuk, prawa masę ciasta. Nadmiar jest widoczny bez rozwijania; cykle i ręczny podział są w zwiniętych domyślnie „Szczegółach podziału”. Zachować obliczenia oraz zapis partii. Sprawdzić przykłady AE1–AE2 i otwieranie szczegółów na telefonie oraz komputerze.

Lint, testy jednostkowe i integracyjne, kompilacja, weryfikacja typów i sprawdzenie obu sposobów dzielenia w przeglądarce.

## Definition of Done

Kalkulator i rejestrator uzgadniają wyniki AE1 i AE2. Zapisany plan pozostaje odtwarzalny. Przegląd, PR i wynik CI są udokumentowane.
