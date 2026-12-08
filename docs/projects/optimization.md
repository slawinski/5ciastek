# OPT — Harmonogram solvera

[Specyfikacja OPT](../specs/optimization.md) opisuje dobór harmonogramu na podstawie [ograniczeń procesu](../specs/process-execution.md). Harmonogram oblicza solver ograniczeń. OR-Tools to jeden z pakietów do rozważenia; wybór pozostaje otwarty. Obowiązują [wspólne wymagania dotyczące dowodów](README.md#common-evidence).

### TASK-OPT-001

**Cel/przepływ:** planista wybiera ręczny plan i dostępność dla chleba i drożdżówek, 1/2 pracowników i pieca; solver przedstawia wersjonowaną propozycję albo precyzyjne konflikty i kwalifikacje wyniku. **Zakres wymagań:** OPT-REQ-001–005 / OPT-AC-001–005. Wejścia: wersje, terminy, operacje, umiejętności, przerwy i mający zastosowanie odpoczynek, pojemności z jednostkami, temperatury, przezbrojenia, przebieg nocny i okna technologiczne. Bez wymagania DEM, B2B, rekomendatora WRK ani rejestratora rzeczywistej produkcji.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-PLN-001](production-planning.md#task-pln-001), [TASK-WRK-001](workforce.md#task-wrk-001) | Ręczne dane operacyjne do połączonej demonstracji; wcześniej możliwy zestaw testowy | demonstration |
| contract-input | [PRC-REQ-001](../specs/process-execution.md#prc-req-001), [PRC-REQ-002](../specs/process-execution.md#prc-req-002), [PRC-REQ-003](../specs/process-execution.md#prc-req-003), [REC-REQ-001](../specs/recipes.md#rec-req-001) | Jeden model czasu/zasobów/okien i wersji | start |
| optional-adapter | [DEM-REQ-009](../specs/demand.md#dem-req-009), [B2B-REQ-007](../specs/b2b-orders.md#b2b-req-007), [WRK-REQ-024](../specs/workforce.md#wrk-req-024) | Wybrane rozszerzenia | demonstration |
| release-gate | [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Weryfikacja na rzeczywistym dniu przed deklaracją wykonalności operacyjnej | release |

**Stan:** in-progress. **Warunki decyzyjne:** cel i limity wyszukiwania wybrano dla demonstracji syntetycznej; nie ustanawiają ogólnej polityki OPT. **Gotowość:** potwierdzono uprawniony odczyt przypiętych wersji PLN i WRK na izolowanej bazie syntetycznej; kwalifikacja rzeczywistego dnia i wydanie nadal wymagają odrębnych dowodów. **Dowody:** [próby bez sieci](../verification/constraint-scheduler.md) obejmują konflikty i ograniczenia solvera; [demonstracja połączona](../verification/connected-scheduler.md) potwierdza wpływ oddzielnej zmiany wersji PLN i WRK, powrót do poprzednich wersji oraz odmowę bez wyniku solvera.

### TASK-OPT-002

**Cel/przepływ:** uprawniony planista przesuwa operację na wykresie Gantta, widzi konflikt, przelicza i przyjmuje nową propozycję do szkicu, zachowując wcześniej zaakceptowaną wersję. **Zakres wymagań:** OPT-REQ-006, OPT-REQ-010 / OPT-AC-006, OPT-AC-010. Wejścia: wersje źródeł i ograniczenia; bez zmian grafików, zamówień lub rzeczywistego zajęcia zasobów.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-OPT-001](#task-opt-001), [TASK-PLN-001](production-planning.md#task-pln-001) | Działający wynik i jawne przekazanie do szkicu | demonstration |
| release-gate | [OPT-REQ-010](../specs/optimization.md#opt-req-010), [TASK-REC-007](recipes.md#task-rec-007) | Uprawnienia i czytelna oś czasu, lista oraz konflikty | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej, nie zgadywać statusu solvera. **Gotowość:** kontrakt znany, brak dowodów działania dostawców danych. **Dowody:** przesunięcie drugiego wsadu pieca na czas pierwszego ujawnia zasób, operacje, przedział i pojemność; brak dostępności nie daje pustego wyniku oznaczającego sukces. Sprawdzić odmowę edycji; przyjęty szkic nie zmienia grafików, nie redukuje 50 potwierdzonych sztuk B2B ani nie zmienia zajęcia zasobów. Dowody: brak.

### TASK-OPT-003

**Cel/przepływ:** właściciel odczytuje wykorzystanie, wąskie gardła, wersjonowane porównanie plan–wykonanie dla czasów, zasobów i osobominut oraz KPI dla określonego zakresu. **Zakres wymagań:** OPT-REQ-007–008 / OPT-AC-007–008. Wejścia: mianownik dostępności, mapowanie operacji planu do partii i rzeczywiste fakty; brak mapowania oznacza niezweryfikowane porównanie, nie arbitralne dopasowanie.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-OPT-001](#task-opt-001) | Planowany harmonogram do integracji | demonstration |
| implementation-prerequisite | [TASK-OBS-001](production-recording.md#task-obs-001), [TASK-OBS-004](production-recording.md#task-obs-004) | Tylko porównanie rzeczywistych czasów i zasobów przy wydaniu; wcześniej możliwy zestaw testowy | release |
| optional-adapter | [MAP-REQ-015](../specs/flow-map-demo.md#map-req-015), [MAP-REQ-016](../specs/flow-map-demo.md#map-req-016) | Planowane obciążenie, wąskie gardła i dostępność bez faktycznego zajęcia zasobów | demonstration |
| release-gate | [TASK-ASS-004](engineering-assurance.md#task-ass-004) | Integralność rzeczywistych zdarzeń, zakres czasu i źródła | release |

**Stan:** not-started. **Warunek decyzyjny:** DEC-002 przy trwałym odbiorze rzeczywistych danych. **Gotowość:** mapowanie i mianownik należą do planu i danych, nie globalnej DEC. **Dowody:** 360/480=75% planowanego wykorzystania i 120 min bezczynności nie są wykonaniem; plan 30 min jednej osoby i wykonanie 40 min dwóch osób dają odpowiednio 30 i 80 osobominut oraz osobno +10 min czasu trwania. 08:00→08:10 oznacza spóźnienie 10 min; brak wykonania nie oznacza 0, a KPI nadgodzin, bezczynności, spóźnień, wykorzystania pieca i roboczogodzin mają podaną podstawę. Dowody: brak.

### TASK-OPT-004

**Cel/przepływ:** właściciel porównuje dodatkowego piekarza, inną zmianę, drugą miesiarkę, większą chłodnię i inną kolejność, zachowując wersje i oryginał. **Zakres wymagań:** OPT-REQ-009 / OPT-AC-009; wejścia podlegają wspólnej izolacji SCN, nie oznacza to automatycznego projektowania działalności.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-OPT-001](#task-opt-001) | Rzeczywisty wynik solvera dla wariantów | demonstration |
| contract-input | [SCN-REQ-001](../specs/scenarios-comparison.md#scn-req-001) | Izolowane i odtwarzalne dane | start |
| release-gate | [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Dowody, oznaczenia kwalifikacji, uprawnienia i UI | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej. **Gotowość:** wejścia i cel są jawne; zaawansowane porównanie nie jest bramką wczesnego INV. **Dowody:** 5 rodzin wariantów oraz 1,2,5 osób zachowują to samo znaczenie dostępności; różnice celu i konfliktów są widoczne bez obietnicy poprawy, oryginał i wykonanie pozostają bez zmian. Dowody: brak.
