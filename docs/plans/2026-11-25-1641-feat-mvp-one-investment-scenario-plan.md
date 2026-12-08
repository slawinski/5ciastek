---
title: MVP-1 — plan zintegrowanego scenariusza inwestycyjnego
type: feat
date: 2026-11-25
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-capability-specifications
origin: docs/projects/investment-scenarios.md
execution: code
---

<a id="mvp-1-connected-investment-scenario---plan"></a>

# MVP-1 — plan zintegrowanego scenariusza inwestycyjnego

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Właściciel planowanej piekarni może ocenić zadany dzień produkcji i jego warunki finansowe przed najmem i zakupem wyposażenia, rozpoznając wyniki policzone oraz brakujące podstawy decyzji.
- **Środki:** Rozbudować istniejącą aplikację tak, by można było zapisać scenariusz inwestycyjny i deterministycznie go ocenić za pomocą PRC/STK/ECO (KTD1–KTD8).
- **Podstawa:** `docs/product-plan.md#MVP-1` wskazuje zadanie `docs/projects/investment-scenarios.md#task-inv-001`; zachowanie określają właściwe specyfikacje SCN/PRC/STK/ECO. W swoich zakresach obowiązują `docs/decisions.md`, `docs/engineering-assurance.md`, `docs/design-system.md` i `docs/index.md`. Plan wskazuje sposób realizacji, ale nie zastępuje specyfikacji.
- **Sposób realizacji:** U1–U8 składają się na jeden zintegrowany przyrost o określonym zakresie. Pierwszą weryfikację przeprowadzić na danych syntetycznych; zachować obecną integrację receptur oraz niezwiązane z zadaniem zmiany w drzewie roboczym.
- **Warunki wstrzymania prac:** Wstrzymać prace w dotkniętym obszarze w razie sprzeczności z wiążącą specyfikacją zachowania, niedostępności integracji z publikacją lub skalowaniem receptur, braku gwarancji bezpiecznego zapisu albo niemożności egzekwowania praw właściciela zasobu. Brak danych biznesowych daje wyniki częściowe ze wskazaniem ograniczeń zgodnie z R8; nie wstrzymuje całości prac.
- **Odpowiedzialność za zakończenie:** Osoba wdrażająca dostarcza kod i dowody weryfikacji; właściciel repozytorium ocenia dostarczone rozwiązanie i decyduje o wydaniu. Za commity, publikację PR i CI odpowiada nadrzędny proces dostarczania. Sam plan nie upoważnia do żadnego z tych działań.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

MVP-1 łączy wybór opublikowanych receptur, źródłowe pomiary ręczne i zapis wariantu z przebiegiem zadanej kolejności oraz raportem zdolności, bilansów i ekonomii. Pierwszy wynik może być częściowy; potwierdzenie dochodu miesięcznego i zwrotu wymaga podstaw spoza demonstracji dnia.

<a id="problem-frame"></a>

### Opis problemu

Właściciel ocenia otwarcie małej piekarni przed podjęciem kosztownych zobowiązań. Same receptury i dodatnia marża nie pokazują, czy człowiek i wspólny piec przygotują zakładane ilości na czas. Pomiary z istniejącej piekarni mają kontekst, którego nie wolno ukryć przy przenoszeniu na inną skalę lub urządzenie.

<a id="actors"></a>

### Uczestnicy

- A1. Właściciel wariantu wybiera receptury, dostarcza założenia, zapisuje, otwiera i uruchamia ocenę.
- A2. Dostawca pomiarów dostarcza źródło i kontekst; może być tą samą osobą co A1.
- A3. Właściciel-piekarz i osobny sprzedawca są rolami zasobów, nie nowymi kontami ani ewidencją obecności.

<a id="requirements"></a>

### Wymagania

Poniższe identyfikatory mają zasięg lokalny i odsyłają do wiążącego zakresu. Szczegóły określają wskazane specyfikacje funkcji; zakresy numerów obejmują oba końce. Zakres rozszerzeń tygodniowych i miesięcznych z tych specyfikacji ogranicza `TASK-INV-001`; ich przytoczenie nie oznacza, że zostaną dostarczone.

**Wariant, pochodzenie danych i cykl życia**

- R1. Wariant zachowuje wersje receptur, parametry produktów, źródła i kwalifikację każdej wartości bez zmiany danych rzeczywistych. Podstawa: SCN-REQ-001–002, SCN-REQ-006–007; SCN-AC-001–002, SCN-AC-005.
- R2. Zapisany wariant daje się ponownie otworzyć i uruchomić, a wynik wskazuje dokładne użyte wejścia również po ich późniejszej edycji. Podstawa: SCN-REQ-007–008; SCN-AC-002, SCN-AC-006, SCN-AC-021.

**Proces i dostępność**

- R3. Ocena zadanej kolejności ujawnia terminy, oczekiwanie, równoczesne ograniczenia ludzi i urządzeń oraz właściwe okna technologiczne. Podstawa: SCN-REQ-003, SCN-REQ-010; PRC-REQ-001–003, PRC-REQ-005, PRC-REQ-007; SCN-AC-003, SCN-AC-008–009, SCN-AC-016; PRC-AC-001–004, PRC-AC-006, PRC-AC-008.
- R4. Raport oddziela dostępność właściciela i sprzedawcy od wymaganego nakładu oraz czasu pasywnego i pomocniczego. Podstawa: SCN-REQ-004–005, SCN-REQ-011; PRC-REQ-004–005; SCN-AC-004, SCN-AC-008; PRC-AC-001, PRC-AC-005–006.

**Ilości i finanse**

- R5. Bilans zachowuje ilości, jednostki, gotowość i dopuszczenie do sprzedaży, ujawniając niedobory, przeniesienia i straty badanego dnia. Podstawa: SCN-REQ-012; STK-REQ-001–003, STK-REQ-007–008; SCN-AC-010; STK-AC-003, STK-AC-006, STK-AC-009 w zakresie ponowień izolowanego wariantu.
- R6. Ekonomia zachowuje historyczny skład i źródłowe koszty, licząc tę samą pracę raz i oddzielając podstawy wyniku. Podstawa: SCN-REQ-013; ECO-REQ-001, ECO-REQ-003–006; SCN-AC-011; ECO-AC-001–003, ECO-AC-006.
- R7. Raport oblicza wymaganą sprzedaż dla jawnego miksu, kosztów i strat oraz zestawia ją z ilościami gotowymi w terminie bez deklarowania popytu. Podstawa: SCN-REQ-014–015; ECO-REQ-007–009; SCN-AC-006; ECO-AC-004–006.
- R8. Wynik oddziela ocenę operacyjną, finansową i konkretne niezweryfikowane ograniczenia, zachowując poprawne wyniki częściowe. Podstawa: SCN-REQ-019, ECO-REQ-009; SCN-AC-006, SCN-AC-018, SCN-AC-021.

**Dostęp, błędy i interfejs**

- R9. Serwer kontroluje dostęp, poprawność, ponowienia i konflikty zapisu bez ujawnienia cudzych danych ani fałszywego sukcesu. Podstawa: SCN-REQ-020, STK-REQ-014, ECO-REQ-017; SCN-AC-017–018; STK-AC-009; ECO-AC-013; zabezpieczenia `ass-access`/`ass-integrity`/`ass-recovery`.
- R10. Polski interfejs pozwala wprowadzić parametry oraz odczytać liczby, braki i błędy klawiaturą oraz na telefonie i tablecie. Podstawa: SCN-REQ-021, STK-REQ-016; SCN-AC-019; `docs/design-system.md#ui-accessibility`.

<a id="key-flows"></a>

### Główne ścieżki użytkownika

- F1. A1 otwiera „Scenariusze inwestycyjne”, wybiera konkretne publikacje, dostarcza pomiary A2 i parametry, zapisuje i ponownie otwiera wariant. Obejmuje R1–R2, R9–R10.
- F2. A1 uruchamia zapisaną wersję, odczytuje przebieg, bilans i ekonomię w tym samym raporcie. Obejmuje R3–R8.
- F3. A1 zmienia wejścia, zachowuje rozpoznawalny dawny wynik i zapisuje nową wersję przed ponownym obliczeniem. Błąd lub odmowa nie tworzą nowego potwierdzonego wyniku. Obejmuje R2, R8–R10.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Obejmuje F1–F2 / R1–R8. Pełny SCN-AC-021: publikacje A v1/B v1, A20/B12 i piec 20 dają oczekiwanie B 15 min, gotowość o 06:50 oraz 30 osobominut piekarza. ECO pokazuje 460−224=236−100−80=56 PLN przed obciążeniami i dochodem właściciela; netto miesięczne i zwrot są niezweryfikowane. Wszystkie źródła i wejścia przechodzą przez zapis i ponowny odczyt.
- AE2. Obejmuje F2 / R7–R8. SCN-AC-006 i ECO-AC-004: zadane 20/10 PLN oraz budżet 24 000 PLN wymagają 2 400 szt./48 000 PLN; przebieg dostarczający 2 200 gotowych sztuk daje deficyt 200. Porównanie dotyczy tego samego jawnego okresu i nie potwierdza powtarzalnego miesiąca.
- AE3. Obejmuje F3 / R2, R9–R10. SCN-AC-017–019: odmowa cudzej wersji, błąd zapisu/odczytu i zmiana wejść nie podmieniają podpisu starego wyniku; użytkownik widzi polski opis stanu.

<a id="scope-boundaries"></a>

### Granice zakresu

- Zakres obejmuje cały `TASK-INV-001`, nie wszystkie zachowania późniejszych etapów obecne w tych samych specyfikacjach.
- Nie ma limitu jednego produktu ani sztywnego limitu dwóch produktów. AE1 jest minimalnym dowodem połączenia, nie specjalnym trybem obliczeń.
- Rejestrator OBS, rzeczywisty magazyn, POS, MRP, pełne grafiki, formalna obecność, optymalny solver, FER, mapa, AI i finansowanie rozruchu nie są poprzednikami tej ścieżki.
- Nie powstają zatwierdzone plany, fakty wykonania ani polecenia zakupów. Geometria nie jest wejściem obliczeń.
- Rozważono kolejkę zadań w tle, automatyczne ponawianie operacji zapisu i globalny rejestr zdarzeń, ale nie przewidziano ich realizacji. Synchroniczna ocena o ograniczonym zakresie nie ma zewnętrznych skutków ubocznych; niezmienność zapisanych wersji i jawne ponowienia według KTD4 zapewniają tu wymaganą integralność. Wrócić do tych rozwiązań, jeśli uzasadnią to pomiary czasu wykonania lub integracja z rzeczywistymi zdarzeniami.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

- `TASK-INV-002`: reprezentatywny tydzień, kontynuacja produkcji w toku ze stanu początkowego, bardziej rozbudowane kolejki i bilanse obejmujące wiele okresów. Obecny schemat zachowuje jawne znaczniki czasu i pochodzenie stanów na granicach okresu, ale nie zapewnia obsługi całej tej ścieżki.
- `TASK-INV-003–004`: weryfikacja podstaw oceny miesiąca, uzupełniania zapasów i przepływów pieniężnych oraz zwrotu z inwestycji. MVP-1 pokazuje odpowiednie wnioski jako niezweryfikowane zgodnie z R8.
- `TASK-INV-005–006`: porównanie przeliczonych wariantów obok siebie oraz warianty rozwoju.
- Niezwiązane z zadaniem angielskie elementy dotychczasowej nawigacji, ogólne porządki w komponentach i nieaktualne opisy stosu technologicznego oraz decyzji poza dokumentami źródłowymi należą do osobnych prac dokumentacyjnych i utrzymaniowych.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="evidence-baseline"></a>

### Podstawy planu

- Sprawdzony punkt wyjścia: commit `65abf5ded40fda8c242ec7b6da97b8fcb24164ec` na gałęzi `feat/mvp-zero-recipes`. Istniejący już nieśledzony katalog `docs/ideation/` zawiera pracę użytkownika.
- `package.json`, `src/app/(app)/`, `src/app/(payload)/` i `src/payload.config.ts` wskazują React 19.3.1, Next 16.4.6, Payload 3.94.2 i lokalną bazę SQLite. Główny `AGENTS.md` zawiera starszy opis środowiska; `docs/index.md` odsyła do faktycznego manifestu.
- Publikacja receptury utrwala niezmienny JSON w `src/collections/recipes.ts`; `Publications` odrzuca zapisy użytkowników. `src/features/recipes/schema.ts` waliduje utrwalone dane, a `scaling.ts` zawsze liczy na podstawie wartości bazowych. Jako docelową liczbę sztuk przyjmuje dowolną dodatnią bezpieczną liczbę całkowitą, choć `Catalog.tsx` oferuje cztery gotowe ustawienia.
- Proces w recepturze zawiera obecnie instrukcje tekstowe, bez ustrukturyzowanych danych o czasie i urządzeniach. Operacje scenariusza trzeba wprowadzić jawnie i powiązać z identyfikatorem publikacji i kroku; plan nie zakłada pozyskiwania czasów z opisu.
- `Catalog.tsx` uwierzytelnia przez REST w Payload i zachowuje identyfikatory starszych publikacji. `src/features/hydration/hydration.actions.ts` pokazuje funkcję serwerową z walidacją, ale nie daje gotowego wzorca autoryzacji użytkownika przy dostępie do trwałych danych.
- `src/db/sqlite.ts` zarządza aktywną obsługą transakcji na wydzielonym połączeniu. `src/tests/recipes.integration.test.ts` zawiera testy rywalizacji o dostęp, rzeczywistego błędu COMMIT i niezależnego odczytu po zapisie. Podstawą planu jest ich kod; podczas planowania nie uruchamiano ich ponownie.
- Według `TASK-REC-005` funkcję zaimplementowano, a weryfikacja trwa; dotychczasowe dowody wskazuje `docs/verification/mvp-zero.md` wraz z odnośnikiem do wyników sprawdzenia w przeglądarce. Potwierdzić tę zależność w demonstracji całej ścieżki, zamiast uznawać sam status za ostateczną akceptację.
- `docs/decisions.md#dec-001` ma status ACCEPTED; starsze wzmianki o statusie OPEN w innych dokumentach tego nie zmieniają. DEC-002 wyraźnie wyłącza ręczne obserwacje INV bez strumienia rzeczywistych zdarzeń.

<a id="assumptions"></a>

### Założenia

Są to niezweryfikowane założenia robocze agenta, a nie decyzje uzgodnione z użytkownikiem podczas sesji. Nie zmieniają wiążących wymagań.

- AS1. Na tym etapie używać istniejących kont `administrator` jako kont właścicieli scenariuszy. Każdy ma dostęp tylko do własnych scenariuszy; inny administrator, redaktor ani piekarz nie mają do nich dostępu. Nie trzeba w ten sposób tworzyć modelu organizacji ani utożsamiać prawa do edycji receptur z dostępem do danych finansowych. Właściciel repozytorium może zmienić to założenie przed implementacją, jeśli potrzebna jest osobna rola właściciela.
- AS2. Pierwszy interfejs oceny pozwala edytować jeden jawny przedział o określonej dacie, zwykle dzień, ze strefą czasową i chwilami podanymi z przesunięciem względem UTC. Te same obliczenia można wykonać dla dłuższego jawnego przedziału wymaganego przez AE2, bez potwierdzania reprezentatywności tygodnia lub miesiąca ani powtarzalności.
- AS3. Ten plan nie przewiduje wydania do użytku z rzeczywistymi kontami lub danymi. Pierwszym celem jest demonstracja na danych syntetycznych; przed rzeczywistym użyciem obowiązują jawne warunki dotyczące odpowiedzialności za wydanie zgodnie z P0 i ustalenia mających zastosowanie wymogów prawnych.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Zachować jedną aplikację i jedną funkcję odpowiedzialną za każdą regułę dziedzinową.** Dodać `src/features/investment-scenarios/` do koordynacji SCN, a czyste moduły PRC, STK i ECO umieścić odpowiednio w `src/features/process-execution/`, `src/features/stock-inventory/` i `src/features/economics-investment/`. Zachowanie określają R1–R10. Dzięki temu każde obliczenie ma jedno miejsce definicji i nadaje się do ponownego użycia, bez nowych usług, solvera czy kolejnego źródła prawdy.
- KTD2. **Jawnie strukturyzować wejścia scenariusza i oznaczać podstawę każdej wartości.** Każda ilość, czas trwania, pojemność, cena i koszt wymagające podstawy mają status wartości zmierzonej, oszacowanej lub brakującej, źródło, datę, wersję, okres, jednostkę i istotny kontekst. Pomiar operacji obejmuje publikację receptury, wielkość partii, obsadę, urządzenie i warunki; użycie go w innym kontekście wymaga jawnego oszacowania z odniesieniem do pierwotnej obserwacji. Brak zapisuje się jako brak, nie jako zero. Walidacja serwerowa odrzuca sprzeczne znane dane, ale dopuszcza użyteczne niepełne warianty (R1, R3–R8).
- KTD3. **Zapisywać niezmienne rewizje scenariuszy i niezmienne przebiegi obliczeń.** Dwie kolekcje Payload, `scenario-revisions` i `scenario-runs`, przechowują zwalidowany, wersjonowany JSON oraz indeksowane metadane tożsamości i własności. Rewizja zawiera klucz scenariusza, numer rewizji, odwołanie do poprzedniej rewizji, właściciela, klucz żądania zapisu, odcisk treści i wersję schematu wejścia. Przebieg wskazuje jedną rewizję i jej odcisk oraz zawiera wersję silnika, dokładną migawkę wejść i wynik. Zapisywać migawki publikacji pobrane przez serwer po sprawdzeniu uprawnień, wraz z ich identyfikatorami i kluczami wersji; nigdy nie ufać kopii receptury przesłanej przez klienta. Model wyłącznie dopisywanych migawek jest prostszy niż rejestr zdarzeń i spełnia R1–R2 bez rozstrzygania DEC-002.
- KTD4. **Szeregować sprawdzenia i operacje dopisywania za pomocą istniejącego adaptera transakcji SQLite.** Polecenie zapisu zawiera nieinterpretowany klucz żądania i oczekiwaną najnowszą rewizję. W jednej transakcji w obrębie żądania sprawdzić uprawnienia właściciela i tożsamość ponowionego żądania, odczytać najnowszą rewizję i dopisać następną. Sprawdzenia opierają się na unikalności kombinacji właściciel/scenariusz/rewizja oraz właściciel/żądanie. Identyczne ponowienie zwraca istniejące potwierdzenie; ten sam klucz z inną treścią powoduje konflikt. Nieaktualna oczekiwana rewizja również powoduje konflikt; nie ma cichego nadpisania ani automatycznego ponowienia. Przy zapisie przebiegu obowiązuje ta sama reguła potwierdzeń, z odniesieniem do niezmiennej rewizji i tożsamości żądania. Zwrócić sukces dopiero po COMMIT. Użyć `src/db/sqlite.ts`, nie własnego mechanizmu odczytu i następującego po nim zapisu bez blokady (R2, R9).
- KTD5. **Wyznaczać harmonogram deterministycznie, szeregując operacje, bez optymalizacji.** Sprawdzić brak cykli zależności i podaną przez użytkownika kolejność priorytetów. Dla każdej gotowej do zaplanowania operacji znaleźć najwcześniejszy dopuszczalny przedział, który zaczyna się nie wcześniej niż zadany początek i zakończenie poprzednika, z uwzględnieniem już zarezerwowanego czasu ról i urządzeń. Remisy rozstrzyga zapisany priorytet, następnie stały identyfikator operacji. Przedziały są prawostronnie otwarte: zasób zwolniony o 06:30 jest dostępny o 06:30. Zasoby potrzebne równocześnie rezerwować łącznie, uwzględniając wszystkie odcinki aktywne i pomocnicze. Partia większa niż znana pojemność powoduje konflikt, nie automatyczny podział. Brak czasu trwania, pojemności lub przelicznika uniemożliwia potwierdzenie wyniku danej gałęzi, ale nie niezależnych gałęzi o znanych danych. Odnotować przyczyny oczekiwania i przekroczone terminy; nie deklarować globalnego optimum (R3–R4).
- KTD6. **Rozróżniać czas trwania fazy, odcinki pracy i zajętość zasobów.** Faza pasywna może obejmować aktywne operacje podrzędne o jawnie określonym czasie; ich początek zależy od początku fazy i podanego przesunięcia, nie od zakończenia fazy. Zachować zadane granice fazy i oznaczyć operację, która po oczekiwaniu na zasób nie mieści się w fazie, zamiast ją po cichu wydłużać. Inne zależności mogą wymagać zakończenia fazy. Osobno sprawdzać spójność chronologiczną i odcinki pracy. Właściwe okna oczekiwania porównywać z faktycznym początkiem kolejnej operacji; równość z granicą jest dopuszczalna. Przy nieznanych oknach technologia pozostaje niezweryfikowana, nawet gdy harmonogram urządzeń jest wykonalny (R3–R4).
- KTD7. **Obliczać ilości i koszty dokładną arytmetyką dziesiętną.** Użyć istniejącego skalowania receptur i reguł DEC-001 dotyczących mas wyrażonych liczbami wymiernymi; dodać odczyt ilości magazynowych dopuszczający zero, nie osłabiając wymogu dodatniej masy w recepturze. Dokładnie przeliczać g/kg, sztuki traktować osobno, a do przeliczenia masy na sztuki lub odwrotnie wymagać jawnej wydajności. Zapisywać wartości dziesiętne jako ciągi znaków; nie zapisywać BigInt w JSON ani pieniędzy jako liczb zmiennoprzecinkowych. ECO oblicza wartości dziesiętne dokładnie, na liczbach wymiernych, z kwotami w PLN i sumami ze znakiem. Kwoty końcowe w raporcie zaokrąglać do 0.01 PLN, w połowie od zera; ceny jednostkowe i stawki zachowują wprowadzoną precyzję. Zapisać tę techniczną konwencję zaokrąglania wraz z wersją wyniku (R5–R7).
- KTD8. **Przekazywać niezależne oceny wiarygodności w kolejności PRC → STK → ECO.** Każdy wynik zawiera wartości znane, oszacowania i konkretne niespełnione warunki. Zanim ECO uwzględni hipotetyczną sprzedaż, STK bierze pod uwagę gotowość, ilości dopuszczone oraz ruchy w określonym czasie. ECO osobno oblicza sumy wynikające ze scenariusza i sprzedaż wymaganą przy zadanym miksie oraz budżecie. Porównanie zdolności dla różnych okresów jest niezweryfikowane; nie daje liczbowego deficytu. W pierwszym przyroście sam dzień nigdy nie potwierdza powtarzalnego miesiąca, docelowego dochodu netto właściciela ani zwrotu z inwestycji (R5–R8).
- KTD9. **Egzekwować uprawnienia użytkownika w usłudze serwerowej i na poziomie kolekcji.** Funkcje serwerowe Next uzyskują dane uwierzytelnienia Payload z nagłówków lub ciasteczek żądania, walidują polecenia i wywołują usługę scenariuszy. Każda operacja użytkownika przez Local API korzysta z jego kontekstu i `overrideAccess: false`. Przy odczycie kolekcje egzekwują AS1; bezpośrednie tworzenie, aktualizowanie i usuwanie rewizji lub przebiegów przez REST/Admin jest zabronione. Tylko kontekst żądania utworzony przez serwer pozwala usłudze dopisywać dane po walidacji, z tym samym sprawdzeniem użytkownika i własności. GraphQL pozostaje wyłączony. Właściciel, kolejność, migawki receptur i obliczone wyniki są pod kontrolą serwera (R9).
- KTD10. **Udostępnić polski ekran scenariuszy i wyraźnie oddzielić zapis wejść od uruchomienia obliczeń.** `/investment-scenarios` pokazuje listę wariantów i umożliwia ich tworzenie; `/investment-scenarios/[scenarioKey]` zawiera parametry i raport. Klient rozróżnia wczytywanie, pustą listę, szkic, zapisywanie, udany zapis, trwające obliczenia, wynik, zmienione wejścia, odmowę dostępu i błąd. Uruchamiać ostatnią potwierdzoną rewizję; oznaczać niezapisane zmiany, aby nie wyglądały jak nowy zapisany przebieg. Wykorzystać `PageLayout`, `InputField`, `Button`, wspólne tokeny stylów i progi responsywności custom-media (R2, R9–R10).

Największe konsekwencje dla projektu mają KTD3 i KTD5. Odrzucono odtwarzanie stanu z rejestru zdarzeń oraz solver ograniczeń, ponieważ zadanie wymaga powtarzalnych migawek i oceny podanej kolejności, a nie odtwarzania rzeczywistych zdarzeń ani wyznaczania optymalnej kolejności. W granicach tego zadania żadne konkurencyjne rozwiązanie nie uzasadniało osobnej próby porównawczej.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

Poniższe schematy przedstawiają architekturę, przepływ danych, protokół, cykl życia, ścieżki decyzji i strukturę zapisu wynikające z KTD1–KTD10. Strzałki wskazują przekazanie odpowiedzialności; nie oznaczają nowej magistrali zdarzeń.

**Schemat architektury i przepływu danych**

`Strony Next + ekran scenariuszy` → `funkcje serwerowe scenariuszy z uwierzytelnieniem` → `usługa scenariuszy` → `rewizje i przebiegi w Payload`.

`migawka Publications dostępna dla użytkownika + zapisane dane ręczne` → `PRC: ocena chronologii` → `STK: dostępność i bilans` → `ECO: finanse i wymagana sprzedaż` → `raport powiązany z wersją`.

PRC/STK/ECO to czyste funkcje wywoływane przez usługę. Żadna nie może zapisywać danych w kolekcjach receptur, produkcji, zapasów ani personelu. Stan interfejsu nie jest wejściem obliczeń.

**Struktura zapisanych danych**

| Rekord | Tożsamość | Zapisywana treść | Powiązania | Możliwość zmiany |
|---|---|---|---|---|
| Rewizja scenariusza | Właściciel + klucz scenariusza + rewizja | Wersja schematu wejść, odcisk treści, pełne dane wejściowe ze źródłami | Poprzednia rewizja, identyfikatory publikacji i klucze wersji | Tylko dopisywanie |
| Wybór receptury | Klucz produktu w danych wejściowych | Utrwalona publikacja + docelowa liczba sztuk + przeskalowane zapotrzebowanie | Publikacja dostępna dla użytkownika | Niezmienny w obrębie rewizji |
| Operacja | Klucz operacji w danych wejściowych | Zależności, powiązanie fazy z operacją podrzędną, priorytet, podstawy wartości, odcinki zajętości ról i zasobów | Produkt i krok opublikowanej receptury | Niezmienna w obrębie rewizji |
| Ruch magazynowy | Klucz ruchu w danych wejściowych | Czas, rodzaj, kierunek wyrażony znakiem, ilość, dopuszczenie, termin ważności i pochodzenie | Materiał, produkt lub partia oraz części źródłowe | Niezmienny w obrębie rewizji |
| Przebieg scenariusza | Właściciel + klucz żądania | Wersja silnika, tożsamość wejść, wyniki i zakres ich potwierdzenia | Dokładnie jedna rewizja | Tylko dopisywanie |

**Protokół zapisu i uruchomienia**

| Krok | Zapis rewizji | Ocena zapisanej rewizji |
|---|---|---|
| 1 | Uwierzytelnić użytkownika i zwalidować polecenie | Uwierzytelnić użytkownika i sprawdzić dostęp do rewizji |
| 2 | Pobrać publikacje według identyfikatorów i zwalidować migawkę oraz kontekst | Wczytać dokładne, niezmienne wejścia i wersję silnika |
| 3 | Rozpocząć transakcję; sprawdzić ponowienie i zgodność najnowszej rewizji z oczekiwaną | Wykonać obliczenia PRC/STK/ECO bez zapisu |
| 4 | Dopisać rewizję z identyfikatorem żądania | Rozpocząć transakcję; sprawdzić ponowienie i dopisać przebieg |
| 5 | Zatwierdzić transakcję; zwrócić potwierdzoną rewizję | Zatwierdzić transakcję; zwrócić potwierdzony przebieg |

Przy dopisywaniu ponownie sprawdza się uprawnienia. Każde niepowodzenie przed potwierdzonym zatwierdzeniem transakcji daje błąd zamiast potwierdzenia z kroku 5. Jeśli po zatwierdzeniu odpowiedź zaginie, można ją odzyskać, ponawiając żądanie z tym samym identyfikatorem (KTD4).

**Cykl życia po stronie klienta**

| Stan | Zdarzenie po stronie użytkownika lub systemu | Następny stan i zachowane dane |
|---|---|---|
| Wczytywanie | Udany odczyt, brak rekordów | Pusta lista; zaproponować utworzenie wariantu |
| Wczytywanie | Odmowa lub błąd odczytu | Odmowa lub błąd; nie pokazywać cudzych danych ani komunikatu o poprawnym odczycie pustej listy |
| Szkic lub zmienione wejścia | Polecenie zapisu | Zapisywanie; zachować lokalne wejścia i poprzedni potwierdzony identyfikator |
| Zapisywanie | Potwierdzenie zatwierdzenia transakcji | Zapisano; powiązać dane z potwierdzoną rewizją |
| Zapisywanie | Konflikt lub błąd zapisu | Zmienione wejścia i błąd; zachować poprzednią potwierdzoną rewizję i przebieg |
| Zapisano | Polecenie uruchomienia | Obliczenia dla wskazanej rewizji |
| Obliczenia | Potwierdzenie zatwierdzenia transakcji | Wynik ze wskazaniem rewizji i przebiegu |
| Wynik | Edycja dowolnej danej wejściowej | Zmienione wejścia; poprzedni wynik nadal oznaczony poprzednią rewizją |
| Obliczenia lub wczytywanie | Zmiana wariantu lub wylogowanie | Zignorować nieaktualne odpowiedzi; usunąć dane, do których użytkownik nie ma już dostępu |

**Reguły decyzyjne oceny**

1. Nieprawidłowa struktura, wartości ujemne, niemożliwa tożsamość lub cykl zależności → odrzucić polecenie i wskazać pola z błędami.
2. Brak danych źródłowych potrzebnych w jednej gałęzi → zachować powody braku potwierdzenia i ocenić niezależne gałęzie.
3. Znane zapotrzebowanie na zasób przekracza jego pojemność lub nie mieści się w czasie dostępności → zgłosić konflikt i jego wpływ na gotowość; nie wymyślać czasu zakończenia.
4. Zasoby wystarczają po odczekaniu → sprawdzić właściwe okno technologiczne, a następnie przekazać gotowość do STK.
5. Sprzedaż przed uzyskaniem gotowości, bez dopuszczenia, powyżej dostępnego zapasu lub po terminie ważności → wskazać liczbę sztuk, których nie można sprzedać; do ECO przekazać tylko hipotetyczną sprzedaż uzasadnioną danymi.
6. Brak kosztów lub podstaw do oceny okresu → zachować obliczone składniki i wstrzymać zależny od nich wniosek finansowy.

<a id="domain-calculation-boundaries"></a>

### Zakres obliczeń dziedzinowych

**PRC.** Wejścia obejmują stałe klucze faz, operacji, produktów i zasobów, jawne znaczniki czasu i strefę czasową, zapisaną kolejność, zależności poprzedzania, czasy trwania i odcinki obsady ze wskazaniem źródeł, ilości, jednostki i dostępność urządzeń, terminy osiągnięcia gotowości oraz właściwe okna z podanym źródłem. Nie skaluje się automatycznie czasu według liczby osób. Porównywać równoczesne rezerwacje, nie tylko sumy dobowe. Dłuższy jawny przedział zgodny z AS2 podlega tym samym regułom; dane fazy pasywnej rozpoczętej przed początkiem przedziału pozostają widoczne na potrzeby PRC-AC-006, bez deklarowania pełnej obsługi produkcji w toku z MVP-2.

**STK.** Obliczać hipotetyczne bilanse na podstawie jawnych partii początkowych materiałów, produkcji w toku i wyrobów gotowych, dostaw, zużycia według przeskalowanych receptur, strat z przyczynami, przyjęć po osiągnięciu gotowości, dopuszczonych zwrotów, sprzedaży, przesunięć i przeniesień na kolejny okres oraz odpadów. Każdy ruch ma stały identyfikator; identyczne duplikaty liczą się raz, a sprzeczne są błędem. Przy podziale i łączeniu zachować identyfikatory części źródłowych. Zwroty pieniędzy nie wpływają na ilość; niedopuszczone zwroty fizyczne nie zwiększają zapasu dostępnego do sprzedaży. Odrzucić wydanie ponad stan bez częściowej zmiany salda. Nieznany zapas początkowy lub brak przelicznika ogranicza ocenę materiałową niezależnie od wykonalności harmonogramu urządzeń. Zapotrzebowanie może pokryć tylko zapas dopuszczony i zdatny do użycia w chwili sprzedaży (R5).

**ECO.** Pozycja kosztowa określa kategorię, odniesienie do historycznego składnika lub produktu, podstawę wyliczenia, okres, podstawę brutto/netto, stawkę i ilość oraz źródło. Uwzględnić koszty składników, opakowań, partii, energii zmierzonej lub oszacowanej, urządzeń, pracy, czynszu i pozostałe koszty stałe. Jawne zero jest dozwolone; brak wartości nie oznacza zera. Alternatywne podstawy wyceny tego samego wydatku wzajemnie się wykluczają: można użyć oszacowania pełnego kosztu jednostkowego z podaniem podstawy, ale nie można ponownie doliczyć tych samych składników. Rozdzielać koszt pracy w ramach jednej zidentyfikowanej puli i wskazywać nieustalony podział, zamiast zgadywać, ilu było różnych pracowników (R6).

W R7 miks sprzedaży oznacza wprost proporcje sprzedanych sztuk. Obliczyć wymaganą liczbę sprzedanych sztuk z ważonej marży pokrycia po uwzględnieniu strat produkcyjnych oraz z budżetu okresu o wskazanym źródle. Następnie zaokrąglić wynik do zestawu całych sztuk w zadanych proporcjach i przeliczyć produkcję oraz koszty tak, aby przedstawiony wynik pokrywał budżet. Zachować dokładną podstawę miksu i ujawnić zaokrąglenie. Dodatni budżet przy niedodatniej marży pokrycia nie ma skończonego rozwiązania. Przy stracie 100% nie można wyznaczyć skończonej wymaganej liczby sprzedanych sztuk. Nie podstawiać miesięcznego celu 6 000 PLN netto bezpośrednio do budżetu dziennego. Znany łączny budżet ze źródłem może stanowić podstawę warunkowego wyliczenia wymaganej sprzedaży nawet bez rozbicia podatków; ocena dochodu netto właściciela pozostaje odrębna.

ECO pokazuje marżę brutto według ujawnionej podstawy kosztu produktu, marżę pokrycia, koszty stałe, pozostałą kwotę operacyjną oraz nadwyżkę pieniężną obliczaną wyłącznie z jawnych wpływów i płatności. Pokazuje marżę pokrycia na sztukę, partię, osobogodzinę i minutę pracy wąskiego gardła, wskazując mianownik; przy zerowym lub brakującym mianowniku podaje przyczynę zamiast nieskończoności. Planowany koszt personelu, koszt rzeczywistego czasu pracy, koszt zatrudnienia, praca przy operacji i wartość ekonomiczna pracy właściciela pozostają odrębnymi kategoriami; niewykorzystane kategorie danych rzeczywistych wyświetlają „nie dotyczy / brak danych”, bez fikcyjnych obserwacji. Wartość ekonomiczną pracy właściciela pokazać bez powtórnego odliczenia od tej samej podstawy finansowej. Kwota 56 PLN w AE1 to pozostała kwota operacyjna przed obciążeniami i dochodem właściciela, nie potwierdzona nadwyżka pieniężna ani zysk właściciela.

<a id="system-wide-impact-and-assurance"></a>

### Wpływ na cały system i zabezpieczenia

- **Dane:** Publikacje receptur są wewnętrzne i wrażliwe biznesowo; koszty, założenia i wyniki scenariuszy również są wrażliwe biznesowo. Istniejące identyfikatory kont i sesji użytkowników to dane osobowe. Role zasobów nie zawierają tożsamości pracowników. Pola pochodzenia powinny opisywać źródło bez zbierania zbędnych nazwisk.
- **Użytkownicy i uprawnienia:** AS1 obowiązuje przy każdym odczycie listy, szczegółów, rewizji i przebiegów oraz przy dopisywaniu. Odrzucać żądania anonimowe oraz żądania redaktora, piekarza i administratora innego niż właściciel. Nie ma operacji zatwierdzenia scenariusza, a dostęp do niego nie nadaje prawa publikacji receptur.
- **Granica zaufania:** Przeglądarka → funkcja serwerowa z uwierzytelnieniem → usługa z walidacją → listy kontroli dostępu i procedury kolekcji → lokalna baza SQLite. Strony serwerowe nie zastępują kontroli w akcjach. Bezpośrednie odczyty REST są filtrowane według właściciela; zapis przez natywny interfejs jest zabroniony; GraphQL pozostaje wyłączony. Odrzucać pola nieznane i sterujące oraz ograniczać rozmiary tekstów, tablic i żądań bez nakładania biznesowego limitu jednego lub dwóch produktów.
- **Integralność:** KTD3–KTD4 zabezpieczają przed zapisem nieaktualnych zmian, dublowaniem zapisów i zmianą historycznych wyników. Serwer ponownie sprawdza dostęp do publikacji i odrzuca podrobione migawki. Po błędzie adaptera nie zgłasza częściowego sukcesu. Obliczenia przebiegu są deterministyczne i nie wywołują skutków ubocznych; trwała zmiana następuje dopiero po zatwierdzeniu osobnej operacji dopisania przebiegu.
- **Diagnostyka:** Rejestrować typ operacji, kategorię błędu oczyszczoną z wrażliwych szczegółów, identyfikator żądania, rewizji i przebiegu oraz wersję silnika. Nie zapisywać w logach danych uwierzytelniających, pełnych danych finansowych, danych osobowych opisujących źródła ani informacji o istnieniu cudzych zasobów. Interfejs odróżnia odmowę dostępu, błąd walidacji, konflikt wersji, błąd zapisu i błąd odczytu źródła.
- **Odtwarzanie:** Migracja rozszerzająca rejestruje jedynie nowe kolekcje, indeksy i zmiany relacji Payload. Zachować istniejące rekordy receptur i publikacje. Zgodnie z ADR-001 wykonać kopię zatrzymanej lokalnej bazy i wymaganej konfiguracji; odtworzyć ją w odizolowanym, niepublicznym miejscu i sprawdzić JSON rewizji i przebiegów, własność oraz tożsamość publikacji. Nie wprowadza się plików multimedialnych. Przy wycofaniu produkcyjnym użyć poprzedniej aplikacji i sprawdzonej kopii sprzed migracji; destrukcyjna migracja wsteczna służy wyłącznie do testów.
- **Odpowiedzialność za ryzyko:** Osoba wdrażająca odpowiada za techniczne dowody kontroli dostępu i integralności; właściciel repozytorium lub usługi za wdrożenie, retencję, harmonogram kopii i wydanie; właściciel biznesowy sprawdza przydatność danych wejściowych i założenia finansowe. Data przeglądu: 2026-11-25. Plan nie zakłada zgody na rzeczywiste wdrożenie ani wskazania osoby udzielającej akceptacji prawnej.
- **Wymogi prawne:** Przed użyciem rzeczywistych danych faktyczny administrator danych musi ocenić kwestie kont, logów i prywatności. Plan nie wprowadza ewidencji obecności, płac, monitoringu, certyfikacji bezpieczeństwa żywności ani przetwarzania przez zewnętrzną AI. Wyniki finansowe to obliczenia na podstawie założeń o wskazanych źródłach, nie zweryfikowana porada podatkowa.

<a id="risks-and-dependencies"></a>

### Ryzyka i zależności

| Ryzyko lub zależność | Konsekwencja | Działanie i dowód | Odpowiedzialność |
|---|---|---|---|
| Weryfikacja TASK-REC-005 nadal trwa | Demonstracja tylko na gotowych danych testowych mogłaby ukryć błąd integracji z katalogiem | U2/U8 korzystają z rzeczywistych publikacji dostępnych dla użytkownika i ze skalowania; zachować testy regresji receptur | Osoba wdrażająca |
| Zachowanie transakcji SQLite i COMMIT | Fałszywe potwierdzenie lub zduplikowana rewizja | W U2 testy integracyjne po migracji sprawdzają niezależny odczyt, rywalizację o zapis oraz potwierdzenia przy błędzie zatwierdzania | Osoba wdrażająca |
| Dostęp do danych finansowych innego właściciela | Ujawnienie przez akcje, REST lub dane dołączone przez relacje | W U2 macierz uprawnień właścicieli i testy odmowy dla każdej udostępnionej ścieżki | Osoba wdrażająca |
| Brak lub zmiana kontekstu pomiaru | Fałszywa ocena zdolności urządzenia docelowego | U1/U3 odrzucają nieoznaczone ponowne użycie pomiaru i zachowują oszacowania oraz gałęzie z brakami | Właściciel biznesowy i osoba wdrażająca |
| Interpretacja wyniku dnia jako miesięcznego dochodu netto lub zwrotu | Myląca podstawa decyzji inwestycyjnej | U5/U7 wymuszają osobną ocenę podstaw każdego wniosku zgodnie z R8 | Właściciel biznesowy i osoba wdrażająca |
| Zaokrąglenia, jednostki, różne okresy lub podstawy podatkowe | Błędny wniosek finansowy lub błędna ocena zdolności | U1/U4/U5 sprawdzają dokładność arytmetyki i jawność podstaw wyliczeń | Osoba wdrażająca |
| Brak zgody P0 na użycie rzeczywistych danych | Uznanie demonstracji syntetycznej za zgodę na wydanie | U8 dokumentuje warunki rzeczywistego użycia i przekazanie ich wskazanej osobie odpowiedzialnej za wydanie | Właściciel repozytorium lub usługi |

<a id="research-shaping-the-design"></a>

### Źródła decyzji projektowych

- `docs/architecture/mvp-zero.md` ogranicza wdrożenie i odtwarzanie do trwałego, lokalnego pliku SQLite na jednym hoście; nie planuje się nowego dostawcy ani migracji do innego frameworka.
- Oficjalna dokumentacja Payload v3 dotycząca [kontroli dostępu w Local API](https://github.com/payloadcms/payload/blob/v3.85.0/docs/local-api/access-control.mdx) i [transakcji](https://github.com/payloadcms/payload/blob/v3.85.0/docs/database/transactions.mdx) wymaga jawnego egzekwowania uprawnień użytkownika i wspólnego identyfikatora transakcji w żądaniu. Stąd wynikają KTD4/KTD9. W Context7 dostępna jest wersja 3.85.0, a nie zainstalowana 3.94.2; dla potwierdzenia trwałości zapisu w używanej wersji nadal kluczowe są adapter z repozytorium i jego testy regresji.
- Oficjalna dokumentacja Next dotycząca [bezpieczeństwa funkcji serwerowych](https://github.com/vercel/next.js/blob/v16.4.5/docs/01-app/03-api-reference/01-directives/use-server.mdx) i [bezpieczeństwa danych](https://github.com/vercel/next.js/blob/v16.4.5/docs/01-app/02-guides/data-security.mdx) traktuje akcje jako niezależne, niezaufane punkty wejścia. To podstawa KTD9; dostępna dokumentacja dotyczy sąsiedniej wersji 16.4.5, a manifest wskazuje dokładnie 16.4.6.

<a id="deferred-implementation-details"></a>

### Szczegóły do ustalenia podczas implementacji

Ostateczne nazwy funkcji pomocniczych, znacznik czasu migracji i wygenerowane pliki schematu zależą od implementacji. Właściwą migrację trzeba wygenerować i sprawdzić na zainstalowanej wersji Payload, uwzględniając tabele metadanych i relacji. Czas wykonania, zachowanie przy zajętej bazie i podłączenie akcji HTTP w zbudowanej aplikacji wymagają sprawdzenia podczas działania; sama analiza statyczna ich nie potwierdza.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-sourced-scenario-inputs-and-calculation-identities"></a>

### U1. Zdefiniować wejścia scenariusza wraz ze źródłami i identyfikatorami używanymi w obliczeniach

**Cel:** Zapewnić edytorowi i serwerowi jeden walidowany kontrakt wejść i wyników, w którym braki wartości są jawne.

**Wymagania:** R1, R3–R10; F1–F3; KTD2, KTD6–KTD8.

**Zależności:** Brak.

**Pliki:** Utworzyć `src/features/investment-scenarios/schema.ts`, `identity.ts`, `schema.test.ts`, `identity.test.ts`; utworzyć dziedzinowe typy wejść i wyjść przy `src/features/process-execution/schema.ts`, `src/features/stock-inventory/schema.ts`, `src/features/economics-investment/schema.ts`.

**Sposób realizacji:**
1. Zdefiniować wersjonowane kontrakty zgodne z opisanym wyżej zakresem dziedzin, ze stałymi identyfikatorami operacji, ruchów i kosztów oraz typami określającymi powody ograniczeń wyniku.
2. Wykorzystać `snapshotSchema` i mechanizmy precyzji receptur bez zmiany wymogu dodatniej masy; osobno zdefiniować nieujemne ilości magazynowe i wartości finansowe ze znakiem.
3. Normalizować jednostki i dokładne chwile oraz wyznaczać kanoniczny odcisk treści niezależnie od prezentacji, identyfikatorów żądań i wygenerowanych metadanych rekordów.

**Wzorce:** `src/features/recipes/schema.ts`, `precision.ts`; obowiązująca terminologia w `docs/domain/glossary.md`.

**Scenariusze testowe:**
1. Zmierzony czas, oszacowana cena, brak czynszu i jawna zerowa strata zachowują znaczenie po serializacji zgodnej ze schematem.
2. Odrzucić ujemny czas lub ilość, obsadę −1 lub 1.5, sprzeczne dane o dostępności, powtórzone identyfikatory o różnej treści, cykle zależności i niepoprawne kombinacje jednostek.
3. Zachować pierwotny kontekst pomiaru dla 20 kg, dwóch osób i urządzenia X; nie dopuścić do użycia go jako pomiaru dla jednej osoby i urządzenia Y bez jawnego oszacowania albo oznaczenia braku docelowego czasu.
4. Przyjąć znany zerowy zapas; odrzucić ruch o ilości 0 i masę z więcej niż trzema miejscami po przecinku; przeliczyć 1 kg na 1000 g bez zamiany na sztuki.
5. Jednakowe znormalizowane wejścia po ponownym wczytaniu dają ten sam odcisk; zmiana źródła, kolejności, ilości lub kosztu zmienia odcisk.
6. Odrzucić niejednoznaczny czas lokalny bez przesunięcia oraz sprzeczność przesunięcia ze strefą; zachować przedział przechodzący przez północ bez rozpoczynania go od nowa.

**Weryfikacja:** Klient i serwer mogą korzystać ze wspólnego kontraktu zgodnego z JSON; oznaczenia podstawy wartości pozostają niezmienione po zapisie i odczycie, a błędy wskazują konkretne pole lub identyfikator.

<a id="u2-persist-authorized-immutable-revisions-and-run-receipts"></a>

### U2. Zapisywać niezmienne rewizje i potwierdzenia przebiegów po sprawdzeniu uprawnień

**Cel:** Właściciele mogą bezpiecznie zapisywać i ponownie otwierać wersje, a żadna alternatywna ścieżka API nie pozwala ominąć kontroli własności ani integralności.

**Wymagania:** R1–R2, R9; F1/F3; KTD3–KTD4, KTD9; AS1.

**Zależności:** U1 i istniejący kod publikacji oraz skalowania.

**Pliki:** Utworzyć `src/collections/investment-scenarios.ts`, `src/features/investment-scenarios/service.ts`, `access.ts`, `scenario.actions.ts`, `src/tests/investment-scenarios.integration.test.ts`; zmienić `src/payload.config.ts`, `src/migrations/index.ts`, `package.json`, `vitest.config.ts`; dodać wygenerowaną migrację rozszerzającą i migawkę schematu w `src/migrations/`.

**Sposób realizacji:**
1. Zarejestrować kolekcje pozwalające jedynie dopisywać rekordy oraz unikalne indeksy, z metadanymi pod kontrolą serwera i chronioną treścią JSON.
2. W usłudze zaimplementować uwierzytelnione operacje listowania, odczytu i zapisu oraz zaufaną operację dopisywania przebiegu według KTD4/KTD9; połączyć z usługą funkcje serwerowe walidujące polecenia scenariuszy.
3. Pobrać każdą publikację z uprawnieniami użytkownika, utrwalić ją w rewizji i obliczyć przeskalowane zapotrzebowanie na podstawie zapisanych wartości bazowych.
4. Rozszerzyć skrypt integracyjny tak, aby wykrywał pliki testów integracyjnych receptur i scenariuszy; zachować możliwość uruchomienia samego pliku scenariuszy. W `vitest.config.ts` wykluczyć oba pliki testów integracyjnych bazy dla node:test z wykrywania przez Vitest. Tymczasową bazę docelową wybierać w testach integracyjnych, niezależnie od produkcyjnego URI dostępnego w środowisku.

**Uwaga wykonawcza:** Zanim ekran scenariuszy zacznie korzystać z zapisu serwerowego, potwierdzić jego działanie testami integracyjnymi na bazie po migracji, również dla ścieżek błędów.

**Wzorce:** `src/collections/recipes.ts` dla kontroli dostępu i procedur kolekcji; `src/db/sqlite.ts` dla zarządzania transakcjami; `src/tests/recipes.integration.test.ts` dla izolowanej migracji, niezależnych odczytów i odtwarzania.

**Scenariusze testowe:**
1. Obejmuje AE1/F1. Zapisać A20/B12 z użyciem rzeczywistych publikacji; po otwarciu uzyskać te same źródła, migawki i skalę. Opublikować recepturę v2 lub zmienić składniki i sprawdzić, że zapisana v1 pozostaje bez zmian.
2. Użytkownik anonimowy, redaktor, piekarz ani administrator niebędący właścicielem nie może listować, odczytywać, zapisywać ani uruchamiać cudzych danych przez Local API, REST ani akcję scenariuszy; odpowiedź odmowna nie ujawnia pól migawki ani danych finansowych.
3. Podstawić fałszywe pola właściciela, rewizji, migawki lub wyniku i spróbować zmienić dane bezpośrednio przez REST/Admin; odmowa nie powoduje zapisu. GraphQL pozostaje wyłączony.
4. Po utracie odpowiedzi ponowić identyczny zapis z tym samym kluczem: powstaje jedna rewizja i wraca to samo potwierdzenie. Ten sam klucz z innymi wejściami powoduje konflikt.
5. Dwa zapisy z tą samą oczekiwaną rewizją nie mogą oba dopisać jej następcy; niepowodzenie konkurencyjnego zapisu nie blokuje kolejnego poprawnego zapisu, którego trwałość można niezależnie potwierdzić.
6. Wymusić błąd po dopisaniu oraz przy COMMIT: nie ma potwierdzenia sukcesu ani częściowego rekordu; wcześniejsze potwierdzone rewizje pozostają czytelne.
7. Niepoprawna lub niedostępna do odczytu publikacja uniemożliwia zapis bez pozostawienia częściowej rewizji. Wywołania Local API egzekwują prawa użytkownika, zamiast korzystać z domyślnych uprawnień podwyższonych.
8. Przeprowadzić migrację kopii MVP-0 zawierającej dane; wartości receptur pozostają nienaruszone. Odtworzyć zapisane rewizje i przebiegi scenariuszy w innej bazie, po czym sprawdzić identyfikatory, oznaczenia podstawy wyników i relacje.

**Weryfikacja:** Po udanym zapisie rekordy w bazie po migracji dają się niezależnie odczytać; ponowienia, zapisy współbieżne i zapisy nieudane zachowują jedną poprawną historię. Odmowę dostępu w różnych interfejsach potwierdzają wykonywalne testy, nie tylko zachowanie interfejsu użytkownika.

<a id="u3-evaluate-the-supplied-process-order-and-shared-capacity"></a>

### U3. Ocenić zadaną kolejność operacji i możliwości wspólnych zasobów

**Cel:** Deterministycznie wyznaczyć chronologię i czas oczekiwania oraz osobno ocenić ograniczenia zasobowe i technologiczne.

**Wymagania:** R3–R4, R8; KTD5–KTD6; PRC-AC-001–006, PRC-AC-008.

**Zależności:** U1.

**Pliki:** Utworzyć `src/features/process-execution/evaluate.ts`, `evaluate.test.ts`; utworzyć `src/tests/fixtures/investment-scenarios.ts` na syntetyczne wejścia ze źródłami do wykorzystania w wielu testach.

**Sposób realizacji:** Zaimplementować ocenę i rejestrowanie przyczyn oczekiwania według KTD5/KTD6. Wyniki zależne od brakujących danych pozostawić nieznane, zachowując znane wyniki niezależnych gałęzi. Udostępnić U4/U5 wyniki dotyczące gotowości, rezerwacji i nakładu pracy.

**Wzorce:** Wydzielenie czystych obliczeń jak w `src/features/recipes/scaling.ts`; nie stosować `src/utils/schedule.utils.ts` jako mechanizmu oceny zdolności zasobów bez osobnego potwierdzenia jego przydatności.

**Scenariusze testowe:**
1. Obejmuje AE1. A20 zajmuje piec od 06:00 do 06:30, B12 czeka od 06:15 i kończy się o 06:50; nakład pracy wynosi 30 osobominut, nie 50 minut pieczenia.
2. Dwa wsady po 12 sztuk nie mieszczą się jednocześnie w piecu na 20 sztuk; jeden wsad 21 sztuk daje konflikt zamiast fikcyjnego podziału.
3. Dwa aktywne zadania wymagają po jednym piekarzu o 05:00; dostępność jednego piekarza oznacza oczekiwanie lub konflikt, nawet jeśli sprzedawca jest wolny lub później są wolne godziny.
4. Faza pasywna trwająca 45 minut z pięciominutowym zadaniem podrzędnym zachowuje swój czas, a do nakładu pracy wlicza się tylko zadeklarowaną pracę aktywną; zadanie, którego po oczekiwaniu nie da się wykonać w fazie, pozostaje widocznym konfliktem.
5. Okno o maksymalnym czasie oczekiwania 30 minut dopuszcza dokładnie 30, a przy 45 wskazuje przekroczenie o 15; brak okna uniemożliwia jedynie potwierdzenie technologii, nie podważa znanego wyniku dla urządzenia.
6. Brak czasu trwania, pojemności lub przelicznika kg/szt. pozostawia nieznaną tylko zależną od niego gotowość lub zdolność; znana chronologia niezależnej gałęzi pozostaje dostępna.
7. Odcinki pracy 10×1 i 20×2 dają 30 minut czasu zegarowego i 50 osobominut; zadeklarowane 15 minut sprzątania nadal zajmuje zasób.
8. Jawnie zadany początek wcześniejszy niż pozwala poprzednik zgłosić jako odstępstwo od zadanej kolejności, wraz z przyjętym czasem oczekiwania; cykle odrzucać. Przedziały pasywne przechodzące przez północ zachowują pierwotny początek.
9. Ponowne użycie tych samych wejść, przestawienie wierszy w widoku lub dodanie współrzędnych prezentacji nie może zmienić wyniku obliczeń.

**Weryfikacja:** Te same zapisane wejścia dają identyczne wyniki dziedzinowe bez zależności od zegara systemowego, bazy danych czy renderowania.

<a id="u4-balance-hypothetical-materials-and-ready-products"></a>

### U4. Zbilansować hipotetyczne stany materiałów i wyrobów gotowych

**Cel:** Dostarczyć do oceny finansowej wiarygodne dane o ilościach w danym czasie i dostępności do sprzedaży.

**Wymagania:** R5, R8; KTD7–KTD8; STK-AC-003, STK-AC-006, STK-AC-009; SCN-AC-010.

**Zależności:** U1, U3.

**Pliki:** Utworzyć `src/features/stock-inventory/evaluate.ts`, `quantity.ts`, `evaluate.test.ts`, `quantity.test.ts`; rozszerzyć `src/tests/fixtures/investment-scenarios.ts`.

**Sposób realizacji:** Zastosować reguły STK do wyizolowanych, uporządkowanych w czasie ruchów, zapotrzebowania z receptur i gotowości z U3. Gdy dostępność materiału jest nieznana, nie przyjmować fikcyjnego zerowego zużycia ani zapasu.

**Wzorce:** Funkcje pomocnicze receptur do obliczeń na liczbach wymiernych i utrwalone identyfikatory składników, nie bieżąca klasyfikacja składników ani zaokrąglone wartości z widoku.

**Scenariusze testowe:**
1. Zapas początkowy 20 kg pomniejszony o zużycie 19.5 kg i stratę 0.5 kg daje zero ze wskazaniem przyczyny; kolejne wydanie 1 kg zostaje w całości odrzucone.
2. Nieznany zapas początkowy pozostaje nieznany; ruch zerowy lub ujemny jest odrzucany. 1000 g dokładnie odpowiada 1 kg, natomiast przeliczenie masy na sztuki wymaga podania podstawy.
3. Ze 100 sztuk gotowych i dopuszczonych o 09:00 sprzedano 80, przeniesiono 10 i odpisano 10 jako odpad; tylko 80 przynosi przychód. Żądana sprzedaż 20 sztuk o 08:00 nie może dojść do skutku.
4. Przy zapotrzebowaniu na 110 sztuk i dostępności 100 raport wskazuje 10 brakujących; nigdy nie wykazuje przychodu ze 110 sztuk.
5. Ruch o tym samym identyfikatorze i treści jest uwzględniany raz; sprzeczna treść powoduje błąd bez częściowej zmiany sald, również po ponownym odczycie rewizji.
6. Niedopuszczone zwroty fizyczne zwiększają tylko stan fizyczny; zwroty pieniędzy nie zmieniają ilości; późniejszy odpis na odpady usuwa zwrócony towar tylko raz.
7. Podział i łączenie zachowują ilość i odniesienia do części źródłowych; zapas przeterminowany lub niedopuszczony nie może pokryć sprzedaży. Bez podstawy określenia ważności lub dopuszczenia dostępność pozostaje niezweryfikowana.
8. Produkcja w toku przeniesiona lub ujęta w stanie początkowym zachowuje źródło i pierwotny kontekst przygotowania do późniejszego przekazania do ECO, bez potwierdzania tygodniowego uzupełniania zapasów.

**Weryfikacja:** Każdy stan końcowy w raporcie zgadza się z bilansem wprowadzonych lub przeskalowanych ruchów; żadna sprzedaż nie wyprzedza gotowości i dopuszczenia potwierdzonych danymi.

<a id="u5-calculate-sourced-economics-and-conditional-required-sales"></a>

### U5. Obliczyć wyniki finansowe na podstawie źródeł i warunkowo wyznaczyć wymaganą sprzedaż

**Cel:** Na podstawie uzasadnionych ilości i kosztów obliczyć odrębne składniki wyniku finansowego, bez wyciągania nieuprawnionych wniosków o inwestycji.

**Wymagania:** R6–R8; KTD7–KTD8; ECO-AC-001–006, ECO-AC-013.

**Zależności:** U1, U3–U4.

**Pliki:** Utworzyć `src/features/economics-investment/evaluate.ts`, `money.ts`, `required-sales.ts`, `evaluate.test.ts`, `money.test.ts`, `required-sales.test.ts`; rozszerzyć wspólne dane testowe scenariuszy.

**Sposób realizacji:** Zaimplementować reguły ECO w jego module dziedzinowym, uwzględniać tylko sprzedaż uzasadnioną przez U4 i wskazywać każdy brakujący warunek. Zachować dokładność obliczeń pieniężnych, wykluczyć wielokrotne naliczenie kosztu o tej samej tożsamości i odnosić marżę pokrycia oraz budżet do tego samego okresu.

**Wzorce:** Zasady dokładnych obliczeń na liczbach wymiernych z `src/features/recipes/precision.ts`; obowiązujące podstawy wyliczeń ECO, bez powielania obliczeń finansowych w interfejsie.

**Scenariusze testowe:**
1. Obejmuje AE1. A20/B12 przy cenach 20/5 PLN i pełnych jednostkowych kosztach zmiennych 10/2 PLN daje 460 przychodu, 224 kosztu, 236 marży pokrycia i 56 po odjęciu 100 kosztów dnia oraz 80 kosztu sprzedawcy; dochód netto właściciela, wynik miesiąca i zwrot pozostają niezweryfikowane.
2. Obejmuje AE2. Przy cenie 20, koszcie 10, budżecie 24 000 i zerowych stratach trzeba sprzedać 2 400 sztuk za 48 000; gotowość 2 200 sztuk w tym samym okresie daje deficyt 200, bez prognozowania popytu.
3. Miks sprzedanych sztuk 50/50, A20/10 bez strat, B30/10 z 20% stratą produkcyjną i budżet 2 200 dają sprzedaż 80/80, produkcję 80/100, przychód 4 000 i koszt zmienny 1 800.
4. Dodatni budżet przy zerowej lub ujemnej marży pokrycia albo stracie 100% nie daje skończonej wymaganej sprzedaży; nie występuje dzielenie przez zero ani ujemna sprzedaż. Gdy podział nie daje całych sztuk, po zaokrągleniu ponownie obliczyć pokrycie kosztów.
5. Podział jednej puli 30 minut pracy po 60 PLN/h w proporcji 50/50 daje 15+15 minut i 15+15 PLN naliczonych raz; brak danych o podziale oznacza wskazanie, że dokładny przydział jest nieustalony.
6. Składnik 10 kg×4, opakowanie za 5 i oszacowana energia 2×1 dają 47 PLN; późniejsze ceny i zmierzona energia tworzą nowe wejścia, nie zmieniając wcześniejszej podstawy.
7. W ECO-AC-003 marża brutto 140, marża pokrycia 100 i pozostała kwota operacyjna 50 pozostają odrębne; jawne wpływy 180 i płatności 130 dają nadwyżkę pieniężną 50 na osobnej podstawie.
8. Brak czynszu, stawki energii, obciążeń właściciela lub kosztu sprzedawcy nie usuwa znanej marży pokrycia, ale wstrzymuje zależne wnioski. Łączenie podstaw brutto i netto lub dziennych i miesięcznych wymaga jawnego uzgodnienia.
9. Wartość ekonomiczną pracy właściciela ujawnia się bez powtórnego odliczenia; nie tworzy się fikcyjnych danych o faktycznym czasie pracy ani płacach. Szacunek pełnego kosztu jednostkowego i pozycje składowe nie mogą dwukrotnie obciążać tym samym wydatkiem.
10. Zerowa lub brakująca liczba osobogodzin albo minut pracy wąskiego gardła nie daje skończonego wskaźnika. Dodatnie i ujemne wyniki przypadające na pół grosza zaokrąglać symetrycznie według KTD7.

**Weryfikacja:** Wzorcowe przykłady liczbowe i wyniki częściowe zgadzają się z wyliczeniami z pozycji źródłowych; dodatnia marża pokrycia nie stanowi ogólnego potwierdzenia wykonalności, dochodu netto ani zwrotu.

<a id="u6-connect-saved-inputs-evaluation-and-immutable-result-readback"></a>

### U6. Połączyć zapisane wejścia, ocenę i odczyt niezmiennego wyniku

**Cel:** Jedno uwierzytelnione uruchomienie pobiera zapisaną rewizję i trwale zapisuje wspólny raport.

**Wymagania:** R1–R9; F1–F3; AE1–AE3; KTD3–KTD4, KTD8–KTD9.

**Zależności:** U2–U5.

**Pliki:** Utworzyć `src/features/investment-scenarios/evaluate.ts`, `evaluate.test.ts`; rozszerzyć `service.ts`, `scenario.actions.ts`, `src/tests/investment-scenarios.integration.test.ts` i wspólne dane testowe scenariuszy.

**Sposób realizacji:** Połączyć wyniki czystych funkcji dziedzinowych, powiązać wynik z rewizją, odciskiem i wersją silnika, a do potwierdzenia dopisania przebiegu użyć mechanizmu U2. Przy uruchomieniu ponownie sprawdzić dostęp do wymaganych publikacji; jeśli źródło jest niedostępne, odmówić bez ujawniania zapisanej migawki. Zachować poprzednie raporty pod ich pierwotnymi identyfikatorami.

**Wzorce:** Ochrona przed nieaktualnymi odpowiedziami w `Catalog.tsx` jako wzór dla przyszłego klienta; walidacja zapisanego JSON z testów publikacji receptur.

**Scenariusze testowe:**
1. Obejmuje AE1/F1–F2. Utworzyć rzeczywiste publikacje A/B, zapisać wariant, ponownie go otworzyć i uruchomić PRC/STK/ECO; odczyt z bazy zachowuje całą oczekiwaną chronologię, kwoty i powody ograniczeń wyniku.
2. Obejmuje AE2. Wyprowadzić 2 200 gotowych sztuk ze struktury zapisanych operacji i zasobów w jawnie określonym, zgodnym okresie i porównać z wymaganymi 2 400; sama suma podana w danych testowych nie dowodzi integracji.
3. Obejmuje AE3/F3. Po przebiegu zmienić dane i zapisać nową rewizję; poprzedni raport nadal wskazuje poprzednie wejścia, a nowy formularz nie zmienia jego oznaczenia.
4. Dwa uruchomienia na identycznych wejściach dają identyczne wyniki dziedzinowe; poza wynikiem mogą się różnić wygenerowane znaczniki czasu i identyfikatory przebiegów. Ponowienie z tym samym kluczem żądania zwraca istniejące potwierdzenie.
5. Sprawdzić wymuszony błąd zapisu przebiegu oraz utratę odpowiedzi po powodzeniu; żaden przypadek nie prowadzi do fałszywego potwierdzenia wyniku ani duplikatu przy ponowieniu.
6. Przed zwróceniem migawek odmówić nieuprawnionego uruchomienia lub odczytu oraz dostępu do niedostępnej publikacji; niepoprawne wejście i błędy odczytu źródła nie zmieniają ostatniego potwierdzonego stanu.
7. Porównać stan receptur, składników i wszystkich dostępnych kolekcji poza scenariuszami przed obliczeniami i po nich; hipotetyczne przebiegi zmieniają wyłącznie kolekcje scenariuszy.

**Weryfikacja:** Demonstracja całej ścieżki korzysta z rzeczywistego katalogu, mechanizmu publikacji i trwałej bazy, a nie z wpisanego na stałe zestawienia finansowego czy niezależnych stron kalkulatorów.

<a id="u7-deliver-the-polish-scenario-workspace-and-report"></a>

### U7. Udostępnić polski ekran pracy ze scenariuszem i raport

**Cel:** Właściciele mogą przejść F1–F3, odczytać wyniki częściowe i wznowić pracę po błędzie.

**Wymagania:** R1–R10; AE1–AE3; KTD10; AS1–AS2.

**Zależności:** U2, U6.

**Pliki:** Utworzyć `src/app/(app)/investment-scenarios/page.tsx`, `src/app/(app)/investment-scenarios/[scenarioKey]/page.tsx`, `src/features/investment-scenarios/components/ScenarioWorkspace.tsx`, `ScenarioInputs.tsx`, `ScenarioReport.tsx`, `ScenarioWorkspace.module.css`, `ScenarioWorkspace.test.tsx`; utworzyć `src/features/investment-scenarios/scenarioMachine.ts`, `scenarioMachine.test.ts`; w razie potrzeby zmienić `src/components/Header/index.tsx` i powiązany test nawigacji.

**Sposób realizacji:**
1. Ograniczyć logikę stron tras do minimum; odczytów zależnych od właściciela nie przechowywać w pamięci podręcznej wspólnej dla użytkowników. Dane początkowe pobierać z uwierzytelnionej usługi, a polecenia obsługiwać funkcjami serwerowymi scenariuszy.
2. Podzielić formularz na opisane sekcje: wybór produktów i wersji, dane źródłowe wprowadzane ręcznie, kolejność operacji, zasoby i role, zapasy i sprzedaż oraz założenia kosztowe. Pozwolić dodawać i usuwać produkty zamiast narzucać formularz dla dwóch produktów.
3. Użyć maszyny stanów XState dla cyklu życia z KTD10 i śledzenia kolejnych generacji żądań; zachowywać lokalne wejścia po błędach umożliwiających ponowienie i usuwać chronione dane po wylogowaniu lub odmowie dostępu.
4. Przedstawić chronologię w dostępnej liście uporządkowanej lub tabeli, a obok osobno pokazać ocenę ludzi, maszyn, technologii, materiałów i finanse. Każde ograniczenie powiązać z odpowiednim polem wejściowym.
5. Dodać polski odnośnik w nawigacji i użyć istniejących stylów oraz komponentów. Wykorzystać logowanie Payload zamiast wprowadzać drugą bazę kont; widok dla niezalogowanych może kierować do logowania w `/recipes` z wyraźnym odnośnikiem powrotnym.

**Wzorce:** `PageLayout`, `InputField`, `Button`, `src/styles.css`, `src/media-queries.css`, obsługa wczytywania, logowania i błędów w `Catalog.tsx` oraz umiejscowienie maszyny stanów w `src/features/bake-a-long/bakeAlongMachine.ts`.

**Scenariusze testowe:**
1. Obejmuje AE1/F1–F2. Wybrać rzeczywiste identyfikatory publikacji, podać źródło i kontekst, zapisać, ponownie otworzyć i uruchomić wariant, a następnie wyświetlić dokładny łączny wynik.
2. Obejmuje AE3/F3. Po uzyskaniu wyniku zmienić dane i sprawdzić oznaczenie starej rewizji; po błędzie lub konflikcie nadal widać niezapisane wejścia i ostatni potwierdzony identyfikator, bez komunikatu o sukcesie.
3. Przy braku kosztu, okna lub pojemności wyświetla się polski opis ograniczenia, a znana chronologia lub marża pokrycia pozostaje czytelna.
4. Odróżniać pustą listę przy pierwszym odczycie, błąd odczytu źródła, odmowę, zapisywanie i trwające obliczenia; blokować zdublowane polecenia, zachowując możliwość odzyskania wyniku na podstawie potwierdzenia.
5. Spóźniona odpowiedź na odczyt lub uruchomienie po zmianie scenariusza albo wylogowaniu nie może zastąpić aktywnego stanu ani ujawnić dawnych chronionych danych.
6. Można dodać co najmniej trzy produkty; przykładowe role mają osobno określone dostępność i koszt, a 5–7 dni/8–12 godzin to dostępność, nie wymagany nakład pracy.
7. Etykiety, odnośniki do błędów, komunikaty o stanie i prowadzenie fokusu umożliwiają zapis, otwarcie i uruchomienie klawiaturą; semantycznie opisane wartości raportu pozostają zrozumiałe bez koloru i animacji.

**Weryfikacja:** Sprawdzić F1–F3 w przeglądarce na rzeczywiście zmienionych ekranach telefonu, tabletu i komputera oraz przy dużym powiększeniu; same testy komponentów nie wystarczają do akceptacji wyglądu i dostępności.

<a id="u8-close-the-connected-proof-and-release-evidence"></a>

### U8. Potwierdzić działanie całej ścieżki i zebrać dowody na potrzeby wydania

**Cel:** Dostarczyć potwierdzenia akceptacji w zakresie zadania i zachować rozróżnienie między dostarczeniem rozwiązania na danych syntetycznych a wydaniem do pracy na danych rzeczywistych.

**Wymagania:** R1–R10; AE1–AE3; `docs/projects/README.md#common-evidence`; właściwe zasady zapewnienia jakości i bezpieczeństwa oraz systemu projektowego.

**Zależności:** U1–U7.

**Pliki:** Rozszerzyć `scripts/production-smoke.mjs` lub dodać `scripts/investment-scenarios-smoke.mjs` z jawnym wpisem skryptu w `package.json`; rozszerzyć `src/tests/fixtures/restore-readback.ts` lub dodać `src/tests/fixtures/scenario-restore-readback.ts`; utworzyć `docs/verification/mvp-one.md`, `docs/architecture/investment-scenarios.md`; zaktualizować tylko sekcję wybranego zadania w `docs/projects/investment-scenarios.md` oraz odpowiednie polecenia i wskazówki dotyczące tras w `docs/index.md`.

**Sposób realizacji:** Włączyć testy integracyjne U2/U6 do istniejących skryptów CI i kontroli, sprawdzić uwierzytelnienie, akcje i REST przez HTTP po zbudowaniu aplikacji oraz rzeczywisty interfejs, a następnie zapisać wyniki dla poszczególnych wymagań. Rozszerzyć sprawdzenie odtwarzania bazy zawierającej dane o nowe rekordy, zachowując sprawdzenie receptur. Opisać odwzorowanie ról z AS1, model danych, migrację i zasady ponawiania. Dołączyć dowody do zadania; nie oznaczać jako ukończonych innych zadań ani wszystkich zabezpieczeń ASS.

**Scenariusze testowe:**
1. Obejmuje AE1. W zbudowanej aplikacji uwierzytelniony zapis, ponowne otwarcie i uruchomienie wykorzystują rzeczywiste publikacje i dają dokładną chronologię oraz kwoty dla A/B; widać wszystkie zastrzeżenia wynikające z braku danych dla miesiąca.
2. Obejmuje AE3. Żądania HTTP kierowane do zbudowanej aplikacji przez każdy udostępniony interfejs scenariuszy spotykają się z odmową przy odczycie anonimowym, odczycie cudzych danych i sfałszowanym zapisie; interfejs błędu nie informuje o sukcesie.
3. Migracja rozszerzająca i odtworzenie bazy zawierającej dane zachowują recepturę v1 oraz dane rewizji, przebiegu, źródła i właściciela scenariusza; wymuszony błąd migracji pozostawia bazę źródłową bez zmian.
4. Sprawdzenia na telefonie, tablecie i komputerze, przy dużym powiększeniu, obsłudze klawiaturą i ograniczonych animacjach potwierdzają czytelność nawigacji, formularza i raportu oraz widoczność fokusu.
5. Po zarejestrowaniu nowych elementów i zmianach we wspólnej części aplikacji nadal przechodzą dotychczasowe testy regresji publikacji receptur, ich historii i skalowania, nawigacji oraz kalkulatorów.

**Weryfikacja:** Dowody wskazują faktyczny SHA, środowisko, odizolowane miejsce wykonania, polecenia, wyniki i pominięcia. Można zadeklarować dostarczenie zadania tylko w zakresie, który potwierdzają te dowody.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Weryfikacja implementacji jest zgodna z `docs/index.md` i zasadami zapewnienia jakości i bezpieczeństwa. Podczas opracowywania planu nie uruchamiano testów aplikacji, kompilacji ani prób działania w środowisku wykonawczym.

| Sprawdzenie | Sposób wykonania | Zakres i wymagany wynik |
|---|---|---|
| Odtwarzalne środowisko | `.node-version`, instalacja według pliku blokady przez `npm ci` | Zainstalowany zestaw wersji z manifestu, bez nieprzejrzanych aktualizacji zależności |
| Kontrole statyczne | `npm run lint`, `npm run typecheck` | Nowy kod dziedzinowy, serwerowy i interfejsu oraz dotychczasowa aplikacja przechodzą sprawdzenia bez błędów kompilacji |
| Testy jednostkowe i komponentowe | `npm run test` | Obliczenia, cykl życia, wyniki częściowe i zachowanie interfejsu z U1/U3–U7; żaden z dwóch plików integracji bazodanowej node:test nie jest wykrywany |
| Integracja z trwałym zapisem | `npm run test:integration` po rozszerzeniu skryptu w U2 | Dotychczasowe testy receptur oraz nowy `src/tests/investment-scenarios.integration.test.ts` rzeczywiście wykonują się w przewidzianym środowisku node:test |
| Kompilacja produkcyjna | `npm run build` | Natywne trasy i akcje Next/Payload oraz zarejestrowane migracje przechodzą kompilację |
| Podstawowy test HTTP zbudowanej aplikacji | `npm run test:production` oraz osobne polecenie podstawowego testu scenariuszy z U8, jeśli powstanie | Rzeczywiste uwierzytelnienie, podłączenie akcji, filtrowanie REST według właściciela, zapis, odczyt, uruchomienie i ścieżki odmowy |
| Kontrole zależności i bezpieczeństwa | `npm run security` | Ocena istotnych ustaleń; dla każdego zaakceptowanego odstępstwa wskazano właściciela, uzasadnienie i datę przeglądu |
| Sprawdzenia w przeglądarce | Faktycznie zmienione trasy U7/U8 w zbudowanej aplikacji | Dowody dla AE1–AE3 i wymogów systemu projektowego dotyczących telefonu, tabletu, komputera, klawiatury, fokusu, dużego powiększenia i ograniczonych animacji |
| Odtwarzanie | Test integracyjny scenariuszy i odczyt testowy po odtworzeniu | Osobno odtworzona baza zachowuje utrwalone wartości receptur, rewizji i przebiegów oraz granice dostępu właścicieli |
| Potwierdzenie dostarczenia | `docs/verification/mvp-one.md` | REQ/AC z określeniem zakresu → test lub kontrola → wynik lub log, a także SHA, data, środowisko wykonawcze, miejsce wykonania i pominięcia |

Wszystkie testy bazodanowe tworzą jawnie odizolowane bazy w katalogach tymczasowych systemu, z syntetycznymi kontami i danymi; odrzucają produkcyjne bazy wskazane przez środowisko lub o nieustalonej tożsamości. Przestrzegać wymagań ADR-001 dotyczących potwierdzenia migracji i kopii zapasowej. Test nieudany lub pominięty nie jest zaliczony. Ponowne sprawdzenie szerszego zakresu uzasadniają nowe zmiany, błędy lub nierozstrzygnięte wątpliwości, nie samo powtarzanie prób.

Użycie rzeczywistych kont lub danych wymaga zgody P0 zgodnej z `docs/engineering-assurance.md`, w tym przeglądu zagrożeń i kwestii prywatności oraz mechanizmów odtwarzania i kontroli wydania. P1 ma zastosowanie tylko po wprowadzeniu rzeczywistych zdarzeń produkcyjnych; ten plan ich nie wprowadza. Pomyślny przebieg lokalny nie dowodzi włączenia ochrony gałęzi, poprawności założeń podatkowych ani uzyskania zgody prawnej.

<a id="acceptance-trace"></a>

### Powiązanie kryteriów akceptacji z weryfikacją

| Wiążący zakres akceptacji z TASK-INV-001 | Etapy odpowiedzialne za weryfikację |
|---|---|
| SCN-AC-001–002, SCN-AC-005 | U1, U2, U6 |
| SCN-AC-003–004, SCN-AC-008–009, SCN-AC-016 | U3, U7 |
| SCN-AC-006 | U5, U6, U8 |
| SCN-AC-010 | U4, U6 |
| SCN-AC-011 | U5 |
| SCN-AC-017–019 | U2, U6–U8 |
| SCN-AC-021 | U2–U8, sprawdzenie całej ścieżki w U6/U8 |
| PRC-AC-001–006, PRC-AC-008 | U1, U3; tylko właściwe okna badanego dnia |
| STK-AC-003, STK-AC-006, STK-AC-009 | U2, U4, U6 |
| ECO-AC-001–006, ECO-AC-013 | U2, U5, U6–U8 |

Wymagania, dla których zadanie nie wymienia osobnego AC, nadal podlegają sprawdzeniu według właściwych R-ID/U-ID i scenariuszy danej funkcji; tabela powiązań nie zawęża zakresu wymagań.

---

<a id="definition-of-done"></a>

## Warunki ukończenia

- Każdy etap U1–U8 osiąga określony dla niego wynik weryfikacji i spełnia scenariusze testowe sprawdzające jego funkcje.
- AE1 przebiega od rzeczywistego wyboru opublikowanych receptur dostępnych dla użytkownika przez zapis wejść i ponowne otwarcie aż po obliczenie przebiegu procesu z ograniczeniami, bilansu zapasów i wyniku finansowego. AE2 wynika z ustrukturyzowanych danych gotowości, nie z podstawionej sumarycznej zdolności.
- Dla każdego wiążącego kryterium w tabeli powiązań istnieje rzeczywisty wynik albo jawnie wskazane nierozwiązane niepowodzenie; przy braku dowodu nie deklaruje się ukończenia.
- Kontrolę dostępu, ponowienia, nieaktualne wersje, błędy źródeł, błędy zapisu i oznaczenie starych wyników sprawdzono w rzeczywiście udostępnionych interfejsach.
- Nowa migracja i odtworzenie zachowują dotychczasową historię receptur oraz nową niezmienną historię scenariuszy. Żadna symulacja nie zmienia rekordów operacyjnych.
- Dowody z rzeczywistego polskiego interfejsu obejmują zakres akceptacji systemu projektowego, a testy regresji receptur i nawigacji przechodzą pomyślnie.
- Dokumentacja opisuje model, domyślne zasady dostępu, odtwarzanie i granice potwierdzanych wniosków. Stan dostarczenia i dowody są prowadzone wyłącznie w `TASK-INV-001`; ten plan nie służy do śledzenia stanu realizacji.
- Przed dostarczeniem usunąć porzucone próby implementacji, tymczasowe dane spoza przewidzianego syntetycznego zestawu testowego i nieużywane interfejsy API lub komponenty. Zachować niezwiązaną z zadaniem pracę użytkownika, w tym `docs/ideation/`.
- Osoba odpowiedzialna za wydanie otrzymuje listę niespełnionych warunków użycia danych rzeczywistych oraz ograniczeń wiarygodności wejść. Demonstracja syntetyczna nie potwierdza zdolności produkcyjnej, pozyskania klientów, dochodu netto właściciela, zwrotu z inwestycji ani zgodności z prawem.
