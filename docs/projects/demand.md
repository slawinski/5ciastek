# DEM — Popyt i rekomendacje

Prognozowanie popytu opisuje [specyfikacja DEM](../specs/demand.md). Prace ruszają po zebraniu danych o sprzedaży i dostępności towaru. Scenariusze inwestycyjne mogą wcześniej obliczyć wymaganą sprzedaż na podstawie cen i kosztów. [Rejestr decyzji](../decisions.md#request-classification) wskazuje, kiedy trzeba dobrać metodę lub uzupełnić dane. Zadania podlegają [wspólnym zasadom opisu zadań i dowodów](README.md#task-contract).

### TASK-DEM-001

**Cel/przepływ:** analityk wczytuje godzinowe dane sprzedaży, niedostępności i cech według SKU, z pochodzeniem i momentem dostępności danych. Odczytuje szereg umożliwiający audyt, z rozróżnieniem okresów ocenzurowanych, nieocenzurowanych i braków. **Zakres wymagań:** DEM-REQ-001 / DEM-AC-001. Wejścia: daty i strefa czasu, stabilne SKU i pola źródłowe; bez wyboru modelu prognozy.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [SAL-REQ-001](../specs/sales-returns.md#sal-req-001), [SAL-REQ-004](../specs/sales-returns.md#sal-req-004), [STK-REQ-002](../specs/stock-inventory.md#stk-req-002) | Sprzedaż, niedostępność i fizyczne zwroty nie określają pełnego popytu | start |
| implementation-prerequisite | [TASK-OPS-001](operational-balances.md#task-ops-001) | Rzeczywisty szereg do wydania na rzeczywistych danych albo zgodne, niezależne źródło rzeczywistych danych | release |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Minimalizacja danych, dostęp i kwalifikacja źródła | release |

**Stan:** not-started. **Gotowość:** kontrakt określony; mapowanie źródła i kwalifikacja okresów należą do planu, rzeczywiste dane są niezweryfikowane. **Warunki decyzyjne:** brak nowej DEC. **Dowody:** 20 sprzedanych sztuk i 120 min niedostępności nie oznaczają popytu 20 ani zerowej utraconej sprzedaży; brak pogody pozostaje brakiem. Sprawdzić niepoprawny okres, filtrowanie według uprawnień i błąd źródła. Dowody: brak.

### TASK-DEM-002

**Cel/przepływ:** planista wybiera historię, odczytuje dzienną rekomendację, niepewność, partie i godziny, zapisuje uzasadnioną korektę i porównuje oryginał oraz korektę z rzeczywistą sprzedażą, odpadami i niedostępnością. **Zakres wymagań:** DEM-REQ-002, DEM-REQ-006, DEM-REQ-008, DEM-REQ-010 / DEM-AC-002, DEM-AC-006 (propozycja), DEM-AC-007. Bez automatycznej zmiany planu lub grafiku i bez deklarowania skuteczności ML.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-DEM-001](#task-dem-001) | Szereg z określoną kwalifikacją danych | demonstration |
| contract-input | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006), [ECO-REQ-011](../specs/economics-investment.md#eco-req-011) | Oznaczenia kosztów i podstawa źródłowa; brak kosztu ogranicza tylko ocenę ekonomiczną | demonstration |
| release-gate | [DEM-REQ-005](../specs/demand.md#dem-req-005), [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Rzeczywiste dane przed twierdzeniami empirycznymi; dowody, prywatność i UI | release |

**Stan:** not-started. **Gotowość:** metoda średniej albo mediany, porównywalność dni, adekwatność danych i niepewność muszą być jawnie wybrane i odtwarzalne w ograniczonym planie zadania; źródło nie nakazuje jednego uniwersalnego progu. **Warunki decyzyjne:** brak nowej DEC. **Dowody:** mediana 10/14/18=14 z listą dni; brak porównywalnej historii daje brak podstaw, nie 0. Korekta 30→34 zachowuje powód, rzeczywisty wynik 31/3/0 i oryginał; sprawdzić odmowę nieuprawnionej korekty. Niepotwierdzone godziny są nazwane propozycją. Dowody: brak.

### TASK-DEM-003

**Cel/przepływ:** planista przekazuje datowaną propozycję dodatniej całkowitej liczby sztuk do skalowania i jawnie przyjmuje ilości oraz terminy do szkicu PLN. Ręczna datowana propozycja może być wejściem bez pełnego modelu prognostycznego. **Zakres wymagań:** DEM-REQ-007, DEM-REQ-009 / DEM-AC-006 (skalowanie), DEM-AC-008.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-REC-005](recipes.md#task-rec-005), [TASK-PLN-001](production-planning.md#task-pln-001) | Działające przekazanie do skalowania i szkicu, nie samo liczenie wyniku metody bazowej | demonstration |
| optional-adapter | [WRK-REQ-017](../specs/workforce.md#wrk-req-017) | Informacja zwrotna o obsadzie, nie warunek blokujący | demonstration |
| release-gate | [DEM-REQ-009](../specs/demand.md#dem-req-009) | Wybór człowieka, uprawnienia i brak automatycznej publikacji | release |

**Stan:** not-started. **Warunek decyzyjny:** DEC-001 tylko na granicy utrwalanego skalowania. **Gotowość:** kontrakt znany, dostawcy danych niezweryfikowani. **Dowody:** 30 korzysta ze skalowania REC raz; 0 nie tworzy partii; 2,5 lub brak mapowania daje błąd. Przyjęcie dotyczy tylko szkicu; odmowa użytkownikowi nie zmienia danych, grafiki i potwierdzone B2B pozostają bez zmian. Dowody: brak.

### TASK-DEM-004

**Cel/przepływ:** analityk porównuje metodę bazową i kandydata w ocenie kroczącej oraz osobnym teście. Uwzględnia koszt odpadów i niedostępności oraz błąd dla okresów nieocenzurowanych. Zachowuje metodę bazową, jeśli dane produkcyjne nie wykazują przewagi kandydata. **Zakres wymagań:** DEM-REQ-003–005 / DEM-AC-003–005. Przed oceną ustal granice zbiorów uczącego i testowego, dostępność cech, cel, podstawę kosztów i zasady kwalifikacji. Długość historii, miarę błędu i wagi dobierz do tych danych i celu oceny. Dodatkowe modele statystyczne lub ML są dopuszczalne tylko warunkowo.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-DEM-001](#task-dem-001) | Wiarygodna seria i dostępność cech | demonstration |
| contract-input | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006), [ECO-REQ-011](../specs/economics-investment.md#eco-req-011) | Jawne koszty strat/niedostępności | start |
| release-gate | [DEM-REQ-005](../specs/demand.md#dem-req-005) | Ocena na danych produkcyjnych i zadeklarowane kryterium przed zastosowaniem modelu lub deklaracją trafności | release |

**Stan:** not-started. **Gotowość:** rezultat określony; reguła, metoda i podstawa oceny muszą być zapisane przed pomiarem i zweryfikowane przez odbiorcę, nie stanowią uniwersalnej globalnej DEC. **Warunki decyzyjne:** brak nowej. **Dowody:** brak przecieku przyszłej pogody lub sprzedaży do uczenia i doboru parametrów; odłożony test pozostaje oddzielony. Porównanie 16 wobec 10 PLN zachowuje kwalifikację utraconej sprzedaży; niższy MAE bez przewagi kosztowej nie wybiera ML, brak źródła lub kosztu nie oznacza 0. Dowody: brak.
