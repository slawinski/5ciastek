# WRK — Planowanie i wykonanie pracy

Projekt obejmuje planowanie zmian i rejestrowanie obecności w jednym modelu dla 1–N osób. Model rozdziela planowaną zmianę (ShiftPlan), indywidualną obecność (WorkSession) i nakład pracy przy operacji (LaborSegment). Przed użyciem grafiku z pracownikami trzeba ustalić, które przepisy dotyczą danej formy współpracy, zgodnie z WRK-REQ-020.

Za wymagania projektu odpowiada [WRK](../specs/workforce.md). Wspólne reguły przebiegu operacji określa [PRC](../specs/process-execution.md). [Zasady opisu zadań i dowodów](README.md#task-contract).

### TASK-WRK-001

**Cel/przepływ:** kierownik wprowadza osoby, role i dostępność oraz ręcznie zapisuje zmiany i przerwy. Przegląda grafik dnia, tygodnia lub miesiąca. Publikuje G/v1, a przy zmianie lub anulowaniu zachowuje historię. Przy zwiększaniu obsady 1→2→5 model, API i UI pozostają te same.

**Zakres wymagań:** WRK-REQ-001–008, WRK-REQ-014, WRK-REQ-020–021, WRK-REQ-023 / WRK-AC-001–006, WRK-AC-011–012, WRK-AC-017, WRK-AC-019. Wejścia: forma współpracy i rola osoby, strefa czasowa i przesunięcie względem UTC, dostępność, przerwy i stosowane reguły ich płatności. Grafik można zapisać bez PLN, OPT, DEM i rekomendacji. Rejestrowanie obecności i naliczanie płac są poza zakresem.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [TASK-REC-002](recipes.md#task-rec-002) | Przed ponownym użyciem Bake Along do planowania pracy potrzebna jest macierz. Pełna migracja jest poza tym warunkiem. Sama macierz nie potwierdza wykonalności. | start |
| optional-adapter | [PLN-REQ-002](../specs/production-plans.md#pln-req-002) | Wyświetlenie ręcznie dostarczonego planu | demonstration |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Ocena zastosowania przepisów i ochrony danych przed użyciem grafiku z pracownikami | release |

**Stan:** in-progress. Działa ograniczony ręczny przepływ Worker/ShiftPlan: formularze 1/2/5/N, zapis, jawna publikacja i anulowanie, historia oraz listy dnia, tygodnia i miesiąca. W tym zakresie nie ma globalnej obsługi kadr, powiązania Worker z kontem, WorkSession, LaborSegment, eksportu, płac, kosztów ani rekomendacji.

**Warunki decyzyjne:** przed wdrożeniem z danymi pracowników trzeba ocenić stosowane przepisy i zasady przetwarzania danych oraz zatwierdzić wdrożenie zgodnie z WRK-REQ-020. Zgodność pozostaje niepotwierdzona.

**Gotowość i dowody:** [wykonane dowody](../verification/workforce.md) i [architektura](../architecture/workforce.md) wskazują źródła, wyniki i pominięcia. W działających formularzach sprawdzono zapis 1→2→5 osób i usunięcie osoby w nowej wersji z zachowaniem G/v1. Sprawdzono też anulowanie v1 przy istniejącym szkicu i publikację następnej wersji. Testy obejmują DST 7/9/8 h, sprawdzanie osoby, czasu i przerw oraz sumę przedziałów liczoną bez powtórnego uwzględniania nakładania. Obejmują również nieznane reguły, odmowy, konflikty, ponowienia, rzeczywisty błąd COMMIT i odtworzenie w osobnym procesie. Pole „Cały grafik” pokazuje łączną liczbę godzin w całym grafiku także w widoku wybranego dnia. AC-006 obejmuje tylko planowane przerwy i regułę ich płatności. AC-012 obejmuje tylko warunki formalnego użycia. Stan końcowych kontroli, przeglądu, CI i warunków rzeczywistego wydania trzeba sprawdzić w rejestrze na podstawie wskazanych tam dowodów.

### TASK-WRK-002

**Cel/przepływ:** piekarz wybiera pozycję/wersję planu, źródłowe kolejności/czasy/bufory i dostępność; odczytuje szacunkowy start/koniec; usuwa czas i widzi brak; jawnie uzupełnia estymację bez publikacji grafiku.

**Zakres wymagań:** WRK-REQ-009–010, WRK-REQ-021 / WRK-AC-007–008, WRK-AC-017; PRC-REQ-001, PRC-REQ-004–005 / PRC-AC-001, PRC-AC-005–006; PLN-REQ-005 / PLN-AC-004. Bez gwarancji nieweryfikowanych maszyn/materiałów.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-PLN-001](production-planning.md#task-pln-001), [TASK-WRK-001](#task-wrk-001) | Działający wybór pozycji planu i zapisana dostępność. Ręczny grafik działa samodzielnie. | demonstration |
| contract-input | [PRC-REQ-001](../specs/process-execution.md#prc-req-001), [PRC-REQ-005](../specs/process-execution.md#prc-req-005) | Pasywne/aktywne/pomocnicze i brakujące czasy | start |
| optional-adapter | [EVT-REQ-010](../specs/production-records.md#evt-req-010), [OPT-REQ-006](../specs/optimization.md#opt-req-006) | Ręczne estymacje wystarczają | demonstration |
| release-gate | [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Stosowne dowody dotyczące pracowników, prywatności, UI, dostępu i błędów | release |

**Stan:** not-started. **Warunki decyzyjne:** DEC-001/002 tylko dla zależnych adapterów utrwalanych mas lub zdarzeń. **Gotowość:** każdy przebieg wymaga znanego źródła czasu. Brakującą wartość trzeba oznaczyć jako brak; system nie może przyjąć 0. **Dowody:** sprawdzić obliczenie 06:00−30−60−15=04:15 i 45 aktywnych osobominut przy przedziale 105 min. Sprawdzić przejście przez północ, bufory i oznaczenie niepełnego wyniku po usunięciu czasu pasywnego. Szkic nie zmienia P/v1/G/v1. Wynik nie potwierdza dostępności maszyn ani materiałów. Dowody: brak.

### TASK-WRK-003

**Cel/przepływ:** kierownik sprawdza, czy osoby o wymaganych umiejętnościach są dostępne równocześnie podczas ręcznie zadanych operacji. Sprawdzenie uwzględnia zmiany i przerwy. Przy konflikcie kierownik odczytuje jego przedział i sprawdza, czy druga osoba jest dostępna wtedy lub później.

**Zakres wymagań:** WRK-REQ-003, WRK-REQ-005–006, WRK-REQ-011, WRK-REQ-021 / WRK-AC-003, WRK-AC-009, WRK-AC-017; PRC-REQ-002, PRC-REQ-005 / PRC-AC-002–003. Przykład maszyny określa kontrakt sprawdzania ograniczeń w tym samym mechanizmie planowania.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-WRK-001](#task-wrk-001) | Zapisana dostępność przed tą demonstracją operacyjną | demonstration |
| implementation-prerequisite | [TASK-WRK-002](#task-wrk-002) | Wymagane wyłącznie dla przedziału pochodzącego z propozycji tego zadania | demonstration |
| optional-adapter | [OPT-REQ-002](../specs/optimization.md#opt-req-002), [WRK-REQ-024](../specs/workforce.md#wrk-req-024) | Dodatkowe ograniczenia maszyn i integracji | demonstration |
| release-gate | [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Ocena reguł odpoczynku i pozostałych przepisów oraz sprawdzenie interfejsu przed użyciem danych pracowników | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej globalnej decyzji. **Gotowość:** kontrakt określony, źródła do potwierdzenia. **Dowody:** sprawdzić równoczesną obsadę (2×30≠1×60). Osoba dostępna później nie usuwa wcześniejszego konfliktu. Przerwa przecina przedział, a nakładające się zmiany jednej osoby liczą się tylko raz. Brak danych o umiejętności pozostaje niezweryfikowany. Potwierdzony brak umiejętności oznacza konflikt. Test stosuje regułę odpoczynku 10 h i odstęp 8 h wyłącznie jako dane testowe. Sprawdzenie nie powoduje automatycznej publikacji. Dowody: brak.

### TASK-WRK-004

**Cel/przepływ:** uprawniony użytkownik zapisuje rzeczywistą sesję danej osoby i przerwę, porównuje je z planem i wprowadza korektę z podaniem powodu. Historia zachowuje poprzedni zapis. Użytkownik może przekazać zestawienie operacyjne do zewnętrznego systemu kadrowego. Niepełna sesja pozostaje niepełna. Zapis nieobecności lub urlopu zawiera tylko dane potrzebne do ustalenia dostępności. Obsługa płac i pełna obsługa kadr są poza zakresem.

**Zakres wymagań:** WRK-REQ-001, WRK-REQ-007–008, WRK-REQ-012–015, WRK-REQ-019–021, WRK-REQ-025 / WRK-AC-001, WRK-AC-004–006, WRK-AC-010–012, WRK-AC-016–017, WRK-AC-021. Wejścia: tożsamość osoby i forma współpracy, czasy zajścia i zapisu, przerwy i reguły płatności; LaborSegment nie tworzy WorkSession i nie jest drugim kosztem ECO.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-WRK-001](#task-wrk-001) | Zapisany grafik jest potrzebny tylko do demonstracji porównania planu z wykonaniem. Obecność można zapisać ręcznie bez grafiku. | demonstration |
| contract-input | [ECO-REQ-001](../specs/economics-investment.md#eco-req-001), [EVT-REQ-001](../specs/production-records.md#evt-req-001) | Wystarczą reguły rozdzielenia faktów i kosztu. Implementacja całego rejestratora nie jest wymagana. | start |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [WRK-REQ-014](../specs/workforce.md#wrk-req-014), [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Cel/retencja/prawa; formalna ewidencja wyłącznie po odrębnym potwierdzeniu | release |

**Stan:** not-started. **Warunki decyzyjne:** domyślnie system udostępnia eksport operacyjny. Użycie jako formalna ewidencja wymaga odrębnego dopuszczenia do wydania. DEC-002 tylko dla wspólnego strumienia, jeśli zostanie użyty. **Gotowość:** kontrakt operacyjny jest określony. Brakuje ustaleń prawnych dla rzeczywistego użycia. **Dowody:** sprawdzić sesję otwartą, brak końca, niepoprawne przerwy, DST 7/9/8 h i wynik 7,5 wobec 7,75=+0,25 h według podanych reguł. Sprawdzić wartości przed korektą i po niej, autora, czas i powód. Sprawdzić odmowę odczytu danych kolegi i eksportu oraz brak automatycznej deduplikacji anonimowego nakładu pracy. Dowody: brak.

### TASK-WRK-005

**Cel/przepływ:** kierownik zestawia P/v1, dostępność i estymacje, rozpoznaje niedobór i wybiera propozycję zwiększenia obsady, przesunięcia lub ograniczenia niepotwierdzonych ilości do szkicu; zatwierdza i publikuje oddzielnie u właścicieli.

**Zakres wymagań:** WRK-REQ-002–003, WRK-REQ-005–006, WRK-REQ-009–011, WRK-REQ-016–018, WRK-REQ-021 / WRK-AC-002–003, WRK-AC-007–009, WRK-AC-013–015, WRK-AC-017; PLN-REQ-001, PLN-REQ-004–006 / PLN-AC-002, PLN-AC-004–005; PRC-REQ-001–005 jako wejścia. Nie wymaga wszystkich adapterów ani pełnego solvera.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-PLN-001](production-planning.md#task-pln-001), [TASK-WRK-001](#task-wrk-001), [TASK-WRK-002](#task-wrk-002), [TASK-WRK-003](#task-wrk-003) | Podstawowa integracja operacyjna etapu A | demonstration |
| optional-adapter | [OPT-REQ-002](../specs/optimization.md#opt-req-002), [STK-REQ-009](../specs/stock-inventory.md#stk-req-009), [B2B-REQ-005](../specs/b2b-orders.md#b2b-req-005), [DEM-REQ-009](../specs/demand.md#dem-req-009), [ECO-REQ-005](../specs/economics-investment.md#eco-req-005) | Jeśli brakuje adaptera, system oznacza tylko jego zakres jako niezweryfikowany | demonstration |
| release-gate | [WRK-REQ-020](../specs/workforce.md#wrk-req-020), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Ludzie, prawo, prywatność i akceptacja człowieka | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej. **Gotowość:** kontrakt etapu A dostępny, brak dowodu implementacji. **Dowody:** 1/2 osób korzysta z tej samej logiki, czas pasywny nie jest aktywny; potwierdzone B2B są chronione, jeśli dostarczone. Brak adaptera maszyn, materiałów lub zamówień pozostawia jego zakres niezweryfikowany; planId i wersja są zachowane, bez automatycznego grafiku, zakupu i podwójnych kosztów. Dowody: brak.

### TASK-WRK-006

**Cel/przepływ:** kierownik dołącza do podstawowej oceny jeden adapter wykonania lub prognozy, odczytuje odchylenie i jawnie aktualizuje estymację na przyszłość. Dołącza też wybrane ograniczenie maszyny, materiału lub B2B i sprawdza jego zakres. Przed implementacją trzeba wybrać jeden ograniczony wariant do demonstracji. Dla pozostałych adapterów trzeba wskazać odrębne dowody.

**Zakres wymagań:** WRK-REQ-017–019, WRK-REQ-021, WRK-REQ-024 / WRK-AC-014–017, WRK-AC-020; PLN-REQ-004–006 / PLN-AC-002, PLN-AC-004–005. Wejścia: dane z wersją, datą i zakresem, wspólne koszty bez własnego katalogu stawek.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-WRK-005](#task-wrk-005) | Istniejący wynik A dla integracji | demonstration |
| implementation-prerequisite | [TASK-WRK-004](#task-wrk-004) | Wyłącznie adapter rzeczywistej indywidualnej obecności; ręczny czas operacji lub czas EVT go nie wymaga | demonstration |
| optional-adapter | [EVT-REQ-010](../specs/production-records.md#evt-req-010), [DEM-REQ-009](../specs/demand.md#dem-req-009), [OPT-REQ-002](../specs/optimization.md#opt-req-002), [STK-REQ-009](../specs/stock-inventory.md#stk-req-009), [B2B-REQ-004](../specs/b2b-orders.md#b2b-req-004), [ECO-REQ-005](../specs/economics-investment.md#eco-req-005) | Demonstracja działającego adaptera wymaga rzeczywistego dostawcy danych tylko dla wybranej integracji | demonstration |
| release-gate | [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Stosowne dowody źródła, prywatności i błędów | release |

**Stan:** not-started. **Warunki decyzyjne:** DEC-002 tylko dla trwałego odbiorcy zdarzeń. **Gotowość:** kontrakt znany, adapter i dane muszą być wybrane i zweryfikowane. **Dowody:** 20 rzeczywistych wobec 15 oszacowanych daje +5 bez przepisywania P/v1/G/v1; prognoza zasila najwyżej szkic. Konflikt maszyny nie potwierdza zapasu, awaria B2B nie daje pustego sukcesu, potwierdzone ilości nie są zmniejszane, brak stawki nie oznacza 0. Dowody: brak.

### TASK-WRK-007

**Cel/przepływ:** kierownik wybiera tydzień i odczytuje kalendarz oraz siedem KPI na podstawie planów, wykonania i ilości z tego okresu. Przy każdym wskaźniku bez pełnych danych widzi informację o braku lub ograniczeniu wyniku. Demonstracja jest warunkiem ukończenia integracji projektu. Zadania składowe mogą się rozpocząć niezależnie od niej. Raport nie wymaga osobnego mechanizmu raportowania.

**Zakres wymagań:** WRK-REQ-022 / WRK-AC-018; dowód korzysta z WRK-REQ-002, WRK-REQ-004, WRK-REQ-009, WRK-REQ-011–012, WRK-REQ-016, WRK-REQ-020 / WRK-AC-002, WRK-AC-007, WRK-AC-009–010, WRK-AC-012–013. Wejścia: okres, źródła godzin, ilości, stawek, kosztów i opóźnień zamówień, norma nadgodzin, jeśli ma zastosowanie.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-WRK-004](#task-wrk-004), [TASK-WRK-005](#task-wrk-005) | Wymagane do pełnej demonstracji projektu. Pojedynczy testowy KPI można sprawdzić osobno. | demonstration |
| optional-adapter | [ECO-REQ-005](../specs/economics-investment.md#eco-req-005), [ECO-REQ-018](../specs/economics-investment.md#eco-req-018), [B2B-REQ-009](../specs/b2b-orders.md#b2b-req-009), [EVT-REQ-016](../specs/production-records.md#evt-req-016) | Rzeczywiste koszty, późne wypieki i odrzucone zlecenia; nieobecne źródło oznacza brak danych | demonstration |
| release-gate | [WRK-REQ-020](../specs/workforce.md#wrk-req-020) | Prawidłowa norma/ochrona osobowego raportu | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej decyzji. Obliczenie wskaźnika wymaga określenia mianownika i źródła oraz wskazania ograniczeń danych wejściowych. **Gotowość:** KPI określono. Brakuje rzeczywistych danych. **Dowody:** sprawdzić 7 KPI, w tym 120 osobominut/100 szt.=120 osobominut na 100. Brak danych musi być widoczny; system nie może wpisać 0. Bez uzgodnionej alokacji pracy system nie może podawać dokładnego kosztu. Sprawdzić 1/2/5 osób, tydzień, pracę nocną, niedobory i korekty. Formalna ewidencja pozostaje odrębna. Dowody: brak.
