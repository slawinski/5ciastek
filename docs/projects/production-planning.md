# PLN — Zapis i zatwierdzanie produkcji

[Specyfikacja PLN](../specs/production-plans.md) określa reguły planowania produkcji. Zadania podlegają [wspólnym zasadom opisu zadań i dowodów](README.md#task-contract).

### TASK-PLN-001

**Cel/przepływ:** piekarz wybiera publikację, 20 sztuk i jednoznaczny termin; zapisuje/otwiera szkic z masami; kierownik zatwierdza P/v1; szkic v2=30 nie zmienia odbiorcy v1; zatwierdzenie v2 zachowuje historię v1.

**Zakres wymagań:** PLN-REQ-001–004, PLN-REQ-007–008 / PLN-AC-001–003, PLN-AC-006–007. Wejścia: identyfikatory planu i pozycji, publikacja, dodatnia całkowita liczba sztuk, g/kg, strefa czasu zakładu i jednoznaczna chwila gotowości. Bez solvera, publikacji grafiku, WorkSession, partii lub wysyłki zakupu.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-REC-005](recipes.md#task-rec-005) | Działające wybieranie wersji i skali do operacyjnego zapisu | demonstration |
| contract-input | [PLN-REQ-001](../specs/production-plans.md#pln-req-001), [REC-REQ-001](../specs/recipes.md#rec-req-001) | Tożsamość zatwierdzenia nie oznacza wykonania | start |
| release-gate | [TASK-ASS-002](engineering-assurance.md#task-ass-002), [TASK-ASS-003](engineering-assurance.md#task-ass-003), [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Uprawnienia, historia, ponowienia, konflikty, odtworzenie i UI | release |

**Stan:** in-progress — implementacja i poprawki #1/#2/#3 zostały dostarczone w [PR #56](https://github.com/slawinski/5ciastek/pull/56), scalonym 2026-11-29 jako `0c26e7fc400d82f7e02fbe07b1d0d92d778683e0` po zaliczeniu kontroli `Verify/verify`. Pozostałe luki testowe mają teraz lokalne dowody w ograniczonym przyroście ASS-006; jego przegląd i CI oraz bramki rzeczywistego wydania nadal wymagają potwierdzenia.

**Warunek decyzyjny:** DEC-001 ACCEPTED; skalowanie REC zachowuje 0,001 g. **Gotowość i dowody:** [rejestr wykonanych kontroli i ich źródeł](../verification/production-plans.md) obejmuje kanoniczne PLN-AC-001–003/006–007: zapis/ponowny odczyt, zatwierdzenie i historyczne masy, konflikt/ponowienie, rzeczywisty błąd COMMIT, uprawnienia działania/REST, zapełnioną migrację i odtworzenie w osobnym procesie. Końcowa przeglądarka potwierdziła 20 → szkic 30/aktualne 20 → zatwierdzone 30 → historyczne 20, dwa nowe plany na tej samej trasie, ponowienie po utracie potwierdzenia, błędy i widoczność fokusu, pracę bez sieci oraz telefon, tablet i komputer. Starsze dowody klawiatury, ograniczonego ruchu i 200% CSS zoom pozostają przypisane do swoich źródeł. Nie powstają grafiki, zakupy ani wykonanie. [Architektura i odzyskiwanie](../architecture/production-plans.md) określają role i granice danych. Przegląd nie wykazał niezależności między dostawcami modeli. Historyczne #5 i dwie miękkie luki zachowano w rejestrze wraz z nowym dowodem ich pokrycia, nie zmieniono wstecz wyniku poprzednich prób. Brak potwierdzonej włączenia wymaganych kontroli i zgody właściciela wdrożenia na rzeczywiste dane; nie są zaliczone przez samo scalenie. PLN-AC-004/005 pozostają poza tym zadaniem.

### TASK-PLN-002

**Cel/przepływ:** kierownik przyjmuje datowaną propozycję do szkicu, ogląda analizę oznaczonego szkicu, odrębnie zatwierdza i przekazuje planId, wersję i pozycje do odbiorcy. Eksport wymagający SKU z brakującym mapowaniem wskazuje pozycję i nie zgłasza pełnego sukcesu; MRP nie dostaje szkicu.

**Zakres wymagań:** PLN-REQ-004–008 / PLN-AC-002, PLN-AC-004–007. Wejścia: pochodzenie i wersja propozycji, ilości i terminy, mapowania SKU. Bez automatycznej akceptacji, zakupów lub zmian ani nowego rachunku.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-PLN-001](#task-pln-001) | Istniejący zapis i zatwierdzanie przed rzeczywistym przekazaniem | demonstration |
| optional-adapter | [DEM-REQ-009](../specs/demand.md#dem-req-009), [OPT-REQ-010](../specs/optimization.md#opt-req-010), [WRK-REQ-018](../specs/workforce.md#wrk-req-018), [B2B-REQ-007](../specs/b2b-orders.md#b2b-req-007) | Testowa propozycja wystarcza bez pełnych implementacji producentów | demonstration |
| optional-adapter | [STK-REQ-009](../specs/stock-inventory.md#stk-req-009), [ECO-REQ-005](../specs/economics-investment.md#eco-req-005) | Odbiorca zatwierdzonej wersji do MRP lub kosztów | demonstration |
| release-gate | [PLN-REQ-007](../specs/production-plans.md#pln-req-007), [PLN-REQ-008](../specs/production-plans.md#pln-req-008) | Dostęp, pochodzenie, źródło i błędy oraz wspólne zasady UI i zapewnienia jakości inżynierskiej | release |

**Stan:** not-started. **Warunek decyzyjny:** DEC-001 tylko dla użytej utrwalanej masy. **Gotowość:** kontrakt przekazania kompletny, rzeczywiste adaptery osobno. **Dowody:** prognoza 30 nie zmienia zatwierdzonych 20 bez wyboru i zatwierdzenia; odbiorca zachowuje v1 do zatwierdzenia v2. Brak SKU drugiej pozycji nie daje pełnego sukcesu; awaria odbiorcy nie oznacza zatwierdzenia, nie ma automatycznej zmiany grafiku, zakupu ani B2B. Dowody: brak.
