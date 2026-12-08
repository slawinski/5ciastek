# AST — Asystent właściciela

[Specyfikacja AST](../specs/owner-assistant.md) opisuje asystenta. Asystent przedstawia liczby wyliczone przez moduły, które odpowiadają za poszczególne miary. Te same uprawnienia obowiązują dla danych, cytatów, agregatów i eksportu. Obowiązują [wspólne wymagania dotyczące dowodów](README.md#common-evidence).

### TASK-AST-001

**Cel/przepływ:** właściciel otwiera dzienny panel tylko do odczytu i sprawdza źródło, datę i założenia każdej dostępnej miary sprzedaży, odpadów, niedostępności, marży, pracy, nadgodzin i wykorzystania sprzętu. **Zakres wymagań:** AST-REQ-001, AST-REQ-004–005 / AST-AC-001, AST-AC-004–005 (filtrowanie odczytu). Bez wymagania wszystkich DEM/OPT/B2B/AI jako warunków blokujących; brak nie oznacza 0.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [SAL-REQ-006](../specs/sales-returns.md#sal-req-006), [ECO-REQ-006](../specs/economics-investment.md#eco-req-006), [EVT-REQ-006](../specs/production-records.md#evt-req-006), [WRK-REQ-022](../specs/workforce.md#wrk-req-022), [OPT-REQ-007](../specs/optimization.md#opt-req-007) | Tylko prezentowane miary; zgodne wejścia ze źródłem do zestawu testowego, rzeczywisty producent konieczny do każdego twierdzenia o wykonaniu | demonstration |
| release-gate | [TASK-ASS-002](engineering-assurance.md#task-ass-002), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Macierz dostępu, agregaty, retencja i minimalizacja | release |

**Stan:** not-started. **Warunki decyzyjne:** konfiguracja dostawcy i dostępu podlega istniejącej polityce, nie nowej globalnej DEC. **Gotowość:** określić wybrane miary i źródła przed implementacją; brak dowodu rzeczywistego źródła. **Dowody:** 100 sprzedanych sztuk, 10 odpadów, 60 min niedostępności i 12 h pracy mają źródło i datę; brak marży lub wykorzystania nie oznacza 0. Planowane 75% nie oznacza wykonania; przy awarii AI panel działa, a odmowa dostępu do cytatów nie ujawnia danych. Dowody: [lokalna weryfikacja syntetyczna](../verification/owner-dashboard.md); przegląd w przeglądarce i wydanie pozostają otwarte.

### TASK-AST-002

**Cel/przepływ:** właściciel zadaje trzy wybrane pytania o sprzedaż, odpady i rentowność; otrzymuje liczby ze sprawdzalnych funkcji, cytaty, daty i założenia po filtrowaniu uprawnień i redakcji przed AI albo jawny brak danych lub prośbę o doprecyzowanie. **Zakres wymagań:** AST-REQ-002–006 / AST-AC-002–005. Wejścia: dokładne trzy przypadki, miara i okres wybrane z właścicielem, sprawdzalne funkcje źródłowe, wybrany dostawca AI, warunki przetwarzania, dostęp i klasy redakcji. Są to wybory planowania, konfiguracji działania i wydania, nie brakujące globalne zasady biznesowe. Bez modyfikacji danych, autonomicznych narzędzi lub ujawnienia surowych danych na prośbę modelu.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006), [SAL-REQ-006](../specs/sales-returns.md#sal-req-006) | Implementować sprawdzalne źródła wybranych pytań, nie wszystkie operacyjne epiki | demonstration |
| optional-adapter | [DEM-REQ-006](../specs/demand.md#dem-req-006), [OPT-REQ-007](../specs/optimization.md#opt-req-007), [B2B-REQ-009](../specs/b2b-orders.md#b2b-req-009) | Rozszerzone pytania tylko wtedy, gdy zostały wybrane | demonstration |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [TASK-ASS-008](engineering-assurance.md#task-ass-008), [AST-REQ-005](../specs/owner-assistant.md#ast-req-005), [AST-REQ-006](../specs/owner-assistant.md#ast-req-006) | Ocena ujawnienia, przetwarzania i retencji oraz zaobserwowana redakcja wysyłanej treści przed rzeczywistym przekazaniem do AI | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej DEC, właściciel wybiera brzmienie pytań, którego AC nie narzucają. **Gotowość:** dowody danych, przypadków i zatwierdzeń dostawcy wymagane we właściwej fazie. **Dowody:** 3 przypadki źródłowe: 1000 PLN przychodu, 10 odpadów o wartości 20 PLN i 400 wkładu, bez wymyślonych wyników finansowych; nieznany koszt lub okres ogranicza odpowiedź. Przechwycona treść wychodząca nie ujawnia płac ani kontaktów, nieudana redakcja blokuje wysyłkę; awaria źródła lub dostawcy jest widoczna, lokalny wynik z kwalifikacją pozostaje dostępny. Dowody: brak.

### TASK-AST-003

**Cel/przepływ:** właściciel ogląda dokładną różnicę ceny, zamówienia lub harmonogramu i jawnie przekazuje propozycję do autoryzowanej akceptacji właściciela domeny; sama odpowiedź nic nie zmienia. **Zakres wymagań:** AST-REQ-007 / AST-AC-006. To późniejsze przekazanie, nie rozszerzenie pierwszego wydania tylko do odczytu.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [PLN-REQ-001](../specs/production-plans.md#pln-req-001), [B2B-REQ-003](../specs/b2b-orders.md#b2b-req-003), [ECO-REQ-017](../specs/economics-investment.md#eco-req-017) | Walidacja, uprawnienia i zatwierdzenie odpowiedniego właściciela, nie nowy silnik polityki cenowej | start |
| implementation-prerequisite | [TASK-PLN-001](production-planning.md#task-pln-001) | Tylko rzeczywiste przekazanie działania dotyczącego planu; przekazanie zamówienia lub ceny wymaga wybranego przepływu odpowiedniego właściciela, nie wszystkich naraz | demonstration |
| release-gate | [AST-REQ-007](../specs/owner-assistant.md#ast-req-007), [TASK-ASS-002](engineering-assurance.md#task-ass-002) | Dokładne upoważnienie człowieka bez obchodzenia kontroli | release |

**Stan:** not-started. **Warunki decyzyjne:** przepływ jest wybierany w planie dla każdego działania, nie przez globalną DEC. **Gotowość:** dowody przepływu właściciela i walidacji potrzebne przed włączeniem wybranego działania. **Dowody:** propozycja 8→9 pozostawia ceny, zamówienia i harmonogram bez zmian; osoba bez prawa zatwierdzania nie obchodzi kontroli, rzeczywista akceptacja obejmuje dokładnie wskazaną różnicę. Dowody: brak.

### TASK-AST-004

**Cel/przepływ:** właściciel lub analityk porównuje rzeczywistą pracę administracyjną z asystentem i bez niego, koszt zapytania i koszt miesięczny oraz poprawność odpowiedzi w zadeklarowanym okresie. **Zakres wymagań:** AST-REQ-009 / AST-AC-008. Wejścia: porównywalny punkt odniesienia, obserwacje i zweryfikowane oczekiwane odpowiedzi; bez wygenerowanych oszczędności godzin lub arbitralnego progu ROI.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [AST-REQ-009](../specs/owner-assistant.md#ast-req-009) | Zapisane przed pomiarem porównywalne czynności, okres i podstawa kosztów w planie pomiaru | start |
| release-gate | [AST-REQ-009](../specs/owner-assistant.md#ast-req-009) | Twierdzenia empiryczne dopiero po rzeczywistych pomiarach | release |

**Stan:** not-started. **Warunki decyzyjne:** metoda porównania należy do planu, nie globalnej DEC. **Gotowość:** brak dowodów planu i danych pomiaru. **Dowody:** 12−8=4 h/miesiąc; 120 PLN/miesiąc oraz osobno koszt zapytania. Brak porównywalnego punktu odniesienia nie pozwala deklarować oszczędności; trafność scenariuszy można ocenić tylko po uzyskaniu późniejszych wyników rzeczywistych. Dowody: brak.

### TASK-AST-005

**Cel/przepływ:** właściciel pyta o zapisane warianty rozwoju z określoną kwalifikacją i śledzi cytowane liczby do SCN/ECO, porównując co najmniej dwa wykonalne warianty oraz trzy przypadki ekonomiczne i niepewność. **Zakres wymagań:** AST-REQ-008 / AST-AC-007. Bez nowego modelu finansowego AST i bez wymagania pełnego asystenta dla wczesnego INV.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-INV-006](investment-scenarios.md#task-inv-006), [TASK-AST-002](#task-ast-002) | Pełna odpowiedź o rozwoju oparta na źródłach oraz istniejąca obsługa uprawnień i redakcji | demonstration |
| contract-input | [SCN-REQ-022](../specs/scenarios-comparison.md#scn-req-022), [ECO-REQ-016](../specs/economics-investment.md#eco-req-016) | Horyzont, gotówka, niepewność i siedem rodzin, nie sama izolacja | start |
| release-gate | [AST-REQ-005](../specs/owner-assistant.md#ast-req-005), [AST-REQ-006](../specs/owner-assistant.md#ast-req-006) | Te same bramki dostępu i przekazania danych do AI co przy pytaniach | release |

**Stan:** not-started. **Warunki decyzyjne:** brak nowej; brzmienie rozszerzonych pytań wybierane w planie. **Gotowość:** potrzebne wspólne wyniki i zatwierdzenia, kontrakt znany. **Dowody:** wariant osoby i miesiarki jest wykonalny, niezweryfikowany drugi sklep nie liczy się do 2; CAPEX/OPEX, przepływy pieniężne, próg rentowności, niepewność i 3 przypadki pozostają zachowane. Cytaty prowadzą do sprawdzalnych funkcji, bez modyfikacji danych. Dowody: brak.

### TASK-AST-006

**Cel/przepływ:** Kopczyk — właściciel ręcznie dodaje uprawnione źródło, ocenia twierdzenie, wyszukuje zatwierdzone źródła i zapisuje szkic z hipotezą i planem pomiaru. Opcjonalnie otwiera przegląd z dokładnego zapisanego przebiegu. **Zakres wymagań:** [AST-REQ-010–014](../specs/owner-assistant.md#ast-req-010) / [AST-AC-009](../specs/owner-assistant.md#ast-ac-009), [AST-AC-010](../specs/owner-assistant.md#ast-ac-010). Bez pozyskiwania dokumentów, dostawcy AI, rejestracji wykonania lub automatycznego działania.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [SCN-REQ-001](../specs/scenarios-comparison.md#scn-req-001), [ECO-REQ-002](../specs/economics-investment.md#eco-req-002) | Tożsamość wersji i przebiegu oraz kwalifikacje zwrotu; bez tych wejść działa przegląd samych źródeł | demonstration |
| release-gate | [TASK-ASS-002](engineering-assurance.md#task-ass-002), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Dostęp właściciela, prawa do treści, retencja/usuwanie i obsługa kopii przed rzeczywistym użyciem | release |

**Stan:** in-progress. **Warunki decyzyjne:** istniejąca polityka dostępu i ochrony danych; brak decyzji o dostawcy w tym zakresie. **Gotowość:** lokalna weryfikacja na danych syntetycznych. **Dowody:** przetestować cykl źródła, nowszy przebieg bez podmiany, 60 miesięcy i brak czynszu, ponowne otwarcie po wycofaniu i izolację kont. [Polecenia i dowody](../architecture/kopiec-intelligence.md); przegląd przeglądarkowy i wydanie pozostają otwarte.

### TASK-AST-007

**Cel/przepływ:** dokończyć fazę 1: uprawniony właściciel pozyskuje tekst, PDF lub dozwolony publiczny artykuł i otrzymuje propozycję ekstrakcji do ręcznej oceny. **Zakres wymagań:** [AST-REQ-005–006](../specs/owner-assistant.md#ast-req-005), [AST-REQ-010–012](../specs/owner-assistant.md#ast-req-010). Wejścia: zgoda na pozyskanie i ujawnienie, wybrany rzeczywisty dostawca, limit kosztu oraz przykłady z weryfikowalnymi lokalizatorami.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-AST-006](#task-ast-006) | Przyjęcie propozycji do prywatnej oceny, bez automatycznego zatwierdzenia | demonstration |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [TASK-ASS-008](engineering-assurance.md#task-ass-008) | Prawa do treści i zgoda na ujawnienie, redakcja, warunki dostawcy i retencja przed połączeniem | release |

**Stan:** not-started. **Warunki decyzyjne i gotowość:** nie wybrano ani nie zatwierdzono dostawcy i zakresu ujawnienia. **Dowody:** każde wejście ma sprawdzalny ślad praw i pochodzenia; niedozwolone wejście nie jest pobierane ani wysyłane. Zaobserwowane dozwolone wywołanie rzeczywistego dostawcy mieści się w limicie kosztu; błędny format lub nieistniejąca strona/sekcja nie trafia do oceny jako poprawna ekstrakcja. Dowody: brak.

### TASK-AST-008

**Cel/przepływ:** fazy 2–3: rozszerzyć przegląd o uprawnione kanały aktualizacji, nagrania/transkrypcje, materiały multimodalne i kontekst naukowy. Zachować śledzalność i ujawniać sprzeczne oraz nieaktualne źródła. **Zakres wymagań:** [AST-REQ-004–006](../specs/owner-assistant.md#ast-req-004), [AST-REQ-011–012](../specs/owner-assistant.md#ast-req-011).

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-AST-007](#task-ast-007) | Weryfikowalne pozyskiwanie i ekstrakcja przed rozszerzeniem zakresu | demonstration |

**Stan:** not-started. **Warunki decyzyjne i gotowość:** dobór źródeł i zestawu oceny wymaga potwierdzenia tożsamości, praw i zakresu. **Dowody:** ocena wyszukiwania na zestawie z oczekiwanymi trafieniami i brakiem odpowiedzi; wskazanie strony lub czasu nagrania; sprzeczność i zastąpienie lub wycofanie źródła nie powodują cichej podmiany historycznej podstawy. Dowody: brak.

### TASK-AST-009

**Cel/przepływ:** fazy 4–6: odczytać niezależnie zweryfikowane reguły i symulacje, zaproponować scenariusz do decyzji człowieka, porównać hipotezę z lokalnym pomiarem, skalibrować założenia, a następnie ograniczyć aktywne wyszukiwanie do zatwierdzonych tematów i źródeł. **Zakres wymagań:** [AST-REQ-003–009](../specs/owner-assistant.md#ast-req-003), [AST-REQ-013–014](../specs/owner-assistant.md#ast-req-013).

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-AST-006](#task-ast-006) | Punktem odniesienia jest zapisany szkic z planem pomiaru, nie domysł modelu | demonstration |
| contract-input | [SCN-REQ-001](../specs/scenarios-comparison.md#scn-req-001), [ECO-REQ-002](../specs/economics-investment.md#eco-req-002) | Sprawdzalne wyniki z wersją, podstawą i ograniczeniami | start |

**Stan:** not-started. **Warunki decyzyjne i gotowość:** potrzebne zaakceptowane adaptery, porównywalne wyniki rzeczywiste i jawny zakres aktywnego wyszukiwania. **Dowody:** zapisany plan wskazuje porównywalny okres i miarę; obserwacja ma własne źródło i jest odróżniona od symulacji. Brak obserwacji nie daje oceny trafności, a dane syntetyczne nie zasilają oceny firmy. Kalibracja śledzi zmiany założeń; sugestie i odkrycia nie wykonują operacji. Dowody: brak.
