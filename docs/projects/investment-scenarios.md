# INV — Scenariusze inwestycji i rozwoju

Wspólny przepływ, nie sześć odłączonych warstw. Właściciele: [SCN](../specs/scenarios-comparison.md), [PRC](../specs/process-execution.md), [STK](../specs/stock-inventory.md), [ECO](../specs/economics-investment.md). [Zasady opisu zadań i dowodów](README.md#task-contract) obowiązuje każdy przyrost.

### TASK-INV-001

**Cel/przepływ (MVP-1):** właściciel wybiera ograniczony zestaw produktów i wersje receptur, ręcznie wpisuje źródłowe czasy/obsadę/maszynę/skalę, dostępność właściciela-piekarza i osobnego sprzedawcy, podstawowe zasoby i koszty; zapisuje/otwiera; uruchamia zadaną kolejność; odczytuje terminy, konflikty/zdolność i warunkową interpretację finansową. Pełny SCN-AC-021 jest minimalnym połączonym przykładem dwuproduktowym, nie limitem jednego produktu ani oddzielnymi formularzami/kalkulatorem.

**Zakres wymagań:** SCN-REQ-001–008, SCN-REQ-010–015, SCN-REQ-019–021; SCN-AC-001–006, SCN-AC-008–011, SCN-AC-016–019, SCN-AC-021. PRC-REQ-001–005, PRC-REQ-007 / PRC-AC-001–006, PRC-AC-008 (okna tylko właściwe temu przebiegowi); STK-REQ-001–003, STK-REQ-007–008, STK-REQ-014, STK-REQ-016 / STK-AC-003, STK-AC-006, STK-AC-009; ECO-REQ-001, ECO-REQ-003–009, ECO-REQ-017 / ECO-AC-001–006, ECO-AC-013. Szerszy tydzień/miesiąc z tych samych kontraktów nie jest deklarowany dostarczonym przez dzień.

**Dane wejściowe i wyłączenia:** 5–7 dni i 8–12 h są dostępnością; 6 000 PLN netto wymaga jawnych obciążeń. Ceny, straty, najem i okna mają źródło albo status brak/estymacja. Brak początkowej prognozy popytu. Bez rejestratora, bieżących rzeczywistych stanów magazynowych, pełnych grafików, formalnej obecności, optymalnego solvera, prognostycznego FER, mapy i finansowania rozruchu. Niepotwierdzony miesiąc lub odtworzenie zapasu nie blokuje częściowej oceny dnia, ale nie daje cyklicznego dochodu lub zwrotu.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-REC-005](recipes.md#task-rec-005) | Działające wersje/skalowanie dla połączonej demonstracji z katalogiem; zestaw testowy nie dowodzi integracji | demonstration |
| contract-input | [PRC-REQ-001](../specs/process-execution.md#prc-req-001), [STK-REQ-008](../specs/stock-inventory.md#stk-req-008), [ECO-REQ-001](../specs/economics-investment.md#eco-req-001) | Ograniczony zakres zachowań PRC/STK/ECO implementowany w tym samym przepływie; bez fikcyjnych wzajemnych poprzedników | start |
| optional-adapter | [EVT-REQ-010](../specs/production-records.md#evt-req-010), [PLN-REQ-001](../specs/production-plans.md#pln-req-001), [WRK-REQ-003](../specs/workforce.md#wrk-req-003), [MAP-REQ-003](../specs/flow-map-demo.md#map-req-003) | Import obserwacji, plan/dostępność i mapa; ręczne źródła wystarczają | demonstration |
| release-gate | [TASK-ASS-002](engineering-assurance.md#task-ass-002), [TASK-ASS-003](engineering-assurance.md#task-ass-003), [TASK-ASS-005](engineering-assurance.md#task-ass-005), [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Dane i ryzyko wariantu, izolacja, dostęp, błędy, ponowny odczyt i UI | release |

**Stan:** in-progress — implementacja U1–U8 i lokalne dowody przygotowane; lokalnie sprawdzona wersja implementacji wskazuje zwrot `ce-work`, a przegląd i publikacja pozostają po stronie wywołującego przepływu. **Warunki decyzyjne:** DEC-001 zaakceptowana na granicy mas; DEC-002 nie dotyczy ręcznych pomiarów bez strumienia. **Gotowość:** połączone zapisy/odczyty/przebiegi i syntetyczne przykłady sprawdzone lokalnie; dane rzeczywiste i wydanie nadal wymagają decyzji właściciela. **Dowody:** SCN-AC-021 przechodzi przez rzeczywiste publikacje, zapis/ponowny odczyt i serwerowy przebieg: A20/B12, piec 20, oczekiwanie B 15 min, koniec 06:50, 30 osobominut i 460−224=236−100−80=56 PLN przed obciążeniami/dochodem właściciela. Osobny zapisany przebieg 2 200 szt. wobec wymaganych 2 400/48 000 PLN pokazuje deficyt 200. Dowody uprawnień, ponowień, konkurencji, rzeczywistego błędu COMMIT, odtworzenia oraz polskiego UI: [lokalny raport weryfikacji](../verification/mvp-one.md). [Architektura](../architecture/investment-scenarios.md) opisuje model, granice i odzyskiwanie. Nie zatwierdzono miesiąca, popytu, netto, zwrotu ani użycia danych rzeczywistych; status `done` nie jest deklarowany przed bramkami wywołującego przepływu.

### TASK-INV-002

**Cel/przepływ (MVP-2):** właściciel rozszerza zapisany wariant o realistyczny miks, reprezentatywny tydzień, noce/WIP otwarcia, dostawy i zapasy; uruchamia kolejki z ręcznymi oknami; odczytuje bilanse, terminy i oddzielne ograniczenia ludzi/maszyn/technologii/wyrobów oraz ekonomię.

**Zakres wymagań:** SCN-REQ-002–003, SCN-REQ-006–013, SCN-REQ-015, SCN-REQ-019 / SCN-AC-002–003, SCN-AC-005, SCN-AC-007–011, SCN-AC-018, SCN-AC-021; PRC-REQ-001–008 / PRC-AC-002–009 (REQ-006/AC-007: brak modyfikacji obserwacji, nie producent EVT); STK-REQ-001–004, STK-REQ-006–008, STK-REQ-014, STK-REQ-016 / STK-AC-003–004, STK-AC-006, STK-AC-009–010; ECO-REQ-007–008, ECO-REQ-011 / ECO-AC-004–005.

**Dane wejściowe i wyłączenia:** źródła dat, jednostek i okien, pochodzenie WIP i użyteczność przeniesień. Bez obowiązku bieżącego rzeczywistego magazynu/POS/MRP/CAPP/FER. Brak okna ogranicza kwalifikację technologii zamiast dopuszczać nieograniczone oczekiwanie; badana kolejność nie jest optimum.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-001](#task-inv-001) | Rozszerzenie tego samego zapisu/przebiegu/ekonomii | demonstration |
| contract-input | [PRC-REQ-003](../specs/process-execution.md#prc-req-003), [STK-REQ-007](../specs/stock-inventory.md#stk-req-007) | Okna ze źródłem i kontynuacja stanów granicznych | start |
| optional-adapter | [FER-REQ-006](../specs/fermentation.md#fer-req-006), [STK-REQ-009](../specs/stock-inventory.md#stk-req-009), [EVT-REQ-011](../specs/production-records.md#evt-req-011) | Późniejsze dane operacyjne, nie wspólne bramki | demonstration |
| release-gate | [SCN-REQ-020](../specs/scenarios-comparison.md#scn-req-020), [SCN-REQ-021](../specs/scenarios-comparison.md#scn-req-021) | Izolacja, uprawnienia, błędy i UI z dowodami | release |

**Stan:** in-progress. **Warunki decyzyjne:** DEC-001 obowiązuje dla zależnych trwałych ilości; okna są wejściami. **Dowody:** [próba w przeglądarce z 27.11.2026](../verification/mvp-two.md#observed-browser-evidence) objęła zapis i ponowny odczyt syntetycznego tygodnia z dwoma produktami i operacją przez północ. Granice kolejek i bilanse sprawdzano także w testach domenowych; nie każdy przypadek wprowadzano ręcznie przez ekran. **Gotowość:** wynik dotyczy danych syntetycznych; decyzja o wydaniu pozostaje odrębna.

### TASK-INV-003

**Cel/przepływ:** właściciel dostarcza rzeczywisty kalendarz miesiąca i uzgadnia graniczne zapasy/WIP, odtworzenie, pracę/koszty poza tygodniem i przepływy; odczytuje niezależnie kwalifikowany wynik miesięczny/netto/gotówkę, zapisuje/otwiera.

**Zakres wymagań:** SCN-REQ-009, SCN-REQ-012–016, SCN-REQ-019 / SCN-AC-006–007, SCN-AC-010–014, SCN-AC-018; ECO-REQ-001–002, ECO-REQ-005–011, ECO-REQ-017 / ECO-AC-001, ECO-AC-003–008, ECO-AC-013; STK-REQ-007 / STK-AC-010. Bez identycznego stanu zamknięcia i otwarcia, pełnego miesięcznego silnika lub rzeczywistej księgowości.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-002](#task-inv-002) | Dane tygodnia i granicy, podstawowa ekonomia odziedziczona | demonstration |
| contract-input | [ECO-REQ-002](../specs/economics-investment.md#eco-req-002), [STK-REQ-007](../specs/stock-inventory.md#stk-req-007) | Zużycie netto zapasu, uzupełnienie i przypisanie pracy oraz kosztów raz | start |
| optional-adapter | [SAL-REQ-006](../specs/sales-returns.md#sal-req-006), [WRK-REQ-012](../specs/workforce.md#wrk-req-012) | Importy rzeczywistych miar tylko jeśli użyte | demonstration |
| release-gate | [ECO-REQ-009](../specs/economics-investment.md#eco-req-009), [SCN-REQ-020](../specs/scenarios-comparison.md#scn-req-020) | Obciążenia/prywatność/źródła przed potwierdzonym wynikiem | release |

**Stan:** in-progress. **Warunki decyzyjne:** DEC-001 obowiązuje dla zależnych utrwalanych mas. **Dowody:** [AE3–AE4](../verification/mvp-two.md#acceptance-trace) opisują przypadki miesiąca, odtworzenia zapasu i brakujących kosztów. [Końcowy raport z 27.11.2026](../verification/mvp-two.md#observed-browser-evidence) dokumentuje odczyt obu wariantów i oznaczenie starego wyniku po zmianie kalendarza. **Gotowość:** brak najmu, podatków lub pracy ogranicza zależny wniosek; próba syntetyczna nie potwierdza rzeczywistych kosztów miesiąca.

### TASK-INV-004

**Cel/przepływ:** właściciel podaje nakłady na sprzęt/lokal/kaucję/zapas, zapisuje i odczytuje prosty zwrot z kwalifikowanej nadwyżki po dochodzie właściciela albo brak potwierdzenia.

**Zakres wymagań:** SCN-REQ-013–017, SCN-REQ-019 / SCN-AC-011–014, SCN-AC-018; ECO-REQ-002, ECO-REQ-009, ECO-REQ-012–014, ECO-REQ-017 / ECO-AC-006, ECO-AC-008–010, ECO-AC-013. Bez kredytów, spłat, rozruchu, stopniowego dochodzenia do docelowej skali i AI.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-003](#task-inv-003) | Działająca kwalifikacja miesiąca/nadwyżki; dane niepełne dają ograniczony wynik | demonstration |
| contract-input | [ECO-REQ-012](../specs/economics-investment.md#eco-req-012), [ECO-REQ-013](../specs/economics-investment.md#eco-req-013) | Źródła nakładu i brak podwójnego wydatku | start |
| release-gate | [SCN-REQ-020](../specs/scenarios-comparison.md#scn-req-020) | Kontrolowany zapis, ponowny odczyt i źródła | release |

**Stan:** in-progress. **Warunki decyzyjne:** podatki i kaucja to wejścia ze źródeł. **Dowody:** [AE4](../verification/mvp-two.md#acceptance-trace) rozróżnia znaną niedodatnią nadwyżkę i brak danych do zwrotu. [Próba z 27.11.2026](../verification/mvp-two.md#observed-browser-evidence) potwierdziła na zbudowanym serwerze odczyt 60 miesięcy dla przykładu 120000/2000 oraz niezweryfikowanego zwrotu przy brakującym najmie. **Gotowość:** decyzja o wydaniu i użyciu rzeczywistych danych pozostaje po stronie właściciela.

### TASK-INV-005

**Cel/przepływ:** właściciel tworzy dwa warianty, zmienia ilości/godziny/ceny/straty/maszyny, ponownie uruchamia wspólny przebieg/ekonomię i porównuje założenia, zdolność, godziny/netto/nadwyżkę/zwrot i braki. Pełne MVP-2 integruje przyrosty, nie zastępuje kalkulacji makietą.

**Zakres wymagań:** SCN-REQ-001–021 / SCN-AC-001–019, SCN-AC-021 jako dowód integracyjny; główny zakres SCN-REQ-018–019. Właściciele PRC/STK/ECO zachowują swoje reguły. Wejścia: dwa zapisane komplety, bez automatycznego szukania optimum lub popytu ani geometrycznej symulacji.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-004](#task-inv-004) | Pełne wyjścia rozszerzeń do pełnego porównania MVP-2, nie projektu widoku | demonstration |
| contract-input | [SCN-REQ-018](../specs/scenarios-comparison.md#scn-req-018), [ECO-REQ-002](../specs/economics-investment.md#eco-req-002) | Porównanie i zachowane kwalifikacje | start |
| optional-adapter | [MAP-REQ-003](../specs/flow-map-demo.md#map-req-003), [DEM-REQ-006](../specs/demand.md#dem-req-006), [OPT-REQ-009](../specs/optimization.md#opt-req-009) | Mapa, źródła danych i rozszerzenia są opcjonalne przy podstawowym porównaniu. | demonstration |
| release-gate | [SCN-REQ-019](../specs/scenarios-comparison.md#scn-req-019), [SCN-REQ-020](../specs/scenarios-comparison.md#scn-req-020) | Widoczne źródła, braki i kontrolowany dostęp | release |

**Stan:** in-progress. **Warunki decyzyjne:** obowiązują tylko odziedziczone zależne granice DEC-001/002. **Dowody:** [AE5](../verification/mvp-two.md#acceptance-trace) obejmuje przypięte przebiegi oraz kontrole dostępu i odtworzenia. [Końcowa próba z 27.11.2026](../verification/mvp-two.md#pipeline-browser-result-pass) objęła ponowne otwarcie porównania, przejście do edycji, wylogowanie oraz widoki telefonu, tabletu i desktopu. **Gotowość:** dowody dotyczą wskazanej wersji i danych syntetycznych. Wyniki publikacji i CI należą do zapisu wydania, a użycie rzeczywistych danych wymaga decyzji właściciela.

### TASK-INV-006

**Cel/przepływ (niezależny rozwój działającej firmy):** właściciel zapisuje, otwiera i porównuje co najmniej dwa technologicznie wykonalne warianty spośród osoby, zmiany, miesiarki, retardera, pieca, drugiego sklepu i wzrostu B2B. Dla jawnego horyzontu i terminów przepływów określa pesymistyczne, bazowe i optymistyczne założenia, CAPEX/OPEX, przepływy pieniężne, próg rentowności i zakres niepewności; późniejsze wyniki służą ocenie trafności. Wszystkie siedem rodzin musi dać się zdefiniować, nie każdy wariant musi poprawiać wynik.

**Zakres wymagań:** SCN-REQ-001, SCN-REQ-006, SCN-REQ-018–020, SCN-REQ-022 / SCN-AC-001, SCN-AC-005, SCN-AC-015, SCN-AC-017, SCN-AC-020; ECO-REQ-001–002, ECO-REQ-006, ECO-REQ-009, ECO-REQ-016–017 / ECO-AC-001, ECO-AC-003, ECO-AC-006, ECO-AC-008, ECO-AC-012–013; AST-REQ-008 / AST-AC-007 jako kontrakt odbiorcy. Bez LLM jako kalkulatora, zmian rzeczywistych cen, obsady lub zamówień i bez nowej bramki finansowania otwarcia.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-005](#task-inv-005) | Wspólne działające porównanie, uzupełnione o szersze przepływy pieniężne ECO | demonstration |
| contract-input | [ECO-REQ-016](../specs/economics-investment.md#eco-req-016), [SCN-REQ-022](../specs/scenarios-comparison.md#scn-req-022) | Jawne horyzont, terminy przepływów, zmienne i niepewność, nie tylko izolacja | start |
| optional-adapter | [TASK-AST-005](owner-assistant.md#task-ast-005), [OPT-REQ-009](../specs/optimization.md#opt-req-009), [DEM-REQ-006](../specs/demand.md#dem-req-006), [B2B-REQ-009](../specs/b2b-orders.md#b2b-req-009) | Wyłącznie wybrany odbiorca lub dane; bez zależności blokujących w przeciwnym kierunku | demonstration |
| release-gate | [SCN-REQ-020](../specs/scenarios-comparison.md#scn-req-020), [ECO-REQ-016](../specs/economics-investment.md#eco-req-016) | Dostęp, kwalifikacja i późniejszy rzeczywisty pomiar przed deklaracją empirycznej trafności | release |

**Stan:** in-progress — wdrożono warianty rozwoju v3 oraz przypięte porównanie. **Warunki decyzyjne:** horyzont, terminy przepływów, wartości i metoda przedziałów należą do planowania i wejść, nie stanowią nowej DEC, zob. [klasyfikacja](../decisions.md#request-classification). **Dowody:** [Dowody i zakres](../verification/investment-growth.md) obejmują syntetyczny przebieg, odtworzenie i weryfikację przeglądarkową. CAPEX 12 tys., wpływy 9/10/11 tys. i OPEX 8 tys. dają miesięcznie 1/2/3 tys. oraz końcowe −9/−6/−3 tys. w trzech przypadkach; próg to 8 tys. Dwa warianty są wykonalne w zadanych warunkach, trzeci pozostaje niezweryfikowany. Porównanie pojedynczej syntetycznej obserwacji nie potwierdza trafności prognozy ani gotowości do rzeczywistego użycia.
