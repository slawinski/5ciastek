---
title: Plan demonstracji harmonogramowania na danych syntetycznych z bazy
type: feat
date: 2026-12-07
deepened: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="connected-synthetic-scheduler-demo---plan"></a>

# Plan demonstracji harmonogramowania na danych syntetycznych z bazy

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Planista może sprawdzić, czy przy podanej obsadzie i wyposażeniu da się ułożyć harmonogram przykładowego dnia produkcji chleba i słodkich bułek. Widzi też, czego wynik nie rozstrzyga. Osoba weryfikująca może sprawdzić, na podstawie których zapisanych danych uzyskano wynik.
- **Sposób realizacji:** Lokalne narzędzie wiersza poleceń (CLI) odczytuje dokładnie wskazane wersje obu źródeł z uprawnieniami uwierzytelnionego użytkownika, a następnie uruchamia istniejący solver. Korzysta z jednorazowej bazy SQLite należącej do procesu uruchamiającego (KTD1–KTD4).
- **Dokumenty rozstrzygające:** Stan realizacji określa [TASK-OPT-001](../projects/optimization.md#task-opt-001). Zasady harmonogramowania określają [OPT](../specs/optimization.md) i [PRC](../specs/process-execution.md), a kontrakty źródeł — [PLN](../specs/production-plans.md), [WRK](../specs/workforce.md) i [REC](../specs/recipes.md#rec-req-001). Punkt odniesienia: `feat/connected-scheduler-demo` w wersji `4c06e04`.
- **Granica prac:** Dostarczyć wyłącznie dowody z uruchomienia na danych syntetycznych odczytanych z bazy. Zlecający osobno udziela zgody na implementację. Ani ten plan, ani pomyślna demonstracja na danych syntetycznych nie stanowią zgody na rzeczywiste użycie lub wydanie.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Uruchomić istniejący solver ograniczeń na przypiętych rewizjach syntetycznych danych PLN i WRK, odczytanych z SQLite z uprawnieniami jednego uwierzytelnionego użytkownika. Pokazać, że zmiana każdej z rewizji zmienia dane wejściowe harmonogramowania, ponowny wybór poprzednich rewizji odtwarza poprzednie dane wejściowe, a po odmowie dostępu nie powstaje propozycja.

<a id="problem-frame"></a>

### Opis problemu

[Uruchomienie offline](../verification/constraint-scheduler.md) pokazuje, jak przebiega wyszukiwanie na dołączonych projekcjach danych. Nie dowodzi jednak, że użytkownik może pobrać właściwe zapisane wersje i na ich podstawie ułożyć harmonogram. Wersja robocza może być nowsza od zatwierdzonej lub opublikowanej, publikacja może zostać anulowana, a samo uwierzytelnienie nie daje prawa odczytu każdego źródła. Nawet poprawny harmonogram wprowadzałby w błąd, gdyby powstał na podstawie niewłaściwych rewizji.

<a id="requirements"></a>

### Wymagania

**Źródła i dostęp**

- R1. Odczytać dokładnie wskazane migawki syntetycznych danych PLN i WRK z uprawnieniami tego samego uwierzytelnionego użytkownika, na podstawie klucza rekordu nadrzędnego, identyfikatora rewizji i wersji. Wskazać wybraną rewizję niezależnie od stanu zatwierdzenia lub publikacji źródła i zachować przypiętą publikację receptury dla każdej pozycji. [OPT-REQ-001](../specs/optimization.md#opt-req-001), [PLN-REQ-001/004/005](../specs/production-plans.md#pln-req-001), [WRK-REQ-001/003/005](../specs/workforce.md#wrk-req-001), [REC-REQ-001](../specs/recipes.md#rec-req-001).
- R2. Przerwać działanie w razie braku uwierzytelnienia, odmowy dostępu do źródła, niezgodności przypiętych wersji lub wskazania bazy nienależącej do danego uruchomienia. Jeśli wymagany odczyt się nie powiedzie, nie uruchamiać solvera, nie wypisywać treści źródeł ani nie podstawiać danych bieżących, najnowszych czy dołączonych do trybu offline. [Zasady dostępu na serwerze](../engineering-assurance.md#ass-access).
- R3. Dopuszczać wyłącznie warianty dołączone do demonstracji, na nowej bazie SQLite należącej do danego uruchomienia. Podczas przygotowania środowiska testowego wolno zapisać jego własne syntetyczne dane wejściowe i konta; podczas wyznaczania harmonogramu nie wolno zmieniać stanu źródeł ani danych biznesowych, ani utrwalać propozycji.

**Solver i dowody**

- R4. Dla tego samego ograniczonego modelu syntetycznego zachować [G1/G2 z trybu offline](2026-12-07-1322-feat-synthetic-constraint-scheduler-plan.md#key-technical-decisions), w tym funkcję celu, limity wyszukiwania, weryfikację harmonogramu będącego świadkiem rozwiązania oraz osobne zastrzeżenia dotyczące wyszukiwania i pokrycia modelu. Użyć zapisanych w PLN ilości i dokładnych terminów oraz zapisanych w WRK danych planistycznych; zasoby PRC i odpowiednie dane potwierdzające okresy odpoczynku lub pracy dodatkowej dostarczyć osobno. [OPT-REQ-002–005](../specs/optimization.md#opt-req-002), [PRC-REQ-001–003](../specs/process-execution.md#prc-req-001).
- R5. Generować wersjonowane potwierdzenia uruchomień z bazą, bez danych wrażliwych, z dokładnym wskazaniem pochodzenia źródeł i założeń. Udokumentować na podstawie wykonanych prób zmianę danych wejściowych PLN i WRK, odtworzenie przebiegu dla przypiętych wersji, odmowę dostępu i brak zmian w rekordach biznesowych. Takie potwierdzenie nie oznacza zatwierdzenia ani nie świadczy o faktycznie wykonanej pracy czy zajętości zasobów.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Obejmuje R1, R4, R5. Gdy oba źródła mają wersje v1 i v2, operator może uruchomić wariant v1/v1, a potem niezależnie wybrać rewizję każdego źródła. Późniejsza wersja robocza nie zmienia danych wejściowych, na podstawie których powstaje wynik dla przypiętej pary v1/v1.
- AE2. Obejmuje R2, R3. Zalogowany piekarz, który ma dostęp do demonstracyjnego PLN, nie może odczytać WRK. Wywołanie korzystające z bazy zwraca odmowę bez ujawniania chronionych informacji; nie powstaje potwierdzenie z solvera i nie zmienia się żaden rekord biznesowy. Bez sesji również nie można uruchomić solvera.

<a id="scope-boundaries"></a>

### Granice zakresu

- Bez rzeczywistych kont i danych oraz bez konfigurowalnej ścieżki bazy lub importu. Bez nowego interfejsu WWW, punktu końcowego API, roli do harmonogramowania, migracji, magazynu propozycji ani zapisu wyników do źródeł. Poza zakresem są: wydanie ACTUAL, ocena wykonalności rzeczywistego dnia produkcji, płace, ewidencja obecności, EVT i decyzja DEC-002. Rekomendacje DEM, B2B, FER i WRK nie są danymi wejściowymi.
- Bez wykresu Gantta, edycji i akceptacji, analizy wykorzystania zasobów, zestawienia planu z wykonaniem ani porównywania scenariuszy ([TASK-OPT-002–004](../projects/optimization.md#task-opt-002)). Przykłady ponownego uruchomienia i zmiany przypiętej wersji służą weryfikacji, a nie udostępnieniu funkcji porównywania. Plan i program dla trybu offline pozostają odrębne.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="baseline-evidence"></a>

### Ustalenia dotyczące wersji bazowej

- `package.json` i `docs/index.md` wskazują stos docelowy dla tej rewizji SHA: Payload i adapter SQLite w wersji `3.94.2`, Next `16.4.6`, Node `24.22.3` zgodnie z `.node-version`, a także stosowane już konwencje uruchamiania skryptów `tsx` i testowania z izolowaną bazą. Nie potrzeba nowego środowiska uruchomieniowego ani nowej zależności.
- `src/features/production-plans/service.ts` za pośrednictwem `readPlan` zwraca przefiltrowaną historię, zatwierdzenia i bieżące potwierdzenie; OPT musi wybrać dokładnie wskazany rekord spośród tych, do których użytkownik ma dostęp. `src/features/production-plans/access.ts` daje piekarzom dostęp wyłącznie do ich własnych planów i wyklucza cały plan, jeśli niedostępna jest choć jedna publikacja, do której odwołuje się historia. Administratorzy nie podlegają ograniczeniu do własnych planów. W ramach tych prac nie wolno zawężać istniejącej kontroli dostępu do historii do sprawdzenia samego wybranego rekordu.
- `src/features/workforce/service.ts` za pośrednictwem `readWorkforce` zwraca osobno `head`, `official`, jawnie wybrane `selected` oraz bieżące potwierdzenie; po anulowaniu `official` ma wartość null. Zarówno usługa WRK, jak i kontrola dostępu do kolekcji w `src/features/workforce/access.ts` dopuszczają wyłącznie administratorów. Obie usługi odczytu już korzystają z żądań powiązanych z użytkownikiem, wymuszają kontrolę dostępu do kolekcji i mają własne transakcje odczytu. CLI nie może nadawać uprawnień do dopisywania danych ani zastępować tych wywołań bezpośrednimi odczytami z bazy.
- `src/features/optimization/model.ts` już sprawdza zgodność rekordu nadrzędnego, identyfikatora i wersji oraz wymaga ściśle określonych, ograniczonych struktur danych. `report.ts` już uruchamia kompilację i solver, odróżnia pokrycie modelu od tego, co zostało dowiedzione, i tworzy identyfikatory danych wejściowych i wyniku. Obecny opis zakresu wyniku wprost wskazuje tryb offline, dlatego wynik uruchomienia z bazą wymaga osobnego, jawnego oznaczenia kontekstu. `fixtures.ts` łączy założenia modelu z atrapami danych źródłowych; te ostatnie nie stanowią wejścia dla uruchomienia z bazą.

<a id="assumptions"></a>

### Założenia

- Do demonstracji wystarczą CLI obsługiwane przez programistę i potwierdzenie, które można zweryfikować. Nie postawiono wymagania, aby planista miał interfejs do wyboru wersji ani aby można było otworzyć już działającą instancję.
- Wystarczy niewielki zestaw dołączonych par przypiętych wersji. W środowisku należącym do danego uruchomienia żaden inny proces nie zapisuje równolegle danych źródłowych. Parę wejściową tworzą zatem niezależnie odczytane, niezmienne wersje; uruchomienie nie gwarantuje atomowego odczytu zmiennych wskaźników wersji bieżących z obu usług.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Tworzyć własną bazę, nigdy nie przyjmować wskazanej z zewnątrz.** Dodać osobny punkt wejścia `tsx`, który przyjmuje wyłącznie identyfikator przypadku ze skończonego zbioru. Dołączyć przypadek dowodowy, który na tej samej własnej bazie wykonuje próbę bazową, próby ze zmianą każdej przypiętej wersji, próbę odtworzenia i próbę odmowy dostępu. Utworzyć nowy prywatny katalog tymczasowy bez dowiązań symbolicznych, wyznaczyć kanoniczną lokalną ścieżkę SQLite i wygenerować sekret dla danego uruchomienia. Dla nowego, jeszcze nieistniejącego pliku bazy wywołać raz `scripts/migrate.mjs` z odpowiadającym mu potwierdzeniem; skrypt ten uruchamia migracje w trybie produkcyjnym. Dla późniejszego procesu Payload użyć istniejącej konfiguracji testowej bez automatycznego zapisywania schematu. Przed wczytaniem konfiguracji ustalić bazę należącą do uruchomienia, a przed wprowadzeniem danych i odczytem sprawdzić, na którą bazę faktycznie wskazuje adapter. Nie przyjmować ścieżek, adresów URL, danych uwierzytelniających, flag ról, surowych identyfikatorów, danych ze standardowego wejścia ani importowanych baz. Nie dziedziczyć od wywołującego ustawień bazy docelowej, kopii zapasowej, potwierdzenia ani uwierzytelniania. Zamknąć uchwyty i posprzątać wyłącznie środowisko utworzone przez to wywołanie. Komunikaty przygotowawcze zbierać oddzielnie od ustrukturyzowanych potwierdzeń; w razie błędu wypisywać jedynie podsumowania bez danych wrażliwych. Nie ma potrzeby porównywania prototypów: wariant WWW wymagałby dodatkowych tras i obsługi sesji przeglądarki, a nie potwierdziłby żadnego dodatkowego wymaganego zachowania. Dotyczy R2, R3.
- KTD2. **Uwierzytelnić użytkownika i korzystać z usług domenowych odpowiedzialnych za odczyt.** Podczas przygotowania środowiska utworzyć fikcyjnych użytkowników i skorzystać z obsługiwanych ścieżek zapisu REC/PLN/WRK. Zalogować użytkownika przez Payload, a następnie za pomocą `payload.auth` i uzyskanej sesji przechowywanej w pamięci ustalić jego faktyczną tożsamość w tej samej bazie. Z uprawnieniami tego jednego użytkownika wywoływać `readPlan`, `readWorkforce` i każdy odczyt wskazanej wersji publikacji. Do wyznaczania harmonogramu nigdy nie używać obiektu DTO z danych testowych, uprzywilejowanego odczytu rekordu użytkownika ani zastępczego konta administratora. [Wytyczne dotyczące lokalnego API Payload](https://payloadcms.com/docs/local-api/access-control) potwierdzają, że operacje w imieniu użytkownika wymagają jawnego wymuszenia kontroli dostępu i przekazania uwierzytelnionego użytkownika; `src/features/quality-journal/access.ts` i `src/tests/quality-journal.integration.test.ts` pokazują już, jak przekazać sesję za pomocą nagłówków w przypiętych wersjach tego stosu. Wykazać odmowę WRK dla piekarza, który jest właścicielem tego samego PLN i ma dostęp zarówno do planu, jak i do receptur. Osobno sprawdzić odmowę PLN, zanim odmowa WRK mogłaby ją przesłonić. Dotyczy R1–R3.
- KTD3. **Tworzyć projekcję dopiero po pomyślnym odczycie obu źródeł.** Przypiąć dostępny dla użytkownika rekord historii PLN, rekord `selected` z WRK oraz dokładne identyfikatory i klucze wersji REC zapisane w zamrożonych pozycjach PLN. Sprawdzić te publikacje z uprawnieniami tego samego użytkownika i z wymuszoną kontrolą dostępu, zamiast traktować identyfikatory z danych testowych jak identyfikatory zapisane w bazie. Niezależnie od wybranych danych wejściowych odnotować dla PLN odpowiadające im potwierdzenie i relację z wersją bieżącą, a dla WRK — bieżące potwierdzenie i relację z wersją oficjalną. Wybrane wersje robocze oznaczać jako warianty, a wersje anulowane lub zastąpione — jako historyczne, nigdy jako bieżące. Jeżeli podaje się pochodzenie historycznej wersji WRK, ustalić je na podstawie odpowiadającego jej potwierdzenia; nie zgadywać na podstawie `head` ani braku dopasowania na pojedynczej stronie wyników. Jawnie odwzorować minimalny zestaw pól migawki na istniejącą strukturę wejściową kompilatora: z PLN pobrać identyfikator pozycji, przypiętą publikację, ilość i termin; z WRK — strefę czasową, syntetyczny identyfikator pracownika, identyfikator i stan umiejętności, dostępność, utrwalone granice czasowe zmian i przerw oraz informację, czy przerwa jest płatna. Założenia produktowe PRC powiązać z dwiema dokładnie wskazanymi parami pozycji i publikacji, a zasady pracy — z dokładnie wskazaną wersją WRK i syntetycznymi identyfikatorami pracowników. Przy porównywaniu rewizji nie zmieniać dołączonych założeń PRC; nie odtwarzać grafu operacji z opisu słownego REC ani nie przekazywać solverowi atrap danych źródłowych. Odrzucać niezgodne powiązania zamiast domniemywać dopasowanie lub nowy podział partii. Dotyczy R1, R2, R4.
- KTD4. **Ponownie wykorzystać kompilację, wyszukiwanie, sprawdzanie świadka i mechanizm raportowania.** Terminy twarde pozostają bezwzględnie obowiązujące. Funkcja celu v1 minimalizuje najpierw sumę dodatnich opóźnień względem terminów miękkich w zadeklarowanych punktach zakończenia, a następnie liczbę przydzielonych osobominut przypadających na przedziały jawnie dopuszczone do pracy dodatkowej. Zachować horyzont 2 160 minut czasu rzeczywistego z dokładnością do pełnej minuty, najwyżej dwa produkty i dwóch pracowników, jeden piec i jeden zasób chłodniczy, przypięte podziały partii oraz najwyżej 12 operacji po rozwinięciu, łącznie z przezbrojeniem. Zachować obecne limity wyszukiwania: 100 000 węzłów lub 2 000 ms, zależnie od tego, który limit zostanie osiągnięty wcześniej. Potwierdzenie uruchomienia z bazą jawnie wskazuje pochodzenie syntetycznych danych z SQLite i status wybranych wersji w ich cyklu życia; nie zmienia to sposobu wywołania ani potwierdzenia dla trybu offline. Zachować zasady ustalania tożsamości skompilowanych danych wejściowych i wyniku. Nie włączać zmiennych oznaczeń bieżącego statusu ani telemetrii wykonania do identyfikatora danych wejściowych solvera. Wyświetlać wyłącznie dane z udanych odczytów, do których użytkownik miał prawo. Błąd komunikacji, odmowa dostępu lub niezgodność przypiętej wersji nie oznaczają wyniku `infeasible`, `unresolved` ani braku dowodów w poprawnym modelu. Dotyczy R2, R4, R5.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

```mermaid
flowchart TB
  CLI[Dołączony przypadek] --> Guard{Czy nowa baza SQLite należy do tego uruchomienia?}
  Guard -->|Nie| Stop[Błąd bez ujawniania danych, solver nieuruchomiony]
  Guard -->|Tak| Seed[Tylko przygotowanie: migracja, zapis syntetycznych rewizji, logowanie]
  Seed --> Auth{Ustalenie tożsamości użytkownika sesji}
  Auth -->|Odmowa| Stop
  Auth -->|Użytkownik| Reads[Odczyt historii PLN i publikacji REC, następnie wybranej wersji WRK]
  Reads --> Pins{Czy użytkownik ma dostęp do obu źródeł i czy wszystkie przypięte wersje się zgadzają?}
  Pins -->|Nie| Stop
  Pins -->|Tak| Project[Niezbędne pola migawek oraz wskazane dane potwierdzające założenia PRC i zasady pracy]
  Project --> Solver[Istniejący kompilator, wyszukiwanie dokładne i weryfikacja świadka]
  Solver --> Receipt[Potwierdzenie uruchomienia z bazą z określeniem zakresu wyniku]
```

| Stan | Interpretacja wybranej wersji źródła |
|---|---|
| PLN: v1 zatwierdzona, v2 zapisana | v1 jest bieżącą wersją zatwierdzoną; jawnie wybrana v2 jest wariantem roboczym. |
| PLN: v2 zatwierdzona podczas przygotowania | Przypięta v1 to zatwierdzona wersja historyczna, nie bieżąca. |
| WRK: v1 opublikowana, v2 zapisana | v1 jest wersją oficjalną; jawnie wybrana v2 jest wariantem roboczym. |
| WRK: v1 anulowana podczas przygotowania | `official` ma wartość null; przypięta v1 jest wersją historyczną, anulowaną, a nie bieżącą. |
| Odmowa odczytu lub brak wersji o dokładnie wskazanej tożsamości | Nie powstaje ani projekcja migawki, ani raport z solvera. |

<a id="risks-and-dependencies"></a>

### Ryzyka i zależności

- **Niewłaściwa baza lub pozostawienie zasobów po zakończeniu:** Osoba implementująca demonstrację odpowiada za kontrole wstępne z KTD1 i wykazanie, że po uruchomieniu środowisko zostaje uprzątnięte. Osoba weryfikująca sprawdza, czy ani skrypt, ani dołączone narzędzie pomocnicze nie mogą połączyć się z bazą wywołującego. Ponowić kontrolę po zmianach konfiguracji lub sposobu uruchamiania procesu.
- **Pomylenie tożsamości użytkownika lub ujawnienie chronionych danych źródłowych:** Osoba odpowiedzialna za implementację przygotowuje zestaw prób U2 z rzeczywistymi sesjami i odmowami dostępu. Osoba weryfikująca sprawdza, czy nie ma drugiej tożsamości, ścieżki omijającej kontrolę ani zrzutu nieprzetworzonego wyjątku lub danych źródłowych. Nie zapisywać w logach identyfikatorów kont, nazw, danych uwierzytelniających, tokenów, prywatnej treści źródeł ani powodów anulowania.
- **Pozorny dowód użycia danych z bazy:** Osoba dokumentująca wyniki odnotowuje niezależnie odczytane rekordy z bazy i asercje dotyczące pól użytych przez solver, a nie tylko identyfikatory potwierdzeń lub oczekiwania wynikające z danych testowych. Przekroczenie limitu czasu lub lukę opisać zgodnie z obserwacją, nie jako sukces. Kompilacja Next.js ani dowody z przeglądarki nie zastępują tej próby CLI.
- [TASK-PLN-001](../projects/production-planning.md#task-pln-001) i [TASK-WRK-001](../projects/workforce.md#task-wrk-001) dostarczają usługi odpowiedzialne za odczyt, dostępne już w wersji bazowej. [OPT-SOLVE](../decisions.md#request-classification) dopuszcza funkcję celu i budżet wyszukiwania dla określonego zakresu, nie ustanawia zasad ogólnych. [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) i [dopuszczenie do wydania](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania) pozostają odrębnymi sprawami. DEC-002 nie ma tu zastosowania, ponieważ ta ścieżka nie odczytuje strumienia rzeczywistych zdarzeń.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-provision-the-private-synthetic-cli-target"></a>

### U1. Przygotowanie prywatnej bazy z danymi syntetycznymi dla CLI

- **Cel:** Punkt wejścia pozwala w powtarzalny sposób utworzyć historie źródeł i sesje bez łączenia się z żadną istniejącą bazą. **Wymagania:** R2, R3. **Zależności:** Brak.
- **Proponowane pliki:** `scripts/connected-scheduler-demo.ts`, `src/tests/fixtures/connected-scheduler.ts`, `src/tests/connected-scheduler.integration.test.ts`, `package.json`.
- **Sposób realizacji:** Wdrożyć KTD1. W tej samej bazie faktycznie zapisać dwie publikacje receptur, po dwie rewizje tego samego rekordu nadrzędnego w każdym źródle, potwierdzenia zatwierdzenia i publikacji oraz konta administratora i piekarza będącego właścicielem planu. Zachować wygenerowane identyfikatory na potrzeby mapy dołączonych wariantów wyboru; nie przechowywać treści źródeł na potrzeby adaptera. Funkcje przygotowujące środowisko nie mogą być dostępne na ścieżce wyznaczania harmonogramu. Skorzystać z istniejącego skryptu uruchamiającego migracje; nie zmieniać schematu.
- **Wzorce:** `scripts/quality-journal-smoke.ts`, `src/tests/quality-journal.integration.test.ts`, `src/tests/production-plans.integration.test.ts` i `src/tests/workforce.integration.test.ts` pokazują, jak tworzyć tymczasowe bazy, wprowadzać dane początkowe i sprawdzać dokładne wartości w SQLite.
- **Scenariusze testowe:**
  - Dla znanego przypadku narzędzie wykonuje migracje na nowej bazie, a po przygotowaniu środowiska niezależnie odczytuje obie zapisane wersje i rekordy potwierdzeń. W danych wyjściowych nigdy nie pojawiają się ścieżki ani dane uwierzytelniające.
  - Nieznany przypadek, dodatkowy argument, plik lub adres URL powoduje błąd przed uruchomieniem Payload. Istniejąca baza kontrolna wskazana w konfiguracji otoczenia pozostaje nietknięta; niezgodność faktycznej bazy docelowej przerywa działanie. Samo podobieństwo ścieżki do oczekiwanej nie dowodzi własności.
  - Po błędzie przygotowania lub wykonania proces zamyka uchwyty i usuwa wyłącznie własne tymczasowe środowisko; sąsiedni obiekt kontrolny pozostaje nietknięty.
- **Weryfikacja:** Uruchomić sam punkt wejścia, nie tylko funkcję pomocniczą. Zarówno po sukcesie, jak i po błędzie sprawdzić wybór bazy, przestrzeganie zasady własności i sprzątanie.

<a id="u2-read-exact-snapshots-under-the-authenticated-actor"></a>

### U2. Odczyt wskazanych migawek z uprawnieniami uwierzytelnionego użytkownika

- **Cel:** Przygotować minimalne dane wejściowe kompilatora na podstawie odczytów z bazy albo przerwać działanie bez ujawniania danych. **Wymagania:** R1, R2, R3, R4. **Zależności:** U1.
- **Proponowane pliki:** `src/features/optimization/connected.ts`, `src/features/optimization/connected.test.ts`, `src/tests/connected-scheduler.integration.test.ts`.
- **Sposób realizacji:** Wdrożyć KTD2–KTD3. Adapter ma działać wyłącznie wewnątrz procesu CLI, w którym obowiązuje zasada własności bazy. Nie udostępniać punktu wejścia przyjmującego uchwyt bazy lub tożsamość użytkownika spoza demonstracji. Testy tej granicy wykonywać z rzeczywistą bazą SQLite i uwierzytelnianiem; mechanizmu śledzenia wywołań użyć tylko do sprawdzenia, że po błędzie solver nie został wywołany.
- **Scenariusze testowe:**
  - Uwierzytelniony administrator demonstracji pobiera parę v1/v1, mimo że najnowszą rewizją w obu źródłach jest v2. Przy jawnym wyborze v2/v2 wersje mają oznaczenie robocze, jeśli taki jest ich stan. Porównać dokładne pola wybranych migawek z zapisanymi rekordami, nie z domyślnymi wersjami najnowszymi lub oficjalnymi.
  - W izolowanym środowisku przygotowawczym zastąpić zatwierdzenie PLN nowszym lub anulować publikację WRK. Nadal można odczytać dokładnie wskazaną historyczną v1 z właściwym statusem; anulowanie nigdy nie tworzy bieżącego widoku WRK.
  - Błędny rekord nadrzędny, brak rewizji, błędna wersja lub niezgodna przypięta publikacja nie mogą skutkować podstawieniem innego źródła. Jeśli po udanym odczycie pierwszego źródła wystąpi błąd odczytu, nie wolno zwracać częściowych danych.
  - Zarówno brak sesji lub sesja nieważna, jak i rzeczywista sesja piekarza, dla którego kontrolny odczyt PLN się powiódł, prowadzą do odmowy przed wywołaniem solvera. Dla PLN osobno sprawdzić brak własności planu i utratę dostępu do receptury. W tym drugim przypadku zastosować scenariusz z niejednorodną historią z `src/tests/production-plans.integration.test.ts`: gdy właściciel jest jeszcze administratorem, zapisać publiczną v1, następną rewizję odwołującą się do prywatnej publikacji oraz publiczny plan kontrolny. Podczas przygotowania zmienić wyłącznie rolę tego fikcyjnego właściciela, a następnie zalogować go jako piekarza. Przypiąć publiczną v1 i sprawdzić odmowę dostępu do historii przy zachowanym dostępie do planu kontrolnego. Potwierdzić zarówno odmowę w usłudze PLN, jak i błąd wywołania z bazą bez ujawniania chronionych informacji, aby odmowa WRK nie zastąpiła dowodu kontroli dostępu do PLN.
  - Pola migawek takie jak etykiety, identyfikatory kont, osadzone receptury i sumy z WRK nie trafiają do danych przekazywanych kompilatorowi. Nieznany stan umiejętności lub dostępności pozostaje odróżnialny od potwierdzonego braku. Nie wylicza się ponownie zapisanych granic czasowych przerw z sum prezentowanych użytkownikowi.
- **Weryfikacja:** Sprawdzić rzeczywiste przypadki odmowy i próby kontrolne z dostępem na tej samej bazie testowej. Odróżnić błędy uwierzytelniania, autoryzacji lub wyboru wersji od diagnostyki solvera lub modelu.

<a id="u3-run-the-existing-solver-and-capture-distinguishing-evidence"></a>

### U3. Uruchomienie istniejącego solvera i udokumentowanie skutków zmian danych

- **Cel:** Zademonstrować wykonanie na danych odczytanych z bazy i uzyskać potwierdzenie, które można zweryfikować. **Wymagania:** R3–R5. **Zależności:** U2.
- **Proponowane pliki:** `src/features/optimization/report.ts`, `src/features/optimization/report.test.ts`, `src/tests/connected-scheduler.integration.test.ts`, `docs/verification/connected-scheduler.md`.
- **Sposób realizacji:** Zastosować KTD4. Przygotować dane testowe w bazie na podstawie procesu `basic` z trybu offline: te same 24 sztuki chleba w dwóch wsadach po 12 sztuk, 12 bułek, przejście między produktami i rezerwacja na noc. Nadal wyraźnie wskazywać brak okna oczekiwania na wypiek chleba. Zmiany danych wejściowych zaprojektować zgodnie z poniższymi scenariuszami; szczegóły poleceń wprowadzających dane dobrać podczas implementacji, nie zmieniając porównania ani ograniczeń. Zapisy przygotowawcze wykonać poza mierzonym przedziałem odczytu i wyznaczania harmonogramu.
- **Scenariusze testowe:**
  - Obejmuje AE1. Uruchomić bazowy wariant v1/v1 z miękkim terminem dla bułek o 07:00 i porównać go z PLN v2/WRK v1 z terminem o 06:55, w strefie `Europe/Warsaw`. Sprawdzić, że do solvera trafia dokładny termin zapisany w wybranej wersji i że przy tym samym procesie, obsadzie i wersji funkcji celu ukończenie o 07:00 daje pięć dodatkowych minut opóźnienia.
  - Obejmuje AE1. Uruchomić PLN v1/WRK v2 bez zmiany procesu i terminu. Zaplanować dla `baker-a` jawną przerwę w czasie formowania bułek od 06:20 do 06:40, a dla `baker-b` potwierdzić wymaganą umiejętność i dostępność w tym przedziale. Sprawdzić, że formowanie bułek przechodzi z `baker-a` na `baker-b`. Dla v2 dostarczyć osobno przypięte zasady pracy; dla nowego pracownika nie domniemywać okresów pracy dodatkowej ani odpoczynku.
  - Po próbach z innymi wersjami ponownie uruchomić v1/v1 na tej samej bazie. Sprawdzić identyczność identyfikatora wejścia oraz projekcji danych źródłowych; nie wymagać identycznych czasów wykonania ani identycznego identyfikatora wyniku, jeśli zatrzymanie po wyczerpaniu budżetu zmieni rezultat. Sama zmiana przypiętej wersji nie dowodzi, że użyto zmienionego pola przy układaniu harmonogramu.
  - W próbie bazowej sprawdzić zachowanie liczby sztuk we wsadach, 15-minutowe przezbrojenie, ciągłą rezerwację zasobu chłodniczego od 20:00 do 06:00 bez przypisywania pracy w czasie biernego oczekiwania oraz osobną obsadę składania ciasta. Sprawdzić, że zakres wyniku jest wyraźnie ograniczony do znanego podzbioru modelu. Brak danych potrzebnych do skonstruowania harmonogramu oznaczyć osobno jako brak oceny; nigdy nie przedstawiać go jako pomyślnie ułożonego pustego harmonogramu.
  - Obejmuje AE2. Przed wyznaczeniem harmonogramów i próbami odmowy oraz po nich niezależnie pobrać i porównać uporządkowane migawki rekordów: publikacji REC, rewizji, relacji i zatwierdzeń PLN oraz wersji i potwierdzeń WRK. Sprawdzić, że nie istnieje mechanizm zapisu propozycji. Nie twierdzić, że logowanie lub przygotowanie środowiska nie spowodowało żadnych zapisów. Zachować istniejące CLI offline oraz testy regresji odwzorowania wyników i ograniczeń.
- **Weryfikacja:** Na podstawie rzeczywistych uruchomień testów integracyjnych i punktu wejścia udokumentować dokładne wskazania wybranych wersji, zmienione pole i odpowiadającą mu zmianę świadka lub punktacji, stan dowodu, zakres pokrycia, przyczynę zatrzymania, odmowy bez raportu oraz porównanie rekordów biznesowych. Jeśli limit czasu uniemożliwi uzyskanie świadka lub punktacji pokazujących różnicę, oznaczyć dowód jako niepełny zamiast uznawać porównanie samych identyfikatorów wersji.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacji

- W przypiętej wersji środowiska, z zależnościami zgodnymi z plikiem blokady, uruchomić dedykowany test integracyjny z odczytem z SQLite i rzeczywiste CLI, dotychczasowe CLI offline oraz testy optymalizacji za pomocą `npm run test`, zestaw testów integracyjnych za pomocą `npm run test:integration`, a także `npm run typecheck` i `npm run lint`. W ramach testów integracyjnych sprawdzić zestawy testów źródeł PLN i WRK.
- W dokumencie z dowodami uruchomienia z bazą zapisać SHA, datę, środowisko uruchomieniowe, polecenia, zaobserwowane wyniki, pominięte kontrole oraz skutki ich pominięcia. Pod osobnymi nagłówkami opisać dotychczasowy dowód z trybu offline, nowy dowód z uruchomienia z bazą i niesprawdzone kwestie dotyczące wydania. Nie zamieniać głównego rejestru zadań w drugi dziennik dowodów.
- CLI bez nowej trasy WWW nie wymaga dowodu z żądań HTTP ani z przeglądarki dla zbudowanej aplikacji. Te kontrole nie dają podstaw do wniosków dotyczących rzeczywistych danych, certyfikacji odtwarzania, decyzji w sprawie zasad, ochrony gałęzi ani gotowości do wydania.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Działające CLI i dowody z rzeczywistych sesji potwierdzają R1–R5: odczyt dokładnie wskazanych, zapisanych w bazie wersji sprzed zmiany i po niej, widoczny wpływ zmiany każdego ze źródeł na obliczenia, przerwanie działania w razie braku dostępu oraz brak zapisów biznesowych podczas wyznaczania harmonogramu lub odmowy.
- Zachowanie w trybie offline oraz G1/G2 pozostają bez zmian. Dowody precyzyjnie określają, co wykazano; wynik dla znanego podzbioru nie jest podstawą do stwierdzenia, że uwzględniono całą technologię produkcji.
- Usunąć zbędny kod z porzuconych rozwiązań i niebezpieczne pozostałości po przygotowaniu środowiska. Nie pozostawić nowych kanałów wprowadzania danych, zależności, reguł dostępu, migracji ani interfejsów aplikacji.
