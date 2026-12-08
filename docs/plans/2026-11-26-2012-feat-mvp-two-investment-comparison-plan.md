---
title: "MVP-2: porównanie wariantów inwestycji — plan"
type: feat
date: 2026-11-26
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-capability-specifications
execution: code
---
<a id="mvp-2-investment-comparison---plan"></a>

# MVP-2: porównanie wariantów inwestycji — plan

<a id="goal-capsule"></a>

## Cel i warunki realizacji

- **Cel:** Właściciel może ocenić i porównać co najmniej dwa zapisane warianty otwarcia piekarni na podstawie reprezentatywnego tygodnia, kwalifikowanego miesiąca i jawnego nakładu.
- **Sposób realizacji:** Rozszerzyć istniejący obszar roboczy inwestycji i czyste funkcje obliczeniowe PRC/STK/ECO. Wersjonować zapisywane dane wejściowe i wiązać porównania z konkretnymi przebiegami obliczeń (KTD1–KTD9).
- **Dokumenty wiążące:** `docs/product-plan.md#MVP-2` → zadania od `docs/projects/investment-scenarios.md#task-inv-002` do `#task-inv-005` → kanoniczne wymagania i kryteria akceptacji SCN/PRC/STK/ECO → `docs/decisions.md`, `docs/design-system.md`, `docs/engineering-assurance.md`. W razie rozbieżności z planem o zachowaniu systemu rozstrzygają specyfikacje kanoniczne.
- **Charakter prac:** Implementacja w obecnej aplikacji Next.js App Router/Payload obejmuje kilka dziedzin i osiem etapów uporządkowanych według zależności. Za realizację, przegląd i publikację odpowiada zlecający. Plan zapisuje decyzje implementacyjne.
- **Warunki wstrzymania prac:** Wstrzymać prace w danym zakresie, jeśli nie można zachować protokołu utrwalania danych MVP-1, wystąpi sprzeczność z kanonicznym kontraktem lub konieczna okaże się destrukcyjna konwersja danych bez zatwierdzonej procedury odzyskania. Brak cen, okien czasowych lub założeń podatkowych w wariancie skutkuje częściowymi wynikami z zastrzeżeniami zgodnie z R7; nie wstrzymuje implementacji.
- **Odpowiedzialność za dostarczenie:** Agent realizujący prace dokumentuje wyniki weryfikacji; właściciel repozytorium lub usługi decyduje o wdrożeniu i dopuszczeniu do pracy z rzeczywistymi danymi zgodnie z zasadami zapewnienia jakości i bezpieczeństwa. Stan realizacji odnotowuje się wyłącznie w sekcjach zadań INV.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Rozszerzenie obejmuje cały MVP-2: miks produktów i tydzień uwzględniający pracę przez noc, produkcję w toku (WIP), zapasy i okna czasowe; kwalifikację miesiąca; nakład i prosty okres zwrotu; porównanie zapisanych wariantów. Użytkownik nadal ręcznie wprowadza dane ze wskazaniem źródeł, zapisuje wariant, ponownie go otwiera i uruchamia obliczenia. Raport pokazuje wyniki częściowe oraz przyczyny ograniczenia każdego zależnego od nich wniosku.

<a id="problem-frame"></a>

### Opis problemu

Ocena jednego dnia nie wystarcza do decyzji przed najmem i zakupem wyposażenia. Dodatni tydzień może zużywać wcześniej przygotowany zapas, pomijać pracę poza badanym okresem albo nie odpowiadać kalendarzowi miesiąca. Sama marża nie dowodzi dochodu właściciela, powtarzalnej nadwyżki ani zwrotu.

<a id="requirements"></a>

### Wymagania

**Tydzień, proces i zapas — TASK-INV-002**

- R1. Wariant musi zachować realistyczny miks produktów, wiele partii tego samego produktu, datowany tydzień i źródła wejść. Obowiązują SCN-REQ-002–003, SCN-REQ-006–009 i SCN-REQ-013.
- R2. Przebieg musi kontynuować wejściowy WIP przez noc i granice okresu, zachowując zadaną kolejność oraz odrębne oceny ludzi, maszyn i technologii. Obowiązują PRC-REQ-001–008 oraz SCN-REQ-010–011; obsługa rzeczywistych poleceń EVT nie wchodzi do tego przyrostu.
- R3. Przejście po kolejce musi sprawdzić właściwe źródłowe okno użycia lub maksymalnego oczekiwania półproduktu. Brak okna pozostawia technologię niezweryfikowaną zgodnie z PRC-REQ-003 i SCN-REQ-019.
- R4. Bilans musi zachować surowce, dostawy, WIP, gotowe wyroby, przydatność, dopuszczenie, sprzedaż, przeniesienia i odpady w czasie. Obowiązują STK-REQ-001–004, STK-REQ-006–008 oraz SCN-REQ-012; do ECO trafia wyłącznie sprzedaż pokryta gotowym dopuszczonym wyrobem.

**Miesiąc i inwestycja — TASK-INV-003–004**

- R5. Miesiąc musi wynikać z jawnego kalendarza produkcji i sprzedaży oraz rozliczenia zapasu otwarcia, odtworzenia i przypisanej pracy/kosztów poza tygodniem. Kwalifikację określają ECO-REQ-002, ECO-REQ-010 i SCN-REQ-016, bez wymogu identycznych stanów granicznych ani pełnej symulacji miesiąca.
- R6. Ekonomia musi rozdzielić marżę, wynik operacyjny, cel netto właściciela i nadwyżkę gotówkową, stosując jedną podstawę alokacji pracy i ujawnione obciążenia. Obowiązują ECO-REQ-001, ECO-REQ-003–011 i SCN-REQ-013–015.
- R7. Nakład i prosty zwrot muszą zachować źródła oraz kwalifikacje ECO-REQ-012–014 i SCN-REQ-017. Brak danych, znana niedodatnia nadwyżka i dodatnia zakwalifikowana nadwyżka muszą dawać rozróżnialne wyniki.

**Porównanie i wspólny przebieg pracy — TASK-INV-005**

- R8. Właściciel musi móc zapisać, ponownie obliczyć i porównać co najmniej dwa ręcznie zdefiniowane warianty, także wariant z brakami. Różnice wejść, źródeł, dostępności, wymaganych godzin i wyników podlegają SCN-REQ-018–019.
- R9. Zapis, odczyt, uruchomienie i porównanie muszą zachować izolację, dokładną tożsamość wejść i uprawnienia właściciela. Obowiązują SCN-REQ-001, SCN-REQ-007–008, SCN-REQ-020, STK-REQ-014 i ECO-REQ-017.
- R10. Cały zmieniony przepływ musi być czytelny po polsku na telefonie, tablecie i komputerze oraz dostępny klawiaturą. Obowiązują SCN-REQ-021, STK-REQ-016, ECO-REQ-017 i `docs/design-system.md#ui-accessibility`.

<a id="key-flows"></a>

### Główne ścieżki użytkownika

- F1. **Tydzień:** właściciel otwiera wariant → dodaje partie, WIP i źródłowe ograniczenia → zapisuje → ponownie otwiera → uruchamia → odczytuje chronologię, bilanse i ekonomię (R1–R4, R6, R9–R10).
- F2. **Miesiąc:** właściciel przypisuje dni produkcji/sprzedaży → uzgadnia ubytek i odtworzenie zapasu oraz pracę poza tygodniem → zapisuje i uruchamia → odczytuje odrębne kwalifikacje miesiąca, netto i gotówki (R5–R6, R9–R10).
- F3. **Inwestycja i porównanie:** właściciel dodaje nakład → zapisuje i uruchamia A oraz B → wybiera konkretne wyniki → zapisuje porównanie → ponownie otwiera różnice i braki bez zmiany historycznych wejść (R7–R10).

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

Poniższe przykłady wskazują, co trzeba zademonstrować w działającym systemie, i wiążą demonstracje z wymaganiami. Wiążące pozostają kanoniczne kryteria akceptacji (AC).

| Przykład | Zakres | Obserwowalny wynik |
|---|---|---|
| AE1 | R1–R3; PRC-AC-003–004, PRC-AC-009, SCN-AC-007–009 | 12+12 przekracza pojemność pieca równą 20. Oczekiwanie 45 minut przy limicie 30 oznacza przekroczenie o 15 minut; dokładnie 30 mieści się w limicie. Brak okna ogranicza wyłącznie ocenę technologii. Od niedzieli 22:00 do poniedziałku 06:00 upływa łącznie 8 h: 2 h przed tygodniem i 6 h w jego obrębie. |
| AE2 | R4; STK-AC-003–004, STK-AC-006, STK-AC-009–010, SCN-AC-010 | 20−19.5−0.5 kg=0. Ze 100 gotowych sztuk 80 sprzedano, 10 przeniesiono i 10 spisano na straty; przychód pochodzi tylko z 80 sztuk. Sprzedaż zaplanowana przed uzyskaniem gotowości pozostaje niezrealizowana. |
| AE3 | R5–R6; ECO-AC-005, ECO-AC-007–008 | Sprzedaż A/B w liczbie 80/80 przy produkcji 100 sztuk B daje marżę pokrycia 4000−1800=2200 PLN. Kalendarz 22×100 daje 2200 sztuk, a nie 2000. Przy zmianie WIP 10→6 można potwierdzić powtarzalność, jeśli pozostałe 4 kg, 20 min i 36 PLN rozliczono jednokrotnie, znany jest koszt pozostałych 6 kg i przygotowanie jest wykonalne. |
| AE4 | R6–R7; ECO-AC-009–010, SCN-AC-012–014 | Potwierdzona nadwyżka 40000−30000−2000−6000=2000 PLN miesięcznie i początkowy nakład 120000 PLN dają okres zwrotu 60 miesięcy. Przy wpływach 35000 nadwyżka wynosi −3000; przy nadwyżce równej zero nie ma skończonego okresu zwrotu. Brak danych o kaucji, obciążeniach lub odtworzeniu zapasu pozostawia zależny wynik niezweryfikowany. |
| AE5 | R8–R10; SCN-AC-001–006, SCN-AC-011, SCN-AC-015–019, SCN-AC-021 | Warianty A 40 h i B 84 h zachowują odrębne dane o dostępności i wymaganych godzinach. Brak czynszu w B pozostaje widoczny. Ponowne otwarcie zachowuje tożsamość danych wejściowych i przebiegu obu wariantów; MVP-1 A20/B12 nadal daje 15 min oczekiwania, zakończenie o 06:50, 30 osobominut pracy piekarza i 56 PLN przed uwzględnieniem dochodu i obciążeń właściciela. |

<a id="scope-boundaries"></a>

### Granice zakresu

Pełny MVP-2 wymaga realizacji wszystkich czterech zadań; sama obsługa tygodnia nie oznacza ukończenia planu. Wdrożone TASK-INV-001 stanowi punkt wyjścia, a za nierozstrzygnięte zgody na jego wydanie nadal odpowiada zlecający.

Zakres nie wymaga dodawania producenta danych OBS/EVT ani integracji z POS, MRP, pełnym CAPP, predykcją FER, MAP, DEM, solverem OPT, AI, systemem płacowym lub księgowym. Do spełnienia kontraktów wystarczą ręcznie wprowadzone dane ze wskazaniem źródeł. Plan nie przewiduje prognozowania popytu, wyznaczania globalnego optimum, modelowania rozmieszczenia i zatorów w lokalu, harmonogramu finansowania lub spłaty kredytu, sezonowości ani modelu rozruchu miesiąc po miesiącu.

**Rozważone rozwiązania poza zakresem:** System zadań w tle i ogólna platforma odtwarzania stanu ze zdarzeń wymagałyby dodatkowych mechanizmów zapisu i odzyskiwania. Żadne wymaganie tego ograniczonego, deterministycznego procesu ich nie uzasadnia. Wrócić do nich tylko wtedy, gdy pomiary wykażą, że obliczenia reprezentatywnego tygodnia nie mieszczą się w obecnym cyklu obsługi polecenia. R5 nie wymaga pełnej symulacji miesiąca; wystarczy jawne uzgodnienie opisane w KTD6. Żadna z tych decyzji nie ogranicza wymaganych wyników czterech zadań.

<a id="deferred-to-follow-up-work"></a>

### Prace odłożone na później

TASK-INV-006 obejmuje późniejsze możliwości rozwoju oraz pesymistyczne, bazowe i optymistyczne przepływy pieniężne w zadanym horyzoncie czasowym. Import danych operacyjnych i szersze porządki we wspólnym edytorze to odrębne prace. Podczas realizacji planu nie zmieniać należącego do użytkownika katalogu `docs/ideation/`.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="existing-behavior-and-evidence"></a>

### Obecne zachowanie i jego potwierdzenie

Obecna aplikacja korzysta z Next.js 16.4.6, Payload/SQLite 3.94.2, React 19.3.1, TanStack Query 5, XState 5 i Zod 4 (`package.json`). Vite służy do obsługi testów. `docs/index.md` i manifest zainstalowanych zależności opisują aplikację po migracji; starsze opisy technologii nie uzasadniają zmiany środowiska uruchomieniowego.

Analiza kodu źródłowego wskazuje następujące granice odpowiedzialności:

| Operacja / odpowiedzialny moduł | Obecne zachowanie | Konsekwencja dla planowanej zmiany |
|---|---|---|
| Edycja, zapis i obliczenia w obszarze roboczym | `ScenarioWorkspace.tsx` i `scenarioMachine.ts` odróżniają niezapisane zmiany, potwierdzone rewizje i raporty historyczne; numery generacji żądań pozwalają odrzucać nieaktualne odpowiedzi. | Rozszerzyć ten cykl zamiast tworzyć osobny kalkulator. |
| Zapis w `service.ts` | Uwierzytelnia właściciela, sprawdza ponowienie klucza żądania i oczekiwaną bieżącą rewizję, ustala zamrożone publikacje, dopisuje dane w dedykowanej transakcji SQLite i potwierdza zapis po COMMIT. | Wersjonowane dane i porównania podlegają tym samym zasadom zaufania i potwierdzania zapisu. |
| Uruchomienie w `service.ts` | Po sprawdzeniu uprawnień odczytuje zapisaną rewizję, wykonuje obliczenia i zapisuje dokładne dane wejściowe, wynik oraz tożsamość silnika; przy ponowieniu sprawdza niezmienną rewizję i odcisk danych. | Ponowienie dawnego żądania musi zwrócić pierwotne potwierdzenie, zanim nowy silnik mógłby inaczej zinterpretować dane. |
| `process-execution/evaluate.ts` | O wyborze spośród gotowych zależności decyduje priorytet, a następnie stabilny identyfikator; jawnie wskazane zasoby rezerwują dostępną w danej chwili moc. Operacje mogą zacząć się przed okresem, lecz muszą skończyć się najpóźniej na jego końcu. Suma pracy obejmuje obecnie pełny czas rezerwacji. | WIP na otwarciu i zamknięciu wymaga jawnej kontynuacji i rozliczenia pracy przypadającej na okres; samo rozszerzenie zakresu dat nie wystarczy. |
| `investment-scenarios/evaluate.ts` | Skaluje recepturę raz dla docelowej ilości produktu i przy pierwszej operacji pobiera każdy składnik z pierwszej pasującej partii surowca. | Partie tygodniowe, zastępowanie składników przez WIP i FEFO wymagają jasnej reguły określającej, jaka część receptury ma pokrycie. |
| `stock-inventory/evaluate.ts` | Śledzi porcje i sprzedaż w określonym czasie; FEFO działa w obrębie partii. `carry` obecnie odejmuje zapas, a widok końcowy wyrobów dostępnych do sprzedaży opiera się na czasie ostatniego ruchu. | Wyznaczać stany na granicach okresu i wskazywać miejsca docelowe przeniesień; obecne sumy końcowe nie służą do uzgodnienia miesiąca. |
| `economics-investment/evaluate.ts` | Stosuje dokładną arytmetykę i kwalifikuje podstawy kosztowe; dochód netto właściciela i okres zwrotu zawsze pozostają niezweryfikowane. Koszt produkcji wyznacza według docelowej ilości produktu. | Wykorzystać istniejącą arytmetykę i alokację, dodać rzeczywiste sumy z partii i odrębną kwalifikację miesiąca. |
| `report-schema.ts`, walidatory JSON kolekcji | Schemat danych wejściowych i silnik raportów mają na stałe przypisaną wersję 1. | Nowe pola wymagają obsługi wersji zarówno przy odczycie utrwalonych danych, jak i w edytorach i funkcjach obliczeniowych. |

Obecne testy jednostkowe obejmują limity kolejek, etapy pasywne przechodzące przez północ, dokładne obliczenia pieniężne, porcje zapasów, braki danych i nieaktualne odpowiedzi. `src/tests/investment-scenarios.integration.test.ts` obejmuje zamrożone publikacje, dopisywanie, ponawianie i konflikty, wymuszone błędy dopisywania i rzeczywiste niepowodzenia COMMIT, niezależne odczyty oraz odtworzenie w nowym procesie. Zakres ten ustalono z kodu; nie oznacza to, że testy MVP-2 zakończyły się powodzeniem.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Zachować dotychczasowy podział odpowiedzialności i sposób łączenia modułów.** SCN odpowiada za tożsamość danych wejściowych, zapis i koordynację; PRC za czas, zasoby i okna; STK za ilości i dopuszczenie; ECO za koszty, kwalifikację miesiąca i okresu zwrotu. Do R1–R9 wykorzystać obecny ciąg czystych funkcji obliczeniowych i akcje serwerowe. Osobny kalkulator tygodniowy powielałby te reguły.
- KTD2. **Dodać dane wejściowe i raport w wersji 2 bez przepisywania wersji 1.** Zachować odczyt schematu i wyników silnika wersji 1 oraz zapisane odciski danych. Nowe szkice korzystają z v2; konwersja v1 tworzy nową rewizję z jawnie oznaczonymi brakami w nowych polach, nigdy nie uzupełnia historycznego JSON. Zapisane raporty v1 nadal można wyświetlić; ponowne obliczenie v1 wykorzystuje zamrożony silnik v1, a rozszerzenie do MVP-2 wymaga rewizji v2. Nadać nowemu silnikowi wersję `investment-scenario/2`, dobierać obsługę według wersji danych i silnika oraz sprawdzać zgodność wersji wejścia, raportu i koperty. Ponowienie żądania z tym samym kluczem rozstrzygać przed obliczeniami; nie wolno przy nim niejawnie wybrać innego silnika. To tańsze i bezpieczniejsze niż destrukcyjne uzupełnianie danych historycznych (R9).
- KTD3. **Oddzielić tożsamość produktu od tożsamości partii produkcyjnej.** W v2 z produktem nadal związane są publikacja, cena, koszt i jego tożsamość w miksie sprzedaży. Każda partia ma własną ilość docelową, graf operacji, pokrycie surowcami i WIP oraz partie gotowych wyrobów. Operacje i partie gotowych wyrobów powiązać z partią produkcyjną; sprzedaż rzeczywistą i wymaganą sumować według produktu. Sprawdzać ilość docelową partii względem sumy gotowych wyrobów, a kontekst obserwacji względem tej partii, nie tygodniowej sumy produktu. Koszt produkcji i marżę pokrycia na partię obliczać z rzeczywistych zapisów partii (R1, R4, R6).
- KTD4. **Kontynuować podany harmonogram bez optymalizacji.** Zachować kolejność wynikającą z priorytetów i zależności, a remisy rozstrzygać deterministycznie według identyfikatora. WIP otwarcia zawiera ustaloną historię etapów sprzed okresu, bieżący postęp, źródło, ilość i dane o wcześniejszej pracy lub informację o ich braku. Nie należy ponownie pobierać zużytych składników ani zakładać nowego rozpoczęcia o północy. Rezerwacje przekraczające granicę okresu zachowują pełną historię; w raportach pracę i zajętość dzieli się na części przed okresem, w jego obrębie i po nim. Niezakończone etapy tworzą WIP zamknięcia, a nie wyroby gotowe do sprzedaży. Okno dotyczy konkretnej partii i przejścia, wskazuje etap poprzedzający lub chwilę gotowości stanowiącą punkt odniesienia, źródło i jednostkę. Może określać najwcześniejszą lub najpóźniejszą chwilę użycia albo maksymalny czas oczekiwania. Sprawdzić wybrane okno po uwzględnieniu rzeczywistej kolejki. Jeżeli obowiązuje kilka ograniczeń, zastosować ich część wspólną, zamiast arbitralnie wybierać ostatni wpis (R2–R3).
- KTD5. **Przydzielić surowce przed ustaleniem, ile wyrobów ma pokrycie.** Dla każdej partii zachować zapotrzebowanie z przeskalowanej zamrożonej receptury oraz część pokrytą źródłowym WIP, z jawnym przelicznikiem i zakresem pokrycia. Nie odejmować ponownie całej receptury, jeśli składniki są już zawarte w WIP otwarcia. Wybierać spośród wszystkich odpowiednich partii surowca według FEFO, a przy remisie według stabilnego identyfikatora partii. Rozdzielać zużycie na pozycje o stabilnych identyfikatorach `recipe:` dla każdej kombinacji partii produkcyjnej, składnika i partii źródłowej. Oceniać je w chwili faktycznego zużycia według znanej dostępności, dopuszczenia i terminu przydatności. Przy niedostatecznym pokryciu oznaczyć ograniczenie partii i nie uznawać jej gotowych wyrobów za pokrycie zweryfikowanej sprzedaży; zachować wstępną chronologię pracy maszyn. Nie przesuwać niejawnie operacji ani nie dodawać zakupów. STK zwraca fizyczne i użyteczne ilości otwarcia i zamknięcia, ruchy oraz ubytki poszczególnych porcji źródłowych. W v2 przeniesienie oznacza zachowanie tej samej partii na granicy okresów albo jawny, zbilansowany transfer; zapas nie znika (R4).
- KTD6. **Stosować jawny kalendarz i rejestr odtworzenia zapasu zamiast mnożenia tygodnia przez cztery.** Miesiąc zawiera datowane wpisy produkcji i sprzedaży przypisane do profili dni reprezentatywnego tygodnia oraz jawne wyjątki z oszacowaniami opartymi na źródłach. Sumować produkcję, sprzedaż, pracę i koszty zmienne według właściwych im przypisań; miesięczne koszty stałe naliczać raz. Zachować dni wyłącznie produkcyjne i wyłącznie sprzedażowe oraz różne liczby dni obu rodzajów. Uzgadniać ubytek zapasu otwarcia, jego odtworzenie i stan zamknięcia według pozycji, jednostki i źródła. Wpisy przygotowania zawierają ilości, odniesienia do części już pokrytej w tygodniu, koszty materiałów, pracę, sprzęt, źródło i termin zakończenia. Rozpatrywać przypisane daty po kolei, prowadząc zwięzły rejestr stanów granicznych: wliczyć zapas otwarcia miesiąca raz, dodawać tylko datowaną produkcję i odtworzenie oraz zachować gotowość, termin przydatności i dopuszczenie przenoszonego zapasu. Partia otwarcia dnia reprezentatywnego nie staje się nowym zapasem otwarcia przy każdym przypisaniu tego dnia. Brak pokrycia lub niespójne przejścia między profilami pozostawiają zależne ilości miesięczne i powtarzalność niezweryfikowane. Uzgodnienie nie wymaga planowania każdej operacji w miesiącu. Użyć PRC do sprawdzenia przygotowania poza tygodniem względem podanej dostępności i nakładających się rezerwacji. Przypisany cykl odwołuje się do swoich wpisów uzgodnienia jednokrotnie; nie mnożyć miesięcznego wpisu przygotowania przez liczbę dni sprzedaży. Nieznane ilości pozostałe do rozliczenia lub nieznane zasoby nie pozwalają potwierdzić powtarzalności. Ubytek netto można uzupełniać między okresami bez wymogu równych stanów na koniec tygodni (R5–R6).
- KTD7. **Oceniać każdy wynik niezależnie na podstawie jednego rejestru przepływów i kosztów z identyfikowalnymi pozycjami.** Oddzielać wartości z obserwowanego tygodnia od wartości modelowanych dla miesiąca. Każdy wynik zawiera wartość, podstawę, okres i kwalifikację wraz z przyczynami; oceny dziedzin operacyjnych, powtarzalności, dochodu netto właściciela i powtarzalnej nadwyżki gotówkowej są niezależne. Używać funkcji do dokładnych obliczeń pieniężnych. Nakład początkowy, koszt memoriałowy i pozycje przepływów wiązać przez stabilny identyfikator wydatku, okres i sposób ujęcia, tak aby w danym zakresie przepływów płatność liczyć raz. Miesięczne uzgodnienie gotówki obejmuje wpływy ze sprzedaży mającej pokrycie, płatności operacyjne, zmiany zapasów, obciążenia właściciela i kwotę 6000 PLN na jego dochód. Dla zbiorczej kwoty przepływów wymagać uzgodnienia ze składowymi ze wskazaniem źródeł, zamiast sumować kwotę i jej składowe. Wartość ekonomiczną pracy właściciela ujawniać osobno od kwoty przeznaczonej na jego dochód. Kategorie CAPEX to wyposażenie, przygotowanie lokalu, kaucja i zapas początkowy; niewiadoma nie jest zerem. Podstawą okresu zwrotu jest potwierdzona dodatnia miesięczna nadwyżka po odłożeniu kwoty dla właściciela; rozróżniać wyniki `unverified`, `no-finite-payback` i `calculated` (R6–R7).
- KTD8. **Wiązać porównania z konkretnymi, niezmiennymi zapisanymi przebiegami.** Dodać kolekcję `scenario-comparisons` tylko do dopisywania, z właścicielem, tożsamością żądania i porównania, uporządkowanymi powiązaniami z przebiegami, odciskiem i wersjonowanym manifestem JSON. Zapis wymaga co najmniej dwóch różnych kluczy wariantu, każdego z dostępnym dla właściciela przebiegiem v2 zgodnym z jego rewizją i odciskiem. Przed pierwszym wyborem do porównania ponownie wykonać obliczenia wspólnym silnikiem v2; otwarcie zapisanego porównania odczytuje dokładnie te przebiegi, nigdy „najnowsze”. Manifest rejestruje wybór, kolejność i tożsamość, bez drugiej kopii obliczeń finansowych. Porównywać według identyfikatorów produktów, zasobów i kosztów; pokazywać pozycje dodane i usunięte, zmiany samego pochodzenia danych, okresy, jednostki i kwalifikacje. Nie podawać różnic liczbowych dla nieporównywalnych podstaw. Warianty z brakami nadal można wybrać. Nowe porównanie jest nowym, niezmiennym zapisem (R8–R9).
- KTD9. **Rozszerzyć zaufany protokół dopisywania i interfejs funkcji.** Zachować przypisanie administratora do roli właściciela i filtrowanie odczytów według właściciela. Odmawiać dostępu użytkownikom anonimowym, redaktorom i piekarzom oraz nie udostępniać danych innych właścicieli. Walidować na serwerze polecenia i utrwalony JSON, w tym każde powiązanie porównania z przebiegiem. Przekazywać aktywne żądanie do zagnieżdżonych operacji Payload z `overrideAccess: false`. Zachować potwierdzenia po zatwierdzeniu transakcji i stabilne ponowienia bez automatycznych prób zapisu. Przy każdym odczycie i zapisie porównania używać obecnych zabezpieczeń opartych na generacji żądania i wylogowaniu. Zbudować kontrolki tygodnia, miesiąca, inwestycji i porównania w obrębie funkcji, używając wspólnych elementów interfejsu i CSS Modules. Wyjaśnienia źródeł pokazywać przy wynikach, których dotyczą, zachowując dostęp do pełnych migawek (R9–R10).

Oficjalne wytyczne Payload dotyczące Local API potwierdzają, że przy wywołaniach w imieniu użytkownika trzeba jawnie włączać kontrolę dostępu. Zgodnie z wytycznymi dotyczącymi transakcji współdzielony `req` zachowuje kontekst, lecz sam nie włącza transakcji SQLite. Dlatego KTD9 zachowuje skonfigurowany adapter z dedykowanym połączeniem w `src/db/sqlite.ts` i wymaga dowodów rzeczywistego niepowodzenia i zatwierdzenia transakcji, zamiast polegać na ustawieniach domyślnych frameworka. Dokumentacja: https://payloadcms.com/docs/local-api/access-control oraz https://payloadcms.com/docs/database/transactions. Materiały Context7 odpowiadają bieżącej gałęzi głównej, niekoniecznie wersji 3.94.2; o zgodności świadczą zainstalowany adapter, jego konfiguracja i obecne testy integracyjne.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

Poniższe zestawienia opisują odpowiedzialność, przepływ danych, protokół, cykl pracy i warunki kwalifikacji. Uzupełniają KTD1–KTD9; nie przypisują reguł biznesowych drugiemu modułowi.

**Powiązania komponentów i przepływ danych**

| Etap | Dane wejściowe | Co i dokąd przekazuje |
|---|---|---|
| Interfejs obszaru roboczego i porównań | Strony i akcje z kontrolą uprawnień, bieżący szkic lub wskazany stan historyczny | Zweryfikowane polecenia zapisu, obliczenia i porównania |
| Usługa SCN | Uwierzytelnione polecenie, niezmienna rewizja i publikacje | Graf partii i zasoby do PRC; potwierdzenie zapisu |
| PRC | Graf partii, historia WIP i okna ze wskazaniem źródeł | Chronologia, rezerwacje, gotowość i kwalifikacje do SCN/STK/ECO |
| STK | Chronologia PRC, pokrycie receptury, partie i ruchy | Sprzedaż z pokryciem oraz rejestr stanów granicznych i ubytków do ECO |
| ECO: tydzień, miesiąc, inwestycja | Rejestr STK, praca z PRC, kalendarz, koszty i nakład | Wersjonowany raport z kwalifikacjami do zapisu w SCN |
| Moduł odczytu porównań | Manifest po sprawdzeniu uprawnień i dokładnie wskazane zapisane raporty | Różnice źródeł, różnice wartości porównywalnych i odrębne kwalifikacje do interfejsu |

**Protokół zapisu, obliczeń i porównania**

1. Uwierzytelnić i zweryfikować polecenie; zachować tożsamość żądania, jeśli odpowiedź nie daje pewności co do wyniku.
2. Przy identycznym ponowieniu zwrócić dotychczasowe potwierdzenie; odrzucić zmienioną treść pod tą samą tożsamością.
3. Sprawdzić uprawnienia do wskazanych publikacji, rewizji i przebiegów oraz powiązać je z dokładnymi odciskami danych.
4. Dla nowego przebiegu wykonać obliczenia na zapisanych danych, a dla porównania zweryfikować wskazane dane wejściowe.
5. Dopisać dane w transakcji aktywnego żądania i potwierdzić dopiero po COMMIT.
6. Wyświetlić zwrócony identyfikator; jeśli dopisanie się nie uda, nadal pokazywać poprzednią potwierdzoną historię wraz z komunikatem o błędzie.

**Cykl pracy w obszarze roboczym**

| Stan | Zdarzenie | Następny stan / widoczny wynik |
|---|---|---|
| Zapisano / wynik | Edycja tygodnia, miesiąca lub nakładu | Zmieniono; poprzedni wynik zachowuje oznaczenie swojej rewizji |
| Zmieniono | Zapis | Trwa zapis; oczekiwanie na potwierdzenie |
| Trwa zapis | Potwierdzenie / błąd | Zapisano / zmieniono, szkic niezapisany |
| Zapisano | Uruchomienie | Trwają obliczenia na wskazanej rewizji |
| Trwają obliczenia | Potwierdzenie / błąd | Wynik / zapisano, widoczny poprzedni potwierdzony raport |
| Wybór do porównania | Zapis wyboru / ponowne otwarcie | Oczekiwanie na potwierdzenie / dokładnie ta para zapisanych przebiegów |
| Dowolny widok chroniony | Wylogowanie / nieaktualna odpowiedź | Stan chroniony wyczyszczony; nieaktualna odpowiedź pominięta |

**Warunki kwalifikacji wyników**

| Oceniany wniosek | Wymagana podstawa | Brak podstawy lub niespełnienie warunku |
|---|---|---|
| Wykonalność pod względem pracy ludzi i maszyn | Jednoczesne zapotrzebowanie i dostępne moce według PRC | Oddzielne przyczyny dla każdej dziedziny zamiast wspólnego werdyktu |
| Technologia | Właściwe dla przejścia okna ze wskazaniem źródeł | Brak okna: niezweryfikowana; przekroczenie: jawne naruszenie |
| Sprzedaż z pokryciem materiałowym | Dostępność, dopuszczenie, termin przydatności i pokrycie receptury lub WIP według STK | Niezrealizowane ilości; zależna produkcja niepotwierdzona |
| Powtarzalny miesiąc | Przypisania kalendarzowe i uzgodnione, wykonalne odtworzenie zapasu | Tydzień nadal widoczny; wnioski o powtarzalności niezweryfikowane |
| Dochód netto właściciela / powtarzalna nadwyżka gotówkowa | Zakwalifikowany miesiąc, właściwe koszty operacyjne, podstawa rozliczenia sprzedawcy, obciążeń właściciela i kwoty na jego dochód | Zachować marżę pokrycia; zależny wynik miesięczny niezweryfikowany |
| Skończony okres zwrotu | Pełny nakład początkowy i potwierdzona dodatnia powtarzalna nadwyżka gotówkowa | Znana nadwyżka niedodatnia: brak skończonego okresu zwrotu; brak podstawy: wynik niezweryfikowany |

<a id="assumptions-and-deferred-implementation-details"></a>

### Założenia i szczegóły pozostawione do ustalenia przy implementacji

- AS1. Zapisane porównania stanowią niezmienną historię wyborów, a nie edytowalne nazwane pulpity. Umożliwia to odtworzenie wyniku przy ponownym otwarciu bez kolejnego protokołu obsługi równoczesnej edycji.
- AS2. Datom miesiąca przypisuje się jawne profile dni reprezentatywnych i wyjątki ze wskazaniem źródeł. Dzień bez odpowiedniego profilu pozostaje niezweryfikowany, dopóki użytkownik go nie poda; nigdy nie jest niejawnie zastępowany dniem przeciętnym.
- AS3. W WIP otwarcia może brakować danych o wcześniejszej pracy lub kosztach. Dla tygodnia nadal można pokazać znany dalszy przebieg; kwalifikacja miesiąca wymaga uzupełnienia uzgodnienia zgodnie z R5.
- Dokładne nazwy funkcji pomocniczych, ostateczne grupowanie elementów interfejsu i wygenerowany znacznik czasu migracji to szczegóły implementacji. Kształt v2, odpowiedzialność za rejestry, zgodność wersji i zasady kwalifikacji określają KTD2–KTD8.
- Nie potrzeba nowych zależności, migracji środowiska uruchomieniowego, publicznego interfejsu dla agentów ani usługi zewnętrznej. Nie trzeba porównywać prototypów: lokalny protokół niezmiennych zapisów i kanoniczny podział odpowiedzialności rozstrzygają istotne kwestie, a prostsze uzgodnienie z KTD6 wystarcza zamiast symulatora miesiąca.

<a id="system-wide-impact-and-assurance"></a>

### Wpływ na cały system oraz zapewnienie jakości i bezpieczeństwa

Dane finansowe, migawki receptur i porównania to wrażliwe dane biznesowe; identyfikatory kont i sesji są danymi osobowymi. Anonimowe role w piekarni określają dostępność zasobów, nie tożsamość pracowników. Przypisanie roli właściciela i granice kontroli w kolekcjach i akcjach serwerowych pozostają zgodne z `docs/architecture/investment-scenarios.md`.

| Zagrożenie / skutek | Wymagane zabezpieczenie i dowód | Odpowiedzialność |
|---|---|---|
| Odwołanie do przebiegu innego właściciela ujawnia dane finansowe | Sprawdzać uprawnienia do każdego wybranego przebiegu i rozwinięcia relacji; bezpośrednia odmowa w REST i akcji bez zwrócenia danych chronionych | Osoba wdrażająca; przegląd po stronie właściciela repozytorium |
| Parser v2 uniemożliwia odczyt historii v1 | Zamrożone moduły odczytu, dobór silnika według wersji i testy integracyjne z istniejącą historią | Osoba wdrażająca |
| WIP lub przeniesienie zapasu tworzy darmowy surowiec lub pracę | Zachowanie bilansu pokrycia oraz testy granic okresu i przygotowania AE1–AE3 | Osoba wdrażająca PRC/STK/ECO; właściciel dziedziny zatwierdza rzeczywiste dane wejściowe |
| Podwójne ujęcie przygotowania lub zapasu początkowego zawyża nadwyżkę i ocenę zwrotu | Uzgodnienie wpisów rejestru według identyfikatorów, AE3–AE4 oraz przypadki dla kwot zbiorczych i szczegółowych | Osoba wdrażająca ECO; właściciel dostarcza podstawy finansowe |
| Porównanie widoczne jako zapisane mimo niepowodzenia COMMIT | Dopisywanie w aktywnym żądaniu, odczyt niezależnym połączeniem, wymuszenie błędów procedury zapisu i zatwierdzania transakcji oraz ponowienie z tym samym kluczem | Osoba wdrażająca usługę |
| Rozszerzenie schematu lub wycofanie zmiany powoduje utratę historii | Migracja wyłącznie rozszerzająca, próba odtworzenia historii zawierającej v1 i v2 oraz instrukcja powrotu do wcześniejszej aplikacji ze zweryfikowaną kopią zapasową | Właściciel repozytorium lub usługi |
| Niepełny kalendarz błędnie sugeruje powtarzalność | Walidacja dat i profili oraz niezależne oznaczanie niezweryfikowanych wyników | Osoba wdrażająca ECO |

Rzeczywiste konta i dane wymagają zgody P0. P1 ma zastosowanie przy wprowadzeniu rzeczywistych zdarzeń produkcyjnych, czego ten zakres nie wymaga; P2 zależy od faktycznego użycia o podwyższonym ryzyku. Decyzje dotyczące prywatności, retencji, wdrożenia i właściwego przeglądu prawnego lub finansowego należą do właściciela repozytorium. Ręcznie podane okna i hipotetyczne obliczenia ekonomiczne nie potwierdzają bezpieczeństwa żywności, poprawności podatkowej, popytu ani zgody na wydanie.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-introduce-versioned-mvp-2-contracts-and-preserve-history"></a>

### U1. Wprowadzenie wersjonowanych kontraktów MVP-2 z zachowaniem historii

**Cel:** Określić kontrakty v2 dla partii, WIP, kalendarza i rejestrów, zachowując możliwość odczytu zapisanych danych v1 i powtarzania dotychczasowych żądań.

**Wymagania:** R1–R9; KTD1–KTD3, KTD6–KTD8; SCN-AC-001–002, SCN-AC-017–018.

**Zależności:** Istniejąca implementacja TASK-INV-001.

**Pliki:** Zmienić `src/features/investment-scenarios/schema.ts`, `report-schema.ts`, `values.ts`, `service.ts`, `scenario.actions.ts`, `src/features/process-execution/schema.ts`, `src/features/stock-inventory/schema.ts`, `src/features/economics-investment/schema.ts`, `src/collections/investment-scenarios.ts`; utworzyć w module funkcji `legacy-v1.ts` i `upgrade.ts`; rozszerzyć `schema.test.ts` i `src/tests/investment-scenarios.integration.test.ts`.

**Sposób realizacji:**
1. Zachować walidatory i zachowanie silnika v1, dobierając je według wersji; odizolować zamrożone zależności v1 od późniejszych zmian znaczenia reguł.
2. Zdefiniować w v2 odwołania do partii, produktów i operacji, WIP otwarcia i zamknięcia, obowiązujące okna, przypisania profili kalendarza, wpisy uzgodnienia, nakład i typy kwalifikacji wyników zgodnie z KTD2–KTD7.
3. Walidować wszystkie odwołania między elementami, wymiary, daty i przesunięcia stref czasowych, koszty i okresy oraz rozróżnienie wartości nieznanej od zera. Zachować istniejące ograniczenia walidacji wejść bez arbitralnego limitu jednego produktu czy jednego dnia.
4. Konwersja v1→v2 tworzy nowy edytowalny szkic i nowy dopisany zapis, z jawnie wskazanymi brakami w nowych polach finansowych. Przy każdym odczycie, wyświetleniu listy i wywołaniu akcji korzystać z zapisanej tożsamości schematu i silnika oraz sprawdzać zgodność koperty z treścią.

**Uwaga wykonawcza:** Przed zmianą parserów ustalić postać zapisanego JSON v1 i zachowanie przy ponowieniu żądania.

**Wzorce do wykorzystania:** `savedInputSchema`, `runBodySchema`, `fingerprint`, obecna walidacja JSON niezmiennych kolekcji i potwierdzenia transakcji z `service.ts`.

**Scenariusze testowe:**
- Po dodaniu obsługi v2 odczytać istniejącą rewizję i przebieg v1: cały raport historyczny, odcisk i źródła pozostają bez zmian.
- Przekonwertować v1 do v2, zapisać i ponownie otworzyć: oryginał v1 jest nienaruszony, a braki w nowych polach miesięcznych nadal jawnie oznaczone.
- Po instalacji v2 ponowić żądanie z dawnym kluczem przebiegu v1: zwracany jest pierwotny przebieg bez wywoływania innego silnika.
- Odrzucić powielone identyfikatory partii, partię gotowych wyrobów z innej partii produkcyjnej, nieznane odwołania, niezgodność koperty ze schematem i błędne przesunięcia stref czasowych; wskazać błędy przy konkretnych polach.

**Weryfikacja:** Po zapisie obu wersji danych i raportów uprawniony odczyt serwerowy zwraca ich pierwotną treść. Przed potwierdzeniem jakiegokolwiek wyniku v2 wykazać, że dawna historia pozostaje użyteczna.

<a id="u2-continue-weekly-wip-reservations-and-transition-windows"></a>

### U2. Kontynuacja WIP w tygodniu, rezerwacje i okna przejść

**Cel:** Ocenić procesy reprezentatywnego tygodnia na obu granicach okresu, rzetelnie wykazując pracę i zgodność technologiczną.

**Wymagania:** R2–R3; F1; AE1; KTD3–KTD4; PRC-AC-001–009 oraz SCN-AC-003–005, SCN-AC-007–009.

**Zależności:** U1.

**Pliki:** Zmienić `src/features/process-execution/schema.ts`, `evaluate.ts`, `evaluate.test.ts`, `src/features/investment-scenarios/schema.ts`, `report-schema.ts`; rozszerzyć `src/tests/fixtures/investment-scenarios.ts`.

**Sposób realizacji:**
1. Rozszerzyć harmonogramowanie v2 o ustaloną historię etapów na otwarciu i ich jawną kontynuację; zachować obecną deterministyczną regułę przestrzegania podanej kolejności.
2. Rozdzielać czas rezerwacji i pracy według przedziałów; etapy niezakończone na zamknięciu zachować jako WIP.
3. Po ustaleniu miejsca w kolejce sprawdzać ograniczenia użycia i oczekiwania właściwe dla przejścia. Zwracać dane w ustrukturyzowanej postaci dla dziedzin sprawdzonych, z naruszeniem oraz o nieustalonym wyniku.

**Wzorce do wykorzystania:** Obecne dokładne porównania dostępnych mocy, sprawdzanie odcinków rezerwacji, etapy podrzędne faz pasywnych i testy oczekiwania równego granicy okna.

**Scenariusze testowe:**
- Zakres AE1. Od niedzieli 22:00 do poniedziałku 06:00 zachować podział 8/2/6 h, bez naliczania pracy piekarza za fazę pasywną i bez ponownego rozpoczęcia o północy.
- Dla 30-minutowej aktywnej rezerwacji na granicy tygodnia wliczyć do tygodnia tylko przypadającą na niego część pracy, a resztę wykazać poza nim.
- Zakres AE1. Rozpoczęcie po kolejce o 05:45 przy gotowości o 05:00 i oknie 30 minut daje przekroczenie +15; 05:30 mieści się w oknie. Brak okien lub brak okna właściwego dla przejścia pozostawia niezweryfikowaną tylko technologię.
- Przy dwóch obowiązujących oknach stosować ich część wspólną; sprzeczne okno lub nieznane odwołanie powoduje błąd danych wejściowych zamiast niejawnego wyboru jednego okna.
- Niezakończony na zamknięciu etap pasywny pozostaje WIP; ukończenie wyrobu przy braku danych o mocy lub obsadzie nie oznacza nieograniczonej wykonalności.
- Dane testowe potwierdzonych obserwacji pozostają bez zmian, gdy hipotetyczne obliczenie wskazuje odchylenie; nie dodawać mechanizmu zapisu EVT.

**Weryfikacja:** Chronologia, praca w przedziale, rezerwacje i kwalifikacje potwierdzają AE1 bez zmiany wyników odniesienia v1.

<a id="u3-connect-batch-recipe-coverage-to-conserved-weekly-inventory"></a>

### U3. Powiązanie pokrycia receptury partii z tygodniowym bilansem zapasów

**Cel:** Wyznaczać bilanse surowców, WIP i wyrobów gotowych z uwzględnieniem czasu, tak aby pokrycie sprzedaży wynikało wyłącznie z dostępnego zapasu.

**Wymagania:** R1, R4, R6; F1; AE2–AE3; KTD3, KTD5; STK-AC-003–004, STK-AC-006, STK-AC-009–010; ECO-AC-005.

**Zależności:** U1, U2.

**Pliki:** Zmienić `src/features/investment-scenarios/evaluate.ts`, `evaluate.test.ts`, `src/features/stock-inventory/evaluate.ts`, `schema.ts`, `evaluate.test.ts`, `src/features/economics-investment/evaluate.ts`, `evaluate.test.ts`, `src/features/investment-scenarios/report-schema.ts`; utworzyć `src/features/stock-inventory/recipe-coverage.ts` i `recipe-coverage.test.ts`.

**Sposób realizacji:**
1. Skalować zamrożone receptury dla każdej partii i uzgodnić pokrycie przez WIP otwarcia przed przydzieleniem pozostałych składników zgodnie z KTD5.
2. Przydzielać surowce według FEFO spośród partii spełniających warunki w chwili zużycia, deterministycznie identyfikując ruchy i zachowując bilans każdej porcji źródłowej.
3. Przenosić kwalifikację pokrycia materiałowego na zależne wyroby gotowe i sprzedaż, zachowując wstępną chronologię procesu.
4. Zwracać migawki stanu na początku i końcu przedziału z informacją o ubytku zapasu otwarcia i jego odtworzeniu; w v2 zachować ilości przenoszone lub wskazać zbilansowane miejsca docelowe. Obliczać koszt wszystkich wyprodukowanych partii, w tym ilości niesprzedanych i spisanych na straty.

**Wzorce do wykorzystania:** Obecne reguły śledzenia pochodzenia i przydatności porcji zapasu, dokładne przeliczanie ilości i walidacja całej jednostki względem jej składowych.

**Scenariusze testowe:**
- Zakres AE2. 20−19.5−0.5 kg=0; kolejny rozchód jest odrzucany bez zmiany salda.
- Dwie odpowiednie partie surowca pokrywają partię produkcyjną w kolejności FEFO niezależnie od identyfikatorów; partia o krótszej przydatności, lecz dostarczona później, nie może pokryć wcześniejszego zużycia.
- WIP otwarcia zawierający znaną część składnika zmniejsza pozostałe zapotrzebowanie receptury o tę część dokładnie raz; brak przelicznika lub danych o pokryciu pozostawia pokrycie materiałowe niezweryfikowane.
- Zakres AE2. Ze 100 gotowych sztuk 80 sprzedano, 10 przeniesiono i 10 spisano na straty. Stan otwarcia kolejnego dnia zawiera użyteczny przeniesiony zapas, a nie zero ani dodatkową produkcję.
- Niedobór zapasu uniemożliwia uznanie zależnej partii za pokrycie zweryfikowanej sprzedaży; inny produkt z wystarczającym pokryciem nadal można niezależnie wykorzystać.
- Powtórzenie identycznych ruchów z tymi samymi identyfikatorami nie wywołuje drugiego skutku; zmiana treści powoduje konflikt. Przy podziale i łączeniu zachować źródła, a przydatność ocenić na zamknięcie okresu nawet wtedy, gdy pod koniec nie było ruchów.
- Zakres AE3. Kilka partii B o łącznej produkcji 100 i sprzedaży 80 zachowuje koszt A/B równy 1800 PLN i marżę pokrycia 2200 PLN.

**Weryfikacja:** Stany graniczne i dane o ubytkach wystarczają jako wejście do U5; sprzedaż, koszty i ilości uzgadniają się bez ingerencji w kolekcje operacyjne.

<a id="u4-deliver-the-saved-weekly-workflow-in-the-existing-workspace"></a>

### U4. Obsługa tygodnia z zapisem w istniejącym obszarze roboczym

**Cel:** Umożliwić właścicielowi wprowadzenie, ponowne otwarcie i ocenę pełnego tygodnia z TASK-INV-002 w polskojęzycznym interfejsie.

**Wymagania:** R1–R4, R6, R9–R10; F1; AE1–AE2, AE5; KTD1–KTD5, KTD9.

**Zależności:** U1–U3.

**Pliki:** Zmienić `src/features/investment-scenarios/components/ScenarioInputs.tsx`, `ScenarioWorkspace.tsx`, `ScenarioReport.tsx`, `ScenarioWorkspace.module.css`, `ScenarioWorkspace.test.tsx`, `src/features/investment-scenarios/validation.ts`, `validation.test.ts`, `scenario.actions.ts`, `service.ts`, `reference.ts`; utworzyć w module funkcji `components/ScenarioWeekInputs.tsx` i `ScenarioWeekInputs.test.tsx`; rozszerzyć `src/tests/investment-scenarios.integration.test.ts`.

**Sposób realizacji:**
1. Dodać kontrolki partii i WIP otwarcia: czasy ze wskazaniem źródeł, zakres obowiązywania okien, zasoby, partie zapasów oraz dostawy i sprzedaż z określonym czasem. Rozszerzyć obecne elementy interfejsu, aby nowa ścieżka nie wymagała edycji surowego JSON.
2. Pokazywać chronologię z datami, stany graniczne, sprzedaż bez pokrycia i osobne przyczyny dla każdej dziedziny, z odnośnikami do pól wejściowych i informacją o źródłach.
3. Zachować zapis, obliczanie i ponowne otwieranie, wybór wersji historycznych, klucze żądań oraz obsługę nieaktualnych odpowiedzi i wylogowania. Pozostawić mały syntetyczny przykład odniesienia MVP-1 i dodać wyraźnie oznaczony przykład tygodnia.

**Wzorce do wykorzystania:** Istniejące wspólne `InputField`, `Button`, `PageLayout`, odnośniki przenoszące fokus do błędnego pola i oznaczenia potwierdzonej rewizji lub przebiegu.

**Scenariusze testowe:**
- Zakres AE1–AE2. Wprowadzić i zapisać wielodniowy tydzień z miksem produktów, niedzielnym WIP, dostawami i przeniesieniem zapasu. Po ponownym otwarciu widoczne są dokładne źródła i zapisany raport obliczony na serwerze.
- Dodać dwie partie tej samej publikacji i trzeci produkt bez zmiany kontekstu wcześniejszych partii.
- Błędne odwołanie do jednostki lub okna przenosi fokus do odpowiedniego pola w polskim interfejsie; brak okna jest dopuszczalny i skutkuje wynikiem z odpowiednim zastrzeżeniem.
- Konflikt zapisu lub błąd źródła nie usuwa zmian ani wcześniejszego raportu; spóźniona odpowiedź po zmianie widoku lub wylogowaniu nie może przywrócić chronionych danych.

**Weryfikacja:** TASK-INV-002 można zademonstrować w rzeczywistym obszarze roboczym z użyciem akcji i bazy danych; wyniki są czytelne na telefonie i tablecie oraz dostępne z klawiatury, a demonstracja nie zapisuje danych operacyjnych.

<a id="u5-qualify-calendar-months-and-replenishment-economics"></a>

### U5. Kwalifikacja miesięcy kalendarzowych i rozliczenie odtworzenia zapasu

**Cel:** Na podstawie zapisanego tygodnia i wskazanych źródeł ocenić miesiąc, niezależnie kwalifikując powtarzalność, dochód netto właściciela i nadwyżkę gotówkową.

**Wymagania:** R5–R6, R9–R10; F2; AE3–AE4; KTD6–KTD7, KTD9; SCN-AC-006–007, SCN-AC-011–014; ECO-AC-001, ECO-AC-003–008, ECO-AC-013.

**Zależności:** U4.

**Pliki:** Utworzyć `src/features/economics-investment/month.ts`, `month.test.ts`, `src/features/investment-scenarios/components/ScenarioMonthInputs.tsx`, `ScenarioMonthInputs.test.tsx`; zmienić `src/features/economics-investment/schema.ts`, `evaluate.ts`, `src/features/investment-scenarios/schema.ts`, `evaluate.ts`, `report-schema.ts`, `components/ScenarioInputs.tsx`, `components/ScenarioReport.tsx`, `components/ScenarioWorkspace.test.tsx`; rozszerzyć `src/tests/investment-scenarios.integration.test.ts`.

**Sposób realizacji:**
1. Zaimplementować jawne przypisywanie profili do dat, chronologiczne uzgadnianie stanów granicznych i sumowanie według KTD6, osobno dla produkcji, sprzedaży i przygotowania.
2. Uzgadniać ubytki według STK z ilościami i kosztami przygotowania, sprawdzając jego wykonalność względem zasobów PRC i terminów. Przy kwalifikacji uwzględniać wcześniejszą pracę zawartą w WIP lub brak danych o niej.
3. Zbudować miesięczne uzgodnienie gotówki według KTD7, jawnie ująć obciążenia właściciela i kwotę na jego dochód netto oraz porównać sprzedaż z wymaganą dla tego samego okresu. Obok wyników miesiąca zachować wartości tygodniowe.
4. W edytorze i raporcie udostępnić kalendarz, pozycje uzgodnienia, współczynniki i niezależne kwalifikacje. Utrwalać je w istniejących rewizjach i przebiegach v2.

**Uwaga wykonawcza:** Zacząć od liczbowych przykładów akceptacyjnych; zaznaczenie pola „miesiąc kompletny” nie stanowi podstawy kwalifikacji.

**Wzorce do wykorzystania:** `required-sales.ts`, funkcje do obliczeń pieniężnych na liczbach wymiernych, walidacja okresu źródłowego i alokacja pracy z jednej puli.

**Scenariusze testowe:**
- Zakres AE3. 22 przypisane dni sprzedaży ×100=2200; dla osobnych dat wyłącznie produkcyjnych i wyłącznie sprzedażowych stosuje się odrębne współczynniki, a miesięczny czynsz nalicza się raz.
- Przy zaledwie 100 użytecznych sztukach na otwarciu miesiąca i bez datowanej produkcji lub odtworzenia zapasu przypisanie 22 dni wyłącznie sprzedażowych po 100 sztuk nie potwierdza sprzedaży 2200 sztuk. Dodanie datowanego odtworzenia zapewnia pokrycie tylko w późniejszych terminach spełniających warunki; zapas przeniesiony po terminie przydatności lub jeszcze niegotowy nie może pokryć wcześniejszej sprzedaży.
- Zakres AE3. WIP 10→0 przy nieznanym czasie lub koszcie przygotowania zachowuje dodatnie wyniki tygodnia, lecz powtarzalność i nadwyżka gotówkowa zależna od dochodu netto pozostają niezweryfikowane.
- Zakres AE3. Przy WIP 10→6 wykonalne przygotowanie 4 kg poza tygodniem kosztuje 16+20=36 PLN, liczone raz; rozliczone jest również znane przygotowanie pozostałych 6 kg.
- Brak danych o pracy przy przygotowaniu, konflikt dostępności zasobów lub niedotrzymanie terminu odtworzenia pozostawiają powtarzalność niezweryfikowaną mimo znanego kosztu materiałów.
- Powtórzenie identyfikatora uzgodnienia ani nakładanie się pozycji kosztów i przepływów nie może skutkować podwójnym naliczeniem tego samego przygotowania; powiązanie zmian zapasów i gotówki musi być jawne.
- Nieznany czynsz lub obciążenia właściciela nie unieważniają marży pokrycia, ale uniemożliwiają potwierdzenie dochodu netto właściciela. Pracy sprzedawcy i ujawnionej wartości ekonomicznej pracy właściciela nie odlicza się dwukrotnie.
- Ponownie otworzyć miesiąc przez bazę danych i akcję serwerową: przypisania, pozycje źródłowe i kwalifikacje są zgodne z zapisanym przebiegiem; po edycji kalendarza wynik staje się nieaktualny.

**Weryfikacja:** Przykłady liczbowe TASK-INV-003 przechodzą zarówno w testach czystych funkcji, jak i w testach z zapisem danych, bez symulowania każdego dnia i bez wymogu równych stanów granicznych.

<a id="u6-add-initial-outlay-and-qualified-simple-payback"></a>

### U6. Dodanie nakładu początkowego i kwalifikacji prostego okresu zwrotu

**Cel:** Pokazać zapisany nakład początkowy (CAPEX) i rzetelną ocenę okresu zwrotu na podstawie zakwalifikowanego miesiąca.

**Wymagania:** R6–R7, R9–R10; F3; AE4; KTD7, KTD9; SCN-AC-012–014; ECO-AC-006, ECO-AC-008–010, ECO-AC-013.

**Zależności:** U5.

**Pliki:** Utworzyć `src/features/economics-investment/investment.ts`, `investment.test.ts`, `src/features/investment-scenarios/components/ScenarioInvestmentInputs.tsx`, `ScenarioInvestmentInputs.test.tsx`; zmienić `src/features/economics-investment/schema.ts`, `evaluate.ts`, `src/features/investment-scenarios/report-schema.ts`, `components/ScenarioInputs.tsx`, `components/ScenarioReport.tsx`; rozszerzyć `src/tests/investment-scenarios.integration.test.ts`.

**Sposób realizacji:**
1. Dodać cztery kategorie nakładu początkowego wraz z oznaczeniem źródła lub braku danych zgodnie z KTD7.
2. Powiązać sposób ujęcia wydatków z uzgodnieniem miesiąca, aby zapas początkowy i kaucja nie stawały się automatycznie wydatkami miesięcznymi, a późniejsze odtworzenie pozostawało odrębną płatnością.
3. Zapisywać wyliczoną liczbę miesięcy lub typ przyczyny, dla której nie potwierdzono skończonego okresu zwrotu. Wyświetlać kwalifikację miesiąca stanowiącą podstawę wyniku.

**Wzorce do wykorzystania:** Dokładne kwoty ze znakiem, modelowanie wyniku bez skończonego rozwiązania i wskazywanie źródeł w obecnych wynikach ekonomicznych.

**Scenariusze testowe:**
- Zakres AE4. 80000+20000+10000+10000=120000; potwierdzona nadwyżka 2000 po odłożeniu kwoty dla właściciela daje 60 miesięcy.
- Zakres AE4. Nadwyżka −3000 lub 0 oznacza brak skończonego okresu zwrotu; brak danych o kaucji lub podatkach albo brak potwierdzenia powtarzalności daje natomiast wynik niezweryfikowany.
- Raz opłaconego zapasu początkowego nie odlicza się ponownie w tym samym miesięcznym rozliczeniu gotówki; późniejsze odtworzenie 4 kg pozostaje rzeczywistym odrębnym kosztem i płatnością.
- Jeżeli zbiorcza kwota płatności operacyjnych obejmuje już koszt sprzedawcy lub odtworzenia zapasu, nie dodaje się tych pozycji ponownie; niespójne uzgodnienie pozostaje niezweryfikowane.
- Zapis i ponowne otwarcie zachowują źródło każdej pozycji nakładu oraz wynik z jego typem; zmiana źródła wymaga nowego przebiegu.

**Weryfikacja:** TASK-INV-004 ma zapisane przykłady z nadwyżką dodatnią, zerową, ujemną i z niepełnymi danymi; żadna przykładowa kwota obciążeń właściciela nie staje się domyślną wartością podatku.

<a id="u7-save-and-reopen-comparisons-of-recomputed-variants"></a>

### U7. Zapis i ponowne otwieranie porównań przeliczonych wariantów

**Cel:** Zrealizować TASK-INV-005 z użyciem rzeczywistych obliczeń tygodnia, miesiąca i inwestycji, również dla wariantów z brakami.

**Wymagania:** R8–R10; F3; AE5; KTD2, KTD8–KTD9; SCN-REQ-001–021 wraz z SCN-AC-001–019 i SCN-AC-021 jako zakres testów integracyjnych.

**Zależności:** U6.

**Pliki:** Utworzyć `src/features/investment-scenarios/comparison.ts`, `comparison.test.ts`, `components/ScenarioComparison.tsx`, `components/ScenarioComparison.test.tsx`, `src/app/(app)/investment-scenarios/comparisons/[comparisonKey]/page.tsx`; zmienić `src/features/investment-scenarios/service.ts`, `scenario.actions.ts`, `access.ts`, `components/ScenarioWorkspace.tsx`, `components/ScenarioWorkspace.test.tsx`, `components/ScenarioWorkspace.module.css`, `src/collections/investment-scenarios.ts`, `src/payload.config.ts`, `payload-types.ts`; dodać wygenerowaną migrację rozszerzającą i migawkę w `src/migrations/` oraz zarejestrować migrację w `src/migrations/index.ts`; rozszerzyć `src/tests/investment-scenarios.integration.test.ts` i `src/tests/fixtures/scenario-restore-readback.ts`.

**Sposób realizacji:**
1. Dodać schemat manifestu i kolekcję z KTD8, odczyty filtrowane według właściciela i zaufane procedury dopisywania. Zapewnić unikalność pary właściciel–żądanie oraz identyfikatora porównania.
2. Umożliwić właścicielowi utworzenie kolejnego wariantu z zapisanych danych pod nowym kluczem scenariusza i z nowym identyfikatorem żądania. Ilości, godziny, ceny, straty i maszyny można wtedy zmienić bez modyfikowania A.
3. Przeliczyć każdą wybraną zapisaną rewizję wspólnym poleceniem obliczeniowym v2, następnie zapisać uporządkowane odwołania do przebiegów po sprawdzeniu uprawnień oraz odcisk wyboru. Niepotwierdzony przebieg blokuje zapis manifestu, lecz wybór pozostaje dostępny do ponowienia próby.
4. Zbudować czystą funkcję wyznaczającą różnice oraz dostępny widok porównania w module funkcji. Oznaczać historyczne tożsamości wejść i silnika oraz różne okresy lub podstawy. Umożliwić ponowne otwarcie manifestu bezpośrednio pod adresem wymagającym uwierzytelnienia.
5. Wygenerować i sprawdzić migrację dodającą wyłącznie tabelę porównań i jej relacje oraz zaktualizować typy Payload; zachować rekordy receptur i scenariuszy v1/v2.

**Wzorce do wykorzystania:** Obecne zasady uprawnień do dopisywania, unikalne indeksy złożone, Local API działające w kontekście użytkownika i czyszczenie stanu chronionego na podstawie generacji żądania.

**Scenariusze testowe:**
- Zakres AE5. Zapisać i przeliczyć A40 h i B84 h ze zmienioną ceną, stratą i piecem; brak czynszu w B jest widoczny obok wyników operacyjnych i odrębnego zapotrzebowania na pracę.
- Ponownie otworzyć zapisane porównanie po utworzeniu nowszej rewizji jednego z wariantów: wybrane dawne przebiegi pozostają bez zmian, a nowe rewizje nie zastępują ich niejawnie.
- To samo żądanie z tą samą treścią zwraca ten sam manifest; zmiana wybranych przebiegów pod tym kluczem powoduje konflikt. Nieudany COMMIT nie daje ani potwierdzenia sukcesu, ani częściowego manifestu.
- Odrzucać odwołanie do przebiegu innego właściciela, żądanie użytkownika anonimowego, redaktora lub piekarza, podrobiony kontekst zaufany i nieuprawnione rozwinięcie relacji, nie ujawniając danych chronionych.
- Różne jednostki lub podstawy okresowe oznaczać jako nieporównywalne zamiast odejmować wartości; zmiana samego pochodzenia danych pozostaje widoczna. Dane finansowe w walucie innej niż PLN odrzucać przy walidacji, bez dodawania obsługi wielu walut.
- Po migracji i odtworzeniu w nowym procesie zachowane są istniejąca historia v1/v2, manifest i odmowa dostępu między właścicielami.
- Wylogowanie podczas odczytu lub zapisu porównania usuwa oba warianty z widoku i powoduje pominięcie spóźnionych odpowiedzi.

**Weryfikacja:** Zapisane porównanie można odtworzyć z dwóch przebiegów v2 utrwalonych na serwerze; nie można zastąpić ich gotowymi danymi testowymi ani wynikami pozorowanych obliczeń.

<a id="u8-complete-integrated-acceptance-and-delivery-evidence"></a>

### U8. Zintegrowane testy akceptacyjne i udokumentowanie realizacji

**Cel:** Dostarczyć odtwarzalne dowody realizacji wszystkich czterech zadań i zachować dotychczasowe działanie receptur i MVP-1.

**Wymagania:** R1–R10; F1–F3; AE1–AE5; cały zakres zadań od `docs/projects/investment-scenarios.md#task-inv-002` do `#task-inv-005`.

**Zależności:** U1–U7.

**Pliki:** Rozszerzyć `scripts/investment-scenarios-smoke.ts`, `src/tests/investment-scenarios.integration.test.ts`, `src/tests/fixtures/scenario-restore-readback.ts`; dodać reprezentatywne dane testowe w `src/tests/fixtures/investment-scenarios.ts`; zaktualizować `docs/architecture/investment-scenarios.md`, `docs/index.md`, `docs/projects/investment-scenarios.md`; utworzyć `docs/verification/mvp-two.md`.

**Sposób realizacji:**
1. Rozszerzyć izolowany test podstawowego działania zbudowanego serwera o zapis, odczyt, obliczenia i porównanie v2 po uwierzytelnieniu, filtrowanie REST według właściciela i odmowę dopisania na podstawie sfałszowanego żądania. Zachować testy odniesienia dla receptur i MVP-1.
2. Sprawdzić AE1–AE5 z użyciem rzeczywistych publikacji i utrwalonych danych wejściowych, zestawiając kompletne przebiegi z niekompletnymi i porównując stan operacyjny przed próbą i po niej.
3. Udokumentować wygląd i dostępność zmienionych ekranów, podając SHA kodu źródłowego, środowisko, dokładny zakres sprawdzeń, zaobserwowane wyniki i pominięcia. Udokumentować migrację, odtworzenie i wycofanie zmiany dla niepustej historii.
4. Opisać odpowiedzialność modułów v2, konwersję, znaczenie wpisów rejestrów, ścieżki porównań i odzyskiwanie danych. Faktyczne dowody realizacji dopisać tylko w sekcjach czterech zadań INV; nie oznaczać jako ukończonych innych prac projektowych.

**Wzorce do wykorzystania:** Obecny test podstawowego działania wersji produkcyjnej na tymczasowej bazie, testy rzeczywistego niepowodzenia COMMIT, odtworzenie w nowym procesie i format protokołu w `docs/verification/mvp-one.md`.

**Scenariusze testowe:**
- Zakres AE1–AE5. Uwierzytelniony użytkownik za pośrednictwem przeglądarki i akcji zapisuje dwa tygodnie z miksem produktów, kwalifikuje miesiąc, oblicza nakład i okres zwrotu, zapisuje porównanie i ponownie otwiera dokładnie te same wyniki.
- Usunąć koszt przygotowania WIP lub czynsz z jednego wariantu i ponowić obliczenia: zmieniają się tylko zależne kwalifikacje; nadal widać pełną chronologię.
- Powtórzyć obliczenia na identycznych wejściach v2 przy innym układzie prezentacji: liczby i źródła są identyczne, a receptury, publikacje i stan operacyjny nie zmieniają się.
- Sprawdzić nieprawidłowe jednostki, odmowę dostępu, błędy odczytu i zapisu oraz niepewne potwierdzenia przez rzeczywisty interfejs akcji zbudowanej aplikacji, nie tylko na atrapach komponentów.
- Sprawdzić telefon, tablet i komputer, duże powiększenie, obsługę klawiatury i fokusu, czytelność źródeł i błędów bez rozróżniania kolorów oraz ograniczenie animacji; utrwalać wyłącznie dane syntetyczne.

**Weryfikacja:** Dokumentacja przypisuje każdemu kontraktowi zadania w ustalonym zakresie test lub rzeczywiste sprawdzenie interfejsu oraz jawnie wskazuje pozostałe decyzje o dopuszczeniu rzeczywistych danych.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Poniższe polecenia należy wykonać na etapie realizacji; nie są to wyniki uzyskane podczas planowania. Użyć wersji Node wskazanej w `.node-version`, pliku blokady zależności, jawnej konfiguracji środowiska i istniejących zabezpieczeń izolowanej bazy danych.

| Sprawdzenie | Zakres / oczekiwany dowód |
|---|---|
| `npm ci` | Odtwarzalna instalacja zależności na podstawie zapisanego manifestu i pliku blokady. |
| `npm run lint` | Zmieniony kod dziedzinowy, akcje, kolekcje, skrypty i interfejs są zgodne z regułami repozytorium. |
| `npm run typecheck` | Typy sumy v1/v2, moduły odczytu raportów i wygenerowane typy Payload są zgodne. |
| `npm run test` | Przykłady dla czystych funkcji PRC/STK/ECO, zgodność schematów, cykl życia komponentów i testy regresji wyznaczania różnic w porównaniach. |
| `npm run test:integration` | Obecne testy receptur i rozszerzone testy scenariuszy na SQLite; dowody migracji niepustej bazy, kontroli dostępu, tożsamości, współbieżności, obsługi błędów i odtworzenia. |
| `npm run build` | Nadal można zbudować pakiet produkcyjny App Router/Payload. |
| `npm run test:production` | Zbudowana aplikacja zachowuje dotychczasowe działanie receptur, historii, skalowania i uwierzytelniania. |
| `npm run test:scenarios:production` | Rozszerzone akcje i interfejs REST scenariuszy i porównań w zbudowanej aplikacji działają po uwierzytelnieniu na nowej tymczasowej bazie z danymi syntetycznymi. |
| `npm run security` | Wyniki istniejących kontroli repozytorium i audytu oceniono według zasad zapewnienia jakości i bezpieczeństwa; ewentualne odstępstwa mają jawny opis i osobę odpowiedzialną. |
| Przegląd w przeglądarce | F1–F3 na danych syntetycznych na telefonie, tablecie i komputerze, przy dużym powiększeniu, z obsługą klawiatury i fokusu oraz stanami rozpoznawalnymi z samego tekstu. |

Podczas realizacji etapu uruchamiać testy ukierunkowane na jego zakres, a po zintegrowaniu funkcji przejść pełną weryfikację wymaganą w repozytorium. W protokole pozostawić informacje o niepowodzeniach i pominiętych sprawdzeniach. Manifest nie zawiera skryptu `release:validate`; nie wpisywać fikcyjnego sukcesu kontroli o tej nazwie.

<a id="requirement-and-task-evidence-map"></a>

### Powiązanie wymagań i zadań z dowodami realizacji

| Zadanie | Wymagany zakres i kanoniczne wymagania | Etapy / dowód |
|---|---|---|
| TASK-INV-002 | SCN-REQ-002–003, 006–013, 015, 019; PRC-REQ-001–008; STK-REQ-001–004, 006–008, 014, 016; ECO-REQ-007–008, 011 | U1–U4, U8; AE1–AE3 i wszystkie kryteria akceptacji wymienione w zadaniu, w tym zachowanie zaobserwowanych faktów bez zmian zgodnie z PRC-AC-007. |
| TASK-INV-003 | SCN-REQ-009, 012–016, 019; ECO-REQ-001–002, 005–011, 017; STK-REQ-007 | U5, U8; AE3–AE4, współczynniki kalendarzowe, odtworzenie zapasu na granicy okresu, alokacja, dochód netto właściciela i podstawa rozliczenia gotówki. |
| TASK-INV-004 | SCN-REQ-013–017, 019; ECO-REQ-002, 009, 012–014, 017 | U6, U8; AE4 z utrwalonymi przypadkami nadwyżki dodatniej, zerowej, ujemnej oraz braku danych wejściowych. |
| TASK-INV-005 | SCN-REQ-001–021 oraz SCN-AC-001–019, SCN-AC-021; dotychczasowy podział odpowiedzialności PRC/STK/ECO | U7–U8 oraz etapy wcześniejsze; AE5, rzeczywiste przeliczenie dwóch wariantów i zapisane porównanie. |

Źródłem listy kontrolnej pozostają kanoniczne sekcje zadań: podane tam zakresy obejmują oba końce przedziału, mają odpowiednie prefiksy i towarzyszą im listy AC. Powyższa tabela przypisuje odpowiedzialność za realizację, nie zastępuje kryteriów. W `docs/verification/mvp-two.md` zapisać powiązania REQ/AC → nazwa testu lub sprawdzenia → dziennik lub artefakt → zaobserwowany wynik, wraz z SHA, datą i środowiskiem. Przed uznaniem któregokolwiek zadania za ukończone sprawdzić cały zakres wymieniony w jego opisie.

---

<a id="definition-of-done"></a>

## Warunki ukończenia

- Dla U1–U8 uzyskano określone, obserwowalne wyniki weryfikacji; żadnego realizowanego etapu nie zastąpiono statyczną makietą.
- Dla każdego z zadań TASK-INV-002, TASK-INV-003, TASK-INV-004 i TASK-INV-005 zebrano dowody spełnienia kanonicznych REQ/AC w zintegrowanym procesie korzystającym z utrwalonych danych.
- Dane wersji 1 pozostają czytelne, a obliczenia deterministyczne; po ponownym otwarciu i po odtworzeniu wersja 2 zachowuje migawki źródeł, uzasadnienia kwalifikacji i tożsamość zapisanych porównań.
- Przykłady liczbowe oraz wymagane ścieżki błędów i kontroli dostępu spełniają kontrakt weryfikacyjny, również w rzeczywistym interfejsie zbudowanego serwera i na zmienionych ekranach.
- Zmieniony kod przeszedł przegląd, a pozostałości zarzuconych prób usunięto; zachowano pracę użytkownika.
- Zaktualizowano opis architektury i odzyskiwania oraz dowody realizacji zadań, podając wyłącznie rzeczywiście zaobserwowane wyniki. Zgody na dopuszczenie rzeczywistych danych i na egzekwowanie reguł w repozytorium wskazano osobno zgodnie z obowiązującymi zasadami zapewnienia jakości i bezpieczeństwa.
