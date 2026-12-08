---
title: Deterministyczna mapa przepływu — plan
type: feat
date: 2026-12-04
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task-and-capability-spec
execution: code
---

<a id="deterministic-flow-map---plan"></a>

# Deterministyczna mapa przepływu — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Demonstrator potrafi odtworzyć przykładową produkcję chleba, wyjaśnić oczekiwanie i straty oraz przekazać identyczny przebieg drugiej osobie przez plik JSON.
- **Środki:** Odtwarzanie odizolowanych zestawów testowych, znormalizowana projekcja oraz natywny diagram SVG z równoważną, dostępną listą (KTD1–KTD6).
- **Dokumenty rozstrzygające:** `docs/product-plan.md` → `docs/projects/flow-map.md#task-map-001` → `docs/specs/flow-map-demo.md` i wskazane tam specyfikacje wspólne → `docs/decisions.md`, `docs/engineering-assurance.md`, `docs/design-system.md`. Plan nie zmienia znaczenia funkcji ani stanu zadania.
- **Tryb realizacji:** Całe TASK-MAP-001 stanowi jedną całość; najpierw należy określić, jak wykazać wymagane zachowanie. Punkt wyjścia: `2ba361e59a5a399face334c9ab3e00b397c01723`, gałąź `feat/deterministic-flow-map`. Dokument nie upoważnia do implementacji ani wydania w sesji planowania; późniejszy wykonawca potrzebuje odrębnej zgody na implementację.
- **Warunki zatrzymania prac:** Przerwać, jeśli konieczny okaże się odczyt lub zapis rzeczywistych danych produkcyjnych, rozstrzygnięcie kolejności zdarzeń w trwałym strumieniu EVT, wprowadzenie nowej reguły produkcji lub wyjście poza zakres demonstracji. Brak dowodu z uruchomienia uniemożliwia zakończenie prac, ale nie rozpoczęcie implementacji zaplanowanych zmian.
- **Odpowiedzialność za zakończenie:** Wykonawca dostarcza wyniki weryfikacji U1–U7; właściciel repozytorium ocenia dowody wymagane do wydania. Nie oznacza to zgody na użycie danych rzeczywistych.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

W TASK-MAP-001 użytkownik może odtworzyć scenariusze A/B/C/D na jednej mapie lub równoważnej liście i przekazać przebieg w pliku JSON. Geometria wpływa wyłącznie na prezentację. Demonstracja działa bez zaplecza obsługującego rzeczywiste zdarzenia.

<a id="problem-frame"></a>

### Opis problemu

Piekarz i właściciel potrzebują czytelnego przykładu zależności procesu, wspólnego pieca i strat. Sama animacja nie pozwala odróżnić potwierdzonego transferu od trwającej fermentacji ani uzasadnić ilości i nakładu pracy.

<a id="requirements"></a>

### Wymagania

Poniższe powiązania pozwalają prześledzić pochodzenie wymagań; nie stanowią drugiej specyfikacji. Wiążący opis zachowania w języku polskim znajduje się w dokumentach źródłowych pod wskazanymi identyfikatorami.

**Dane testowe i odtwarzanie**

- R1. Demonstrator wybiera scenariusz A/B/C/D i ziarno generatora albo otwiera kompletny wersjonowany JSON, uzyskując ten sam uporządkowany przebieg. Wymaganie wyznacza sposób realizacji MAP-REQ-001/004, MAP-AC-001/004; izolację danych syntetycznych określają SCN-REQ-001 i EVT-REQ-007.
- R2. Uruchomienie, pauza, pojedynczy krok, restart oraz 1×/60× zmieniają wyłącznie odtwarzanie, nie czasy i wyniki domenowe. MAP-REQ-002, MAP-AC-002.
- R3. Równoważne dane manual/simulation dają po normalizacji te same stany, bilans i osobominuty. MAP-REQ-003/016, MAP-AC-003; EVT-REQ-001/009, PRC-REQ-001–005/007, STK-REQ-001, ECO-REQ-001.

**Prezentacja i spójność danych**

- R4. Dwa deterministyczne szablony obsługują wymagany graf, zachowując pozycje i krawędzie podczas zmian stanu. MAP-REQ-005/006, MAP-AC-005/006.
- R5. Jedna mapa i alternatywna lista pokazują tę samą projekcję, kwalifikację braków, partie, jednostki i rzeczywiście zadeklarowaną obsadę. MAP-REQ-007/014/016, MAP-AC-007/013.
- R6. Ruch odpowiada tylko potwierdzonym transferom danych testowych; pasywność i bezczynność go nie tworzą. MAP-REQ-008, MAP-AC-008.
- R7. Zmiana skali, przesuwanie i dopasowanie widoku, szczegóły, droga partii i filtry partii/produktu/zmiany są dostępne bez edycji danych domenowych. MAP-REQ-009/010, MAP-AC-006/007/009.
- R8. Informacje pozostają dostępne przy obsłudze klawiaturą z widocznym fokusem, na telefonie, tablecie i komputerze, przy powiększeniu oraz po zatrzymaniu lub ograniczeniu animacji. MAP-REQ-010, MAP-AC-009; `docs/design-system.md#ui-accessibility`.
- R9. Źródło SYMULACJA, wersja/czas projekcji, czas ostatniego zdarzenia i odrębne potwierdzenie odczytu pozostają widoczne. MAP-REQ-011/017, MAP-AC-010/015 mają tu zastosowanie wyłącznie do danych syntetycznych; demonstracja nie wprowadza dostępu do chronionych źródeł.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

| Przykład | Wymagany obserwowalny wynik | Powiązanie ze specyfikacją |
|---|---|---|
| A | Surowce → mieszanie → autoliza → fermentacja → dzielenie → formowanie → garowanie → piec → chłodzenie → sklep; wszystkie czasy przykładowe | MAP-AC-004 |
| B | Dwie partie po 12 szt., różne początki, wspólny piec 20 szt., jawne oczekiwanie drugiego wsadu; brak pojemności daje niezweryfikowane ograniczenie | MAP-AC-004; PRC-AC-003 |
| C | 20 kg wejścia, strata 0,5 kg, 19,5 kg pozostałości; droga odpadu i przyczyna bez podwójnego odjęcia straty | MAP-AC-004/008; STK-AC-003 |
| D | Przy braku obsady pasywny etap nadal trwa, a gotowa praca aktywna czeka | MAP-AC-004; PRC-AC-001/006 |
| Praca wspólna | 30 min jednej wspólnej pracy, jawny podział 50/50 → 15+15 osobominut; bez podziału koszt nieuzgodniony | MAP-AC-003/013; ECO-REQ-001 |
| Dane do testu geometrii | 8+ etapów, 2 korzenie surowców, złączenie, rozgałęzienie sklep/odpad, 2 równoległe partie i wiele rzędów/stref | MAP-AC-005 |

<a id="scope-boundaries"></a>

### Granice zakresu

Zakres obejmuje wyłącznie demonstrację na danych syntetycznych, w pamięci, w trybie tylko do odczytu, oraz lokalną wymianę plików inicjowaną przez użytkownika. Nie obejmuje rzeczywistych identyfikatorów, pobierania receptur, kont, zapisu przez API, trwałego zapisu EVT, kolekcji ani migracji bazy danych, rejestratora, solvera, nowego silnika produkcji, tras fizycznych, przeciągania i upuszczania, edytora planu pomieszczeń, zapisywania pozycji, telemetrii, tożsamości pracowników ani panelu finansowego.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

TASK-MAP-002 obejmuje autoryzację dostępu do rzeczywistych źródeł, ocenę aktualności ich danych i ponowne nawiązywanie połączenia oraz odpowiednie postanowienia MAP-REQ-012/013/015. TASK-MAP-003 obejmuje tryb REPLAY oparty na trwale zapisanej historii. Żadne z tych zadań nie jest tu warunkiem wstępnym. Poza zakresem są naprawa weryfikacji aktualności kompilacji w teście dymnym B2B, porządkowanie całej dokumentacji stosu technologicznego oraz ogólna rozbudowa biblioteki komponentów.

Rozważono i pominięto: bibliotekę grafową (ograniczona geometria nie wymaga edytora), wątek Web Worker (najpierw import i projekcja z limitami danych), przesyłanie plików na serwer i analizowanie ich tam (brak odbiorcy po stronie serwera), dodatkową kontrolę dostępu (brak danych chronionych), automatyczny zapis w localStorage (plik JSON już pozwala jawnie odtworzyć dane) oraz automatyczne ponawianie prób i zmianę harmonogramu (ukrywałyby błędne dane wejściowe lub zmieniały fakty). Wrócić do tych rozwiązań tylko wtedy, gdy uzasadnią to pomiary granic działania lub potrzeby odrębnie zatwierdzonego odbiorcy danych.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="grounding-and-conflicts"></a>

### Podstawy planu i rozbieżności

Wersje według manifestu instalacji: Next 16.4.6, React 19.3.1, Payload 3.94.2, Zod ^4.1.13, XState ^5.24.0, @xstate/react ^6.0.0. Zachować te zależności i CSS Modules; nie migrować stosu. Wskazówki dotyczące środowiska uruchomieniowego TanStack w `AGENTS.md` są nieaktualne; faktycznie zastosowany stos określają `docs/index.md`, `package.json` i `docs/architecture/mvp-zero.md`.

Decyzja `docs/decisions.md#dec-001` ma status ACCEPTED, choć opisy MAP, indeks i zasady redakcyjne nadal przedstawiają ją jako otwartą. Stosować przyjętą regułę masy 0.001 g i istniejącą arytmetykę dokładną; demonstracja nie otwiera ponownie tej decyzji. DEC-002 pozostaje OPEN w odniesieniu do strumieni trwałych, nie do kolejności wewnątrz zestawu testowego. Żadnego wyboru technicznego użytkownika nie oznaczono jako rozstrzygniętego podczas sesji. Preferencja dla natywnego SVG była wytyczną, którą sprawdzono względem poniższych wymagań dotyczących ograniczonego układu, dostępności i wydajności, a nie wcześniej zatwierdzoną architekturą.

Ustalenia z jednorazowego przeglądu źródeł: `(app)/layout.tsx` zapewnia szkielet aplikacji i nawigację bez wymogu uwierzytelnienia. `Header/index.tsx` zawiera obok siebie odsyłacze do publicznych kalkulatorów i chronionych obszarów roboczych; każda chroniona funkcja sama kontroluje dostęp. `SalesCsvPreview.tsx` pokazuje lokalny odczyt UTF-8 z limitem i unieważnianie nieaktualnych operacji asynchronicznych za pomocą numeru generacji, ale nie należy kopiować jego akcji przyjęcia danych. Moduł `src/features/production-records/` nie istnieje; projekcja EVT jest planowanym dodatkiem, a nie dostępnym już API.

Sprawdzone wspólne API:

| Istniejący plik / API | Zastosowanie lub świadome ograniczenie |
|---|---|
| `src/features/investment-scenarios/values.ts`: schematy dowodów, ilości i przeliczeń, `known` | Po normalizacji jednostek wejściowych MAP (KTD7) wykorzystać istniejące wartości z informacją o ich statusie oraz kanoniczną walidację gramów i sztuk; zachować wejściowe kg do wyświetlania i eksportu. Schemat wejściowy kg dopuszcza tylko trzy miejsca po przecinku, a ogólny `keySchema` jest zbyt liberalny dla identyfikatorów MAP; żaden z nich nie stanowi publicznego kontraktu wejściowego MAP. |
| `src/features/stock-inventory/quantity.ts`: `convertQuantity`, `quantityUnits`, `quantityText` | Wykorzystać istniejące dokładne przeliczenia i działania na ilościach. Przeliczenie g/kg ujednolica jednostkę masy, nie określa uzysku; przeliczenie kg na sztuki wymaga jawnego przelicznika ze wskazanym źródłem. |
| `src/features/stock-inventory/evaluate.ts`: `evaluateStock` | Istniejąca funkcja ocenia partie magazynowe, okresy i przyjęcia; nie wyznacza stanu węzłów na podstawie EVT. Nie wymyślać danych o dopuszczeniu do sprzedaży ani terminie ważności na potrzeby tej funkcji. Do lokalnych bilansów transferów wykorzystać podstawowe operacje na ilościach; zachować pochodzenie partii i bezpośrednio przetestować zachowanie bilansu STK. |
| `src/features/process-execution/evaluate.ts`: `evaluateProcess` | Układa harmonogram podanych hipotetycznych operacji i może opóźniać ich rozpoczęcie. Nie używać do odtwarzania zdarzeń ani do niejawnej zmiany zapisanych czasów. Odtwarzanie wyznacza przedziały i sprawdza zadeklarowane ograniczenia zgodnie z PRC; nie tworzy drugiego harmonogramu. |
| `src/features/economics-investment/evaluate.ts`: `evaluateEconomics` | Pełna kalkulacja inwestycji nie ma tu zastosowania. Do wspólnej funkcji pomocniczej wydzielić tylko dokładny obliczeniowo podział puli, zachować dotychczasowe działanie kalkulatora i dodać testy zgodności wyników. |
| `src/features/investment-scenarios/scenarioMachine.ts`; `src/features/bake-a-long/bakeAlongMachine.ts` | Wzorcem jest zastosowanie XState w obrębie funkcji aplikacji i jawne typowanie kontekstu; żaden z modułów nie realizuje deterministycznego odtwarzania. |

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Publiczna trasa `/flow-map` z danymi syntetycznymi.** Prosta strona serwerowa w istniejącym szkielecie aplikacji przekazuje obsługę do klienckiego obszaru roboczego tej funkcji. Demonstrator, piekarz i właściciel nie potrzebują konta do oglądania danych przykładowych. Nie importować Payload, nie wysyłać żądań uwierzytelnienia, nie pobierać danych przez Query ani nie dodawać akcji serwerowej czy punktu końcowego do przesyłania plików; uprawnienia do chronionych danych i API pozostają bez zmian. Spełnia to R9 bez ograniczania demonstracji do samych administratorów.
- KTD2. **Wersjonowany kontrakt danych testowych i czysty adapter odtwarzania.** `schemaVersion=1` obejmuje topologię i jej wersję, partie i ich części, etykiety z migawki produktu i receptury, zasoby i ich dostępność, zamierzone operacje i ich ograniczenia, opcjonalny podział pracy wspólnej, ustalony początek, koniec i strefę czasową, wersję generatora i ziarno oraz pełną uporządkowaną tablicę zdarzeń. Eksport zawiera już wygenerowane zdarzenia, więc import nie potrzebuje generatora. Publiczne zestawy wymagają `source=simulation` i identyfikatorów `sim:map:` dla każdej tożsamości i każdego odwołania, również dla zagnieżdżonych identyfikatorów receptur i wykonawców. Odpowiednik danych ręcznych, używany wyłącznie w testach, pozostaje syntetyczny i nigdy nie trafia do rejestru produkcyjnego. Zaimplementować osiem typów objętych testami: siedem wymienionych w części MAP o danych i źródłach rozstrzygających oraz `worker_count_changed`. Wersja v1 nie obejmuje edytora korekt ani zestawu ze skorygowanymi zdarzeniami; jawnie odrzucać `event_corrected` jako nieobsługiwany zamiast go pomijać. Dodanie zestawów z korektami wymaga pełnej walidacji zależności zgodnie z EVT-REQ-002; doraźna poprawka nie wystarczy.
- KTD3. **Kolejność zdarzeń jest jawna, weryfikowana i obowiązuje w obrębie zestawu.** Tablica jest uporządkowana rosnąco według `occurredAt`, a dodatnie, unikatowe wartości `sequence` ściśle rosną w całym zestawie; przy jednakowym czasie wystąpienia rozstrzyga numer kolejny. Niespójną kolejność odrzucać, zamiast sortować zdarzenia podczas importu. `recordedAt` pozostaje odrębnym, poprawnym znacznikiem czasu, może wskazywać późniejsze wprowadzenie danych i nigdy nie steruje odtwarzaniem. Nie jest to reguła dla trwałych strumieni globalnych ani strumieni pojedynczych partii. Odtwarzanie przyjmuje niezmienny, zweryfikowany początkowy ciąg zdarzeń oraz wirtualny czas `asOf`; czas rzeczywisty, losowania i geometria nie wpływają na wyniki domenowe. Kolejne odczyty odtwarzają bilans bez ponownego naliczania transferów.
- KTD4. **Odtwarzanie w XState 5 w obrębie funkcji; czyste obliczenia czasu.** Stany ready/playing/paused/ended, kursor, czas wirtualny, prędkość i numer generacji wczytywania utrzymywać poza komponentami renderującymi. Adapter zegara monotonicznego przesuwa czas wirtualny na podstawie czasu, który upłynął; przetwarzać po kolei wszystkie zdarzenia, których czas już nadszedł, a nie jedno zdarzenie na klatkę animacji. Przy zmianie prędkości najpierw rozliczyć czas według poprzedniego tempa, a następnie ustawić nowy punkt odniesienia; przy pauzie rozliczyć czas i go zatrzymać. Pojedynczy krok ze stanu paused/ready przetwarza dokładnie jedno zdarzenie, nawet przy identycznych znacznikach czasu, i ustawia czas wirtualny na chwilę jego wystąpienia. Krok jest niedostępny w stanach playing/ended lub gdy nie ma kolejnego zdarzenia. Jeśli kursor wyczerpie zdarzenia przed zadeklarowanym końcem, odtwarzanie może objąć pozostały odcinek pasywny bez tworzenia zdarzenia. Restart przywraca ustalony początek zestawu i zeruje kursor. Poprawna zmiana scenariusza lub ziarna albo import zestawu anuluje stare zegary, ustawia stan ready i usuwa wcześniejsze oznaczenia wizualne; spóźniony odczyt asynchroniczny nie może zastąpić nowszego wyboru. Koniec wymaga zarówno przetworzenia ostatniego zdarzenia, jak i osiągnięcia zadeklarowanego czasu końcowego, dzięki czemu zachowane są końcowe odcinki pasywne. Ustawienia animacji nigdy nie zmieniają działania tej maszyny.
- KTD5. **Natywny SVG jest jedynym mechanizmem rysowania grafu.** Czysta funkcja geometrii przyjmuje topologię, wersję układu i szablon; zwraca prostokąty węzłów, skierowane ścieżki krawędzi z odcinków prostopadłych i granice rysunku. Dwa stałe szablony (`rows-v1`, `columns-v1`) stosują stabilne poziomy topologiczne i jawną kolejność stref; remisy rozstrzyga identyfikator. Przechodzenie do kolejnych rzędów lub kolumn jest deterministyczne, a krawędzie mają osobne tory. Importowana topologia musi być skierowanym grafem acyklicznym o ograniczonym rozmiarze; odrzucać krawędzie bez węzła początkowego lub końcowego, pętle własne i cykle. Klucz pamięci podręcznej opierać na zawartości struktury, wersji i szablonie, nie na projekcji czy filtrach. Rozwiązanie obsługuje wymagane korzenie, złączenia i rozgałęzienia bez zależności od edytora; nie pozostały konkurencyjne kosztowne mechanizmy, które uzasadniałyby budowę porównawczych prototypów.
- KTD6. **Jeden selektor dostarcza dane do diagramu, listy, szczegółów i zestawień.** Korzystać z faktów dotyczących poszczególnych partii i czynności; przechowywać zbiorczy stan węzła razem ze szczegółowymi uzasadnieniami. Rozpoczęcie i zakończenie aktualizują tylko czynności; położenie i ilość zmieniają się tylko wskutek jawnego przemieszczenia, a zajętość zasobu — tylko przy rezerwacji i zwolnieniu. Brak ilości, pojemności, pozostałego czasu, liczby niepowtarzających się osób, okna pomiarowego lub podziału puli musi pozostać oznaczony jako brak; nigdy nie podstawiać zera. Masa, sztuki, liczba partii w toku, zadeklarowana obsada operacji i przypisane osobominuty to odrębne wartości. Nie wyprowadzać z nich kg/h ani dokładnego kosztu. Na potrzeby bilansu strata przenosi materiał do węzła odpadów dokładnie raz; wyświetlana droga odpadu odwołuje się do zdarzenia straty, a nie do drugiego rozchodu. Sama obecność krawędzi lub zmiana stanu czynności nie może wywołać oznaczenia ruchu.
- KTD7. **Ścisła granica zaufania przy lokalnym imporcie JSON.** Przed analizą składni sprawdzać rozmiar danych UTF-8 w bajtach (1 MiB); obowiązuje ustalona głębokość schematu (maksymalnie 16), najwyżej 64 węzły, 128 krawędzi, 16 partii i 5000 zdarzeń oraz okres zestawu nie dłuższy niż 31 dni. Ograniczyć etykiety do 2000 znaków, a identyfikatory z prefiksem `sim:map:` do 120 znaków ASCII; ziarno ma typ uint32, a wersje generatora, szablonu i schematu muszą należeć do listy dozwolonych. Ścisłe schematy obiektów i danych zdarzeń rozróżnianych według typu mają odrzucać nieznane pola, klucze prototypów (`__proto__`, `prototype`, `constructor`), wartości liczbowe nieskończone, NaN lub niereprezentowalne bezpiecznie, niepoprawne przesunięcia czasu, powtórzone identyfikatory i numery kolejne, odwołania bez celu oraz niespójne historie czynności, zasobów lub ilości. Ilości transferów muszą być dodatnie, liczebność obsady całkowita i nieujemna, liczba sztuk całkowita, masa zgodna z DEC-001, a czasy, podziały i jednostki spójne. Stosować bezpieczną analizę danych i indeksy oparte na Map; nigdy nie wykonywać kodu z pliku, nie scalać danych wejściowych z prototypami, nie renderować ich jako HTML ani nie traktować importowanego stanu, geometrii czy projekcji jako rozstrzygających. Przed zastąpieniem aktywnego przebiegu zweryfikować cały nowy zestaw; komunikaty błędów podawać po polsku ze ścieżką do błędnych danych, zachowując poprzedni poprawny przebieg. Do rozstrzygania wyścigów odczytu i zwalniania adresów URL obiektów stosować wzorzec obsługi plików lokalnych, bez przyjmowania danych do systemu.

Dla masy wejściowej w KTD7 przyjmować najwyżej trzy miejsca po przecinku w gramach lub sześć w kilogramach, przeliczać dokładnie na gramy, a następnie stosować wspólny kanoniczny schemat gramów i sztuk. Odrzucać większą precyzję zamiast niejawnie zaokrąglać. Zachować oryginalną jednostkę i wartość do eksportu i wyświetlania; nie rozszerzać wspólnego schematu danych wejściowych dla inwestycji.

<a id="projection-semantics"></a>

### Znaczenie danych projekcji

Znaczenie danych nadal określają EVT/PRC/STK/ECO (R3/R5/R6). Nowy adapter jedynie odtwarza zdefiniowane tam fakty w ograniczonym zakresie danych syntetycznych:

- `batch_created` tworzy partię z jawnie podanymi ilościami początkowymi, lokalizacją i pochodzeniem lub z oznaczonym brakiem danych ilościowych; planowana liczba sztuk nie jest zmierzonym stanem magazynowym. `activity_started`/`activity_completed` zachowują rozróżnienie między fazą a zadaniem oraz klasyfikację czynności jako aktywnej, pasywnej lub pomocniczej. Zadania zagnieżdżone w fazie pasywnej nie kończą tej fazy.
- Czas trwania oblicza się z chwil wystąpienia zdarzeń; nakład pracy aktywnej jest sumą iloczynów czasu i liczebności obsady w przylegających, nienakładających się przedziałach. Jawne zero przy pracy pasywnej oznacza zerowy ciągły nakład pracy. W puli pracy wspólnej jeden nakład 30 minut liczy się raz, przed podziałem, niezależnie od anonimowych deklaracji obsady operacji. Brak podziału nie oznacza uzgodnionych 30+30 minut.
- Każde przemieszczenie wskazuje partię lub jej część, miejsce początkowe i docelowe oraz ilość i jednostkę; sprawdzać znaną ilość dostępną u źródła, zachować sumę przy podziale i wszystkie źródła przy złączeniu. Zwolnienie zasobu wskazuje konkretną rezerwację i nie może zwolnić rezerwacji innej partii. Zaobserwowane odstępstwa od ograniczeń zapisywać z uzasadnieniem, nie zmieniając harmonogramu; błędna historia lub nieobsługiwane polecenie powoduje odrzucenie całego importu.
- `asOf` to wirtualny czas projekcji, `lastEventAt` to chwila wystąpienia ostatniego przetworzonego zdarzenia, a `lastSourceReadAt` to osobno opisane potwierdzenie udanego lokalnego odczytu zestawu (nie sygnał dostępności źródła LIVE). Pauza i długie odcinki pasywne nie oznaczają awarii źródła. Znaczniki czasu rejestracji i potwierdzenie lokalnego odczytu pomija się tylko przy porównywaniu równoważności wyników; pozostają w informacji o pochodzeniu danych.

<a id="assumptions"></a>

### Założenia

Poniższe założenia to niepotwierdzone wybory autora planu, mieszczące się w granicach zachowania określonego w specyfikacji, a nie decyzje techniczne użytkownika:

- A1. Domyślnie scenariusz A z ziarnem 1 czeka na uruchomienie w ustalonej chwili początkowej zestawu. Ziarno zmienia deterministycznie tylko przewidziane w przykładzie przesunięcia czasowe; nie zmienia ilości z kryteriów akceptacji ani reguł procesu i nie wprowadza losowości zależnej od czasu rzeczywistego. Ustalić wersję niewielkiego generatora pseudolosowego i umieścić w repozytorium oczekiwane odciski sekwencji. Import zawsze korzysta z jawnych zdarzeń w pliku; nigdy nie generuje ich ponownie z ziarna.
- A2. Zbiorczy stan węzła podsumowuje wiersze partii i czynności według priorytetu blocked → active → waiting → unknown → complete → idle, zachowując wszystkie stany składowe i ich przyczyny. Stan active oznacza rozpoczętą, niezakończoną czynność; waiting — zadeklarowaną gotowość do pracy i oczekiwanie na znaną czynność poprzedzającą, osobę lub zasób; blocked — stwierdzone naruszenie ograniczenia; unknown — brak wystarczających danych mających zastosowanie. Znana, nierozpoczęta praca ma stan idle; jeśli zakończono całą pracę, stan to complete. Te reguły prezentacji nie mogą tworzyć zdarzeń, zajętości zasobu ani ilości.
- A3. Wyświetlanie szczegółów w treści strony zamiast w istniejącym oknie modalnym pozwala uniknąć powielenia jego braków w oznaczeniu dialogu i obsłudze fokusu. Natywne przyciski HTML umieszczone nad SVG pozwalają aktywować węzły klawiaturą; węzłów nie przesuwa się przeciąganiem. Ścieżki i strzałki SVG stanowią jedyną warstwę rysującą diagram, a nie drugi mechanizm renderowania ukryty za biblioteką grafową.
- A4. Filtry za pośrednictwem wspólnego selektora ukrywają lub przygaszają elementy bez usuwania geometrii, a wszystkie zestawienia wskazują zakres filtrów. Zmiana robocza to syntetyczny przedział lub kategoria, nie dostęp do zapisów WRK. Droga partii pokazuje uporządkowaną historię transferów, łącznie z odpadem, odrębnie od możliwych dróg w topologii.
- A5. Te ustawienia techniczne wymagają weryfikacji w działającej aplikacji, ale nie brakuje żadnych ustaleń produktowych niezbędnych do rozpoczęcia implementacji. Odstępy w pikselach, dokładne grupowanie kontrolek i czas animacji w wyznaczonych granicach można dopracować bez zmiany R1–R9.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

Schemat przepływu danych: zweryfikowany zestaw → niezmienny początkowy ciąg zdarzeń + czas wirtualny → czysta projekcja → wspólny przefiltrowany widok → SVG / lista HTML / szczegóły w treści strony. Osobno: topologia + szablon → geometria w pamięci podręcznej → SVG; identyfikatory potwierdzonych transferów → wydzielona warstwa oznaczeń wizualnych. Projekcja nigdy nie odczytuje geometrii ani tej warstwy.

Schemat przejść odtwarzania:

| Stan / wyzwalacz | Następny stan i skutek |
|---|---|
| ready lub paused / uruchomienie | playing; ustaw punkt odniesienia dla pomiaru czasu zegarem monotonicznym |
| playing / impuls zegara lub zmiana prędkości | Rozlicz czas wirtualny i przetwórz po kolei zdarzenia, których czas nadszedł; przy zmianie prędkości ustaw nowy punkt odniesienia |
| playing / pauza | paused; anuluj zaplanowane wywołania i zatrzymaj zegar na rozliczonym czasie |
| ready lub paused / krok, gdy istnieje następne zdarzenie | paused; przetwórz jedno zdarzenie i ustaw czas jego wystąpienia; ended tylko po osiągnięciu warunku końcowego |
| ready lub paused / brak kolejnego zdarzenia przed końcem | Krok niedostępny; odtwarzanie przesuwa czas do końca bez zdarzenia |
| playing / osiągnięcie warunku końcowego | ended; brak zaplanowanych wywołań zwrotnych |
| dowolny / restart lub poprawna podmiana zestawu | ready; przywróć ustalony początkowy ciąg zdarzeń i wyczyść warstwę oznaczeń transferów |
| dowolny / niepoprawna próba podmiany | Zachowaj poprzedni poprawny przebieg i wyświetl błąd importu |

Schemat protokołu odtwarzania: wybór pliku wstrzymuje przebieg → sprawdzenie bajtów, głębokości, schematu, odwołań i historii → atomowe wczytanie zestawu → czysta projekcja → jawne uruchomienie odtwarzania. Drugi wybór unieważnia pierwszy niezakończony odczyt. Jeśli nowy zestaw jest niepoprawny, poprzedni przebieg pozostaje wstrzymany i można do niego wrócić. Ruch dekoracyjny można niezależnie wyłączyć na każdym etapie.

<a id="dependencies-and-waves"></a>

### Zależności i etapy prac

Etap 1: U1. Etap 2: U2 i U4 niezależnie po U1. Etap 3: U3 po U1/U2 oraz U5 po U2/U4. Etap 4: U6 po U3/U5. Etap 5: U7 po wszystkich częściach funkcji. Całość stanowi jeden zakres dostawy; nie można zakończyć zadania po samych zestawach testowych lub interfejsie. Wspólne kontrakty projekcji stanowią dane wejściowe; trwały zapis OBS i MAP-002 nie są warunkami wstępnymi.

<a id="risks-and-system-wide-impact"></a>

### Ryzyka i wpływ na cały system

Niezaufane pliki lokalne mogą wyczerpać zasoby podczas analizy lub przedstawiać fałszywe fakty: KTD7 zabezpiecza tę granicę przed odtwarzaniem. Za testy negatywne odpowiada wykonawca. Anonimowe metadane nie potwierdzają obecności pracowników; R5 wyklucza taki wniosek. Oznaczenie, że chodzi wyłącznie o dane testowe, jest obowiązkowe nawet w testach równoważności z danymi ręcznymi. Nie wprowadza się nowego celu przetwarzania danych w rozumieniu prawa, zasad retencji, migracji ani procedury tworzenia i odtwarzania kopii zapasowych; dane odzyskuje się przez ponowne otwarcie wyeksportowanego pliku. Nie wolno importować rzeczywistych danych osobowych ani firmowych; wszystkie decyzje o wydaniu obejmującym rzeczywiste dane pozostają w gestii właściciela repozytorium.

Jedyną planowaną zmianą we wspólnej logice domenowej jest wydzielenie funkcji podziału puli wraz z testami regresji obliczeń ekonomicznych. Jedyna zmiana we wspólnym interfejsie to odsyłacz nawigacyjny. W CI po istniejącej kompilacji dochodzi jeden produkcyjny test dymny MAP; nie zmienia to innych testów dymnych ani sposobu egzekwowania wymaganych kontroli. Ryzyko spadku wydajności renderowania ograniczają stabilna geometria, odrębna warstwa oznaczeń i limity zestawów testowych; nie przewiduje się projektu optymalizacyjnego opartego na przypuszczeniach.

<a id="sources-and-research"></a>

### Źródła i ustalenia z przeglądu

Wzorce: `src/components/PageLayout/index.tsx`, `src/components/Button/index.tsx`, `src/components/InputField/index.tsx`, `src/components/Header/index.tsx`, `src/styles.css`, `src/media-queries.css`, `src/features/operational-balances/components/SalesCsvPreview.tsx` oraz wymienione wyżej wspólne API.

Oficjalna dokumentacja sprawdzona przez Context7: [granica między serwerem a klientem w Next](https://nextjs.org/docs/app/api-reference/directives/use-client) (żądana wersja 16.4.6, udostępniona 16.4.5) uzasadnia przekazywanie serializowalnych danych między serwerem a klientem i ustalony pierwszy render w KTD1. [Dokumentacja Zod](https://zod.dev/api) (4.1.13) opisuje ścisłe schematy danych, limity tablic i dodatkowe reguły sprawdzania odwołań w KTD7; sprawdzenie struktury nie zastępuje walidacji historii. [Opóźnione przejścia w XState](https://stately.ai/docs/delayed-transitions) uzasadniają anulowanie wywołań przy wyjściu ze stanu w KTD4. Context7 udostępnił aktualną dokumentację Stately zawierającą też materiały o v6: stosować wyłącznie API zainstalowanej wersji v5 i testy z wstrzykiwanym zegarem, nigdy składnię wyboru ani limitu czasu z v6. Nie wybrano zewnętrznej usługi ani pakietu grafowego.

---

<a id="implementation-units"></a>

## Jednostki realizacji

<a id="u1-freeze-the-fixture-and-import-contract"></a>

### U1. Ustalenie kontraktu zestawu testowego i importu

**Cel:** Zapewnić zestawom testowym i wymianie plików jeden ścisły, niezależnie testowalny kontrakt dla danych syntetycznych.
**Wymagania:** R1/R3/R9; KTD2/KTD3/KTD7.
**Zależności:** Brak.
**Pliki:** Dodać `src/features/flow-map/schema.ts`, `validation.ts`, `schema.test.ts`, `validation.test.ts`; dodać `docs/formats/flow-map-fixture-v1.md` z tabelą pól i danych poszczególnych typów zdarzeń oraz zasadami obsługi wersji.
**Sposób realizacji:** Oddzielić struktury wejściowe JSON od znormalizowanych ilości i zaufanych identyfikatorów używanych wewnętrznie. Wersjonować unie typów danych zdarzeń oraz dane wejściowe topologii i ograniczeń; przed udostępnieniem zestawu sprawdzić odwołania i historię. Dokładne obliczenia pozostawić istniejącym narzędziom do operacji na ilościach i kwotach. Publiczny import przyjmuje wyłącznie symulacje; do sprawdzania równoważności danych ręcznych służy adapter testowy, a nie tryb importu.
**Wskazówka wykonawcza:** Przed zbudowaniem parsera i walidatora przygotować przykłady kontraktu, dla których testy początkowo nie przechodzą.
**Scenariusze testowe:**
1. Minimalna poprawna historia obejmująca stan początkowy, transfer, fazę, zadanie i rezerwację daje się wczytać; zestaw zachowuje kg do wyświetlenia, znormalizowane g i odrębne czasy wystąpienia i rejestracji. Równoważne 0.000001 kg i 0.001 g dają tę samą ilość; 0.0000001 kg jest odrzucane.
2. Odrzucać nieznane wersje i typy, niewłaściwą partycję lub źródło, klucze prototypów na dowolnej głębokości, powtórzone identyfikatory lub numery kolejne, odwołania do nieistniejących partii źródłowych, zasobów lub węzłów oraz cykle w topologii; nie zwracać częściowego wyniku.
3. Odrzucać pliki zbyt duże lub zbyt głęboko zagnieżdżone, błędne UTF-8 lub JSON, przemieszczenia o ilości ujemnej lub zerowej, ułamkową obsadę lub liczbę sztuk, nadmierną precyzję masy, niebezpieczne wartości liczbowe czasu, niepoprawne przesunięcia czasowe, koniec przed początkiem i niezgodne przeliczenia.
4. Odrzucać zakończenie bez rozpoczęcia, nakładające się odcinki, nieprawidłowe zwolnienia zasobów i rozchód ponad dostępny stan; brak opcjonalnej pojemności lub okna czasowego jawnie oznaczać jako brak danych, nie jako błąd zestawu.
**Weryfikacja:** Do odtwarzania mogą trafić wyłącznie zweryfikowane dane o określonym typie; dokumentacja formatu jest zgodna z przykładami poprawnych i błędnych zestawów.

<a id="u2-materialize-abcd-and-normalize-their-domain-projection"></a>

### U2. Wygenerowanie pełnych zestawów A/B/C/D i normalizacja ich projekcji domenowej

**Cel:** Odtworzyć wzorcowe wyniki przykładów bez układania harmonogramu i bez faktów tworzonych przez animację.
**Wymagania:** R1/R3/R5/R6; wszystkie przykłady akceptacyjne; KTD2/KTD3/KTD6.
**Zależności:** U1.
**Pliki:** Dodać `src/features/flow-map/fixtures.ts`, `projection.ts`, `selectors.ts`, `fixtures.test.ts`, `projection.test.ts`, `selectors.test.ts`; dodać `src/features/economics-investment/allocation.ts`, `allocation.test.ts`; zmienić `src/features/economics-investment/evaluate.ts` i `evaluate.test.ts` wyłącznie na potrzeby wspólnej funkcji pomocniczej.
**Sposób realizacji:** Na podstawie wersji i ziarna generować wszystkie zdarzenia przewidziane w scenariuszu, z dokładnymi oczekiwanymi wynikami niezależnymi od odtwarzania. Odwzorować początkowe ciągi zdarzeń na wersjonowane projekcje węzłów, partii, czynności i transferów. Wydzielić istniejące obliczenia wielkości puli i udziałów, nie cały kalkulator ekonomiczny. W wynikach domenowych przechowywać źródła danych, pochodzenie zapasów, oznaczenia wiarygodności i identyfikator rezerwacji; selektory mają jedynie filtrować dane i podsumowywać stan.
**Scenariusze testowe:**
1. Powtórzyć wszystkie scenariusze dla ziaren 0/1/uint32-max: sekwencje i wyniki są identyczne przy powtórzeniu, bez globalnych zależności od daty lub losowości; wymagany zestaw do testu geometrii zawiera wszystkie cechy topologii.
2. W B rezerwacje po 12 sztuk przy pojemności 20 następują kolejno, a oczekiwanie jest jawne; po usunięciu pojemności lub przelicznika kg na sztuki tylko zależny od nich wniosek staje się niezweryfikowany. Brak okna technologicznego pozostaje odrębnie oznaczony jako niezweryfikowany.
3. W C zachowany jest bilans 20 = 19.5 + 0.5 kg, a po transferze i stracie znany stan źródła wynosi zero; oznaczenie odpadu odwołuje się do jednego rozchodu. Podzielić 20 sztuk na 12/8 i zachować oba źródła przy złączeniu.
4. W D faza pasywna trwa podczas zagnieżdżonego zadania i przerwy w obsadzie; nie pojawiają się oznaczenia transportu wynikające z fazy pasywnej. Samo rozpoczęcie lub zakończenie nie powoduje ruchu ani zajęcia zasobu; zmiana A nie zmienia faktów B.
5. Znormalizować identyfikatory, źródło i metadane rejestracji w testowym odpowiedniku danych ręcznych: dla każdego początkowego ciągu zdarzeń wynik domenowy odpowiada symulacji, łącznie z podziałem 15+15 osobominut pracy wspólnej. Brak podziału oznacza nieuzgodniony koszt, nie podwójny nakład pracy ani liczbę odrębnych osób.
6. Odróżniać znane zero od braku czasu zakończenia, ilości lub pojemności; czas, który upłynął, różni się od oszacowania czasu pozostałego. Wielokrotne wyznaczanie projekcji i filtrowanie nie ma skutków ubocznych i nie tworzy nowych oznaczeń transferów.
**Weryfikacja:** Porównywać wyniki z dokładnymi wartościami wzorcowymi, nie z migawkami tego samego generatora; po wydzieleniu funkcji pomocniczej obliczenia ekonomiczne działają jak wcześniej.

<a id="u3-implement-chronological-virtual-playback"></a>

### U3. Implementacja chronologicznego odtwarzania w czasie wirtualnym

**Cel:** Zapewnić deterministyczne i bezpieczne działanie wszystkich kontrolek odtwarzania przy zmianach czasu i cyklu życia komponentów.
**Wymagania:** R2/R3; KTD3/KTD4.
**Zależności:** U1/U2.
**Pliki:** Dodać `src/features/flow-map/playbackMachine.ts`, `clock.ts`, `playbackMachine.test.ts`, `clock.test.ts`.
**Sposób realizacji:** XState odpowiada za przejścia i czas życia zegarów; czyste funkcje obliczają upływ czasu wirtualnego i początkowy ciąg zdarzeń do przetworzenia. Oddzielić zdarzenia domenowe od impulsów odświeżania widoku i kolejek oznaczeń wizualnych. Podmiana zestawu, restart i odmontowanie komponentu unieważniają stare wywołania zwrotne; nie przesuwać kursora zdarzeń według klatek animacji.
**Scenariusze testowe:**
1. Pauza o wirtualnej godzinie 08:00 zatrzymuje czas i wyniki; pojedynczy krok przetwarza dokładnie jedno z kilku równoczesnych zdarzeń; restart zeruje kursor i przywraca ustaloną projekcję początkową.
2. Odtworzyć A/B/C/D do końca przy 1× i 60×, z opóźnionymi impulsami zegara i zmianami prędkości w trakcie: kolejność zdarzeń, ilości, przedziały i osobominuty są takie jak przy bezpośrednim odtworzeniu.
3. Wstrzymać odtwarzanie w połowie czasu do następnego zdarzenia, zmienić prędkość podczas pauzy i wznowić; zdarzenie zostaje przetworzone raz, bez skoku czasu ani powtórzenia.
4. Końcowy odcinek pasywny, brak zdarzeń, krok do ostatniego zdarzenia, wielokrotne uruchomienie i pauza oraz restart ze stanu ended są zgodne z tabelą przejść. Po wyczerpaniu zdarzeń krok jest niedostępny, ale odtwarzanie może objąć pozostały odcinek; osiągnięcie zadeklarowanego końca daje stan ended. Pustą historię można odróżnić od błędu importu.
5. Podmienić zestaw podczas odtwarzania oraz zatrzymać aktora lub odmontować komponent: stare wywołania nie mogą przesuwać nowego przebiegu, a cykl życia w Strict Mode nie tworzy dwóch mechanizmów sterujących zegarem.
**Weryfikacja:** Stosować wstrzykiwane zegary monotoniczne i zegary testowe zamiast czekać w czasie rzeczywistym; znormalizowane wyniki odpowiadają niezależnym przykładom oczekiwanym z U2.

<a id="u4-compute-stable-geometry-for-two-templates"></a>

### U4. Wyznaczanie stabilnej geometrii dla dwóch szablonów

**Cel:** Udostępnić jedno deterministyczne API geometrii niezależne od zmian stanu produkcji.
**Wymagania:** R4/R7; KTD5.
**Zależności:** U1.
**Pliki:** Dodać `src/features/flow-map/geometry.ts`, `geometry.test.ts`.
**Sposób realizacji:** Dla obu szablonów zwracać niezmienne prostokąty, ścieżki strzałek, przydziały torów i granice rysunku. Stabilne poziomy, strefy i kolejność identyfikatorów wyznaczają położenie korzeni, złączeń i równoległych gałęzi; transformacja widoku należy do prezentacji, nigdy do topologii. Nie dodawać zależności do obliczania układu ani mechanizmu rysującego na płótnie canvas.
**Scenariusze testowe:**
1. Dwukrotne otwarcie topologii z 8+ etapami, 2 korzeniami i 2 partiami daje taką samą geometrię, czytelne grupy w wielu rzędach i skierowane krawędzie kończące się we właściwych węzłach.
2. Po każdej aktualizacji projekcji U2 i każdej zmianie filtra współrzędne węzłów i krawędzi pozostają identyczne. Ta sama topologia z inną kolejnością elementów tablic wejściowych daje po normalizacji ten sam wynik.
3. Szablony różnią się geometrią, ale zachowują tożsamość elementów grafu; wszystkie wyniki domenowe po kanonicznej serializacji są identyczne bajt po bajcie.
4. Etykiety i tory krawędzi mieszczą się w granicach rysunku; rozłączne korzenie i równoległe krawędzie zachowują deterministyczny układ; błędną topologię odrzuca U1, dzięki czemu obliczanie układu się nie zawiesza.
**Weryfikacja:** Sprawdzić wartości liczbowe i przebieg ścieżek, a później ocenić widok na rzeczywistym ekranie; same migawki nie dowodzą czytelności.

<a id="u5-build-the-read-only-diagram-equivalent-list-and-exploration"></a>

### U5. Budowa diagramu tylko do odczytu, równoważnej listy i narzędzi przeglądania

**Cel:** Umożliwić przeglądanie tych samych faktów za pomocą SVG i dostępnego HTML bez polegania na animacji.
**Wymagania:** R4–R9; KTD5/KTD6; A2–A4.
**Zależności:** U2/U4.
**Pliki:** Dodać `src/features/flow-map/components/FlowMap.tsx`, `FlowList.tsx`, `NodeDetails.tsx`, `TransferOverlay.tsx`, `FlowMap.module.css`, `FlowMap.test.tsx`, `FlowList.test.tsx`, `TransferOverlay.test.tsx`; dodać `src/features/flow-map/viewport.ts`, `viewport.test.ts`.
**Sposób realizacji:** Przyjmować projekcję, geometrię i zaznaczenie jako dane wejściowe. Korzystać ze wspólnego komponentu Button oraz lokalnych dla tej funkcji CSS Modules i tokenów stylu. Udostępnić przyciski zmiany skali w ustalonych granicach, przyciski przesuwania w poszczególnych kierunkach i dopasowania widoku oraz przesuwanie widoku wskaźnikiem lub dotykiem; węzłów nie można przeciągać. Użyć natywnych przycisków węzłów z dostępnymi nazwami i obszaru szczegółów w treści strony, z przewidywalnym przenoszeniem i przywracaniem fokusu. Po wyłączeniu osobnej warstwy oznaczeń nadal widać statyczne strzałki i historię transferów.
**Scenariusze testowe:**
1. Diagram, lista i szczegóły pokazują identyczne ilości, jednostki, stany, źródło i błędy zarówno przed aktualizacją partii, jak i po niej; niepełna informacja o czasie trwania nigdy nie ukrywa znanej ilości.
2. Klawisze Tab/Enter/Space pozwalają przejść do węzłów i dróg partii oraz je otworzyć; Escape przywraca fokus po wyjściu ze szczegółów; przyciski widoku umożliwiają zmianę skali, przesuwanie i dopasowanie samą klawiaturą. Żadne kliknięcie nie edytuje obiektu domenowego.
3. Filtry partii, produktu i zmiany jednakowo ograniczają oba widoki i podsumowania; brak dopasowań to jawnie oznaczony pusty wynik filtrowania, nie błąd źródła. Podmiana zestawu bezpiecznie usuwa nieaktualne zaznaczenie.
4. Identyfikatory oznaczeń transferu pochodzą tylko z nowo przetworzonych transferów lub strat; cztery godziny fermentacji lub bezczynności nie tworzą żadnego oznaczenia. Pauza, preferencja ograniczonego ruchu i wyłączenie animacji usuwają lub wyłączają oznaczenia bez utraty historii i wartości liczbowych.
5. Nie obliczać geometrii ani nie renderować całego diagramu na każdą klatkę animacji. Sprawdzić to przez pomiar wywołań renderowania i funkcji geometrii; transformacje widoku nie zmieniają danych domenowych ani danych układu.
**Weryfikacja:** Asercje dotyczące zachowania komponentów i próby ekranowe U7 potwierdzają równoważny dostęp; nie powielać niedostępnego wzorca okna modalnego.

<a id="u6-connect-route-controls-and-versioned-file-round-trip"></a>

### U6. Połączenie trasy, kontrolek oraz eksportu i ponownego importu wersjonowanego pliku

**Cel:** Udostępnić rzeczywistą ścieżkę użytkownika: wybór → odtwarzanie/pauza/krok/restart → przeglądanie → eksport/import.
**Wymagania:** R1/R2/R7–R9; KTD1/KTD2/KTD4/KTD7.
**Zależności:** U3/U5.
**Pliki:** Dodać `src/app/(app)/flow-map/page.tsx`, `src/features/flow-map/components/FlowMapWorkspace.tsx`, `FlowMapWorkspace.module.css`, `FlowMapWorkspace.test.tsx`, `src/features/flow-map/fixture-json.ts`, `fixture-json.test.ts`; w `src/components/Header/index.tsx` dodać odsyłacz „Mapa procesu — demo”.
**Sposób realizacji:** Użyć ustalonego zestawu początkowego bezpiecznego dla SSR; przeglądarkowe API czasu i plików uruchamiać wyłącznie w cyklu życia klienta lub przy obsłudze jego zdarzeń. Wykorzystać PageLayout/InputField/Button. Przed narzędziami przeglądania umieścić wybór scenariusza, ziarna, prędkości, odtwarzania, animacji i szablonu; stale pokazywać oznaczenie SYMULACJA i pochodzenie danych, a operacje na plikach wyraźnie oznaczyć jako lokalne. Eksport obejmuje cały zestaw, a nie nieczytelny stan wewnętrzny maszyny; ponowne otwarcie rozpoczyna przebieg w ustalonej chwili początkowej. Nie wysyłać importowanych bajtów ani nie dodawać przycisku przyjęcia danych do systemu.
**Scenariusze testowe:**
1. Obsłużyć A/B/C/D klawiaturą, korzystając z rzeczywistych procedur obsługi zdarzeń obszaru roboczego; zmiany ziarna, scenariusza i szablonu mają skutki opisane w KTD4/KTD5, a zwykłe aktualizacje stanu nie powodują ukrytego resetu.
2. Wyeksportować zestaw po zakończeniu B, zaimportować rzeczywistą treść lub plik, odtworzyć przebieg i dokładnie porównać znormalizowane wyniki; zmienione metadane ziarna nie mogą zastąpić zapisanych zdarzeń.
3. Anulować wybór pliku, spróbować wczytać dane błędne, nieobsługiwane i zbyt duże oraz zasymulować błąd odczytu: poprzedni przebieg pozostaje wstrzymany i nienaruszony, a fokus przechodzi na polski komunikat błędu. Przy opóźnionym odczycie rozstrzyga nowszy wybór pliku lub scenariusza.
4. Błędy tworzenia obiektu Blob i pobierania pliku są widoczne; adresy URL obiektów są zwalniane po zakończeniu, podmianie lub odmontowaniu. Wszystkie importowane ciągi znaków są wyświetlane jako tekst z odpowiednim kodowaniem znaków specjalnych.
5. Nie występują akcje serwerowe, wywołania Payload, przesyłanie plików ani żądania modyfikacji danych; użytkownik anonimowy otrzymuje wyłącznie treści syntetyczne, a potwierdzenie odczytu źródła jest odrębne od czasu ostatniego zdarzenia i wirtualnego czasu projekcji.
**Weryfikacja:** Zintegrowany test komponentów potwierdza działanie rzeczywistych procedur obsługi i serializacji; U7 sprawdza trasę w zbudowanej aplikacji, nie tylko elementy eksportowane przez moduły.

<a id="u7-supply-production-browser-and-source-qualified-evidence"></a>

### U7. Dostarczenie dowodów z wersji produkcyjnej i przeglądarki ze wskazaniem źródeł

**Cel:** Zademonstrować całe zadanie w ustalonych granicach i udokumentować, co rzeczywiście sprawdzono.
**Wymagania:** R1–R9, `docs/projects/README.md#common-evidence`, `docs/engineering-assurance.md#ass-release-evidence`.
**Zależności:** U1–U6.
**Pliki:** Dodać `scripts/flow-map-smoke.ts`, `src/tests/flow-map-isolation.integration.test.ts`, `docs/architecture/flow-map.md`, `docs/verification/flow-map.md`; zmienić `package.json`, dodając `test:map:production`, oraz `.github/workflows/verify.yml`; w `docs/projects/flow-map.md` zaktualizować wyłącznie sekcję TASK-MAP-001 w zakresie dostarczonych dowodów i stanu zadania.
**Sposób realizacji:** Produkcyjny test dymny uruchamia własny serwer produkcyjny Next na interfejsie pętli zwrotnej i wolnym porcie, z jednorazową bazą i środowiskiem o potwierdzonym syntetycznym charakterze. Obsługę gotowości, błędów i sprzątania własnego procesu potomnego oprzeć na `scripts/production-smoke.mjs`. CI uruchamia test dymny MAP po dotychczasowej kompilacji produkcyjnej. Test HTTP potwierdza dostępność trasy, etykiet i zasobów oraz brak zależności od danych serwerowych; nie wolno na tej podstawie uznawać interakcji w przeglądarce za przetestowane. Do wykonania poniższej macierzy prób operatorskich użyć dostępnych narzędzi do obsługi rzeczywistej przeglądarki i zachować materiały z ekranu, sieci i konsoli w zakresie tych prób. Nie potrzeba nowej zależności przeglądarkowej ani grafowej.
**Scenariusze testowe:**
1. Trasa `/flow-map` w zbudowanej aplikacji jest dostępna bez sesji, ma poprawne oznaczenia źródła i wersji oraz szkielet kontrolek, a jej zasoby poprawnie się wczytują. Błąd uruchomienia własnego serwera lub zajęty port powoduje niepowodzenie testu; test nigdy nie przyłącza się do obcej usługi.
2. W odizolowanej bazie ustalić początkowy stan chronionych rekordów, wykonać demonstrację, import i eksport w przeglądarce, a następnie niezależnie odczytać rekordy i potwierdzić brak zmian. Sprawdzić w ruchu sieciowym przeglądarki, że MAP nie odczytuje ani nie zapisuje danych przez API; istniejące chronione punkty końcowe nadal odmawiają dostępu anonimowego. Test integracyjny potwierdza brak nowych kolekcji, punktów końcowych i ścieżki przyjęcia zestawów do systemu; nie tworzyć w tym celu trwałych tabel EVT.
3. Rzeczywiście przejść poniższą ścieżkę użytkownika i wykonać macierz prób w przeglądarce, łącznie z pobraniem i ponownym wczytaniem pliku oraz powrotem do pracy po błędnym imporcie; osobno zapisać niepowodzenia i powtórzenia prób.
4. Zachować testy regresji wspólnych PRC/STK/ECO, receptur i historii oraz dotychczasowych funkcji. W wykazie dowodów kontrola nieudana pozostaje nieudana, a niewykonana — oczekująca.
**Weryfikacja:** Dowody ze wskazaniem źródeł wiążą konkretne kanoniczne kryterium AC z wynikiem testu lub próby w przeglądarce i z bieżącą kompilacją; zakończenie zadania wymaga dowodów zarówno z modułów, jak i z rzeczywistej ścieżki użytkownika.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Weryfikacja dotyczy przyszłej realizacji: niniejszy plan nie potwierdza żadnego wyniku testu produktu, kompilacji ani testu dymnego.

| Kontrola | Wymagane dowody |
|---|---|
| Instalacja i środowisko | Instalacja zgodna z plikiem blokady przez `npm ci`; zapisane informacje o `.node-version`, Node/npm oraz pochodzeniu zależności i pliku blokady |
| Testy jednostkowe i komponentowe | `npm run test`: testy U1–U6 i dotychczasowe testy regresji, z dokładną liczebnością oraz wykazem niepowodzeń i pominięć |
| Integracja | `npm run test:integration`: test izolacji MAP w jednorazowym środowisku i dotychczasowe zestawy testów; bez użycia rzeczywistego systemu docelowego |
| Analiza statyczna i bezpieczeństwo | `npm run lint`, `npm run typecheck`, `npm run security`; ocenić ustalenia i odnotować każde odstępstwo zatwierdzone przez właściciela |
| Wersja produkcyjna | `npm run build` **przed** `npm run test:map:production`; zachować dotychczasowe kroki produkcyjnych testów dymnych i ich wyniki |
| CI | Dotychczasowy proces Verify dla PR/main; dodać test dymny MAP po kompilacji, a przy niepowodzeniu krytycznej kontroli zakończyć proces błędem. Sama konfiguracja CI nie potwierdza, że włączono wymuszanie kontroli przed scaleniem |

Pochodzenie kompilacji produkcyjnej dokumentować zgodnie z obowiązującymi zasadami zapewnienia jakości: zapisać SHA źródeł, ewentualne niezatwierdzone zmiany w kodzie wykonywalnym mające znaczenie dla testu, czas i identyfikator kompilacji oraz faktyczną kolejność: kompilacja → własny serwer → test dymny/próba w przeglądarce. Po zmianie kodu wykonywalnego ponowić kompilację. Czyste drzewo robocze nie dowodzi aktualności kompilacji, a wynik wcześniejszej kompilacji nie potwierdza stanu bieżącej rewizji. MAP nie wymaga przebudowy mechanizmu dokumentowania źródeł i kompilacji tak, by sam się weryfikował, ani naprawy środowiska testowego B2B.

Macierz prób w rzeczywistej przeglądarce (serwer ze zbudowaną aplikacją; wystarczą narzędzia przeglądarkowe dostępne na hoście):

| Środowisko lub obszar | Czynności do wykonania i wyniki do sprawdzenia |
|---|---|
| Komputer 1440×1000 | Przejść przez nowy odsyłacz; wybrać B i ziarno, uruchomić przy 60×, wstrzymać, przetworzyć jednym krokiem jedno z równoczesnych zdarzeń i zrestartować; sprawdzić obie partie, drogę i filtry, szczegóły, zmianę skali, przesuwanie, dopasowanie i oba szablony |
| Telefon 390×844 | Ukończyć A, wyeksportować plik i ponownie go wczytać; kontrolki, szczegóły i lista pozostają dostępne, przesuwanie dotykiem nie blokuje przewijania strony, a układ nie wykracza poza granice dokumentu |
| Tablet 768×1024 | Sprawdzić oczekiwanie w B i odpad w C, oba szablony oraz listę; kontrolki pozostają użyteczne przy powiększeniu 200% |
| Komputer, tylko klawiatura, powiększenie 200% | Sprawdzić wybór scenariusza i ziarna, odtwarzanie, węzeł mapy i drogę partii, filtry, listę, kontrolki widoku oraz zamknięcie szczegółów i powrót fokusu; wszędzie fokus jest widoczny, a nazwy elementów zrozumiałe |
| Preferencja ograniczonego ruchu i wyłączenie animacji | W D i podczas czterogodzinnego odcinka pasywnego zachowane są czas, stan i ilości, bez animowanych cząstek; jawne transfery pozostają czytelne dzięki statycznym strzałkom i historii |
| Import, błędy i sieć | Pobrać rzeczywisty plik JSON, ponownie go wczytać i odtworzyć identyczny wynik; błędna wersja, odwołanie lub jednostka powodują widoczne odrzucenie importu bez zastąpienia poprzedniego przebiegu; brak przesyłania danych na serwer, modyfikacji przez API oraz błędów konsoli i hydratacji |

Porównać także 1×/60× i oba szablony w testach z wstrzykiwanym zegarem; nie czekać godzinami w przeglądarce ani nie zastępować rzeczywistych interakcji zrzutem ekranu z wcześniej ustawionym stanem końcowym. Udokumentować spójność tokenów stylu neobrutalistycznego, legendę tekstową, rozróżnienie znanego zera, braku danych i błędu, równoważność listy i dostosowanie szczegółów do rozmiaru ekranu. Dla każdego wiersza macierzy zapisać stan wykonania i wynik (wykonano/zaliczono/nie zaliczono/oczekuje), środowisko oraz, jeśli przydatne, zrzuty ekranu. Próby nie stanowią ogólnego certyfikatu dostępności.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- U1–U7 zapewniają opisane zachowanie i potwierdzające je dowody; sam szkielet strony, wstępnie ustawiony stan końcowy lub opis niewykonanego testu nie wystarcza do ukończenia żadnej jednostki.
- Każde wymaganie MAP-REQ i kryterium MAP-AC objęte TASK-MAP-001 ma wynik w `docs/verification/flow-map.md`; warunkowe postanowienia dotyczące przyszłego trybu LIVE i autoryzacji są oznaczone jako niesprawdzone, z dokładnym wskazaniem granicy weryfikacji, a nie jako spełnione przez trasę syntetyczną.
- Niezależne wartości oczekiwane potwierdzają chronologię, podział 15+15, zachowanie bilansu w C, brak ruchu w fazie pasywnej, stabilność geometrii i niezmienność wyników przy różnych prędkościach, szablonach i po normalizacji danych ręcznych.
- Kompilacja produkcyjna i test dymny, eksport i ponowny import JSON w rzeczywistej przeglądarce, obsługa klawiaturą, próby na telefonie i tablecie, powiększenie oraz ustawienia ruchu mają udokumentowane wyniki ze wskazaniem źródeł. Brak wymaganego dowodu uniemożliwia zakończenie; warunki prawne i dopuszczenie danych rzeczywistych pozostają odrębne.
- Brak zapisu danych produkcyjnych lub zapisu przez API, nowego stanu trwałego i zależności grafowej; nie pozostają porzucone eksperymentalne mechanizmy renderowania, moduły harmonogramowania, prowizoryczne obejścia dla zestawów testowych ani martwy kod.
- Aktualizować wyłącznie wskazane miejsce zapisu stanu i dowodów zadania, gdy uzasadniają to dowody. Plan nie jest drugim rejestrem zadań i nie upoważnia do zatwierdzania zmian w Git, wysyłania ich do zdalnego repozytorium ani wydania.
