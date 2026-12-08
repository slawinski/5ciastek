---
title: Obserwacje fermentacji partii ciasta — plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="fermentation-batch-observations---plan"></a>

# Obserwacje fermentacji partii ciasta — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Piekarz może ponownie otworzyć kartę partii i sprawdzić, kto, co i kiedy zaobserwował, jakich danych brakowało i co później skorygowano.
- **Sposób realizacji:** Prywatne zapisy partii w FER, do których można jedynie dopisywać kolejne wpisy, powiązane z konkretnymi publikacjami receptur (KTD1–3).
- **Dokumenty rozstrzygające:** [TASK-FER-001](../projects/fermentation.md#task-fer-001) określa zakres i stan realizacji; [FER](../specs/fermentation.md) określa zachowanie na podstawie powiązanych kontraktów REC i EVT. Decyzje oraz zasady zapewnienia jakości i bezpieczeństwa rozstrzygają kwestie należące do ich zakresu. Ten plan określa jedynie sposób implementacji.
- **Warunki realizacji:** Gałąź `feat/fermentation-observations`, punkt wyjścia `822864a`. Implementację i weryfikację przeprowadź na jednorazowych danych syntetycznych po uzyskaniu odrębnej zgody. O przekazaniu prac do realizacji decyduje właściciel repozytorium; o rzeczywistym użyciu decydują wyznaczone osoby odpowiedzialne za wydanie, eksploatację i prywatność.
- **Kiedy wstrzymać prace:** Wstrzymaj prace zależne od wspólnego mechanizmu porządkowania lub odtwarzania zdarzeń EVT bądź od faktów z innego źródła, jeśli te zależności są niedostępne. Nie zbieraj rzeczywistych danych ani nie udostępniaj obszaru roboczego rzeczywistym użytkownikom przed spełnieniem odpowiednich warunków podanych poniżej.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Dodaj polskojęzyczny obszar roboczy, w którym można zapisać i ponownie odczytać ręczne obserwacje fermentacji danej partii ciasta, ocenę piekarza i opcjonalne zdjęcie miękiszu. Zachowaj pierwotne wpisy i pokazuj korekty w historii.

<a id="problem-frame"></a>

### Opis problemu

Parametry receptury i szacunki kalkulatora nie pokazują, co stało się z konkretną partią. Bez zapisu wskazującego źródło danych osoba wracająca do partii nie odróżni rzeczywistego odczytu od przypuszczenia ani nie odtworzy kontekstu receptury po jej zmianie.

<a id="requirements"></a>

### Wymagania

**Kontekst i pomiary**

- R1. Powiąż każdą partię z konkretną opublikowaną wersją receptury. Zachowaj dane o mące, nawodnieniu, ilości zaszczepu i soli oraz datowaną historię zakwasu wraz ze źródłami i podstawami podanych wartości. Oznacz braki i niejednoznaczności bez zgadywania. [FER-REQ-001](../specs/fermentation.md#fer-req-001), [REC-REQ-001](../specs/recipes.md#rec-req-001).
- R2. Pokaż rzeczywisty początek i koniec fermentacji w masie, rozrostu końcowego i fermentacji w chłodzie. Dla każdej temperatury podaj czas, źródło i miejsce pomiaru: ciasto, otoczenie lub urządzenie. Zachowaj czasy etapów trwających przez noc; odróżnij przedziały bez pomiarów i dane bez wymaganych informacji od odczytów. [FER-REQ-002](../specs/fermentation.md#fer-req-002), [EVT-REQ-001](../specs/production-records.md#evt-req-001) wyłącznie w zakresie pochodzenia danych.
- R3. Przyjmuj dostępne dane o pH, kwasowości, wilgotności i aktywności zakwasu wraz z odpowiednimi metodami i jednostkami. Brak danych nigdy nie blokuje historii temperatury i czasu ani nie oznacza zera. [FER-REQ-003](../specs/fermentation.md#fer-req-003).

**Wynik i ochrona historii**

- R4. Umożliw uprawnionemu piekarzowi zapisanie w karcie partii rzeczywistego czasu trwania, przyrostu wraz z podstawą jego określenia, objętości, zdjęcia miękiszu oraz własnej oceny. Pokaż autora i czas oceny oraz wskaż, jakich danych potwierdzających wynik brakuje. [FER-REQ-004](../specs/fermentation.md#fer-req-004).
- R5. Egzekwuj uprawnienia przy zapisie i na wszystkich ścieżkach odczytu wersji bieżącej lub przypiętej. Zamiast zmieniać wcześniejsze wpisy, zachowuj korekty ze wskazaniem korygowanego wpisu, oczekiwanej wersji, przyczyny, autora i wartości przed zmianą i po niej. Przed przyjęciem korekty sprawdź wszystkie istniejące zależności. [FER-REQ-009](../specs/fermentation.md#fer-req-009) i [FER-AC-007](../specs/fermentation.md#fer-ac-007) wyłącznie w zakresie uprawnień i historii objętych zadaniem; [EVT-REQ-002](../specs/production-records.md#evt-req-002) jako podstawa obsługi korekt.
- R6. FER-001 służy wyłącznie do zapisu i odczytu obserwacji. Nie przewiduje wyników, nie kalibruje modelu, nie sygnalizuje automatycznie gotowości, nie zatwierdza HACCP ani nie podejmuje decyzji dotyczących bezpieczeństwa. Stosuj polskie teksty interfejsu zgodnie z [zasadami projektowania interfejsu](../design-system.md#ui-accessibility).

<a id="key-flows"></a>

### Główne scenariusze użycia

- F1. Piekarz wybiera dostępną dla niego publikację REC i zapisuje kontekst. Następnie, w miarę uzyskiwania informacji, wprowadza etapy, odczyty i luki, o których wie. Każdy przyjęty zapis można ponownie otworzyć niezależnie od pozostałych. Obejmuje R1–R3, R5.
- F2. Piekarz dodaje zmierzony wynik oraz ocenę lub zdjęcie, jeśli nimi dysponuje. W karcie tej samej partii pojawiają się nowe fakty; system nie przypisuje werdyktu partiom bez oceny. Obejmuje R4–R6.
- F3. Osoba z prawem odczytu ponownie otwiera bieżący zapis lub dokładnie wskazaną wcześniejszą wersję. Uprawniony piekarz może dopisać korektę z uzasadnieniem w widoku bieżącym. Operacja niedostępna, niedozwolona lub oparta na nieaktualnej wersji nigdy nie jest przedstawiana jako udany zapis. Obejmuje R1–R6.

<a id="scope-boundaries"></a>

### Granice zakresu

- Zakres nie obejmuje wspólnego strumienia EVT, rejestratora OBS, automatycznego rejestrowania początku i końca, przekazywania danych do PLN, danych o zapasach, pracy i zasobach, pobierania danych na żywo z czujników ani integracji z MAP. Scenariusze inwestycyjne nie wymagają FER; FER nie zastępuje dostarczonych okien czasowych PRC.
- Zakres nie obejmuje interpolacji, monitoringu kamerą, oceny pracowników, analizy zdjęć, eksportu ani API do automatyzacji. Wróć do integracji dopiero wtedy, gdy danych będzie potrzebował inny odbiorca spełniający wymagania. Pozostaw istniejący kalkulator i przykładową historię wypieków bez zmian.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

- [TASK-FER-002](../projects/fermentation.md#task-fer-002) obejmuje wersję bazową modelu, kalibrację, niepewność, okna kontroli, alarmy odchyleń, walidację i historię wersji prognoz. Ten plan nie obejmuje FER-REQ-005–008 ani części FER-REQ-009/FER-AC-007 dotyczącej kalibracji i ponownego przeliczenia.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="assumptions"></a>

### Założenia

- Użyj lokalnej karty partii bez współdzielenia pracy ani przenoszenia własności. Wstępny podział zgodny z zasadą najmniejszych uprawnień: `baker` jest właścicielem swoich partii, może je odczytywać, dopisywać wpisy i wprowadzać korekty; `administrator` ma wyłącznie prawo odczytu w ramach nadzoru; `editor` i użytkownicy anonimowi nie mają dostępu do FER. Przed rzeczywistym użyciem potwierdź faktyczny przydział ról w danym wdrożeniu i cel nadzoru. Istniejące role dotyczące receptur same w sobie nie nadają prawa do zatwierdzania w FER.
- Do obowiązującej wersji wyniku można dołączyć jedno opcjonalne zdjęcie miękiszu. Wcześniejsze wersje mogą zachować poprzednie zdjęcia zgodnie z zatwierdzonymi zasadami retencji. Podane niżej ograniczenia to limity techniczne pierwszego wdrożenia, a nie normy piekarskie, kryteria oceny ani wymogi prawne.
- Przy ręcznym odczycie można wskazać przyrząd lub dokument papierowy jako źródło, co nie oznacza integracji z przyrządem. Definicje ocen wprowadzone przez użytkownika są materiałem źródłowym, a nie konfigurowalnymi progami globalnymi. Syntetyczne dane testowe mogą zawierać przykładowe definicje, ale nie ustanawiają zasad.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Prowadź kartę FER zamiast strumienia EVT.** Utwórz nieprzenoszący informacji klucz partii FER i przechowuj niezmienne, numerowane wersje karty w lokalnej bazie SQLite. Jedno polecenie tworzy kontekst, dodaje jeden nowy fakt albo dopisuje jedną uzasadnioną korektę. Do optymistycznej kontroli współbieżności i odczytu dokładnej wersji dokumentu użyj stałych identyfikatorów faktów oraz numeru wersji w obrębie partii, a nie pola `sequence` EVT ani globalnego odtwarzania zdarzeń. Pochodzenie danych wymagane przez EVT dokumentują: `schemaVersion`, identyfikatory wersji i faktu, lokalny identyfikator partii, lokalny identyfikator etapu, jeśli dotyczy, `occurredAt`, nadawany przez serwer `recordedAt`, `source` oraz tożsamość uwierzytelnionego użytkownika. Przy tworzeniu karty zachowaj identyfikator publikacji REC, klucz jej wersji i minimalny, niezmienny wyciąg z publikacji dostępnej dla użytkownika. Nigdy nie uzupełniaj go danymi z bieżącego szkicu. Rozwiązanie nie wymaga ani wdrożenia OBS, ani [DEC-002](../decisions.md#dec-002). Jeśli konieczne stanie się wspólne pobieranie danych lub wspólna obsługa korekt, wstrzymaj prace na granicy tej integracji. [DEC-001](../decisions.md#dec-001) została przyjęta: zapisuj zależne masy soli i masy z REC z kanoniczną precyzją w gramach za pomocą istniejących funkcji pomocniczych REC; nie stosuj reguły dla mas do procentów, temperatury ani objętości.
- KTD2. **Odtwarzaj widok bieżący, przypięty i skorygowany za pomocą jednej projekcji podlegającej walidacji.** Przechowuj dane wersji o określonych typach; odróżniaj dopisanie od korekty. Korekta wskazuje fakt o stałym identyfikatorze (lub wpis podrzędny kontekstu albo wyniku) i oczekiwaną wersję bieżącą. Zachowuje ustalone przez serwer wartości przed zmianą i po niej, autora, czas i przyczynę. Nie może zmienić przypisania partii, publikacji ani osoby zgłaszającej. Sprawdź kartę w stanie po proponowanej zmianie oraz fakty, do których się odwołuje, a następnie atomowo dopisz zmianę albo ją odrzuć. Na przykład skrócenie zakończonego etapu tak, że przypisany odczyt wypadłby poza jego granice, powoduje konflikt ze wskazaniem tego odczytu; nigdy nie przesuwaj go automatycznie. Składaj kolejne wersje do dokładnie wskazanej wersji, do której użytkownik ma dostęp. Dziel listy kart i historię audytową na strony, odmawiaj odczytu w razie uszkodzonych lub brakujących powiązań i unikaj serializacji bajtów zdjęć w projekcjach. Odróżniaj kolejność przyjęcia wpisów od kolejności zdarzeń; sortuj punkty pomiarowe według chwili zdarzenia, stosując stałą regułę przy jednakowych czasach.
- KTD3. **Uwierzytelniaj użytkownika w każdym punkcie dostępu; wykonuj jeden zapis w jednej transakcji.** Wykorzystaj logowanie modułu receptur, aktualny kontekst użytkownika oraz jawne `overrideAccess: false`; zalecenia dla głównej linii rozwojowej Payload nie potwierdzają ustawień domyślnych przypiętej wersji 3.x. Przed zdekodowaniem lub zwróceniem karty sprawdzaj przy każdym odczycie, także zdjęć i ponowionych żądań, uprawnienia właściciela lub osoby nadzorującej **oraz** bieżącą widoczność publikacji REC. Brak lub niedostępność partii, wskazanej wersji lub zdjęcia skutkuje ogólnym komunikatem o niedostępności, bez metadanych. Nigdy nie zastępuj nieznanej wersji najnowszą. Zablokuj ogólne operacje CRUD dla FER w REST i panelu administracyjnym, włącznie z odczytem. Używaj dedykowanych akcji serwerowych i stron oraz prywatnej ścieżki dostępu do zdjęć. Uprawnienia do dopisywania i wewnętrznego odczytu ogranicz do pojedynczego żądania; klient nie może ich sfabrykować w przesłanych danych. Mechanizmy kontrolne kolekcji odrzucają dane o błędnej strukturze, niedozwolone zmiany i podstawienie tożsamości nawet w razie ominięcia ogólnej kontroli dostępu. Zgodnie z istniejącym wzorcem obsługi transakcji SQLite ponownie sprawdź dostęp, a przed porównaniem wersji bieżącej sprawdź potwierdzenie dla pary użytkownik–klucz żądania. Ten sam klucz i to samo polecenie w postaci kanonicznej (łącznie ze skrótem przesłanego pliku) zwracają pierwotne potwierdzenie. Zmienione dane wejściowe lub nieaktualna oczekiwana wersja oznaczają konflikt bez częściowego zapisu. Wymuś unikalność par użytkownik–klucz żądania i partia–wersja. Przy chwilowym konflikcie o zasoby zwróć błąd pozwalający ponowić próbę; nie sygnalizuj sukcesu przed zatwierdzeniem transakcji.
- KTD4. **Zapisuj dane zdjęć prywatnie i atomowo.** Dla jednego opcjonalnego załącznika JPEG/PNG preferuj osobny wiersz z limitem rozmiaru, zapisywany w tej samej transakcji SQLite co powiązana wersja wyniku. Zapisuj jedynie znormalizowane bajty JPEG jako tekst base64 o ograniczonej długości, wraz z nieprzenoszącym informacji identyfikatorem, partią, skrótem i wymiarami. Unikaj publicznego drzewa plików, osobnego zatwierdzania zapisu w magazynie obiektowym i wyścigów przy usuwaniu osieroconych plików. Sprawdź uprawnienia przed przetwarzaniem i ponownie przy zatwierdzaniu. Ogranicz pliki źródłowe do 6 MiB w ramach istniejącego limitu 8 MB na treść żądania akcji. Po zdekodowaniu obraz może mieć najwyżej 24 megapiksele, a zapisany JPEG najwyżej 512 KiB i 1600 px na dłuższym boku. Dodaj `sharp` jako bezpośrednią zależność z wersją przypiętą w pliku blokady (w wersji bazowej zależność pośrednia ma już przypiętą wersję `0.35.5`; przy implementacji sprawdź, która wspierana wersja jest bezpieczna). Sprawdź rzeczywistą sygnaturę JPEG/PNG i format rozpoznany przez dekoder, dopuść tylko pojedynczy obraz nieruchomy, uwzględnij orientację, zakoduj obraz ponownie i usuń metadane, w tym GPS. Odrzuć nieprawidłowe lub za duże obrazy przed zapisem. Nie utrwalaj pierwotnej nazwy pliku, adresu URL ani nieprzetworzonych bajtów. Użyj uwierzytelnionego żądania GET w obrębie tego samego źródła pod adresem `/fermentation-observations/[batchKey]/photos/[photoId]`. Sprawdź, czy do zdjęcia odwołuje się dostępna dla użytkownika wersja tej partii. Zwracaj stały typ `image/jpeg` oraz `nosniff` i `Cache-Control: private, no-store`; nigdy nie kieruj zdjęcia przez współdzielony optymalizator. Zobacz [zalecenia OWASP dotyczące przesyłania plików](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) i [dokumentację danych wyjściowych Sharp](https://sharp.pixelplumbing.com/api-output/). Przy przewidywanej niewielkiej ilości danych wspólny zapis i wspólna kopia zapasowa mają przewagę nad systemem plików lub zdalnym zasobnikiem. Przed rzeczywistym wydaniem zmierz rozmiar odtwarzanych danych i czas odtwarzania; nie zakładaj okresu retencji bez podstaw.
- KTD5. **Opisuj, czy dane mają wymagany kontekst, zamiast oceniać ich prawdopodobieństwo.** Na serwerze sprawdzaj znaczniki czasu jako datę i godzinę kalendarzową z jawnie podaną strefą i przesunięciem względem UTC (sprawdź ich zgodność; odrzuć nieistniejący czas lokalny lub taki, którego niejednoznaczności nie rozstrzygnięto). Zapisuj chwilę zdarzenia oraz wprowadzoną strefę i przesunięcie, obliczaj czas trwania w minutach także przez północ i zmianę czasu, dopuszczaj wpisy po fakcie. Rodzaje etapów to `bulk`, `proof`, `retard`; każdy etap ma stały identyfikator, a jego początek i koniec ustala się osobno. Odrzuć koniec bez początku lub wcześniejszy niż początek. Nie wyznaczaj brakujących granic przez domysł. Pokazuj osobne wiersze dla punktów z czasem pomiaru i dla zgłoszonych przedziałów bez pomiarów; nigdy nie łącz punktów ani nie zakładaj dopuszczalnej długości przerwy. Odróżniaj brak wartości, wartość niejednoznaczną lub bez wymaganych informacji oraz wartość zarejestrowaną. Przy temperaturze w °C podawaj miejsce i źródło pomiaru. pH jest bezwymiarowe, a wilgotność podaje się w %. Dla kwasowości zapisuj dostarczoną metodę i jednostkę lub wyraźnie oznacz brak tych informacji. Historia i aktywność zakwasu obejmują datowane źródło oraz odpowiednią metodę i jednostkę. Zachowuj dokładne wartości dziesiętne, jawne jednostki i podstawy. Różnicę objętości obliczaj tylko ze zgodnych pomiarów przed zmianą i po niej, podając objętość początkową jako podstawę i nie modyfikując danych wejściowych. Ocena to opis jakościowy ze wskazanym źródłem albo wynik powiązany z dostarczoną skalą lub definicją gotowości. Podaj autora, czas oceny i informacje pozwalające ją zakwalifikować. Nie wprowadzaj wbudowanej skali, progu ani automatycznej interpretacji.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

W KTD2 przez dopisanie wpisu można po raz pierwszy podać koniec istniejącego etapu lub dodać pierwszą ocenę albo zdjęcie do istniejącego wyniku. Każdy taki wpis ma własne informacje o pochodzeniu i stałe powiązanie z wpisem nadrzędnym. Zastąpienie już zapisanej wartości wymaga korekty. W KTD3 generuj HTML listy i szczegółów oraz dane nawigacyjne w kontekście konkretnego żądania i poza współdzieloną pamięcią podręczną. Ponownie sprawdzaj uprawnienia przy odświeżaniu, ponowieniu żądania i pobraniu zdjęcia metodą GET.

```mermaid
flowchart TB
  UI[Polskojęzyczny obszar roboczy] --> S[Akcje serwerowe FER i odczyt w granicach uprawnień]
  Login[Istniejąca sesja modułu receptur] --> S
  S --> REC[Niezmienna publikacja REC dostępna dla użytkownika]
  S --> DB[(Wersje kart FER i prywatne zdjęcia w SQLite)]
  DB --> P[Projekcja bieżącej lub przypiętej wersji karty]
  P --> UI
  UI --> G[Uwierzytelnione pobranie zdjęcia metodą GET]
  G --> S
```

```mermaid
flowchart TB
  A[Bieżące polecenie z potwierdzonymi uprawnieniami] --> B{Czy zapisano już tę parę użytkownika i klucza żądania?}
  B -->|Ten sam odcisk danych| C[Zwróć pierwotne potwierdzenie]
  B -->|Inny odcisk danych| D[Konflikt bez zapisu]
  B -->|Nowa para| E{Czy oczekiwana wersja jest aktualna i zależności są poprawne?}
  E -->|Nie| D
  E -->|Tak| F[Dopisz wersję i opcjonalne zdjęcie w jednej transakcji]
  F -->|Zatwierdzono| H[Zwróć potwierdzenie tej konkretnej wersji]
  F -->|Brak potwierdzenia| I[Pokaż brak potwierdzenia zapisu i ponów z tym samym kluczem]
```

| Rodzaj wpisu | Zapisywane identyfikatory i powiązania | Odczyt |
|---|---|---|
| Kontekst partii | Pierwsza wersja, nieprzenoszący informacji klucz partii, właściciel, identyfikator publikacji REC i klucz jej wersji, niezmienny wyciąg oraz kontekst z osobno wskazanymi źródłami | Bez podstawiania bieżącego składu receptury |
| Fakt | Wersja ze stałym identyfikatorem faktu i informacjami o pochodzeniu: etap, punkt pomiarowy, zgłoszona luka, wpis dotyczący zakwasu lub wynik z oceną | Projekcja najnowszej lub przypiętej wersji; widok chronologiczny niezależny od kolejności zapisu |
| Korekta | Wersja ze wskazaniem korygowanego faktu, poprzednika, autora, czasu, przyczyny oraz wartości przed zmianą i po niej | Nadal można odwołać się do oryginału; widok uwzględnia korektę dopiero po zatwierdzeniu transakcji |
| Zdjęcie | Osobny prywatny wiersz powiązany z partią i wersją, w której dodano zdjęcie | Pobieranie na podstawie odwołania z wersji tej samej partii i aktualnych uprawnień, również dla starszych wersji |

<a id="repository-grounding"></a>

### Podstawy w repozytorium

- `package.json` i `src/payload.config.ts` wskazują rzeczywiście używane technologie: Next App Router, Payload 3.94.2 i SQLite. Te informacje mają pierwszeństwo przed nieaktualnym opisem technologii z okresu migracji w przewodniku wprowadzającym. Konfiguracja wyłącza GraphQL i nie rejestruje kolekcji FER, EVT ani multimediów.
- `src/app/(app)/page.tsx` odtwarza po stronie klienta stan zapytania kalkulatora; `src/features/fermentation/fermentation.actions.ts` oblicza dotychczasowe szacunki, ale nie zapewnia trwałego zapisu partii. `src/features/history/components/HistoryDashboard.tsx` wyświetla `MOCK_HISTORY`, a nie dane z rzeczywistych obserwacji.
- `src/collections/recipes.ts` tworzy niezmienne migawki publikacji i ogranicza odczyt przez piekarza do publikacji dla grupy `bakers`. `src/features/production-plans/access.ts` chroni zarówno kopie treści publikacji, jak i bezpośrednie powiązania. `src/features/b2b-orders/access.ts` pokazuje wzorzec nadawania uprawnień do transakcji w obrębie żądania. `src/db/sqlite.ts` implementuje `BEGIN IMMEDIATE` i zamyka dedykowane połączenia po zatwierdzeniu lub wycofaniu transakcji. Wykorzystaj te wzorce bez przejmowania ról ani reguł biznesowych innej domeny.
- Odrzucono wspólną implementację EVT, ponieważ wymaga nierozstrzygniętych ustaleń projektowych DEC-002. Edytowalny wiersz partii nie zachowałby oryginału. Przechowywanie prywatnych zdjęć o ograniczonym rozmiarze w bazie eliminuje dodatkowy magazyn i potrzebę koordynowania obsługi awarii odrębnej usługi. Wróć do tej decyzji tylko wtedy, gdy osoba odpowiedzialna za wydanie wykluczy to rozwiązanie na podstawie pomiarów pojemności lub potrzeb związanych z retencją.

<a id="external-gates-and-risks"></a>

### Zewnętrzne warunki dopuszczenia i ryzyka

- **Rozpoczęcie prac:** Właściciel repozytorium wraz z wykonawcą przegląda model zagrożeń dla danych i dostępu w określonym zakresie, zgodnie z [TASK-ASS-001](../projects/engineering-assurance.md#task-ass-001). Dane wewnętrzne lub handlowe obejmują kontekst receptury, odczyty źródłowe, wyniki i obrazy. Dane powiązane z osobami obejmują identyfikatory uwierzytelnionych użytkowników, przypisane im oceny oraz potencjalne wizerunki lub informacje identyfikujące w swobodnym tekście albo w samym obrazie. Granice zaufania przebiegają między sesją a usługą, przesłanymi danymi a schematem lub dekoderem, wersją karty a zakresem widoczności REC oraz bazą a odizolowanym środowiskiem odtwarzania. W logach umieszczaj tylko bezpieczne identyfikatory korelacji i kategorie błędów; pomijaj treść żądań i odpowiedzi, tekst źródłowy, bajty zdjęć, nazwy plików, adresy e-mail i dane uwierzytelniające.
- **Rzeczywiste konta i dane — P0:** Osoba odpowiedzialna za wydanie wymaga wskazania konkretnych dowodów dotyczących dostępu, odtwarzania, prywatności i wydania ([ASS-002](../projects/engineering-assurance.md#task-ass-002), [ASS-003](../projects/engineering-assurance.md#task-ass-003), [ASS-005](../projects/engineering-assurance.md#task-ass-005), [ASS-006](../projects/engineering-assurance.md#task-ass-006)). Osoba odpowiedzialna za prywatność lub administrator danych dokumentuje cel, podstawę prawną, minimalizację danych, odbiorców, zatwierdzone zasady retencji, dostępu i eksportu oraz usuwania lub anonimizacji, również w kopiach zapasowych. Zdjęcia mają przedstawiać wyłącznie wypiek, bez osób i elementów umożliwiających identyfikację. Usuń metadane, ale nie zakładaj, że usuwa to informacje identyfikujące z samego obrazu. Ogranicz zbieranie zdjęć do czasu spełnienia TASK-ASS-005 dla rzeczywistego wdrożenia. Zwykłe operacje CRUD nie mogą usuwać historii audytowej. Zatwierdzone działania związane z cyklem życia danych podlegają osobnej kontroli, której działanie należy udokumentować przed użyciem. Osoba odpowiedzialna za wydanie sprawdza, czy mechanizmy CI i zestawy reguł są faktycznie egzekwowane, i odnotowuje pominięcia; sam pomyślny przebieg nie wystarcza.
- **Rzeczywiste obserwacje produkcyjne — P1:** Nawet ręczny wpis podlega P1, gdy służy jako dowód rzeczywistego zdarzenia produkcyjnego. Osoby odpowiedzialne za eksploatację i odtwarzanie sprawdzają w FER ponawianie żądań, współbieżność, korekty, ponowne uruchomienie, kopię zapasową i odtworzenie w izolacji oraz przeprowadzają próbę ręcznej procedury zastępczej. Te lokalne dowody nie oznaczają realizacji [ASS-004](../projects/engineering-assurance.md#task-ass-004) ani DEC-002. Przed rzeczywistą oceną według ustalonych kryteriów piekarz lub osoba odpowiedzialna za procedurę podaje skalę i punkt gotowości ([FER-JUDGMENT](../decisions.md#request-classification)). Ich brak nie blokuje implementacji na danych syntetycznych ani zapisu opisowego. Każde późniejsze stwierdzenie o kalibracji wymaga wcześniejszych rzeczywistych ocen własnych partii; FER-001 nie może stanowić podstawy takiego stwierdzenia.
- **Użycie wysokiego ryzyka — P2 tylko w stosownych przypadkach:** Jeśli wdrożenie ma obejmować procedurę kontroli jakości, wykorzystanie zapisów na potrzeby HACCP lub identyfikowalności bądź monitoring kamerą, wstrzymaj prace. Uzyskaj decyzję osoby odpowiedzialnej za daną dziedzinę i dowody właściwe dla procedury ([ASS-008](../projects/engineering-assurance.md#task-ass-008), [kontrola bezpieczeństwa żywności](../engineering-assurance.md#ass-food-safety)). Plan nie obejmuje żadnego z tych zastosowań.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-sourced-inputs-and-historical-projection"></a>

### U1. Zdefiniowanie danych wejściowych ze źródłami i odtwarzania stanu historycznego

**Cel:** Nadaj każdemu wpisowi postać podlegającą walidacji i zapewnij jeden deterministyczny sposób odczytu.

**Wymagania:** R1–R5; F1–F3. **Zależności:** Brak.

**Pliki:** Utwórz `src/features/fermentation-observations/schema.ts` oraz `projection.ts` i `projection.test.ts` w tym samym katalogu funkcji. Jako wzorców użyj `src/features/recipes/schema.ts`, `src/features/recipes/precision.ts` i `src/features/production-plans/deadline.ts`.

**Sposób realizacji:** Zaimplementuj KTD1, KTD2 i KTD5 jako czystą logikę domenową: ścisłe warianty schematów poleceń i zapisanych danych, odwzorowanie migawek, chronologię i kwalifikację danych, stosowanie korekt oraz sprawdzanie zależnych odwołań. Uniezależnij kanoniczną postać liczb dziesiętnych na serwerze od polskiego formatowania.

**Scenariusze testowe:**

- Obejmuje [FER-AC-001](../specs/fermentation.md#fer-ac-001). Po zapisie i odczycie migawki zachowane są: mąka żytnia, nawodnienie 80% względem mąki, sól 2% względem mąki, 20% zaszczepu ze wskazanym źródłem oraz data dokarmienia. Przy samym zapisie 20% zaszczepu pokaż `Nieznana podstawa` zamiast wyliczonego udziału. Odrzuć bez zaokrąglania zależną masę soli podaną w gramach z więcej niż trzema miejscami po przecinku.
- Obejmuje [FER-AC-002](../specs/fermentation.md#fer-ac-002). Zapisz fermentację w masie od 08:00 do 12:00, pomiary temperatury ciasta 24/25°C, zgłoszoną lukę 09:00–10:00, etap rozrostu końcowego oraz fermentację w chłodzie 20:00–06:00 z odczytem temperatury urządzenia 4°C. Zachowaj datę następnego dnia i czas trwania 600 minut dla nocy bez zmiany czasu. Dodaj temperaturę otoczenia i rozróżnij wszystkie miejsca pomiaru.
- Odrzuć odwróconą kolejność czasów, koniec bez początku, nieistniejący czas lokalny i niejednoznaczny czas przy cofnięciu zegara, jeśli nie podano jawnie jednego prawidłowego przesunięcia. Przy zmianie czasu oblicz długość etapu na podstawie rzeczywistych chwil początku i końca. Odczyt wprowadzony po fakcie umieść według czasu pomiaru, zachowując późniejszy czas zapisu.
- Zapisz pH 4.2 osobno; puste pole pH nadal oznacza brak pomiaru. Przy kwasowości bez metody lub jednostki wyraźnie oznacz ten brak. Opcjonalną wilgotność i aktywność zakwasu ze wskazanym źródłem przechowuj oddzielnie od temperatury.
- Obejmuje [FER-AC-003](../specs/fermentation.md#fer-ac-003). Przy czasie 240 minut i zmianie objętości 1→1.8 L przyrost wynosi 0.8 L względem początkowego 1 L. Brak oceny lub zdjęcia pozostaje brakiem; nie wyliczaj różnicy dla niezgodnych lub brakujących objętości.
- Skoryguj temperaturę i sprawdź widoki przypięte do pierwotnej i nowej wersji. Spróbuj skrócić etap tak, by istniejący przypisany odczyt znalazł się poza nim: odrzuć korektę ze wskazaniem identyfikatora tego faktu. Projekcja sprzed korekty pozostaje identyczna.
- Wprowadź początek bez końca, a następnie po raz pierwszy dopisz koniec do tego etapu. Wcześniejszy przypięty widok nadal nie ma końca etapu. Dodaj ocenę do dotychczas nieocenionego wyniku; pierwotna wersja pozostaje bez oceny. Kolejne zwykłe dopisanie nie może zastąpić żadnej z tych wartości.

**Weryfikacja:** Testy na danych przykładowych, bez zależności od interfejsu i Payload, wykazują, które wartości są przechowywane, a które wyliczane.

<a id="u2-persist-batch-history-and-enforce-access"></a>

### U2. Trwały zapis historii partii i egzekwowanie uprawnień

**Cel:** Zapewnij trwały zapis i ponowne otwieranie wpisów FER zgodnie z uprawnieniami, bez nadpisywania wcześniejszych faktów i ujawniania danych źródłowych.

**Wymagania:** R1–R5; F1–F3. **Zależności:** U1.

**Pliki:** Utwórz `src/collections/fermentation-observations.ts`, `src/features/fermentation-observations/access.ts`, `src/features/fermentation-observations/service.ts`, `src/tests/fermentation-observations.integration.test.ts`; zaktualizuj `src/payload.config.ts`, `payload-types.ts`, `src/collections/recipes.ts`, `src/migrations/index.ts` i dodaj wygenerowaną migrację FER oraz migawkę schematu w `src/migrations/`.

**Sposób realizacji:** Zastosuj KTD1–3, jedynie rozszerzając schemat, bez uzupełniania wcześniejszych danych. Sprawdzaj dostęp do publikacji przy tworzeniu, odczytach i ponawianiu zarejestrowanych żądań. Zachowaj odwołania do użytkowników, by można było ustalić autorstwo. Zastosuj istniejący wzorzec zabezpieczenia usuwania kont, aby zwykłe usunięcie konta nie pozostawiało niepostrzeżenie wpisów bez autora. Zasady retencji obowiązujące w eksploatacji pozostają poza tym zakresem. Przed utworzeniem projekcji wybierz i sprawdź zapisane wiersze. W tej samej migracji dodaj schemat osobnej prywatnej kolekcji zdjęć; obsługę obrazów wprowadza U3. Zastosuj przyjęty w repozytorium sposób rejestrowania migracji i prowadzenia testów integracyjnych w izolacji. Automatyczne zastosowanie schematu nie jest dowodem poprawnego wdrożenia.

**Scenariusze testowe:**

- Jako piekarz utwórz kartę na podstawie REC v1. Zmień składniki źródłowe i szkic, a następnie opublikuj v2. Zarówno przypięta, jak i bieżąca wersja FER nadal pokazują fakty z v1 i podstawy wartości wraz ze źródłami. Identyfikator szkicu ani niedostępnej publikacji nie pozwala założyć karty.
- Piekarz będący właścicielem może utworzyć kartę, dopisywać wpisy i wprowadzać korekty. Inny piekarz nie może wyświetlić jej na liście, otworzyć ani przesłać korekty. Administrator może odczytywać, ale nie zapisywać; redaktor i użytkownik anonimowy nie mogą odczytywać ani zapisywać. Odbierz właścicielowi rolę lub dostęp do źródła REC i sprawdź, czy lista, odczyt przypiętej wersji i ponowne pobranie potwierdzenia nie ujawniają treści. Przetestuj rzeczywiste reguły dostępu i mechanizmy kontrolne kolekcji w Local API, a także zabezpieczenia usługi.
- Obejmuje część FER-AC-007 dotyczącą historii i dostępu. Odrzuć podstawioną tożsamość użytkownika lub dowolną podmianę istniejącej oceny. Prawidłowa korekta dopisuje poprzednie i nowe dane, korekta oparta na nieaktualnej wersji nie udaje się, a wersje pierwotną i skorygowaną nadal można odczytać niezależnie.
- Dwie próby zapisu względem tej samej wersji bieżącej tworzą najwyżej jedną nową wersję. Po zasymulowaniu utraty odpowiedzi ponów zatwierdzone już żądanie i otrzymaj pierwotne potwierdzenie, również po dopisaniu kolejnego wpisu. Ponowne użycie klucza z innymi wartościami skutkuje konfliktem. Wymuszony błąd zapisu nie pozostawia wersji ani potwierdzenia.
- Nieznane wskazanie wersji, wskazanie wersji innej partii ani uszkodzone dane lub łańcuch wersji nigdy nie skutkują pokazaniem najnowszej wersji ani mylącej pustej karty. Odmawiaj zwykłych operacji usuwania i aktualizacji, zarówno zbiorczych, jak i pojedynczych; usuwanie powiązanego konta nie pozostawia historii bez autora.

**Weryfikacja:** Test integracyjny w izolacji z bazą zapisaną w pliku potwierdza działanie uprawnień, migracji i transakcji; same symulacje akcji nie wystarczają.

<a id="u3-save-and-serve-private-crumb-photos"></a>

### U3. Zapis i udostępnianie prywatnych zdjęć miękiszu

**Cel:** Umożliw dołączenie jednego zdjęcia do wyniku i pobieranie go wyłącznie na podstawie uprawnień do tej samej partii.

**Wymagania:** R4–R6; F2–F3. **Zależności:** U2.

**Pliki:** Utwórz `src/features/fermentation-observations/photo.ts`, `src/features/fermentation-observations/photo.test.ts`, `src/app/(app)/fermentation-observations/[batchKey]/photos/[photoId]/route.ts`; rozszerz `src/features/fermentation-observations/service.ts` i `src/tests/fermentation-observations.integration.test.ts`; zaktualizuj `package.json` i `package-lock.json`, dodając dekoder jako zależność bezpośrednią.

**Sposób realizacji:** Zastosuj KTD4. Do wysyłania formularzy wieloczęściowych użyj istniejącego uwierzytelnionego mechanizmu akcji serwerowych. Limit tej funkcji stosuj niezależnie od limitu globalnego. Tożsamość ponowionego żądania sprawdzaj na podstawie skrótu pierwotnych danych wejściowych, a nie skrótu, który może się zmienić po zastosowaniu nowszej wersji kodera. Zatwierdzaj sprawdzone bajty i nową wersję odwołującą się do nich w jednej transakcji. Późniejsze działania retencyjne wynikające z prawa muszą pozwalać ukryć lub usunąć zdjęcie bez zafałszowania pierwotnej obserwacji. Jeśli bajty są niedostępne, pokaż niedostępność zdjęcia; nie sugeruj, że nigdy go nie dołączono.

**Scenariusze testowe:**

- Dołącz syntetyczne zdjęcie nieruchome z informacją o orientacji i przykładowymi metadanymi. Przy uprawnionym odczycie pokaż znormalizowany obraz bez pierwotnych metadanych. Zwykłe obiekty DTO karty nie ujawniają bajtów zdjęcia. Po korekcie zastępującej obowiązujące zdjęcie odczytaj oba obrazy.
- Odrzuć uszkodzone obrazy, niewspierane formaty, obrazy ruchome oraz przekroczenia limitu wejściowego, wyjściowego lub wymiarów, zanim zapiszesz jakikolwiek wiersz wyniku lub obrazu. Aby zapisać wynik, wybierz poprawny plik albo jawnie prześlij formularz ponownie bez zdjęcia, zapisując sam tekst.
- Zasymuluj błąd po wstawieniu jednego wiersza i sprawdź wycofanie obu. Ponów udane przesłanie tego samego pliku bez powielania zdjęcia lub wersji. Zmiana przesłanych bajtów przy tym samym kluczu powoduje konflikt.
- Odwołanie do innej partii, inny użytkownik, brak dostępu do publikacji lub brak sesji uniemożliwiają odczyt zdjęcia nawet przy znajomości jego identyfikatora. Uprawniony odczyt zwraca dokładne bajty z nagłówkami oznaczającymi prywatność i zakaz zapisywania w pamięci podręcznej. Zdjęcie nigdy nie jest dostępne przez ogólne operacje CRUD ani optymalizator.

**Weryfikacja:** Testy dekodera, sprawdzenie atomowości w rzeczywistej bazie SQLite oraz dowód uwierzytelnionego odczytu przez HTTP w U5.

<a id="u4-build-polish-capture-and-readback"></a>

### U4. Polski interfejs wprowadzania i odczytu obserwacji

**Cel:** Umożliw wygodne ręczne wpisywanie danych, wprowadzanie korekt i przeglądanie przypiętych wersji historii na tablecie w piekarni.

**Wymagania:** R1–R6; F1–F3. **Zależności:** U2, U3.

**Pliki:** Utwórz `src/app/(app)/fermentation-observations/page.tsx`, `src/app/(app)/fermentation-observations/[batchKey]/page.tsx`, `src/features/fermentation-observations/observation.actions.ts`, `src/features/fermentation-observations/observation.actions.test.ts` oraz `BatchWorkspace.tsx`, `BatchWorkspace.module.css`, `BatchWorkspace.test.tsx` w `src/features/fermentation-observations/components/`. Zaktualizuj `src/components/Header/index.tsx`. Wzoruj się na `src/app/(app)/production-plans/[planKey]/page.tsx` i wykorzystaj istniejące `src/components/PageLayout/index.tsx` oraz `src/components/InputField/index.tsx`.

**Sposób realizacji:** Dodaj odsyłacz `Obserwacje fermentacji`. Wyświetl listę partii i publikacje dostępne do wyboru. Udostępnij odsyłacze do konkretnych wersji `?revision=<record-id>` tylko do odczytu; wprowadzanie korekty z uzasadnieniem umożliw tylko właścicielowi w widoku bieżącym. Podpisz sekcje kontekstu, etapów i odczytów, wyniku oraz historii zmian. Pokaż listę punktów i luk, a nie wykres łączący punkty. Wyświetl `Czas pomiaru`, `Zapisano`, `Brak pomiaru`, `Brak oceny` oraz oznaczenia kwalifikacji danych. Przechowuj szkic lokalnie, zapisuj na wyraźne polecenie użytkownika, blokuj powtórne operacje w trakcie zapisu i odświeżaj odpowiednie dane po otrzymaniu potwierdzenia. Jeśli po przekroczeniu czasu oczekiwania wynik operacji jest niepewny, zachowaj te same dane wejściowe i klucz oraz pokaż `Nie potwierdzono zapisu`. W razie konfliktu z nieaktualną wersją pobierz bieżącą wersję i poproś użytkownika o sprawdzenie zmian; nigdy nie stosuj ich automatycznie. Zachowaj istniejące tokeny CSS, moduły projektowane od widoku mobilnego, obsługę klawiatury i fokusu oraz unikalne identyfikatory pól. Ponownie sprawdzaj uprawnienia w akcji serwerowej i dopilnuj, aby widoki przypiętych wersji oraz widok administratora nie zawierały kontrolek edycji.

**Scenariusze testowe:**

- Utwórz kontekst, zapisz etap i temperaturę bez pól opcjonalnych, a następnie ponownie otwórz kartę w polskim interfejsie. Pokaż temperaturę ciasta 24/25°C w odróżnieniu od temperatury urządzenia 4°C, zgłoszoną lukę oraz datę następnego dnia. Wprowadź pH `4,2` i odczytaj je osobno; puste pole nie może zostać niejawnie zamienione na zero.
- Wynik pokazuje `0,8 l` wraz z objętością początkową, autora i czas oceny albo `Brak oceny`, a opcjonalnie także zdjęcie spełniające wymagania dostępności. Widok przypiętej wersji nie umożliwia edycji; bezpośrednie odsyłacze nigdy nie zastępują żądanej wersji bieżącą.
- Sprawdź błędy pól i fokus, rozróżnienie pustego widoku, niedostępności i odmowy dostępu, ponowienie niepotwierdzonego zapisu z tym samym kluczem oraz ponowne wczytanie po konflikcie wersji z zachowaniem niezapisanych danych. Sprawdź pobieranie aktualnego stanu z serwera po potwierdzeniu zapisu i po odebraniu dostępu. Brak sesji lub niewłaściwa rola uniemożliwiają wywołanie akcji zapisu.

**Weryfikacja:** Testy komponentów i akcji oraz sprawdzenie w przeglądarce na telefonie, tablecie i komputerze w U5.

<a id="u5-prove-the-built-flow-and-restore-boundary"></a>

### U5. Weryfikacja pełnego scenariusza w zbudowanej aplikacji i zakresu odtwarzania

**Cel:** Uzyskaj powtarzalne dowody na danych syntetycznych bez przedstawiania ich jako zgody na przetwarzanie rzeczywistych danych.

**Wymagania:** R1–R6; F1–F3. **Zależności:** U1–U4.

**Pliki:** Utwórz `scripts/fermentation-observations-smoke.ts`, `src/tests/fixtures/fermentation-observations-smoke.ts`, `docs/architecture/fermentation-observations.md` i `docs/verification/fermentation-observations.md`; zaktualizuj `package.json`, `docs/index.md`, a w `docs/projects/fermentation.md` tylko dowody i stan należące do tego zadania, gdy potwierdzą je wyniki. Test zbudowanego serwera w izolacji i niezależne odtwarzanie oprzyj na `scripts/production-plans-smoke.ts`.

**Sposób realizacji:** Na jednorazowym serwerze z bazą SQLite i wyraźnie określonym właścicielem przetestuj akcje uwierzytelniane za pomocą ciasteczka, rzeczywiste strony, odmowę bezpośredniego dostępu do kolekcji i prywatny odczyt zdjęć. Udokumentuj zabezpieczenie przed użyciem niewłaściwego środowiska docelowego, operacyjne wycofanie zmian, dowody weryfikacji i ręczną procedurę zastępczą. Na potrzeby odtwarzania zapisz spójny obraz bazy danych (w tym wiersze zdjęć) i wymaganą konfigurację, a następnie otwórz oddzielne, odizolowane środowisko docelowe w nowym procesie. Po przeglądzie operacyjnym osoby odpowiedzialne ustalają częstotliwość kopii zapasowych, RPO/RTO i retencję. Nie uruchamiaj automatycznie destrukcyjnego wycofywania zmian na czynnej bazie. Sprawdź migrację i jej wycofanie na kopii oraz zachowaj przetestowaną procedurę odtwarzania.

**Scenariusze testowe:**

- Na zbudowanym serwerze właściciel loguje się, zapisuje i ponownie otwiera syntetyczną kartę partii obejmującą noc, z jawnie zgłoszoną luką, zdjęciem, oceną i skorygowanym odczytem. Sprawdź odmowę ponowienia przy nieaktualnej wersji lub zmienionych danych, dokładne odtworzenie odpowiedzi, odmowę dostępu do cudzych zasobów i dla niewłaściwych ról oraz niezmienione działanie kalkulatora i demonstracji.
- Gdy właściciel otworzy listę, przypiętą wersję historii i zdjęcie, pobierz te same adresy URL w osobnej sesji bez uprawnień. Żadna odpowiedź współdzielona ani pobrana z wyprzedzeniem nie ujawnia danych właściciela.
- Przerwij odbieranie odpowiedzi lub zasymuluj jej utratę, uruchom serwer ponownie, ponów to samo polecenie i sprawdź, że istnieje jedno potwierdzenie. Odtwórz dane w innym miejscu w nowym procesie i sprawdź powiązanie z konkretną wersją REC, wersje pierwotne i skorygowane, tożsamość użytkownika, czasy zdarzeń i zapisu, skrót zdjęcia oraz macierz odmów dostępu. Przed jakąkolwiek modyfikacją odrzuć środowisko docelowe, jeśli jest niejednoznaczne lub nietestowe.
- Na telefonie, tablecie używanym na produkcji i komputerze sprawdź formularz wprowadzania danych i przypiętą wersję historii, korzystając z klawiatury, powiększenia, ograniczonego ruchu i fokusu. Porównaj stan oczekiwania i błędy uprawnień, etykiety luk i odczytów oraz dostępność zdjęcia z wymaganiami [systemu projektowego](../design-system.md#ui-accessibility).

**Weryfikacja:** Zapisz dokładny identyfikator SHA, środowisko, polecenia, wyniki, pominięcia i rodzaj izolowanego środowiska docelowego. Faktyczne wyniki prób w przeglądarce i prób odtwarzania dokumentuj oddzielnie od planu i zgód na wydanie.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Podczas późniejszej realizacji użyj pliku blokady zależności i wersji Node wskazanej w repozytorium. Przewidziane kontrole to `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, `npm run security`, proponowane `npm run test:fermentation:production` oraz próby w przeglądarce i próby odtwarzania z U5. Wykonaj testy regresji publikowania receptur i dostępu do nich oraz istniejącego kalkulatora i historii. Używaj wyłącznie syntetycznych danych testowych i wyników oczyszczonych z danych wrażliwych. W `docs/verification/fermentation-observations.md` powiąż FER-AC-001–003 i dowody dla części FER-AC-007 dotyczącej dostępu i historii z rzeczywiście wykonanymi kontrolami i ich wynikami. Oddziel kontrole niewykonane lub zewnętrzne od zakończonych powodzeniem.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Dowody z U1–U5 potwierdzają ręczny zapis ze wskazaniem źródła, ponowne otwarcie dokładnej wersji, korekty zachowujące niezmienną historię, jawne oznaczenie niepełnych danych, ochronę każdej udostępnionej ścieżki dostępu oraz zachowanie prywatności zdjęcia i historii wraz z ich niezależnym odtworzeniem.
- Opis zadania i dokumentacja dowodowa odzwierciedlają rzeczywiście wykonane kontrole. Polskie ekrany spełniają odpowiednie wymagania systemu projektowego. Usuń z zestawu zmian implementacyjnych nieużywany kod eksperymentalny, pliki i dane testowe.
- Ukończenie prac na danych syntetycznych i dopuszczenie wydania do pracy z rzeczywistymi danymi to odrębne decyzje. Rzeczywiste użycie podlega warunkom z sekcji „Zewnętrzne warunki dopuszczenia i ryzyka”. Ani plan, ani dane testowe, ani wyniki działania kodu nie stanowią potwierdzenia dostarczenia modelu, zatwierdzenia HACCP, wdrożenia wspólnego strumienia EVT ani spełnienia zewnętrznego warunku wydania.
