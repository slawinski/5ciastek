# B2B — Zamówienie do wydania

[Specyfikacja B2B](../specs/b2b-orders.md) opisuje obsługę zamówień. Zespół może weryfikować zamówienia ręcznie przed wdrożeniem automatycznej oceny zdolności produkcyjnej. Obowiązują [wspólne zasady opisu zadań i dowodów](README.md#task-contract).

### TASK-B2B-001

**Cel/przepływ:** operator przyjmuje formularz lub e-mail do szkicu, weryfikuje warunki, a uprawniona osoba potwierdza zamówienie; brak danych o zdolności oznacza wykonalność niezweryfikowaną, z udokumentowaną decyzją człowieka. **Zakres wymagań:** B2B-REQ-001–005, B2B-REQ-010 / B2B-AC-001–004 (obsługa ręczna), B2B-AC-008. Wejścia: źródło, zamówienie, kontrahent i kontakt, SKU, jednostka, ilość, data i strefa czasu, kontraktowa podstawa ceny, MOQ i okres obowiązywania; wartości pochodzą z umowy, nie z ustawień domyślnych. Opcjonalne AI tylko proponuje pola. Bez solvera lub automatycznej redukcji potwierdzonych zamówień.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [REC-REQ-001](../specs/recipes.md#rec-req-001), [STK-REQ-001](../specs/stock-inventory.md#stk-req-001) | SKU i jawne jednostki | start |
| optional-adapter | [OPT-REQ-001](../specs/optimization.md#opt-req-001), [WRK-REQ-003](../specs/workforce.md#wrk-req-003), [STK-REQ-006](../specs/stock-inventory.md#stk-req-006), [AST-REQ-006](../specs/owner-assistant.md#ast-req-006) | Wybrane dane o zdolności lub dane wejściowe AI, nie warunki blokujące obsługę ręczną | demonstration |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [B2B-REQ-010](../specs/b2b-orders.md#b2b-req-010) | Uprawnienia do danych kontrahenta i umowy, retencja i minimalizacja danych źródłowych | release |

**Stan:** in-progress. **Warunki decyzyjne:** [DEC-004](../decisions.md#dec-004) dotyczy automatycznego rozpoznawania duplikatu między kanałami; jawna tożsamość przyjęcia i ponowienie znanego żądania nie rozstrzygają tej decyzji. Cykl częściowego wydania nie jest bramką ręcznego przyjęcia. **Gotowość:** wdrożono syntetyczny przepływ szkic → weryfikacja → jawne potwierdzenie → niezmienna historia; bez AI, przekazania do PLN, wydania/eksportu i zmian po potwierdzeniu. Obsługiwane interpretacje umowy wymagają jawnego wyboru; brak ceny/MOQ nie daje wartości domyślnej.

**Dowody (zapis 2026-12-04):** [Dowody z kwalifikacją źródła](../verification/b2b-orders.md) i [architektura/obsługa awarii](../architecture/b2b-orders.md); [plan U1–U6](../plans/2026-12-03-2033-feat-manual-b2b-orders-plan.md). U1 `ce36abb`, U2 `35138ef`, U3 `e7d0b33`, U4 `4bcc53c`, U5 `33ac931`; aktualne źródło `33ac931dd98317794029dadb2d1272cdd0f8e76b`. Host potwierdził 323 testy w 56 plikach, 23 testy integracyjne bez pominięć, analizę statyczną, kontrolę typów, zbudowanie aplikacji ze źródła U4 oraz test zbudowanego serwera B2B z odmowami, współbieżnością, ponowieniami i niezależnym odtworzeniem. U5 sprawdził dokładne zachowanie wcześniejszych danych REC/PLN/INV/OPS/WRK po migracji i odtworzeniu; awarię migracji i cofnięcie badano tylko na kopii. W przeglądarce rzeczywiście wpisano e-mail B/10/7 (niezależne błędy SKU/MOQ/ceny), poprawiono na A/30/8 i osobno potwierdzono z uzasadnieniem oraz trzema akceptacjami braków; wynik zachował „Wykonalność niezweryfikowana”. Osobny formularz zapisano jako niekompletny szkic z pustą ceną/MOQ. Rzeczywiście wpisane ograniczenie OPT 20 dla nowych 30 pokazało ostrzeżenie; nie twierdzimy, że to ograniczone zamówienie potwierdzono w przeglądarce. HTTP wykazał niezmienione wcześniejsze 50. Końcowy log potwierdza odtworzenie po zatrzymaniu serwera, także ze zmianami przeglądarkowymi. Dowód obejmuje ręczne części B2B-AC-001–004 i dostęp/ponowienia B2B-AC-008, nie klauzule PLN ani wydania/eksportu.

**Pozostałe bramki:** niezależny przegląd, końcowe uproszczenie, regresja HTTP innych modułów, kontrole bezpieczeństwa i CI tej zmiany nadal oczekują. Czyste CI PR #60 przed scaleniem `2026-12-03T19:28:51Z` jako `58c07df79744d9fb0c172f4eba1e24fc3e9af44d` dotyczy podstawy, nie zatwierdzenia B2B. R9 / TASK-ASS-005 pozostaje niezatwierdzone: nie wskazano jeszcze odpowiedzialnych za rzeczywiste dane, umowy, prywatność i przekazanie operacyjne. Cel i minimum pól, podstawa prawna, odbiorcy, uprawnienia, retencja/usuwanie wraz z historią i kopiami, obsługa praw osób oraz pochodzenie danych o zdolności wymagają udokumentowanej decyzji przed rzeczywistym użyciem. Dowód syntetyczny nie daje takiej zgody.

### TASK-B2B-002

**Cel/przepływ:** operator przegląda historię duplikatów, zmian i anulacji, ponownie weryfikuje zmienione zlecenie, przekazuje wersję do PLN, rejestruje produkcję, kompletację i wydanie oraz odczytuje dokument lub eksport z rzeczywistymi ilościami. **Zakres wymagań:** B2B-REQ-003, B2B-REQ-006–008 / B2B-AC-003 (PLN), B2B-AC-005–006. Wejścia: uzgodniona tożsamość duplikatu, wybory dotyczące zmian po potwierdzeniu i wydaniu oraz częściowego zamknięcia; formaty dokumentów zatwierdzone dla konkretnego odbiorcy. Bez własnej księgowości, kasowania zobowiązań lub fikcyjnego ruchu magazynowego.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-B2B-001](#task-b2b-001), [TASK-PLN-001](production-planning.md#task-pln-001) | Działające potwierdzenie i rzeczywiste przekazanie do szkicu | demonstration |
| contract-input | [STK-REQ-001](../specs/stock-inventory.md#stk-req-001), [STK-REQ-002](../specs/stock-inventory.md#stk-req-002) | Wydanie i źródło z rozróżnieniem znaczenia fizycznego i handlowego | start |
| release-gate | [B2B-REQ-010](../specs/b2b-orders.md#b2b-req-010), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Uprawnienia, historia, eksport i ograniczenie zakresu danych | release |

**Stan:** blocked. **Warunki decyzyjne:** DEC-004 przy trwałej tożsamości duplikatu między kanałami, [DEC-005](../decisions.md#dec-005) przy zmianach po produkcji lub wydaniu i częściowym zamknięciu. **Gotowość:** wyniki zwykłej historii, ponownej weryfikacji i różnic są znane; nieznanych przejść nie implementować arbitralnie. **Dowody:** to samo K/123 wskazuje istniejący zapis, niezależne zamówienie 30 szt. pozostaje zachowane; 30→35 wymaga nowej weryfikacji z zachowaniem starej akceptacji. Anulacja nie usuwa zamówienia; 30 zamówionych, 28 wydanych i 2 różnicy pozostają widoczne. Kompletacja, wydanie i eksport do fakturowania uwzględniają rzeczywiste 28 oraz wersję, bez automatycznego zamknięcia. Dowody: brak.

### TASK-B2B-003

**Cel/przepływ:** osoba weryfikująca uruchamia oddzielne sprawdzenia ludzi, produkcji i materiałów; właściciel odczytuje raport marży i terminowości per klient oraz czasu obsługi, pomyłek i wyników kanału. **Zakres wymagań:** B2B-REQ-004–005, B2B-REQ-009 / B2B-AC-003–004, B2B-AC-007. Wejścia: zakres, data i wersja każdego źródła, marża z ECO oraz rzeczywiste czasy transakcji i wydania; początek i koniec obsługi oraz rejestr pomyłek pochodzą z ograniczonego planu zadania, nie z nowej globalnej DEC.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-B2B-001](#task-b2b-001) | Istniejące zamówienie i weryfikacja przed połączoną demonstracją | demonstration |
| implementation-prerequisite | [TASK-OPT-001](optimization.md#task-opt-001), [TASK-WRK-001](workforce.md#task-wrk-001), [TASK-OPS-003](operational-balances.md#task-ops-003) | Tylko pełne automatyczne sprawdzenia odpowiednich zakresów przy wydaniu | release |
| contract-input | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006), [SAL-REQ-001](../specs/sales-returns.md#sal-req-001) | Historyczne źródła kosztów i handlu z określoną kwalifikacją mogą być dostarczone ręcznie | start |
| optional-adapter | [WRK-REQ-017](../specs/workforce.md#wrk-req-017) | Rekomendacje nie są bramką | demonstration |

**Stan:** not-started. **Warunki decyzyjne:** DEC-002 tylko dla trwałego adaptera rzeczywistych danych; brak nowej DEC dotyczącej metryk. **Gotowość:** rzeczywiste źródła są potrzebne do potwierdzenia wyników, wcześniej możliwe dane testowe. **Dowody:** każde źródło ma datę i stan; zmiana terminu unieważnia sprawdzenie. 240−150=90 PLN według podstawy ECO, 06:00→06:15 daje spóźnienie 15; brak kosztów lub czasu nie oznacza 0 ani wykonania na czas. Czas obsługi, pomyłki i marża kanału zachowują kwalifikację. Dowody: brak.
