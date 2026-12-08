---
title: Trwały rejestr aktywności zakładu – plan
type: feat
date: 2026-12-08
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="persistent-site-activity---plan"></a>

# Trwały rejestr aktywności zakładu – plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Piekarz może ponownie otworzyć kartę syntetycznej partii i sprawdzić, które polecenia dotyczące aktywności rzeczywiście zatwierdzono, nawet po utracie odpowiedzi lub ponownym uruchomieniu aplikacji.
- **Środki:** Chronione strony aplikacji i po jednym strumieniu transakcyjnym na zakład w istniejącym, kontrolowanym przez nas środowisku testowym SQLite (KTD1–KTD4).
- **Podstawa:** [TASK-OBS-001](../projects/production-recording.md#task-obs-001) określa zakres dostawy; [EVT](../specs/production-records.md), [PRC](../specs/process-execution.md), [REC](../specs/recipes.md), [DEC-002](../decisions.md#dec-002) oraz [zasady zapewnienia jakości i bezpieczeństwa](../engineering-assurance.md#ass-integrity) określają zachowanie systemu i warunki wydania. Plan obejmuje tylko pierwszy etap prac na danych syntetycznych.
- **Warunki przerwania prac:** Przerwij, jeśli nie potwierdzono środowiska docelowego, adapter nie może wykonać całej operacji w jednej transakcji lub weryfikacja wymaga zmiany zatwierdzonego podziału danych albo dopuszczenia rzeczywistych danych. Nie osłabiaj po cichu gwarancji atomowości ani kontroli uprawnień.
- **Podział odpowiedzialności:** Wykonawca dostarcza i weryfikuje funkcje w wyznaczonym zakresie; zlecający odpowiada za wydanie i uzyskanie odrębnej zgody na ewentualne rzeczywiste użycie.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Opis

Dodaj chronioną listę i kartę syntetycznych partii z poleceniami tworzenia partii, rozpoczynania i kończenia aktywności, przechodzenia między fazami oraz zmiany liczby osób bez podawania ich tożsamości. Przy tworzeniu powiąż partię na stałe z istniejącą publikacją receptury. Po ponownym otwarciu pokaż wersjonowaną projekcję zatwierdzonej historii aktywności.

<a id="problem-frame"></a>

### Opis problemu

Publiczna mapa odtwarza proces na danych przykładowych. Rejestrator potrzebuje trwałego potwierdzenia zapisu: jeśli piekarz nie otrzyma odpowiedzi na jednym urządzeniu, musi móc sprawdzić na drugim, czy przejście między fazami zapisano w całości, bez ponawiania operacji.

<a id="actors"></a>

### Uczestnicy

- A1. Operator z kontem syntetycznym rejestruje partie i aktywności w zakładach, do których ma uprawnienia.
- A2. Osoba z syntetycznym kontem do odczytu może przeglądać udostępnione jej partie, ale nie może zapisywać zmian. Samo zalogowanie bez odpowiednich uprawnień nie daje dostępu do rejestratora.

<a id="key-decisions"></a>

### Kluczowe decyzje

- **DEC-002: jeden trwały, uporządkowany strumień na zakład, z atomowymi grupami zdarzeń polecenia i odtwarzaniem wyłącznie do granic pełnych poleceń** (decyzja uzgodniona w trakcie sesji i zatwierdzona przez użytkownika — zamiast osobnych strumieni dla partii lub jednego globalnego wybrano wspólną kolejność w zakładzie ze względu na współdzielone zależności, bez narzucania kolejności między niezależnymi zakładami). Dotyczy R1, R2, R6.

<a id="requirements"></a>

### Wymagania

**Trwałe potwierdzenie**

- R1. Zapisuj wersjonowane koperty zdarzeń według numerów sekwencyjnych nadawanych przez serwer w obrębie zakładu. Zdarzenia jednego polecenia muszą zajmować kolejne pozycje bez luk. Rozróżniaj czas wystąpienia i czas zapisu ([EVT-REQ-001](../specs/production-records.md#evt-req-001), EVT-REQ-004; EVT-AC-001/002).
- R2. Przed zatwierdzeniem całego polecenia wraz z pokwitowaniem sprawdź uprawnienia, oczekiwane wersje zależności i niezmienniki. Jeśli ten sam uprawniony użytkownik ponawia identyczne polecenie w tym samym zakładzie, zwróć pierwotne pokwitowanie, zanim odrzucisz żądanie z powodu nieaktualnej wersji; zmiana treści przy tym samym kluczu oznacza konflikt (EVT-REQ-008; EVT-AC-003/006/007).
- R3. Dopuszczaj wyłącznie działania inicjowane ręcznie, w potwierdzonym środowisku pod naszą kontrolą, przeznaczonym tylko na dane syntetyczne. Przy każdym odczycie, zapisie i udostępnieniu pokwitowania sprawdzaj po stronie serwera rolę, zakład i zakres widoku; symulacja pozostaje odizolowana (EVT-REQ-007; EVT-AC-006).

**Aktywność i karta partii**

- R4. Twórz nierozpoczętą partię na podstawie konkretnej dozwolonej publikacji i dodatniej planowanej liczby sztuk. Jeśli wyświetlasz planowaną masę, wylicz ją z utrwalonych danych bazowych (EVT-REQ-003; EVT-AC-001; REC-REQ-001/002, DEC-001 tylko w odpowiednim zakresie). Zachowaj identyfikator i wartości publikacji mimo późniejszej edycji lub ponownej publikacji.
- R5. Rejestruj nazwaną fazę lub zadanie, zakończenie tej aktywności, przejście między fazami w tej samej chwili oraz zmiany liczby osób na nieujemne wartości całkowite. Oddzielaj pracę wykonywaną w ramach fazy od czasu biernego oczekiwania. Anonimowy nakład pracy oznaczaj jako deklarowany; nie przedstawiaj go jako liczby różnych osób obecnych przy pracy ani jako przypisanego kosztu (EVT-REQ-004–006/010 w zakresie aktywności; EVT-AC-002/004/005/007/009 w odpowiednim zakresie; PRC-REQ-001/004/006–007; WRK-REQ-001).
- R6. Po ponownym otwarciu lub odświeżeniu udostępniaj migawkę tylko do odczytu, ograniczoną do uprawnionego zakresu i obejmującą wyłącznie pełne polecenia. Pokazuj osobno potwierdzoną historię, trwające aktywności, czas, który upłynął, i nakład pracy. Odczyt nie może niczego dopisywać ani służyć do wnioskowania o transferach, zajętości sprzętu czy rzeczywistym uzysku (EVT-REQ-009/014–015; EVT-AC-008/012/016 w odpowiednim zakresie).

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Obejmuje R1, R2, R5. O 08:45 przejście kończy autolizę i rozpoczyna fermentację w masie. Odczyt pokazuje oba zdarzenia albo żadne. Jeśli po zatwierdzeniu odpowiedź zaginie, ponowienie tego samego polecenia z odpowiednimi uprawnieniami zwraca to samo pokwitowanie bez dodatkowych zdarzeń, nawet po ponownym uruchomieniu.
- AE2. Obejmuje R1, R2, R3, R6. Dwóch użytkowników kończy tę samą aktywność, podając tę samą oczekiwaną wersję; jedno polecenie zostaje zatwierdzone, a drugie po ponownym sprawdzeniu kończy się konfliktem. Nowszy zapis dotyczący niezależnej partii nie unieważnia wersji pierwszej partii. Drugi zakład ma własną sekwencję; bez odpowiednich uprawnień nie można w nim skorzystać z karty, pokwitowania ani punktu odczytu pierwszego zakładu.
- AE3. Obejmuje R4, R5, R6. Utwórz partię z planem 20 sztuk na podstawie v1, opublikuj v2, a następnie ponownie otwórz kartę v1. Składanie ciasta przez jedną osobę przez 5 minut podczas fermentacji w masie daje 5 osobominut i nie kończy fermentacji; formowanie przez 10 minut przez jedną osobę, a potem przez 20 minut przez dwie osoby daje 50 osobominut.

<a id="scope-boundaries"></a>

### Granice zakresu

- Zakres nie obejmuje rzeczywistych kont ani danych, tożsamości poszczególnych pracowników, powiązania z realizacją zatwierdzonego planu, zapisów magazynowych, produkcyjnych KPI, automatycznego pobierania danych z urządzeń, zasad harmonogramowania ani decyzji dotyczących bezpieczeństwa żywności. Nie udostępniaj ogólnego interfejsu CRUD zdarzeń ani publicznego strumienia. Użycie ręcznej ścieżki poleceń na danych syntetycznych oznaczaj jako syntetyczne; nie jest to import symulacji MAP.
- **Do dalszych prac:** korekty (OBS-002), transfery i straty (OBS-003), rezerwacje zasobów (OBS-004), zaobserwowany uzysk, pełny kontekst obserwacji i raportowanie, komplet dowodów wymaganych do wydania na rzeczywistych danych, MAP LIVE i trwałe odtwarzanie zmiany w trybie REPLAY (MAP-002/003). Wykaż równoważność projekcji aktywności wyłącznie w izolacji; nie zmieniaj mechanizmu renderowania, schematu danych przykładowych, adaptera danych na żywo ani transportu. Postanowienia przywołanych kryteriów akceptacji dotyczące ilości, korekt i zasobów pozostają niezweryfikowane.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="assumptions"></a>

### Założenia

- Obszar roboczy będzie dostępny pod nazwą `/production-records`. Dane testowe będą obejmować dwa oznaczone zakłady, syntetyczne publikacje i osobno nadane uprawnienia operatora oraz osoby przeglądającej w obrębie zakładu. To lokalna lista dozwolonych dostępów, a nie model izolacji klientów ani produkcyjny model ról. Jedno uprawnienie może obejmować listę partii danego zakładu; karta partii dodatkowo zawęża ten widok. Administratorzy nie mają dostępu globalnego.
- W tym etapie określaj zakres oczekiwanej wersji przez jawny identyfikator partii; aktywności w partii mają stałe identyfikatory. Polecenia nie mają zależności między zakładami. Ogólny mechanizm wznawiania nie jest potrzebny: przy każdym uprawnionym odświeżeniu udostępniaj przewidzianą w DEC-002 alternatywę w postaci migawki, a w serwerowym modelu odczytu zachowuj pozycję pełnego polecenia dla danego zakresu.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Wykorzystaj istniejącą kontrolę własności pliku i wydzieloną transakcję zapisu.** W rewizji `fd00909` plik `src/payload.config.ts` korzysta z `src/db/sqlite.ts`; adapter otwiera wydzielone połączenie libSQL z `BEGIN IMMEDIATE` i zamyka je po zatwierdzeniu lub wycofaniu transakcji. Jest to zgodne z [izolacją transakcji w SQLite](https://www.sqlite.org/isolation.html). Dostosuj rejestrator do tego rozwiązania, zamiast dodawać sterownik, muteks, drugą bazę danych czy zmieniać globalnie adapter. Blokada zapisu pliku wymusza fizycznie kolejny zapis również dla niezależnych zakładów, ale nie określa między nimi kolejności w sensie biznesowym ani oczekiwanych wersji. Krótkie odczyty migawek mogą w tym środowisku testowym korzystać z tej samej obsługi transakcji, aby wyniki kilku zapytań były spójne; nigdy nie zmieniają stanu biznesowego. Sprawdź wprost odczyty i zapisy w tej samej sesji oraz obsługę przez adapter błędu braku sesji.
- KTD2. **Utrwalaj grupy i koperty zdarzeń wyłącznie przez dopisywanie, zamiast zapisywać modyfikowalne migawki.** Do rekordu polecenia należą `(site, actor, requestKey)`, wersjonowany kanoniczny odcisk treści oraz niezmienne pokwitowanie z identyfikatorami zdarzeń i obiema granicami sekwencji włącznie. Zdarzenia mają unikatowe identyfikatory i unikatowe pary `(site, sequence)` oraz wskazują swoją grupę. Punktem wyjścia przy przydzielaniu pozycji jest koniec ostatniej zatwierdzonej grupy wybranego zakładu, początkowo zero; pozycje są zużywane dopiero przy zatwierdzeniu. Zatwierdzaj razem grupę, wszystkie zdarzenia i pokwitowanie. Rewizja każdej partii objętej poleceniem rośnie raz na polecenie i wynika z zatwierdzonej historii partii, a nie z ostatniej pozycji zakładu. Dodaj indeksy dla odczytów według zakładu i grupy oraz zakładu i partii. Integralność zapewniają transakcja z blokadą i ograniczenia bazy, a nie pamięć procesu. Utrzymuj niewielki rejestr syntetyczny; nie dodawaj pamięci podręcznej projekcji, skrzynki nadawczej ani asynchronicznego zapisu, dopóki pomiary nie wykażą takiej potrzeby.
- KTD3. **Sprawdzaj sesję, rolę, zakład i publikację po stronie serwera.** Wspólne logowanie służy wyłącznie do nawigacji. Wzoruj się na `src/features/quality-journal/access.ts` przy potwierdzaniu kanonicznego pliku lokalnego, prywatnego katalogu i bazy pod naszą kontrolą oraz uprawnień żądania powiązanych z transakcją. Przed dostępem do pokwitowania lub historii ponownie sprawdź środowisko docelowe, bieżącego użytkownika i jego uprawnienia w tej samej aktywnej transakcji. Zastosuj ten sam wzorzec nieprzezroczystego uprawnienia usługi i jawnej kontroli dostępu w Local API. Ukryj nowe kolekcje w panelu administracyjnym i zablokuj dostęp ogólny, aktualizowanie oraz usuwanie; wykaż, że mechanizmy przechwytujące odrzucają również próby obejścia zabezpieczeń przez usługę aplikacji. Piekarz z listy uprawnionych może wykonywać operacje, a administrator z tej listy może przeglądać dane, zgodnie z istniejącym wzorcem syntetycznym i bez globalnej zmiany uprawnień. Ustalaj zakład i zakres udostępnionych partii na serwerze; identyfikatory w żądaniu służą do wyboru danych i nie poświadczają uprawnień. Ogranicz zakres każdego wyszukiwania i sprawdź dostęp do danych partii przed zwróceniem jakiegokolwiek pokwitowania, również w razie niezgodności. Użyj istniejącej kontroli dostępu do kolekcji publikacji i przed wyborem według dokładnego identyfikatora sprawdź listę publikacji syntetycznych dozwolonych dla danego zakładu. Nie przyjmuj od klienta tożsamości wykonawcy, źródła ani utrwalonych wartości receptury.
- KTD4. **Udostępniaj jedną migawkę ograniczoną do danego zakresu, bez przesyłania przyrostów.** Odtwarzaj stan z zatwierdzonych grup w kolejności sekwencji; przed udostępnieniem projekcji sprawdź wersję, rozmiar, kolejność i powiązania. W tej samej migawce odczytaj spójnie ostatnią zatwierdzoną pozycję odpowiedniego zakładu i dane partii. Wewnętrzny punkt odczytu wiąże zakład, widok, bieżący zakres uprawnień i ostatnią pozycję pełnego polecenia; w DTO dla klienta nie ujawniaj surowych liczników zakładu, identyfikatorów innych partii ani ukrytych aktywności. Nigdy nie traktuj punktu odczytu od klienta jako podstawy dostępu. Przerwana lub wyparta przez nowszą odpowiedź nie narusza ostatniego potwierdzonego stanu; świeża, autoryzowana migawka zastępuje ten stan, a nie scala się z nim. Zmiana zakresu wymaga nowej migawki; całkowita utrata dostępu wymaga wyczyszczenia poprzednich chronionych danych. Lokalny licznik czasu służy tylko do wyświetlania, korzysta z zatwierdzonego czasu rozpoczęcia i nie może generować zdarzeń.
- KTD5. **Zachowuj pierwotną intencję polecenia mimo problemów z dostarczeniem.** Sprowadzaj zweryfikowane polecenie do postaci kanonicznej, uwzględniając rodzaj, cel, czas wystąpienia, oczekiwaną rewizję i treść istotną dla operacji. Gdy wynik dostarczenia jest niepewny, zachowaj ten sam klucz i treść; przy automatycznym ponowieniu nigdy nie aktualizuj oczekiwanej wersji. Przed porównaniem odcisków treści ponownie sprawdź uprawnienia. Rozróżniaj błędne dane wejściowe, odmowę dostępu, konflikt reguł domenowych oraz niedostępny lub niepotwierdzony magazyn danych. Gdy blokada zapisu bazy uniemożliwia operację, zastosuj ograniczone ponawianie w nowej transakcji lub zwróć wyraźną informację o możliwości ponowienia; nie zgłaszaj fikcyjnego konfliktu wersji ani sukcesu. Nowe pokwitowanie zwróć dopiero po pomyślnym zatwierdzeniu. Błąd odczytu po uwierzytelnieniu nie oznacza pustej listy partii.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

**Przepływ danych przy zapisie:** akcja uwierzytelniona za pomocą ciasteczka → kontrola własności środowiska docelowego i dostępu do zakładu → transakcja z blokadą, ponownym sprawdzeniem wykonawcy i wyszukaniem pokwitowania w dozwolonym zakresie → przypisana publikacja lub odtworzenie bieżącego stanu partii → dopisanie grupy polecenia i kopert zdarzeń → zatwierdzenie → pokwitowanie → odświeżenie migawki po sprawdzeniu uprawnień.

**Możliwe wyniki zapisu:** odmów dostępu przed ujawnieniem historii; przy uprawnionym powtórzeniu identycznego polecenia zwróć pierwotne pokwitowanie; zgłoś konflikt przy zmienionej treści lub nieaktualnej wersji partii objętej poleceniem; w pozostałych przypadkach dopisz wszystkie zdarzenia albo wycofaj transakcję. Przy niejednoznacznej odpowiedzi ustal rzeczywisty wynik zamiast tworzyć drugie polecenie.

**Cykl życia aktywności:** utworzenie partii bez aktywności → rozpoczęcie nazwanej fazy lub zadania → trwanie aktywności bez zmiany liczby osób lub z kolejnymi zmianami wyznaczającymi przyległe odcinki czasu → zakończenie. Przejście kończy poprzednią fazę i rozpoczyna następną w tej samej chwili. Praca wykonywana w ramach fazy nie zamyka tej fazy. Zakończenie nie może poprzedzać rozpoczęcia ani ostatniej granicy odcinka; odrzucaj zmiany liczby osób naruszające chronologię danej operacji, zamiast nadpisywać potwierdzone odcinki.

**Struktura zapisu:** zakład → uporządkowane grupy poleceń → kolejne pozycje zdarzeń bez luk; każde zdarzenie wskazuje partię, której dotyczy, i w stosownych przypadkach aktywność. Zdarzenie utworzenia partii utrwala konkretną publikację i wyprowadzoną z niej podstawę planowanych ilości. Identyfikator pokwitowania jest niezależny od identyfikatora zdarzenia.

**Przepływ danych przy odczycie:** zakres listy lub karty w obrębie jednego zakładu → jeden obraz zatwierdzonych danych → odtworzenie stanu z pełnych grup według sekwencji → odfiltrowany DTO i wewnętrzny punkt odczytu. W przypadku nieznanego schematu lub niespójnej grupy zwróć błąd źródła danych, zamiast pomijać dane lub pokazywać je częściowo.

<a id="baseline-and-impact"></a>

### Stan wyjściowy i wpływ zmian

- `src/features/auth/session.server.ts` sprawdza zalogowanie, ale nie uprawnienia do rejestratora. `src/features/quality-journal/access.ts` sprawdza również skonfigurowany URL adaptera i ponownie odczytuje rolę w transakcji. Wykorzystaj tę kontrolę dostępu, ale nie przejmuj znaczenia `expectedHead` z dziennika: ostatnia pozycja zakładu nie jest wersją partii.
- `src/collections/recipes.ts` zawiera już niezmienne `Publications` z `versionKey`, grupą odbiorców i utrwaloną migawką; piekarz widzi publikacje przeznaczone dla piekarzy. `src/features/recipes/scaling.ts` wykonuje obliczenia na podstawie tej migawki z dotychczasową precyzją. Nie wyszukuj najnowszej receptury przy ponownym otwarciu karty ani nie rozszerzaj dostępu do odczytu publikacji.
- W skonfigurowanych kolekcjach nie ma rejestratora. Istniejące `src/migrations/index.ts`, `scripts/migrate.mjs`, integracja dziennika jakości i `scripts/quality-journal-smoke.ts` dostarczają wzorców migracji, środowiska testowego i weryfikacji, ale nie dowodzą działania OBS. Zmiany schematu mogą tylko dodawać nowe elementy; pozostaw bez zmian edycję receptur, wspólne logowanie i działanie publicznej MAP. Uprawnienie syntetyczne zawiera identyfikatory kont, aby można było ustalić pochodzenie wpisu na potrzeby audytu, a nie identyfikować pracowników w odcinkach pracy.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-recorder-command-semantics-and-card-projection"></a>

### U1. Znaczenie poleceń rejestratora i projekcja karty

- **Cel:** Zdefiniować wersjonowany kontrakt obejmujący wyłącznie aktywności oraz deterministyczną projekcję.
- **Wymagania:** R1, R4–R6. **Zależności:** brak.
- **Pliki:** Utwórz `src/features/production-records/schema.ts`, `src/features/production-records/projection.ts`, `src/features/production-records/commands.ts`, `src/features/production-records/projection.test.ts`.
- **Sposób realizacji:** Zastosuj ścisłe schematy poleceń i zapisanych zdarzeń. Podawaj jawnie typ `phase`/`task`, czas wystąpienia z przesunięciem względem UTC, osobno utrwalany czas zapisu na serwerze oraz klasyfikację według PRC (aktywność czynna, bierna lub pomocnicza). Przy pracy czynnej początkowa liczba osób domyślnie wynosi jeden; przy aktywności biernej może wynosić zero. Przy odtwarzaniu stanu wyznaczaj zamknięte odcinki i czas ich trwania ze znaczników czasu, niezależnie od bieżącego wskazania zegara. Przy wyświetlaniu trwających aktywności jawnie podawaj moment, na który obliczane są wartości. Wskazuj braki w kontekście i odróżniaj plan od obserwacji.
- **Wzorce:** `src/features/recipes/scaling.ts` dla utrwalonych danych wejściowych i `src/features/quality-journal/projection.ts` dla widoku obliczanego bez efektów ubocznych; nie przejmuj topologii ani kontraktów importu specyficznych dla MAP.
- **Scenariusze testowe:**
  - Obejmuje AE3. Sprawdź 45 minut autolizy bez stałego zaangażowania pracownika, 5 osobominut składania podczas fermentacji w masie oraz 50 osobominut formowania przy zmieniającej się liczbie osób. Uwzględnij 30 minut przy dwóch osobach → 60 osobominut.
  - Przedział 23:00–01:00 przy tym samym przesunięciu względem UTC daje 120 minut. Niezależne zdarzenie zgłoszone z opóźnieniem zachowuje czas wystąpienia i nie zmienia kolejności sekwencji.
  - Odrzuć zakończenie bez rozpoczęcia, powtórne rozpoczęcie tego samego przebiegu, zakończenie przed rozpoczęciem lub przed ostatnią zmianą liczby osób, ułamkową lub ujemną liczbę osób i aktywność bez nazwy; żaden z tych przypadków nie tworzy zdarzeń.
  - Porównaj w pamięci znormalizowane dane aktywności wprowadzone ręcznie z równoważnymi danymi syntetycznymi. Potwierdź zgodność projekcji aktywności i nakładu pracy, odrębność równoległych deklaracji oraz brak fikcyjnych transferów, stanu sprzętu czy rzeczywistego uzysku.
- **Weryfikacja:** Wersjonowane koperty dają deterministyczne wyniki; nieprawidłowa kolejność i nieznane wersje nie mogą prowadzić do wyświetlenia częściowego widoku.

<a id="u2-persist-command-groups-and-enforce-scoped-access"></a>

### U2. Utrwalanie grup poleceń i egzekwowanie zakresu dostępu

- **Cel:** Zatwierdzać i odczytywać pełne grupy w potwierdzonej docelowej bazie SQLite.
- **Wymagania:** R1–R4, R6. **Zależności:** U1.
- **Pliki:** Utwórz `src/collections/production-records.ts`, `src/features/production-records/access.ts`, `src/features/production-records/service.ts`, `src/tests/production-records.integration.test.ts` oraz kolejną migrację rozszerzającą schemat w `src/migrations/`; zaktualizuj `src/migrations/index.ts`, `src/payload.config.ts` i `payload-types.ts`.
- **Sposób realizacji:**
  1. Zarejestruj kolekcje grup i zdarzeń oraz ograniczenia zgodnie z KTD2. Każde wywołanie podlegające kontroli dostępu powiąż z transakcją i uprawnieniem o określonym zakresie zgodnie z KTD3; odrzuć je, jeśli sesji transakcji nie ma lub jest zamknięta.
  2. Przy tworzeniu partii ustal i utrwal identyfikator dozwolonej publikacji, jej etykietę i wersję oraz obliczoną podstawę ilościową. Zapisz planowaną liczbę sztuk jako liczbę całkowitą; jeśli zapisujesz obliczoną masę w gramach, użyj kanonicznej reprezentacji DEC-001 z istniejącego mechanizmu skalowania, a nie arytmetyki zmiennoprzecinkowej JS.
  3. Dodaj wersjonowany odczyt zgodnie z KTD4 i klasyfikuj błędy zgodnie z KTD5. Wykonaj podstawowy test migracji zarówno na kontrolowanej przez nas kopii stanu wyjściowego, jak i w świeżym środowisku testowym. Nie uruchamiaj resetów środowiska testowego ani migracji na niepotwierdzonych bazach.
- **Wzorce:** `src/features/quality-journal/access.ts`, `src/features/quality-journal/service.ts`, `src/tests/quality-journal.integration.test.ts` i `src/db/sqlite.ts`.
- **Scenariusze testowe:**
  - Obejmuje AE1. Wywołaj awarię po wstawieniu pierwszego zdarzenia, ale przed zatwierdzeniem pokwitowania i grupy; po wycofaniu transakcji niezależny odczyt nie znajduje żadnego z obu zdarzeń ani pokwitowania, a pozycja i rewizja pozostają bez zmian. Ponowienie z tym samym kluczem zatwierdza oba zdarzenia na kolejnych pozycjach. Odczyt rozpoczęty w trakcie zapisu pokazuje kompletny stary albo nowy stan lub zwraca błąd umożliwiający ponowienie; nigdy nie pokazuje tylko jednego zdarzenia z pary.
  - Obejmuje AE2. Zsynchronizuj dwa niezależne połączenia SQLite lub procesy aplikacji na tej samej rewizji partii. Wstrzymaj pierwszego zapisującego z zajętą blokadą, zaobserwuj w drugim rywalizację o blokadę, zwolnij pierwszego i pozwól drugiemu podjąć kolejną próbę z niezmienioną intencją; drugie polecenie kończy się konfliktem i nie zużywa dodatkowej pozycji. W osobnym teście wyścigu zapisy dwóch niezależnych partii zostają zatwierdzone na różnych pozycjach, mimo że polecenia nadal podają rewizje partii sprzed wyścigu.
  - Użyj tego samego klucza w dwóch zakładach objętych uprawnieniami oraz na kontach dwóch różnych uprawnionych autorów; potwierdź niezależność zakresów klucza. Spróbuj użyć cudzej partii, publikacji lub punktu odczytu, uzyskać dostęp po cofnięciu uprawnienia, zmianie roli lub bez uwierzytelnienia oraz wykonać zapis z konta tylko do odczytu; sprawdź, że dane nie zostały ujawnione, a rejestr i pokwitowania nie uległy zmianie. Zmieniona treść z tym samym kluczem skutkuje konfliktem dopiero po sprawdzeniu uprawnień.
  - Jako zalogowany administrator lub operator bez uprawnienia usługi spróbuj wykonać operacje CRUD na używanych tabelach przez ogólny interfejs REST lub Local API; oczekiwana jest odmowa. Próby symulacji lub importu, nieprawidłowa publikacja lub wersja robocza, niewłaściwa baza i brak transakcji muszą blokować operację. Sprawdź, że ponowne zwrócenie pokwitowania nie powtarza skutków publikacji ani polecenia.
  - Obejmuje AE3. Przypisz v1, następnie zmień recepturę i opublikuj v2; nowy odczyt nadal pokazuje v1 i jej planowaną ilość. Migracja rozszerzająca schemat zachowuje istniejącą publikację i chronione rekordy stanu wyjściowego.
- **Weryfikacja:** Niezależny odczyt z bazy potwierdza pozycje, wersje, pokwitowania i obie partycje zakładowe; żaden test nie opiera dowodu zachowania przy wyścigu na repozytorium w pamięci ani na jednym połączeniu.

<a id="u3-protected-synthetic-batch-workspace"></a>

### U3. Chroniony obszar pracy z partiami syntetycznymi

- **Cel:** Umożliwić korzystanie z rejestratora w wyznaczonym zakresie bez panelu Payload Admin.
- **Wymagania:** R2–R6. **Zależności:** U2.
- **Pliki:** Utwórz `src/app/(app)/production-records/page.tsx`, `src/app/(app)/production-records/[siteId]/[batchId]/page.tsx`, `src/features/production-records/record.actions.ts`, `src/features/production-records/record.actions.test.ts`, `src/features/production-records/BatchCard.tsx` i `src/features/production-records/BatchCard.module.css`.
- **Sposób realizacji:** Użyj wspólnego logowania z bezpieczną ścieżką powrotu. Odczyty wykonuj na serwerze w zakresie danego żądania, a operacje realizuj przez akcje rejestratora. Nie współdziel ani nie przechowuj chronionych projekcji w pamięci podręcznej klienta lub serwera wspólnej dla różnych użytkowników lub zakładów. Przy każdej operacji pokazuj zakład i partię. Wyświetlaj opisy stanów po polsku, publikację, planowaną liczbę sztuk, trwającą aktywność i czas od jej rozpoczęcia, historię oraz nakład pracy; brak informacji o sprzęcie lub rzeczywistych ilościach oznaczaj jako `Brak danych`. Udostępnij pięć poleceń wyłącznie operatorom. Aktualizuj dane dopiero po potwierdzeniu; przy przerwie w połączeniu bez przeładowania strony zachowuj pierwotny klucz i treść oczekującego polecenia. Po przeładowaniu strony pobierz potwierdzoną historię i nie generuj po cichu zastępczego polecenia; odróżniaj niepotwierdzone zgłoszenia od zatwierdzonej historii.
- **Wzorce:** `src/features/auth/session.server.ts`, `src/features/quality-journal/journal.actions.ts`, [system projektowy](../design-system.md).
- **Scenariusze testowe:**
  - Uprawniona osoba z dostępem do odczytu może ponownie otworzyć znaną kartę, ale nie widzi kontrolek zapisu; bezpośrednia próba zmiany również kończy się odmową. Wejście bez zalogowania przez odsyłacz do konkretnej strony prowadzi do wspólnego logowania; w sesjach bez uprawnień lub z dostępem do niewłaściwego zakładu nie widać danych partii ani receptur.
  - Obejmuje AE1, AE3. Na karcie syntetycznej wprowadź kolejno: autoliza → fermentacja w masie ze składaniem → formowanie. Otwórz ponownie historię i sprawdź, że karta zachowała v1. Po utracie odpowiedzi stan pozostaje niepotwierdzony do czasu ponowienia tego samego polecenia lub odczytu po sprawdzeniu uprawnień. Nieudane odświeżenie nie może pokazywać sukcesu ani pustych danych.
  - Na telefonie i tablecie sprawdź obsługę klawiaturą i widoczność fokusu, duże i opisane przyciski akcji, czytelność błędów oraz rozróżnialność stanów ładowania, braku danych i oczekiwania na potwierdzenie. Potwierdź, że licznik na ekranie odmierza czas bez zapisów w rejestrze. Rozpoczęcie aktywności oznaczonej `Wypiek` nie dostarcza informacji o zajętości sprzętu ani rzeczywistych ilościach.
- **Weryfikacja:** Odczyt i zapis w aplikacji po zalogowaniu są zgodne z kontraktem integracyjnym; pola kontrolowane przez klienta nie mogą decydować o dostępie do magazynu danych, roli ani zakładu.

<a id="u4-fault-and-restart-evidence-on-the-built-app"></a>

### U4. Weryfikacja zbudowanej aplikacji w razie awarii i ponownego uruchomienia

- **Cel:** Wykazać integralność danych i skuteczność kontroli dostępu za pomocą niezależnych procesów i rzeczywistych tras aplikacji uwierzytelnianych ciasteczkiem.
- **Wymagania:** R1–R6. **Zależności:** U2, U3.
- **Pliki:** Utwórz `scripts/production-records-smoke.ts`, `docs/verification/production-recording.md` i `docs/architecture/production-recording.md`; w `package.json` dodaj ukierunkowany test podstawowy, a w `docs/projects/production-recording.md#task-obs-001` odnotuj wyłącznie zweryfikowany wynik.
- **Sposób realizacji:** Użyj kontrolowanego przez nas katalogu tymczasowego, zbudowanego serwera dostępnego na interfejsie pętli zwrotnej, syntetycznych uprawnień i danych testowych do migracji. Moment awarii kontroluj w środowisku testowym, a nie przez dostępny z zewnątrz produkcyjny punkt końcowy do wywoływania awarii. Zapisuj skróty lub liczebności oraz stałe pola pokwitowań, bez sekretów kont ani surowych ciasteczek. W czasie niedostępności pozostaw akcje niepotwierdzone; zanim ponownie wprowadzisz polecenie, ustal jego wynik na podstawie historii dostępnej zgodnie z uprawnieniami. Ponowne uruchomienie na pierwotnym pliku i odtworzenie z niezależnie zweryfikowanej kopii traktuj jako dwa odrębne dowody.
- **Wzorce:** `scripts/quality-journal-smoke.ts` i `scripts/production-plans-smoke.ts` pokazują, jak korzystać z kontrolowanego środowiska docelowego, ciasteczka i niezależnego odczytu.
- **Scenariusze testowe:**
  - Obejmuje AE1. Po niezależnym zaobserwowaniu zatwierdzenia przerwij dostarczenie odpowiedzi. Zwiększ rewizję tej samej partii osobnym uprawnionym poleceniem. Zatrzymaj pierwotny serwer, uruchom nowy proces na tym samym pliku i wyślij pierwotny klucz i treść żądania w nowej sesji z odpowiednimi uprawnieniami. Sprawdź, że mimo nowszej wersji partii identyfikatory zdarzeń, granice sekwencji, pierwotna rewizja i czas zapisu są identyczne; następnie potwierdź konflikt przy zmienionej treści. W osobnym teście przerwij proces po wstawieniu jednego zdarzenia, ale przed zatwierdzeniem, i wykaż, że nic nie zostało utrwalone.
  - Obejmuje AE2. Uruchom dwa uwierzytelnione zapisy z różnymi kluczami przy tej samej rewizji i sprawdź, że zatwierdzono dokładnie jedną zmianę kończącą aktywność. Przeprowadź scenariusze z niezależnymi partiami i z drugim zakładem na tym samym pliku SQLite, aby odróżnić szeregowanie zapisów od zasad podziału danych na partycje.
  - Sprawdź dostęp do stron, akcji i bezpośrednio do warstwy zapisu bez logowania, z niewłaściwą rolą, po cofnięciu uprawnień i dla niewłaściwego zakładu, również z przejętymi lub nieaktualnymi identyfikatorami odczytu. Migawki sprzed próby i po niej mają wykazać brak nieuprawnionych zmian. Publiczna MAP nadal korzysta wyłącznie z danych przykładowych i nie może odczytywać ani zmieniać rekordów OBS.
  - Odtwórz zweryfikowaną kopię zapasową SQLite w innym, potwierdzonym i odizolowanym środowisku z odpowiadającą mu konfiguracją syntetycznych uprawnień; niezależnie sprawdź pochodzenie danych z v1, kompletność przejścia, historię w granicach uprawnień i możliwość ponownego uzyskania pokwitowania. Samego restartu na tym samym pliku nie uznawaj za test wykonania i odtworzenia kopii zapasowej.
- **Weryfikacja:** Osobno udokumentuj wykonane testy jednostkowe, integracyjne, testy HTTP zbudowanej aplikacji, testy w przeglądarce i test odtworzenia z kopii. Dla każdego dowodu podaj SHA i środowisko; wymień niepowodzenia i pominięcia, nie zmieniając statusu odroczonych zadań na bardziej zaawansowany.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

- Kontrole stanu wyjściowego i regresji dla implementacji: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, `npm run security`. Sprawdź, czy mechanizm uruchamiania testów integracyjnych wybiera nowy plik testowy. Za pomocą istniejących testów integracyjnych receptur i testów dziennika jakości sprawdź, czy dotychczasowe ścieżki dostępu i zapisu nadal działają bez zmian.
- Po zbudowaniu aplikacji uruchom planowane `npm run test:production-records:production` na wyraźnie potwierdzonym środowisku jednorazowym. Uwzględnij izolację MAP, kontrole w przeglądarce z U3 oraz odczyt po odrzuconych i przerwanych akcjach. Nie wywołuj awarii ani nie wykonuj resetów na zwykłej bazie deweloperskiej ani na rzeczywistej bazie.
- Odnotuj dokładnie, które postanowienia EVT-AC-001–009/012/016 i przywołanych wymagań PRC/WRK zostały sprawdzone. Wskaż wyłączone postanowienia dotyczące korekt, zasobów, ilości, kontekstu i pracy na żywo, zamiast uznawać całe kryteria za spełnione. Do ASS-004 przypisz wyłącznie właściwe dowody z prób awarii na danych syntetycznych. P0/P1 oraz wszelkie mające zastosowanie P2 i przeglądy prawne lub operacyjne pozostają odrębnymi warunkami wydania.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- U1–U4 przechodzą właściwe dla nich kontrole, a dokumentacja wyników określa klasę środowiska docelowego, rewizję kodu, wynik i wszelkie pominięte kontrole. Niczego nie oznaczaj jako potwierdzone bez przeprowadzenia testu.
- Operator z kontem syntetycznym może utworzyć partię, wykonać przejście między fazami, zmienić liczbę osób i ponownie otworzyć tę samą kartę powiązaną z konkretną publikacją. Osoba z dostępem do odczytu widzi tylko udostępniony jej zakres. Po wycofaniu transakcji, przekroczeniu czasu oczekiwania, restarcie i przy rywalizujących zapisach grupy pozostają kompletne, a pierwotne pokwitowanie można odzyskać bez powielania skutków polecenia.
- Nie ma ogólnej trasy zapisu, awaryjnego resetu, punktu końcowego do wywoływania awarii podczas działania aplikacji, ścieżki dla rzeczywistych danych, nowej decyzji globalnej ani zmian w publicznej demonstracji MAP. Usuń pozostałości porzuconych prób i stan tymczasowy. Aktualizuj status zadań w repozytorium na podstawie dowodów; szersze prace OBS/ASS/MAP pozostają niezrealizowane.
