---
title: Panel właściciela z danymi syntetycznymi — plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="synthetic-owner-dashboard---plan"></a>

# Panel właściciela z danymi syntetycznymi — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Właściciel może sprawdzić, co wiadomo o danym dniu, skąd pochodzi każda liczba i co było jedynie planem.
- **Sposób realizacji:** Panel tylko do odczytu korzysta z syntetycznych raportów źródłowych w zakresie przyznanych uprawnień (KTD1–KTD4).
- **Podstawa ustaleń:** [TASK-AST-001](../projects/owner-assistant.md#task-ast-001) określa zakres prac; [specyfikacja AST i kontrakty źródeł](../specs/owner-assistant.md) określają zachowanie panelu. Obowiązujące w repozytorium zasady zapewnienia jakości i bezpieczeństwa oraz projektowania interfejsu regulują dostęp i sposób prezentacji. Podstawą planu jest stan gałęzi `feat/owner-dashboard` w rewizji `bc44535`.
- **Granice realizacji:** Implementację rozpocznij dopiero po uzyskaniu zgody. Przerwij pracę, jeśli wymagałaby podłączenia rzeczywistego konta lub środowiska danych, dodania wywołania AI albo przedstawienia przykładu jako dowodu rzeczywistej działalności. Osoba wdrażająca dokumentuje weryfikację na danych syntetycznych; decyzja o wydaniu należy do właściciela repozytorium.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Dodaj polskojęzyczny panel dzienny dla właściciela. Każda przykładowa liczba ma prowadzić do źródła, a braki danych mają być wyraźnie oznaczone. Oddziel to, co wydarzyło się **w przykładzie syntetycznym**, od tego, co w nim zaplanowano.

<a id="problem-frame"></a>

### Opis problemu

Dane o sprzedaży, stratach, dostępności, marży, pracy i wykorzystaniu sprzętu pochodzą ze źródeł, za które odpowiadają różni właściciele i które obejmują różne okresy. Jedna suma bez objaśnienia może sprawić, że odmowa dostępu, brak obserwacji lub zaplanowana rezerwacja będą wyglądały jak wynik działalności.

<a id="requirements"></a>

### Wymagania

**Widok dnia**

- R1. Pokaż sprzedaż, straty, czas niedostępności produktu, marżę pokrycia, czas pracy, nadgodziny i wykorzystanie sprzętu dla wskazanego dnia i opisanego zakresu. Widok nie zapisuje danych i nie zależy od późniejszych modułów ani od AI. [AST-REQ-001](../specs/owner-assistant.md#ast-req-001).
- R2. Przy każdej dostępnej wartości podaj źródło, które można sprawdzić, jego wersję, datę lub okres, strefę czasową, moment, do którego sięgają dane z tego źródła, podstawę wartości i jej ograniczenia. Rozróżnij wartości zaobserwowane, planowane i hipotetyczne. [AST-REQ-004](../specs/owner-assistant.md#ast-req-004).
- R3. Rozróżnij wartość nieznaną, wartość niedostępną i potwierdzone zero. Wyraźnie zaznacz, że zarówno cały zbiór danych, jak i opisane obserwacje należą do przykładu syntetycznego i nie są rzeczywistymi wynikami piekarni. [AST-AC-001](../specs/owner-assistant.md#ast-ac-001).

**Udostępnianie danych**

- R4. Sprawdzaj uprawnienia przed pobraniem danych źródłowych i przed przedstawieniem wyników. Obejmuje to również dane składowe agregatów i odwołania do źródeł. Sumy częściowe, porównania ani odwołania nie mogą pozwalać na odtworzenie danych objętych odmową. [AST-REQ-005](../specs/owner-assistant.md#ast-req-005), [AST-AC-005](../specs/owner-assistant.md#ast-ac-005) tylko w części dotyczącej filtrowania odczytu.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Obejmuje R1, R2, R3.** Dla 20 czerwca w dozwolonym zakresie widać 100 sprzedanych sztuk, 10 sztuk strat, 60 min niedostępności produktu i 12 roboczogodzin, wraz z potwierdzającymi je danymi opatrzonymi datą. Brak danych o kosztach za wybrany okres oznacza brak wyniku marży. Bez zdarzeń dotyczących sprzętu jego zaobserwowane wykorzystanie pozostaje nieznane. AI, DEM ani B2B nie są potrzebne. [AST-AC-001](../specs/owner-assistant.md#ast-ac-001).
- AE2. **Obejmuje R2, R3.** Panel osobno podaje podstawę każdej informacji: dane o sprzedaży sięgają południa, dane o kosztach kończą się na poprzednim dniu, a wykorzystanie pieca na poziomie 75% wynika z planu. Takie dane kosztowe nie wystarczają do ustalenia dzisiejszej marży. Plan nie wypełnia pola obserwacji. Odnośnik do źródła prowadzi wyłącznie do danych, do których już potwierdzono dostęp w tym widoku. [AST-AC-004](../specs/owner-assistant.md#ast-ac-004).
- AE3. **Obejmuje R4.** Jeśli sesja nie ma dostępu do źródła, żadna część odpowiedzi nie ujawnia zastrzeżonych kwot ani odwołań do tego źródła. Panel nie pokazuje wyniku pochodnego zależnego od tego źródła; nie przelicza go po cichu i nie przedstawia jako wyniku dla pełnego zakresu. Pozostałe dozwolone wskaźniki nadal działają. [AST-AC-005](../specs/owner-assistant.md#ast-ac-005), wyłącznie w zakresie panelu.

<a id="scope-boundaries"></a>

### Granice zakresu

- Używaj wyłącznie deterministycznych zestawów danych testowych z fikcyjnymi danymi biznesowymi oraz jednorazowych kont syntetycznych. Nie odczytuj produkcyjnej bazy danych; jedynym wyjątkiem jest istniejący mechanizm sesji używany w środowisku syntetycznym. Zakres nie obejmuje kolekcji operacyjnych, adapterów do działających źródeł, importu, eksportu, publicznego API, pobierania surowych danych testowych ani nowych funkcji zarządzania dostępem. Nie obejmuje też dostawcy AI, promptu, LLM, wysyłania danych na zewnątrz, rekomendacji, silnika obliczeń finansowych ani solvera.
- Można wybrać tylko dzień w obrębie syntetycznego zakresu przydzielonego przez serwer. Nie dodawaj sum za wiele dni, wyboru między zakresami ani nowej biblioteki wykresów. Nie ujawniaj danych płacowych ani kontaktów B2B. Żaden z tych elementów nie jest potrzebny do weryfikacji widoku dnia.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

- Ocena przydatności rzeczywistych źródeł i zgoda na ich użycie to odrębne prace. [TASK-AST-002–005](../projects/owner-assistant.md#task-ast-002) osobno obejmują pytania, przekazanie do dalszej obsługi, pomiar i rozwój. Wybór dokładnego brzmienia pytań przez właściciela nie jest decyzją dotyczącą tego panelu. Nadal obowiązują [AST-ACCESS](../decisions.md#request-classification) i warunki wydania określone przez ASS.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="assumptions"></a>

### Założenia

- Na potrzeby demonstracji przyjmij stałą datę początkową `2026-06-20`, strefę `Europe/Warsaw`, jedną fikcyjną lokalizację, jeden wybrany SKU i kanał dla danych SAL oraz jeden piec do prezentacji wykorzystania. Nie są to nowe reguły biznesowe. Czas pracy dotyczy wskazanej lokalizacji i nie jest przypisany do SKU. Dzień 21 czerwca służy do pokazania zera potwierdzonego przez źródło, a 22 czerwca — braku pakietów. Ścieżkę `/owner-dashboard` i etykietę `Panel właściciela` dobrano lokalnie dla tej funkcji.
- Do demonstracji roli właściciela użyj jednorazowych kont administratorów z uprawnieniami jawnie przyznanymi po stronie serwera. Jest to wzorzec administratora w roli właściciela ze scenariuszy inwestycyjnych. Nie oznacza on, że każdy administrator widzi wszystkie zakresy, ani nie określa własności danych na produkcji. Jeden syntetyczny administrator ma uprawnienia do zakresu demonstracyjnego, drugi ma w tym samym zakresie węższe uprawnienia, a trzeci może posłużyć do sprawdzenia rozłącznego zakresu w testach warstwy usług. W konfiguracji odizolowanego środowiska jawnie przypisz identyfikatorom przygotowanych kont stałe uprawnienia demonstracyjne; brak konfiguracji lub jej niepoprawność wyłącza dostęp. Nie dopasowuj kont po identyfikatorach osobowych, nie wywódź uprawnień z samej roli ani nie przyjmuj ich z przeglądarki.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Użyj adaptera danych testowych przeznaczonego dla tej funkcji, który ogranicza zakres odczytu.** Przygotuj po jednym małym pakiecie źródłowym na każdą kombinację dozwolonego zakresu, dnia i rodziny wskaźników. Wybierz dozwolone klucze przed otwarciem treści raportów. Zakres każdego wejścia określ według właściciela danych i rodzaju potwierdzenia; zestaw testowy nie jest działającą implementacją źródła tego właściciela. Zastosuj sposób izolowania danych testowych z `src/features/flow-map/fixtures.ts`, bez mechanizmu ich publicznego udostępniania ani odtwarzania. Wykorzystanie obecnych zapisów przyjęcia danych CSV, planowania, pracy zespołu czy scenariuszy rozszerzyłoby zakres zadania, a nie potwierdziłoby rzeczywistych obserwacji. Ten zakres prac nie zależy od planu OPT ani od trwałego strumienia EVT, więc DEC-001/002 nie warunkują jego realizacji.
- KTD2. **Użyj jednej serwerowej funkcji wczytującej dane w obrębie żądania.** Wykorzystaj istniejący mechanizm logowania `/recipes` i wzorzec ustalania sesji z nagłówków żądania z `src/features/demand-history/access.ts`; przykład powiązania roli po stronie serwera z zakresem zasobu znajduje się w `src/features/investment-scenarios/access.ts`. Ustal uprawnienia demonstracyjne na podstawie uwierzytelnionego identyfikatora i sprawdź, czy podano jedną poprawną datę kalendarzową w ścisłym formacie `YYYY-MM-DD` (datę domyślną stosuj przy braku parametru, ale nie przy błędnej lub powtórzonej wartości). Wybrać można tylko datę; nigdy nie wywódź zakresu ani dostępu do źródeł z parametrów zapytania. Dane testowe i ich odczyt pozostaw wyłącznie na serwerze. Generuj widok dla każdego żądania, bez współdzielonej pamięci podręcznej i bez pobierania źródeł po stronie klienta, również z wyprzedzeniem. Nie dodawaj akcji panelu, kolekcji, punktu końcowego REST/GraphQL ani osobnej zewnętrznej trasy odwołań do źródeł.
- KTD3. **Buduj wynik z dozwolonych pól zamiast usuwać dane z gotowego raportu.** Zanim wyznaczysz wynik, sprawdź, czy dozwolone pakiety uzasadniają go w całości. Sprawdzaj zakres, okres, jednostki, wersję, okres objęty danymi i podstawę wyniku. Użyj stałych pól wyników dziennych ze stanami `available`, `unknown` i `unavailable`. Potwierdzone zero jest dostępną wartością i wymaga takiego samego potwierdzenia jak każda inna liczba. Przy znanym braku danych wejściowych można podać ogólną przyczynę. Dla zastrzeżonych danych wejściowych odpowiedź jest taka sama przy odmowie dostępu i przy ich nieistnieniu: neutralne `Brak dostępnych danych`, bez ujawniania zastrzeżonej przyczyny, liczebności, końca okresu, etykiet, identyfikatorów ani odnośników. Błąd odczytu dozwolonego źródła daje wynik `Źródło niedostępne`; awaria jednego pakietu nie usuwa pozostałych wyników. Wyświetlaj tylko dozwolone odwołania, które prowadzą w obrębie strony do bezpiecznych kart z danymi źródłowymi utworzonych z tego samego wyniku. Porównanie lub wskaźnik pochodny nie ma wyniku liczbowego, jeśli choć jedna wymagana dana jest niedozwolona lub niepełna. Nie odejmuj ani nie sumuj zastrzeżonych wartości przed filtrowaniem. Data lub godzina graniczna informuje, dokąd sięgają dane; ich wiek nie wystarcza do stwierdzenia awarii.
- KTD4. **Korzystaj z wyników potwierdzonych przez właścicieli źródeł zamiast dodawać obliczenia biznesowe.** Poniższy kontrakt danych testowych ustala jednostki i podstawę wartości. Przeznacz osobne pola na obserwację i plan; rodzaj pochodzenia danych zachowuj niezależnie od znacznika syntetycznego zbioru. Przyjmuj wskaźniki ilorazowe i kwoty tylko z potwierdzeniem ich podstawy przez źródło. AST formatuje wyniki, nie oblicza sum dziedzinowych ani szacunków. Nie łącz planu z obserwacją ani nie wyprowadzaj jednego z drugiego. Jeśli wewnętrzny model zawiera wyniki hipotetyczne, zachowaj ich rodzaj i nigdy nie przypisuj ich do żadnego z tych dwóch pól. W tym zakresie nie dodawaj wyboru hipotetycznego zbioru danych.

<a id="synthetic-source-contract"></a>

### Kontrakt źródeł syntetycznych

Każdy pakiet zawiera etykietę dziedziny lub źródła, identyfikator i rewizję syntetycznego raportu, wybrane wymiary, okres ze strefą czasową, znacznik czasu określający, dokąd sięgają dane, rodzaj potwierdzenia, jednostkę, wartość lub określony typ braku, podstawę i ograniczenia. W danych testowych zapisuj ilości, minuty i najmniejsze jednostki waluty jako liczby całkowite; wartość procentową przyjmuj z potwierdzeniem z OPT. Dla dozwolonej, lecz niedostępnej miary informacje o pochodzeniu ogranicz do bezpiecznych metadanych objętych uprawnieniami. Nigdy nie dołączaj odwołania do nieistniejącego faktu.

| Miara dzienna | Kontrakt i podstawa danych testowych | Oczekiwany wynik dla 20 czerwca |
|---|---|---|
| Sprzedaż w sztukach i PLN | [SAL-REQ-006](../specs/sales-returns.md#sal-req-006); potwierdzona przez źródło liczba sztuk i wartość w PLN dla sprzedaży zrealizowanej do południa dla wybranego SKU i kanału, z jawnym potwierdzeniem braku zwrotów w danych testowych. Zaznacz, że dane obejmują część dnia; nie jest to całkowity popyt ani suma po zamknięciu dnia. | 100 szt.; 1 000 PLN do 12:00 |
| Straty w sztukach i PLN | Liczba wyrzuconych sztuk potwierdzona zgodnie z SAL-REQ-006/STK, bez zapasów pozostałych lub przecenionych. Wartość w PLN wymaga osobnej wyceny straty potwierdzonej przez ECO; cena detaliczna jej nie zastępuje. | 10 szt.; bez wyceny straty wartość w PLN nieznana |
| Czas niedostępności produktu w minutach | [SAL-REQ-004](../specs/sales-returns.md#sal-req-004) / SAL-REQ-006; potwierdzona niedostępność jednego SKU w jednej lokalizacji w godzinach działalności, od 10:00 do 11:00, z jawnie wskazanym okresem objętym danymi. Nie wnioskuj o niedostępności z przerw w sprzedaży. | 60 min |
| Marża pokrycia w PLN | [ECO-REQ-006](../specs/economics-investment.md#eco-req-006); potwierdzone przez źródło przychody pomniejszone o wskazane koszty zmienne dla tego samego zakresu i okresu. Nie przedstawiaj wyniku jako zysku ani przepływów pieniężnych i nie przyjmuj domyślnie zerowych kosztów. | Nieznana; dozwolone dane kosztowe kończą się na 19 czerwca. Pokaż je jako podstawę dotyczącą wcześniejszej daty, a nie koszty 20 czerwca |
| Praca operacyjna w roboczogodzinach | [EVT-REQ-006](../specs/production-records.md#evt-req-006) / [WRK-REQ-022](../specs/workforce.md#wrk-req-022); 720 osobominut pracy operacyjnej w lokalizacji, po uzgodnieniu danych, bez informacji o tożsamości pracowników. Nie doliczaj godzin z grafiku ani nie wyprowadzaj liczby pracowników. | 12 roboczogodzin |
| Nadgodziny według obowiązującej reguły | WRK-REQ-022; przyjmuj tylko osobno potwierdzony wynik WRK z właściwą regułą i okresem. Nie odejmuj domniemanej normy od czasu, który upłynął. | Nieznane; brak danych wejściowych o nadgodzinach według właściwej reguły |
| Wykorzystanie pieca: plan / obserwacja | Pakiet planu [OPT-REQ-007](../specs/optimization.md#opt-req-007): 360 minut zaplanowanych / 480 dostępnych. Obserwacja według [EVT-REQ-013](../specs/production-records.md#evt-req-013) wymaga potwierdzenia zajęcia i zwolnienia pieca oraz potwierdzonego czasu dostępności w mianowniku; planowane rezerwacje i rozpoczęcia wypieku nie wystarczają. | Plan 75%; zaobserwowane wykorzystanie nieznane |

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

```mermaid
flowchart TB
  A[Właściciel otwiera widok dnia w panelu] --> B[Ustal sesję i uprawnienia przyznane przez serwer]
  B -->|Odmowa lub niedostępne uwierzytelnianie| E[Wyświetl bezpieczny stan strony]
  B -->|Dostęp dozwolony| Q[Sprawdź datę i wybierz klucze dozwolonych pakietów]
  Q -->|Niepoprawna data| E
  Q -->|Poprawne żądanie| S[Odczytaj tylko dozwolone pakiety syntetyczne]
  S --> P[Sprawdź podstawę wyniku dziennego i zbuduj jego projekcję]
  P --> V[Wyświetl wskaźniki i dozwolone karty z danymi źródłowymi]
```

<a id="risks-and-release-dependencies"></a>

### Ryzyka i warunki wydania

- Traktuj zestawy testowe jako wewnętrzne dane syntetyczne i chroń je przed ujawnieniem tak samo jak poufne dane biznesowe. Ochronie podlegają wartości, okres objęty danymi, ich pochodzenie oraz informacje identyfikujące sesję i przyznane uprawnienia. Punktem wejścia jest żądanie wyświetlenia panelu. Użytkownicy anonimowi, z niepoprawną sesją lub bez roli administratora widzą tylko ogólny komunikat o odmowie. Administrator bez uprawnień demonstracyjnych również otrzymuje odmowę. Uprawnieni administratorzy syntetyczni mogą odczytywać tylko dozwolone zakresy i pakiety. Nikt nie może za pośrednictwem AST zapisywać ani zatwierdzać danych. Nie zapisuj w dziennikach identyfikatorów kont, danych wejściowych ani treści raportów; wystarczy kategoria błędu pozbawiona informacji wrażliwych. W U2 i U3 potwierdź przestrzeganie granic uprawnień, sprawdzając również treści odpowiedzi i kolejne żądania z różnych sesji.
- Panel nie wprowadza stanu AST, migracji, kopii zapasowych ani procedury odtwarzania. Ponowne wczytanie jest powtarzalne i służy tylko do odczytu. Awaria źródła ma ograniczony zasięg, natomiast błąd uwierzytelniania lub ustalania uprawnień zatrzymuje cały odczyt. Istniejącej konfiguracji uwierzytelniania używaj tylko z jednorazowymi kontami demonstracyjnymi. Osoba wdrażająca odpowiada za dowody przestrzegania granic dostępu i opisuje pozostałe ryzyka, podając datę i SHA. Właściciel repozytorium musi je przeanalizować, a wyznaczona osoba odpowiedzialna za prywatność i kwestie prawne musi ocenić każdy zakres rzeczywistego użycia. Przy późniejszym użyciu rzeczywistym mają zastosowanie, stosownie do zakresu, [TASK-ASS-002](../projects/engineering-assurance.md#task-ass-002), [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005) i [P0/P1/P2](../engineering-assurance.md#poziomy-wdrożenia). Do wydania na rzeczywistych danych brakuje rzeczywistych dostawców danych, zatwierdzonych zakresów dostępu i dowodów dotyczących prywatności oraz retencji. Nie są to brakujące decyzje produktowe dla demonstracji.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-synthetic-packets-and-qualified-projections"></a>

### U1. Zdefiniuj pakiety syntetyczne i projekcje wyników z potwierdzoną podstawą

- **Cel:** Dla danych wejściowych, do których już potwierdzono dostęp, zapewnij deterministyczne wskaźniki z odwołaniami do źródeł i niezależnie wskazuj braki poszczególnych miar.
- **Wymagania:** R1–R3. **Zależności:** Brak.
- **Pliki (nowe):** `src/features/owner-dashboard/contracts.ts`, `src/features/owner-dashboard/synthetic-sources.ts`, `src/features/owner-dashboard/projection.ts`, `src/features/owner-dashboard/projection.test.ts`.
- **Sposób realizacji:** Wdróż KTD1/KTD3/KTD4 oraz zestawy testowe zgodne z tabelą. Dodaj drugą datę z zerem potwierdzonym przez źródło, a na potrzeby U2 — zastrzeżony pakiet z wyróżniającą się fikcyjną wartością i rozpoznawalnymi znacznikami danych źródłowych. Porównuj wyłącznie dane wejściowe z tego samego zakresu. Projekcja przyjmuje tylko dozwolone wyniki źródłowe; kod trasy nigdy nie importuje bezpośrednio zawartości pakietów testowych.
- **Wzorce:** `src/features/flow-map/validation.ts` i `src/features/fermentation-observations/projection.test.ts` pokazują, jak w izolacji sprawdzać poprawność danych i potwierdzać wyniki projekcji.
- **Scenariusze testowe:**
  - Obejmuje AE1 / AE2. Pakiety z 20 czerwca dają cztery oczekiwane wartości kontrolne i osobne oznaczenia końca okresu dla poszczególnych źródeł. Koszty, marża, nadgodziny i zaobserwowane wykorzystanie pieca pozostają nieznane, a 75% pojawia się wyłącznie w planie.
  - Potwierdzone 0 minut niedostępności dla dnia w całości objętego danymi zachowuje jednostkę i odwołanie do źródła. Dla dnia nieobjętego danymi wynik jest nieznany, a nie równy 0. Niezgodny okres lub niepoprawny mianownik nie daje wyniku ilorazowego.
  - Poprawny alternatywny pakiet kosztów i wyniku dla tego samego zakresu i okresu pozwala wyświetlić dostarczoną przez ECO kwotę marży pokrycia wraz z podstawą; dane nieaktualne, niepełne lub o błędnej strukturze nie pozwalają jej wyświetlić. Błąd dozwolonego źródła oznacza niedostępność jego pola; wyniki z niezależnych, działających źródeł pozostają widoczne.
  - Potwierdzona syntetyczna obserwacja sprzętu, z udokumentowanym zajęciem i zwolnieniem oraz znanym czasem dostępności, pojawia się tylko w polu obserwacji. Nie może go wypełnić pakiet planu ani pakiet hipotetyczny.
- **Weryfikacja:** Zestawy testowe spełniają swoje kontrakty, a wynikowa projekcja nie zastępuje braku potwierdzenia zerem ani nie przedstawia planu jako obserwacji.

<a id="u2-enforce-server-session-and-source-scope"></a>

### U2. Egzekwuj dostęp na podstawie sesji serwerowej i zakresu źródeł

- **Cel:** Panel pobiera i zwraca wyłącznie informacje, do których odczytu uprawniony jest bieżący syntetyczny właściciel.
- **Wymagania:** R3, R4. **Zależności:** U1.
- **Pliki (nowe):** `src/features/owner-dashboard/access.ts`, `src/features/owner-dashboard/read-dashboard.ts`, `src/features/owner-dashboard/read-dashboard.test.ts`.
- **Sposób realizacji:** Zastosuj KTD2/KTD3 na granicy funkcji wczytującej dane. Przyjmuj nagłówki żądania i zweryfikowany wybór daty; uprawnienia ustalaj wewnętrznie. Przed wywołaniem adaptera ograniczającego odczyt zastosuj uprawnienia do zakresu i rodziny źródeł. Buduj tylko dozwolone pola wyniku. W razie błędu źródła lub odczytu nie udostępniaj danych, których błąd dotyczy, ani wewnętrznej treści wyjątku.
- **Wzorce:** `src/app/(app)/demand-history/page.tsx` oraz przykłady obsługi sesji i dostępu z KTD2.
- **Scenariusze testowe:**
  - Pakiety nie są odczytywane przy braku sesji, niepoprawnej sesji, roli piekarza, koncie administratora bez przypisanych uprawnień ani przy błędzie uwierzytelniania. Po błędzie uwierzytelniania można ponowić próbę bez ujawniania wewnętrznej przyczyny.
  - Obejmuje AE3. Właściciel z ograniczonym dostępem widzi dozwolone dane sprzedaży, ale adapter nigdy nie odczytuje niedozwolonych źródeł. DTO wskaźnika zależnego od zastrzeżonego źródła jest identyczny z neutralnym wariantem braku danych i nie zawiera zastrzeżonej kwoty, wersji, końca okresu, liczebności ani podpisu.
  - Pakiety z innego zakresu dla tego samego dnia nie wpływają na żadną kwotę ani odwołanie do źródła. Jeśli inny właściciel otrzymał wcześniej pełny widok, po ponownym wczytaniu pojawia się wyłącznie wynik dla bieżącego właściciela.
  - Powtórzenie parametru daty, nieistniejąca data kalendarzowa ani próba wybrania zakresu lub źródła za pomocą parametrów żądania nie mogą poszerzyć dostępu. Zaakceptowana data bez danych daje pusty widok, a nie wynik z innego dnia.
- **Weryfikacja:** Asercje dotyczące wywołania adaptera z ograniczonym zakresem i asercje dotyczące zserializowanego wyniku potwierdzają niezależnie filtrowanie przy pobieraniu i przy prezentacji.

<a id="u3-render-the-polish-read-only-dashboard-and-prove-the-route"></a>

### U3. Wyświetl polskojęzyczny panel tylko do odczytu i sprawdź działanie trasy

- **Cel:** Właściciel może na telefonie lub komputerze sprawdzić wybrany dzień i dostępne dla niego dane potwierdzające wyniki.
- **Wymagania:** R1–R4. **Zależności:** U2.
- **Pliki:** Nowe: `src/app/(app)/owner-dashboard/page.tsx`, `src/features/owner-dashboard/components/OwnerDashboard.tsx`, `src/features/owner-dashboard/components/OwnerDashboard.module.css`, `src/features/owner-dashboard/components/OwnerDashboard.test.tsx`, `scripts/owner-dashboard-smoke.ts`, `src/tests/fixtures/owner-dashboard-smoke-users.ts`, `docs/verification/owner-dashboard.md`. Zaktualizuj `src/components/Header/index.tsx`, `package.json` i `docs/index.md` wyłącznie na potrzeby nawigacji, polecenia testu dymnego i odnośników do instrukcji użytkowania oraz wyników weryfikacji.
- **Sposób realizacji:** Użyj `PageLayout` i wspólnego szkieletu aplikacji. Dodaj polską etykietę demonstracji, wyraźnie wskaż datę i strefę czasową, dodaj odnośniki do danych źródłowych oraz osobne pola `Plan` / `Wykonanie w przykładzie`. Do wyboru daty użyj opisanego etykietą pola formularza GET, a dla wskaźników — statycznych kart lub wierszy z odpowiednią strukturą semantyczną. Rozróżnij odmowę dostępu, błąd uwierzytelniania z możliwością ponowienia, dzień bez danych i wyniki częściowe. Wykorzystaj CSS Modules, istniejące tokeny i zapytania medialne zgodnie z [zasadami projektowania interfejsu](../design-system.md#ui-design); stan musi pozostać czytelny bez koloru. Wyłącz pobieranie z wyprzedzeniem dla pozycji w nawigacji, tak jak w odnośniku FER. Nie dodawaj kontrolek zmieniających dane ani odnośników do surowych danych.
- **Wzorce:** `src/components/PageLayout/index.tsx`, `src/components/Header/index.tsx` oraz `scripts/demand-history-smoke.ts` jako przykład odizolowanego przebiegu testu na serwerze zbudowanej aplikacji z uwierzytelnianiem za pomocą ciasteczka.
- **Przygotowanie testu dymnego:** Zastosuj zabezpieczenie sprawdzające tymczasowe środowisko docelowe z `src/tests/fixtures/smoke-users.ts`. Tamten skrypt tworzy tylko jednego administratora, więc dla panelu przygotuj osobny skrypt tworzący jednorazowe konta: administratorów z pełnym dostępem, z ograniczonym dostępem i bez przypisanych uprawnień oraz piekarza. Przekaż nowo utworzone identyfikatory do procesu potomnego serwera w konfiguracji uruchomieniowej dostępnej tylko po stronie serwera, powiązanej z tą samą bazą danych, której jednorazowy charakter jawnie potwierdzono. Nie dobieraj ani nie zapisuj uprawnień na podstawie adresu e-mail i nie wpisuj na stałe identyfikatorów z bazy. Poza potwierdzonym środowiskiem izolowanym lub przy braku poprawnej konfiguracji uruchomieniowej odmawiaj dostępu jeszcze przed sprawdzeniem sesji. Opisz lokalną konfigurację przeglądarki dla tego samego sposobu uruchomienia w izolacji, bez rejestrowania danych logowania.
- **Scenariusze testowe:**
  - Obejmuje AE1 / AE2. Uprawniony użytkownik widzi dla domyślnej daty polską informację o syntetycznym charakterze przykładu, liczby z przyznanego zakresu i działające odwołania do źródeł na tej samej stronie. Pola planu i obserwacji są jednoznacznie rozróżnialne. Dzień bez danych, niepoprawna data i awaria dozwolonego źródła są odróżnialne od potwierdzonego zera dostępnego dla użytkownika.
  - Obejmuje AE3. Na jednorazowej instancji zbudowanej aplikacji wywołaj trasę bezpośrednio, kolejno jako użytkownik anonimowy, piekarz, syntetyczny administrator z pełnym dostępem i syntetyczny administrator z ograniczonym dostępem, a następnie się wyloguj. Sprawdź dozwolone wyniki i brak niedozwolonych znaczników w HTML i odpowiedziach na żądania nawigacji, także po pełnym odczycie i przy ponownym użyciu tych samych adresów URL. Kotwica zastrzeżonych danych źródłowych ma być nieobecna nawet przy bezpośrednim odwołaniu do niej. Potwierdź, że nie dodano interfejsu API AST ani operacji zapisu danych operacyjnych.
  - Sprawdź, czy trasa nie zwraca żadnych wskaźników przy braku lub niezgodności konfiguracji uruchomieniowej demonstracji i czy administrator bez uprawnień do danych testowych nie może odczytać wskaźników nawet w aktywnym środowisku izolowanym.
  - Sprawdź nawigację, wprowadzanie daty i odnośniki do źródeł przy użyciu klawiatury, zwracając uwagę na fokus. Na telefonie, tablecie, komputerze i przy dużym powiększeniu sprawdź czytelność wartości, informacji o pochodzeniu i stanów odmowy dostępu. Treść nie może wychodzić poza widok w poziomie, a żaden komunikat nie może opierać się wyłącznie na kolorze.
- **Weryfikacja:** W zbudowanej aplikacji działają zarówno zwykły odczyt, jak i obsługa odmowy. Dokumentacja weryfikacji opisuje faktycznie przeprowadzone próby i nigdy nie pokazuje danych logowania ani prywatnych znaczników poza jednorazowym środowiskiem testowym.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacji

Wyłącznie na etapie implementacji: uruchom `npm run test`, `npm run typecheck`, `npm run lint` i `npm run build`. Na potrzeby U3 dodaj `npm run test:owner-dashboard:production` i uruchamiaj je na instancji dostępnej przez interfejs pętli zwrotnej, po jawnym potwierdzeniu jej jednorazowego charakteru, wyłącznie z sesjami syntetycznymi. Panel nie dodaje trwałego zapisu ani integracji wymagających próby odtworzenia danych. Wyniki kontroli dostępności w przeglądarce dokumentuj osobno od wyników testu dymnego HTTP. Podaj dokładnie, które AE/AST sprawdzono, datę i SHA wersji źródłowej; odróżnij kontrole niewykonane od zakończonych powodzeniem. Weryfikacja nie potwierdza usuwania danych wrażliwych przez AI ani pochodzenia danych z rzeczywistego źródła operacyjnego.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Etapy U1–U3 dostarczają wymienione wskaźniki, przypadki kontrolne, dane potwierdzające wyniki i obsługę odmowy odpowiednią do zakresu uprawnień. Systemy opcjonalne pozostają poza rozwiązaniem, wartości nieznane pozostają nieznane, a plan syntetyczny nigdy nie zastępuje wyniku obserwacji z przykładu syntetycznego.
- W przewidzianym pliku z wynikami weryfikacji opisz przeprowadzone sprawdzenia i ich ograniczenia. W rejestrze zadań odwołuj się do nich dopiero wtedy, gdy są udokumentowane. Usuń eksperymentalne adaptery i porzucony kod pomocniczy testów. Wydanie na rzeczywistych danych pozostaje poza zakresem rezultatu.
