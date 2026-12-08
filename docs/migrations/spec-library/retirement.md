<a id="historical-issue-retirement-handoff"></a>

# Przekazanie do zamknięcia historycznych zgłoszeń

<a id="gate"></a>

## Warunki zamknięcia

**PENDING — w ramach tej migracji nie skomentowano, nie zamknięto ani w żaden inny sposób nie zmieniono żadnego zgłoszenia.** Migracja nie oznacza zgody na scalenie ani na automatyczne scalenie. Lokalną redakcję i przekazanie PR można prowadzić przed zamknięciem zgłoszeń. Przed zamknięciem zgłoszeń treści zastępcze muszą przejść przegląd. Następnie uprawniona osoba musi scalić je z domyślną gałęzią, a treści trzeba zweryfikować na tej gałęzi. Adres URL gałęzi ani niescalony commit nie spełniają tego warunku.

[Archiwum](source-baseline.json) zawiera historyczne materiały: 50 zgłoszeń (#1–43, #45–51) i 44 komentarze w pełnym brzmieniu. #44 jest PR. [Rejestr pokrycia](coverage.md) wyjaśnia, co zastępuje poszczególne zapisy źródłowe. Poniższa tabela to **indeks zamknięcia zgłoszeń**. Nie dowodzi zachowania każdego zapisu źródłowego i nie jest drugim rejestrem zadań. Dowody implementacji produktu pozostają wyłącznie w sekcjach zadań projektowych. Samo przeniesienie wymagań nie daje podstaw do zaznaczania pierwotnych pól wyboru dotyczących produktu ani do oznaczania tych prac jako ukończonych.

<a id="verification-process"></a>

## Procedura weryfikacji

Zlecający lub właściciel repozytorium wyznacza osobę odpowiedzialną za zamknięcie zgłoszeń. Przed zamknięciem każdego zgłoszenia ta osoba musi wykonać następujące kroki:

1. Zapisz PR objęty zgodą na scalenie, SHA scalenia w `main`, osobę wykonującą czynność oraz datę weryfikacji. Sprawdź, czy pliki zastępcze i kotwice faktycznie są w `main`. Uwzględnij ścieżki uprawnień i kotwice zasad z U8 oraz końcową weryfikację dokumentów. Zachowaj archiwum źródłowe w pierwotnej postaci. Nie dostosowuj go do późniejszych zmian.
2. Ponownie przeczytaj treść zgłoszenia i pełne komentarze oraz sprawdź metadane. Korzystaj z dostępu do GitHuba tylko do odczytu. Porównaj z `source-baseline.json` tożsamości, sumy kontrolne treści zgłoszenia i komentarzy oraz czasy aktualizacji. Zapis źródłowy nie zawiera znacznika czasu zebrania danych, a niektóre komentarze nie mają znacznika czasu aktualizacji. Nie wymyślaj żadnego z tych znaczników. Sprawdź uzupełnienia, zmiany i nowo przyjęte decyzje. Sam stan zgłoszenia lub łączna liczba elementów nie wystarczą.
3. Jeśli źródło się zmieniło, wstrzymaj zamknięcie danego zgłoszenia i zapisz różnice. Przed wznowieniem uwzględnij przyjęty nowy zakres u właściwych właścicieli, w zadaniach i w rejestrze pokrycia. Zastosuj zwykły tryb przeglądu. Nowe zgłoszenia spoza zarchiwizowanej grupy 50 wymagają osobnej klasyfikacji. Nie zamykaj ich po cichu w ramach tej grupy. Zgłoszenie bez zmian możesz zamknąć dopiero po wykonaniu sprawdzeń dotyczących tego zgłoszenia.
4. Sprawdź **każdy właściwy link do treści zastępczej wraz z jego fragmentem** na gałęzi domyślnej. Uwzględnij specyfikację, zadania projektowe, decyzje i obowiązujące zasady. Poniższe linki lokalne to propozycje. Dopiero po zweryfikowaniu scalenia utwórz linki publiczne: do `https://github.com/slawinski/5ciastek/blob/main/` dołącz ścieżkę w repozytorium oraz fragment. Lokalnego sprawdzenia linku nie przedstawiaj jako weryfikacji przez HTTP.
5. Opublikuj komentarz dotyczący wyłącznie migracji. Wymień w nim zweryfikowane linki właściwe dla danego źródła. Następnie zamknij zgłoszenie zgodnie z przyjętym w repozytorium znaczeniem **nieplanowane / przeniesione / zastąpione** (w GitHubie `not_planned`, gdy ma zastosowanie). Nie używaj `completed`. Jeśli interfejs pozwala tylko na zamknięcie w sposób mylnie sugerujący ukończenie funkcji, uzgodnij procedurę zamknięcia ze zlecającym. Nie deklaruj ukończenia funkcji bez podstaw.
6. W potwierdzeniu zamknięcia zapisz URL opublikowanego komentarza, zdarzenie i powód zamknięcia, wykonawcę, datę, zaobserwowany SHA `main`, wynik porównania źródła z archiwum oraz wynik weryfikacji linków. Odczytaj wpis ponownie, aby potwierdzić publikację. Nie utrzymuj drugiego grafu zależności blokujących. Nie synchronizuj zmiennych stanów realizacji produktu z GitHubem.

Proponowana treść komentarza po polsku (uzupełnij dopiero po weryfikacji):

> Wymagania i śledzenie realizacji tego zgłoszenia zostały przeniesione do repozytorium i zastąpione przez: [zweryfikowane specyfikacje, zadania, decyzje i polityki]. Zmiana została scalona do `main` w [PR/SHA]; odnośniki i zmiany źródła sprawdzono [data]. Zamykamy historyczne zgłoszenie jako przeniesione/zastąpione, **nie jako potwierdzenie implementacji funkcji**. Stan i dowody wykonania znajdują się wyłącznie w sekcjach zadań projektu. Pierwotne opisy i komentarze zachowuje archiwum migracji.

<a id="replacement-index"></a>

## Indeks treści zastępczych

Powyższe warunki obowiązują dla wszystkich wierszy. Tabela nie przechowuje zmiennego stanu realizacji produktu dla poszczególnych zgłoszeń. Linki są względne wobec repozytorium i można je sprawdzić lokalnie. **Scalenie z gałęzią domyślną i działanie linków publicznych pozostają niezweryfikowane.** Jeśli treść źródłową podzielono, w opublikowanym komentarzu podaj wszystkie właściwe linki.

| Historyczne zgłoszenie | Linki do treści zastępczych (specyfikacja i realizacja) |
|---|---|
| #1 | [Portfel projektów](../../product-plan.md), [rejestr projektów](../../projects/README.md), [SCN](../../specs/scenarios-comparison.md), [INV](../../projects/investment-scenarios.md), [decyzje](../../decisions.md) |
| #2 | [Granice danych](../../projects/engineering-assurance.md#data-boundaries), [zadanie dotyczące pochodzenia danych](../../projects/engineering-assurance.md#task-ass-007), [architektura](../../projects/recipes.md#task-rec-001), [migracja](../../projects/recipes.md#task-rec-002) |
| #3 | [REC](../../specs/recipes.md), [EVT](../../specs/production-records.md), [OBS](../../projects/production-recording.md), [rozpoznanie zaawansowanych wariantów](../../projects/recipes.md#task-rec-006), [warunkowa realizacja zaawansowanych wariantów](../../projects/recipes.md#task-rec-008), [PLN](../../specs/production-plans.md) |
| #4 | [SAL](../../specs/sales-returns.md), [STK](../../specs/stock-inventory.md), [bilans sprzedaży](../../projects/operational-balances.md#task-ops-001) |
| #5 | [ECO](../../specs/economics-investment.md), [rzeczywisty koszt SKU](../../projects/operational-balances.md#task-ops-002), [koszyki](../../projects/operational-balances.md#task-ops-005) |
| #6 | [DEM](../../specs/demand.md), [zadania DEM](../../projects/demand.md), [PLN](../../specs/production-plans.md) |
| #7 | [OPT](../../specs/optimization.md), [PRC](../../specs/process-execution.md), [zadania OPT](../../projects/optimization.md) |
| #8 | [FER](../../specs/fermentation.md), [zadania FER](../../projects/fermentation.md) |
| #9 | [STK](../../specs/stock-inventory.md), [zapasy i FEFO](../../projects/operational-balances.md#task-ops-003), [zakupy według zatwierdzonego planu](../../projects/operational-balances.md#task-ops-004) |
| #10 | [QLT](../../specs/quality-monitoring.md), [zadania QLT](../../projects/quality-monitoring.md), [przegląd przypadków wysokiego ryzyka](../../projects/engineering-assurance.md#task-ass-008) |
| #11 | [B2B](../../specs/b2b-orders.md), [zadania B2B](../../projects/b2b-orders.md), [DEC-004](../../decisions.md#dec-004), [DEC-005](../../decisions.md#dec-005) |
| #12 | [AST](../../specs/owner-assistant.md), [zadania AST](../../projects/owner-assistant.md), [wzrost](../../projects/investment-scenarios.md#task-inv-006), [wzrost w SCN](../../specs/scenarios-comparison.md#scn-req-022), [wzrost w ECO](../../specs/economics-investment.md#eco-req-016) |
| #13 | [Rozpoznanie architektury i ADR](../../projects/recipes.md#task-rec-001) |
| #14 | [REC](../../specs/recipes.md), [publikacja i historia](../../projects/recipes.md#task-rec-003), [DEC-001](../../decisions.md#dec-001) |
| #15 | [Kontrakt katalogu](../../specs/recipes.md#rec-req-007), [zadanie dotyczące katalogu](../../projects/recipes.md#task-rec-004), [realizacja interfejsu użytkownika](../../projects/recipes.md#task-rec-007) |
| #16 | [Migracja z zachowaniem dotychczasowego zachowania](../../projects/recipes.md#task-rec-002), [realizacja interfejsu użytkownika](../../projects/recipes.md#task-rec-007) |
| #17 | [Kontrakt skalowania](../../specs/recipes.md#rec-req-002), [zadanie dotyczące skalowania](../../projects/recipes.md#task-rec-005), [DEC-001](../../decisions.md#dec-001) |
| #18 | [EVT](../../specs/production-records.md), [PRC](../../specs/process-execution.md), [OBS](../../projects/production-recording.md), [DEC-002](../../decisions.md#dec-002) |
| #19 | [Kontrakt interfejsu rejestratora](../../specs/production-records.md#evt-req-014), [rejestrator czynności](../../projects/production-recording.md#task-obs-001), [ilość](../../projects/production-recording.md#task-obs-003), [zajętość](../../projects/production-recording.md#task-obs-004), [korekta](../../projects/production-recording.md#task-obs-002) |
| #20 | [Zasady zapewnienia jakości i bezpieczeństwa](../../engineering-assurance.md), [odpowiedzialność za ryzyka i zadania](../../projects/engineering-assurance.md#source-control-ownership), [macierz ryzyka](../../projects/engineering-assurance.md#task-ass-001) |
| #21 | [Zasady dostępu](../../engineering-assurance.md#kontrole-zależne-od-funkcji), [wdrożenie kontroli dostępu](../../projects/engineering-assurance.md#task-ass-002) |
| #22 | [Zasady integralności i odzyskiwania](../../engineering-assurance.md#nieprzekraczalne-warunki), [odzyskiwanie P0](../../projects/engineering-assurance.md#task-ass-003), [integralność P1](../../projects/engineering-assurance.md#task-ass-004), [korekty EVT](../../specs/production-records.md#evt-req-002) |
| #23 | [Zasady dotyczące prawa i prywatności](../../engineering-assurance.md#rejestr-decyzji-prawnych), [wdrożenie ochrony prywatności](../../projects/engineering-assurance.md#task-ass-005), [wdrożenie kontroli dla przypadków wysokiego ryzyka](../../projects/engineering-assurance.md#task-ass-008) |
| #24 | [Zasady wydawania zmian](../../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania), [wdrożenie dokumentowania dowodów i egzekwowania warunków wydania](../../projects/engineering-assurance.md#task-ass-006) |
| #25 | [System projektowy](../../design-system.md), [realizacja interfejsu użytkownika](../../projects/recipes.md#task-rec-007), [migracja](../../projects/recipes.md#task-rec-002) |
| #26 | [WRK](../../specs/workforce.md), [zadania WRK](../../projects/workforce.md), [KPI i dowód realizacji zakresu nadrzędnego](../../projects/workforce.md#task-wrk-007) |
| #27 | [WRK](../../specs/workforce.md), [ręczne ustalanie zmian](../../projects/workforce.md#task-wrk-001), [szacowanie wstecz](../../projects/workforce.md#task-wrk-002), [obsada równoległych prac](../../projects/workforce.md#task-wrk-003) |
| #28 | [Kontrakt indywidualnego czasu pracy](../../specs/workforce.md#wrk-req-012), [obecność i eksport](../../projects/workforce.md#task-wrk-004), [zakres stosowania przepisów](../../specs/workforce.md#wrk-req-020) |
| #29 | [Rekomendacje](../../specs/workforce.md#wrk-req-016), [podstawowa integracja](../../projects/workforce.md#task-wrk-005), [porównanie i adaptery](../../projects/workforce.md#task-wrk-006), [PLN](../../specs/production-plans.md) |
| #30 | [MAP i demonstracja](../../specs/flow-map-demo.md), [PRC](../../specs/process-execution.md), [zadanie: od danych testowych do mapy](../../projects/flow-map.md#task-map-001) |
| #31 | [MAP](../../specs/flow-map-demo.md), [zadania MAP](../../projects/flow-map.md), [odtwarzanie historii](../../projects/flow-map.md#task-map-003) |
| #32 | [Jedyny kontrakt układu](../../specs/flow-map-demo.md#map-req-005), [niezmienniki układu](../../specs/flow-map-demo.md#map-req-006), [przepływ od danych testowych przez geometrię do mechanizmu renderowania](../../projects/flow-map.md#task-map-001) |
| #33 | [PLN](../../specs/production-plans.md), [zapisany plan](../../projects/production-planning.md#task-pln-001), [przekazanie propozycji](../../projects/production-planning.md#task-pln-002) |
| #34 | [Czynność w EVT](../../specs/production-records.md#evt-req-004), [odcinki pracy](../../specs/production-records.md#evt-req-005), [zadanie dotyczące czynności](../../projects/production-recording.md#task-obs-001) |
| #35 | [Przemieszczenia w EVT](../../specs/production-records.md#evt-req-011), [zachowanie bilansu w STK](../../specs/stock-inventory.md#stk-req-001), [zadanie dotyczące ilości](../../projects/production-recording.md#task-obs-003) |
| #36 | [Zajętość w EVT](../../specs/production-records.md#evt-req-013), [pojemność w PRC](../../specs/process-execution.md#prc-req-002), [zadanie dotyczące zasobów](../../projects/production-recording.md#task-obs-004) |
| #37 | [Korekta w EVT](../../specs/production-records.md#evt-req-002), [zadanie dotyczące korekty i odtwarzania](../../projects/production-recording.md#task-obs-002), [DEC-002](../../decisions.md#dec-002) |
| #38 | [Kontrakt ręcznego ustalania zmian](../../specs/workforce.md#wrk-req-004), [zadanie dotyczące ręcznego ustalania zmian](../../projects/workforce.md#task-wrk-001) |
| #39 | [Kontrakt szacowania wstecz](../../specs/workforce.md#wrk-req-009), [zadanie dotyczące szacowania wstecz](../../projects/workforce.md#task-wrk-002) |
| #40 | [Kontrakt obsady równoległych prac](../../specs/workforce.md#wrk-req-011), [zadanie dotyczące konfliktów obsady](../../projects/workforce.md#task-wrk-003) |
| #41 | [Wspólny mechanizm renderowania](../../specs/flow-map-demo.md#map-req-003), [zadanie dotyczące danych testowych, mechanizmu renderowania i listy](../../projects/flow-map.md#task-map-001) |
| #42 | [Aktualność źródła](../../specs/flow-map-demo.md#map-req-012), [ponowne połączenie](../../specs/flow-map-demo.md#map-req-013), [zadanie dotyczące widoku na żywo](../../projects/flow-map.md#task-map-002) |
| #43 | [Agregaty](../../specs/flow-map-demo.md#map-req-014), [zakres maszyny i planu](../../specs/flow-map-demo.md#map-req-015), [przydział](../../specs/flow-map-demo.md#map-req-016), [zadanie dotyczące panelu na żywo](../../projects/flow-map.md#task-map-002) |
| #45 | [SCN](../../specs/scenarios-comparison.md), [zadania INV](../../projects/investment-scenarios.md), [portfel z priorytetem inwestycji](../../product-plan.md#mvp-1) |
| #46 | [Dane wejściowe i zapis w SCN](../../specs/scenarios-comparison.md#scn-req-007), [zintegrowany scenariusz](../../projects/investment-scenarios.md#task-inv-001) |
| #47 | [PRC](../../specs/process-execution.md), [uruchomienie scenariusza w SCN](../../specs/scenarios-comparison.md#scn-req-010), [zintegrowany scenariusz](../../projects/investment-scenarios.md#task-inv-001), [tydzień mieszany i okna czasowe](../../projects/investment-scenarios.md#task-inv-002) |
| #48 | [STK](../../specs/stock-inventory.md#stk-req-007), [bilanse w SCN](../../specs/scenarios-comparison.md#scn-req-012), [tydzień mieszany](../../projects/investment-scenarios.md#task-inv-002) |
| #49 | [ECO](../../specs/economics-investment.md), [finanse w SCN](../../specs/scenarios-comparison.md#scn-req-015), [zintegrowane obliczenia ekonomiczne](../../projects/investment-scenarios.md#task-inv-001), [cykliczność](../../projects/investment-scenarios.md#task-inv-003) |
| #50 | [Nakłady i zwrot w ECO](../../specs/economics-investment.md#eco-req-012), [inwestycja w SCN](../../specs/scenarios-comparison.md#scn-req-017), [zadanie dotyczące uruchomienia i zwrotu](../../projects/investment-scenarios.md#task-inv-004) |
| #51 | [Porównanie w SCN](../../specs/scenarios-comparison.md#scn-req-018), [wyniki z zastrzeżeniami](../../specs/scenarios-comparison.md#scn-req-019), [zadanie dotyczące dwóch wariantów](../../projects/investment-scenarios.md#task-inv-005) |

<a id="receipts"></a>

## Potwierdzenia zamknięcia

Scalenie objęte zgodą: **nie zaobserwowano**. Weryfikacja treści zastępczych w `main`: **nie wykonano**. Ponowne sprawdzenie zmian w źródłach na GitHubie: **nie wykonano**. Osoba odpowiedzialna za zamknięcie zgłoszeń: **jeszcze nie wyznaczono**. Opublikowane komentarze i zamknięte zgłoszenia: **brak**. Brak tych potwierdzeń nie blokuje lokalnej redakcji dokumentacji ani przekazania PR objętego osobną zgodą.
