---
title: Plan trwałego przyjmowania danych sprzedaży z plików CSV
type: feat
date: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="durable-sales-csv-admission---plan"></a>

# Plan trwałego przyjmowania danych sprzedaży z plików CSV

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Administrator zapisuje rozliczenie przyjęcia CSV, ponownie otwiera jego historię i rozpoznaje powtórzenia bez ponownego doliczenia sprzedaży.
- **Sposób realizacji:** Rozszerzyć podgląd operacyjny o jawne polecenie przyjęcia oraz rozliczenia, które można jedynie dopisywać (KTD1–KTD5).
- **Podstawa:** `docs/product-plan.md` → `docs/projects/operational-balances.md#task-ops-001` → częściowo SAL-REQ-001/002/008 i SAL-AC-001/006 → `docs/engineering-assurance.md` i `docs/design-system.md`. Plan określa nowy kontrakt zapisu przyjęcia; nie obejmuje pełnej realizacji SAL ani STK.
- **Tryb realizacji:** Wykonawca wdraża zmiany bezpośrednio w istniejącej kopii roboczej. Dokument nie upoważnia do tworzenia commitów, wysyłania zmian, tworzenia gałęzi ani drzew roboczych. Na etapie planowania nie uruchamia się aplikacji.
- **Warunki wstrzymania prac:** Tego etapu nie można oddać, jeśli nie da się wykazać atomowości zapisu, kontroli uprawnień użytkownika wykonującego operację, globalnej unikalności tożsamości źródłowej lub zachowania wartości historycznych. Osobne warunki dopuszczenia rzeczywistych danych określono poniżej.
- **Priorytet:** Przed wyborem WRK dokończyć ścieżkę zapisu przyjęcia, aby nowy podgląd nie pozostał odrębną funkcją. Zleceniodawca przekazał wykonawcy prawo do samodzielnego ustalania priorytetów. O kolejności zdecydowała ciągłość prac; wybór ten nie świadczy o zmierzonych korzyściach ani o zatwierdzeniu projektu technicznego przez użytkownika.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Administrator zachowuje lokalny podgląd, a następnie jawnie potwierdza wysłanie CSV i przyjęcie poprawnych unikalnych pozycji przez serwer. Potwierdzony zapis tworzy niezmienne rozliczenie dostępne w historii.

<a id="problem-frame"></a>

### Opis problemu

Podgląd znika po opuszczeniu strony i nie rozpoznaje sprzedaży przyjętej w poprzedniej sesji. Nie może więc być dowodem trwałego przyjęcia ani podstawą ponownego odczytu źródła.

<a id="requirements"></a>

### Wymagania

**Potwierdzenie i historia**

- R1. CSV, mapowania i wyniki pozostają w pamięci przeglądarki do kliknięcia przez administratora „Potwierdź przyjęcie”; przed kliknięciem komunikat wyjaśnia, że dopiero ta operacja wysyła CSV do serwera i zapisuje rozliczenie. Nie wysyłać CSV podczas podglądu, zmiany mapowania ani automatycznego efektu.
- R2. Serwer ponawia pełną ograniczoną walidację CSV, strefy, mapowania i uprawnień do wskazanych publikacji; nie ufa statusom, nazwom ani kwotom klienta. Reguły składni i obliczeń zachowują `docs/formats/kopiec-sales-csv-v1.md` poza jawną zmianą granicy zapisu z R1.
- R3. Zapisane rozliczenie zachowuje tożsamości źródła/pozycji, mapowania, identyfikatory i wersje publikacji, historyczne nazwy, strefę, czas wystąpienia, ilości i kwoty oraz autora i czas zapisu. Ponowne otwarcie nie przelicza historii według bieżących nazw.

**Tożsamość pozycji i rzetelne wyniki**

- R4. Tożsamość `(source,lineId)` obowiązuje w całej instalacji, również między administratorami i sesjami. Identyczna treść i kwalifikacja jest powtórzeniem; zmieniona treść, publikacja lub strefa jest konfliktem, bez nadpisania zapisanej pozycji.
- R5. Przyjąć tylko poprawne unikalne pozycje; powtórzenia, błędy i konflikty wykluczyć z nowych sum. Zachować status i przyczynę każdego rekordu oraz liczności, sumy i kwalifikację źródła w rozliczeniu; wynik częściowy nie oznacza pełnego sukcesu.
- R6. Poprawne strukturalnie żądanie z zerem przyjętych pozycji może utworzyć rozliczenie jawnie pokazujące zero i przyczyny. Błąd odczytu źródła/publikacji, odmowa, błąd całego pliku lub niepotwierdzony zapis nie tworzy pozornego rozliczenia sukcesu ani nie zastępuje ostatnich danych zerem.
- R7. Ponowienie tego samego potwierdzenia zachowuje klucz żądania i zwraca to samo zatwierdzone rozliczenie; ten sam klucz dla innego autora lub treści nie może ujawnić ani zmienić cudzego wyniku. Przy utracie odpowiedzi użytkownik widzi stan niepotwierdzony i może sprawdzić historię lub ponowić tę samą operację.

**Dostęp i ograniczenia zakresu**

- R8. Tylko administrator może potwierdzać oraz czytać rozliczenia i przyjęte pozycje przez UI, akcje, REST i Local API. Nieuprawniony odczyt nie ujawnia treści, a odmowa zapisu nie zmienia danych (SAL-REQ-008).
- R9. Zachować wszystkie istniejące ograniczenia brutto/sztuki/PLN i brak danych klientów. Przyjęcie nie tworzy ruchów STK, refundów, fizycznych zwrotów, uzgodnienia netto, korekt ani twierdzenia o kompletności tygodnia.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Zakres: R2–R5 / częściowo SAL-AC-001:** P/7, CH, sklep A, 3 szt. × 20 PLN, rabat 10% daje zapisane 54 PLN; ponowienie w nowym rozliczeniu dodaje 0 szt./0 PLN i status powtórzenia. P/7 z 4 szt. daje konflikt. Nieznany SKU pozostaje błędem bez tworzenia produktu.
- AE2. **Zakres: R1, R3, R7:** po samym podglądzie brak transmisji CSV i zapisu; po potwierdzeniu, ponownym otwarciu i zmianie nazwy receptury zachowane są pierwotna nazwa, wersja, strefa i 54 PLN. Ponowienie żądania po utracie odpowiedzi zwraca ten sam identyfikator rozliczenia.
- AE3. **Zakres: R5, R6, R8 / częściowo SAL-AC-006:** plik z jedną poprawną, jedną błędną i jedną konfliktową pozycją pokazuje częściowe przyjęcie i wyłącznie sumę poprawnej. Użytkownicy o rolach editor i baker oraz osoba bez sesji nie mogą zapisać ani odczytać rozliczenia. Awaria źródła lub COMMIT pozostawia ostatni potwierdzony zakres i komunikat błędu.

<a id="scope-boundaries"></a>

### Granice zakresu

Na później odłożono korekty z uzasadnieniem i historią zmian, zwroty środków i fizyczne zwroty towaru, ruchy i uzgodnienia stanów magazynowych, braki towaru, ocenę kompletności danych dla dnia, godziny i tygodnia, weryfikację źródeł właściwą dla danego systemu POS oraz wybór WRK. SAL-REQ-001/002/008 i SAL-AC-001/006 pozostają zrealizowane częściowo; TASK-OPS-001 zachowuje status in-progress.

Rozważono, lecz nie przewidziano do wdrożenia: uniwersalnego mechanizmu importu i obsługi zdarzeń, przyjmowania danych w tle ani automatycznych ponowień. Wystarczą jedno polecenie przyjęcia CSV z określonymi limitami i jawne ponowienie z tym samym kluczem. Do tych rozwiązań należy wrócić tylko w razie odrębnego określenia wymagań dla adaptera lub obciążenia operacyjnego.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="baseline-and-existing-evidence"></a>

### Punkt wyjścia i dotychczasowe dowody

Podstawą analizy była czysta kopia robocza funkcji podglądu z HEAD `ae867424e8b6c9c383f6b4aa321229d82d6ffb55`, obejmująca `d298e30` i `085a05f`. Według zleceniodawcy PR #58 scalono metodą squash, a pobrana gałąź `origin/main` wskazywała na `944b1811c78a56e560e42eec02c1b00335fefbfe`. Nie należy oczekiwać identycznych SHA obu gałęzi. Informacja o scaleniu pochodzi od zleceniodawcy i nie została tu niezależnie zweryfikowana. Przed implementacją należy porównać odpowiednie pliki z pobraną wersją po scaleniu i uwzględnić różnice. Nie zakładać, że dawna gałąź funkcji zawiera niezwiązane z nią zmiany z gałęzi głównej.

Zgodnie z `package.json` instalowane są Next 16.4.6, Payload/db-sqlite 3.94.2 i React 19.3.1. Należy stosować architekturę już wdrożoną dla tego zadania, mimo nieaktualnego opisu stosu technologicznego w `AGENTS.md`.

Prześledzono jeden przebieg operacji: `SalesCsvPreview.tsx` odczytuje plik lokalnie, sprawdzając generację odczytu, aby nie użyć nieaktualnego wyniku. Na obecnej granicy z serwerem wymieniane są tylko metadane. `production-plans/service.ts` tworzy żądanie w imieniu użytkownika, rozpoczyna transakcję, przekazuje `req` do Local API i czeka na COMMIT przed zwróceniem wyniku. `src/db/sqlite.ts` wykonuje `BEGIN IMMEDIATE` na lokalnym pliku bazy przez wydzielone połączenie i zamyka je po COMMIT/ROLLBACK; nie zastępować tego mechanizmu. `production-plans/access.ts` sprawdza Symbol i obecność transakcji, aby zezwolić na dopisanie danych. `src/collections/recipes.ts` blokuje usuwanie użytkowników, do których odwołuje się historia audytowa planów lub scenariuszy, lecz nie uwzględnia jeszcze historii sprzedaży. `src/payload.config.ts` rejestruje kolekcje z tym adapterem; GraphQL jest wyłączony.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Dwie kolekcje domenowe:** dodać `sales-admission-rows` na przyjęte pozycje o kanonicznej tożsamości oraz `sales-admission-batches` na niezmienne rozliczenia. W obu zastosować `lockDocuments: false`, aby nie rozbudowywać przy okazji definicji DDL wspólnych blokad. Przechowywanie wyłącznie partii w JSON nie pozwala niezależnie wymusić unikalności kanonicznych pozycji. Nie wprowadzać uniwersalnego mechanizmu obsługi zdarzeń. Dotyczy R3–R7.
- KTD2. **Transakcja wykonywana szeregowo pod kontrolą serwera:** najpierw uwierzytelnić użytkownika, sprawdzić limity i poprawność danych wejściowych, a następnie utworzyć uwierzytelnione żądanie lokalne. W jednej transakcji adaptera sprawdzić, czy żądanie już wykonano, odczytać publikacje zgodnie z uprawnieniami, ponownie sprawdzić tożsamości w skali instalacji oraz utworzyć przyjęte pozycje i partię. Na każdym etapie przekazywać to samo `req` oraz `overrideAccess: false`. Wymagać rzeczywistej aktywnej sesji adaptera; identyfikator transakcji podany przez wywołującego nie wystarcza. Zwrócić sukces dopiero po zakończeniu COMMIT. Ostateczną gwarancję unikalności zapewniają indeksy unikalne; w razie rywalizacji o zapis obsługa konfliktu lub ponowienia musi mieć określone granice. Dotyczy R2, R4–R8.
- KTD3. **Uprawnienie wyłącznie do dopisywania:** w regułach dostępu do kolekcji i funkcjach wywoływanych przed zmianą sprawdzać Symbol dostępny wyłącznie usłudze, przynależność do aktywnej sesji oraz uprawnienia administratora, również przy próbach z `overrideAccess: true`. Blokować aktualizację i usuwanie zarówno w tych funkcjach, jak i w regułach dostępu. Nie udostępniać flagi JSON nadającej uprawnienia. Wzorować się na mechanizmie obsługi planów, lecz w tych kolekcjach rygorystyczniej sprawdzać obecność transakcji. Dotyczy R3, R8.
- KTD4. **Osobne skróty tożsamości i treści:** wyznaczać unikalną tożsamość za pomocą SHA-256 z jednoznacznego, wersjonowanego kodowania dokładnych zdekodowanych wartości `(source,lineId)`. Zachować pola tożsamości w niezmienionej postaci, aby móc sprawdzić zgodność. Skrót treści obliczać z całej zdekodowanej krotki CSV wraz z identyfikatorem i wersją wybranej publikacji oraz strefą. Zachować krotkę i niezmienny zestaw pól wynikowych: zmiana zapisu liczby, treści, mapowania lub strefy oznacza konflikt. Utrwalać tylko przyjęte pozycje kanoniczne; w partii utrwalić status i przyczyny dla każdego rozpatrzonego rekordu. Konflikt w późniejszej partii nigdy nie zmienia wcześniej zapisanych pozycji. Dotyczy R3–R5.
- KTD5. **Ten sam wynik przy ponowieniu:** stosować globalnie unikalny klucz żądania, zapisywać autora i wersjonowany skrót polecenia obliczony z tekstu CSV, strefy i dyspozycji mapowania. Przed zwróceniem zapisanego wyniku sprawdzić autora i skrót. Nowe polecenia otrzymują nowe klucze; jeśli awaria pozostawi wynik niepewny, zachować dokładnie pierwotne polecenie i klucz. Przy ponowieniu ponownie sprawdzić uprawnienia administratora, ale zwrócić zatwierdzony, niezmienny wynik przed ponowną walidacją zmiennych metadanych publikacji. Żaden późniejszy odczyt źródła nie może nadpisać zatwierdzonego rozliczenia. Dotyczy R6–R8.
- KTD6. **Generowanie wyłącznie rozszerzeń schematu:** zainstalowanymi narzędziami Payload wygenerować migrację TS, migawkę JSON i `payload-types.ts`; w `src/migrations/index.ts` zarejestrować tylko nową migrację. Zachować historyczne migracje. Rozszerzyć kontrolę audytową przy usuwaniu użytkownika: do czasu określenia odrębnej procedury retencji odrzucać próby usunięcia autora wskazanego w dowolnej partii, również przy usuwaniu własnego konta, usuwaniu zbiorczym i próbach pominięcia kontroli dostępu. Dotyczy R3, R8.

Zalecenie ponownego użycia mechanizmu szeregowania zapisów SQLite porównano z wariantem optymistycznym, w którym przechowuje się tylko partie. `BEGIN IMMEDIATE` już obejmuje całą bazę, a globalna unikalność tożsamości źródłowej wymaga trwałego ograniczenia. Wybrano prostszy projekt z istniejącym adapterem; nie pozostała istotna niewiadoma, która uzasadniałaby próbne wdrożenie konkurencyjnych rozwiązań. Są to decyzje inżynierskie; nie przypisuje się im akceptacji użytkownika.

<a id="assumptions"></a>

### Założenia

- W obrębie instalacji obowiązuje jedna przestrzeń tożsamości źródłowych. Obsługa odrębnych dzierżawców lub aliasów źródeł wymaga w przyszłości jawnego kontraktu; nie wolno domyślnie dodawać prefiksu użytkownika.
- Nazwy proponowanych plików i szczegóły stronicowania rozliczeń można dostosować do konwencji projektu. Historię odczytywać stronami o ograniczonym rozmiarze zamiast zwracać całość bez limitu.
- Nowy dokument kontraktu przyjęcia zachowa reguły parsowania CSVv1 i jawnie określi zmieniony moment przesłania i zapisu danych. Pozostawić historyczny plan podglądu bez zmian; przy dotychczasowej informacji o formacie umieścić widoczny odsyłacz do nowej procedury przyjęcia.
- Błąd składni dotyczący całego pliku wyklucza utworzenie partii. Poprawne składniowo pliki zawierające wyłącznie powtórzenia, pozycje błędne lub konfliktowe mogą dać rozliczenie zgodne z R6. Awaria infrastruktury publikacji przerywa polecenie. Jeśli wskazana w mapowaniu publikacja nie istnieje lub użytkownik nie ma do niej dostępu, pokazać błąd mapowania bez ujawniania chronionych metadanych.
- Pochodzenie rzeczywistych danych POS, faktyczny brak danych klientów oraz decyzje dotyczące retencji i dopuszczenia do użytku nadal wymagają weryfikacji przed rzeczywistym użyciem. Nie dodaje się pól danych klientów; w logach nie wolno zapisywać dowolnego tekstu z pól źródłowych wraz z surowym CSV.

<a id="high-level-technical-design"></a>

### Zarys projektu technicznego

**Układ elementów i podział odpowiedzialności:** parser i analizator w przeglądarce → jawna akcja przyjęcia → usługa przyjęcia → istniejący adapter SQLite → atomowy zapis pozycji i partii. Strona i akcja historii oraz odczyty administratora przez REST korzystają z DTO zawierających utrwalony stan partii, a nie z bieżącego podglądu.

**Przebieg protokołu:** polecenie o ograniczonym rozmiarze → uwierzytelnienie → rozpoczęcie szeregowanej transakcji → sprawdzenie, czy żądanie już wykonano → odczyt źródeł zgodnie z uprawnieniami → ponowne parsowanie i analiza → klasyfikacja na podstawie zapisanych tożsamości → dopisanie pozycji i rozliczenia → oczekiwanie na COMMIT → zwrócenie rozliczenia. Wykrycie ponowienia prowadzi bezpośrednio do zwrócenia zapisanego wyniku potwierdzonego przez COMMIT. W razie błędu następuje wycofanie transakcji bez zgłoszenia sukcesu.

**Cykl życia:** lokalna edycja → lokalny podgląd → oczekiwanie na wynik po jawnym potwierdzeniu → zatwierdzone rozliczenie → ponownie otwarte rozliczenie. Awaria przed otrzymaniem potwierdzonej odpowiedzi → polecenie o niepotwierdzonym wyniku → ponowienie z tym samym kluczem lub sprawdzenie historii. Zmiana CSV, strefy lub mapowań unieważnia poprzednie potwierdzenie, ale nie zastępuje niezmiennego polecenia, które już jest wykonywane.

**Reguły klasyfikacji:** niepoprawny cały plik → odrzucenie polecenia; różne krotki w tej samej grupie w pliku → konflikt wszystkich pozycji grupy; pozycja niepoprawna lub bez mapowania → błąd; poprawna pozycja nieobecna w bazie → przyjęcie; krotka i kwalifikacja zgodne z zapisanymi → powtórzenie; krotka lub kwalifikacja inna niż zapisana → konflikt. Nowe sumy obejmują tylko przyjęte pozycje. Zatwierdzenie partii utrwala jej klasyfikację i nigdy nie zmienia wcześniejszych sum.

<a id="system-wide-impact-and-risks"></a>

### Wpływ na cały system i ryzyko

Ochrony wymagają handlowo wrażliwe dane sprzedażowe i odwołania identyfikujące autorów operacji. Administratorzy mają prawo odczytu i przyjęcia w całej instalacji; role editor i baker oraz użytkownicy anonimowi nie mają żadnego z tych praw. Granice zaufania przebiegają między przeglądarką a akcją, akcją a usługą, Local API a funkcjami kontrolnymi oraz przy zatwierdzeniu transakcji SQLite. Właściciel aplikacji odpowiada za decyzje o dopuszczeniu rzeczywistych danych i ich retencji zgodnie z `docs/engineering-assurance.md#ass-risk`. Nie zweryfikowano, jakie przepisy mają zastosowanie, ani nie zatwierdzono rozwiązania pod tym względem.

Awaria źródła, sfałszowane wywołania, powtarzanie żądań, równoczesne importy i niepewny wynik COMMIT zagrażają spełnieniu R3–R8. Testy w U2/U3/U5 mają wykazać poprawne zachowanie w tych sytuacjach. Kopie zapasowe obejmują bazę i istniejące media; obecne procedury operacyjne muszą też umożliwiać odzyskanie wymaganych sekretów i konfiguracji bez publikowania sekretów. Odczyt po odtworzeniu musi zwrócić zachowane pozycje, rozliczenia, odwołania do autorów i dokładne kwoty. Aby wycofać migrację, należy odtworzyć zatwierdzoną kopię zapasową, a nie usuwać historię źródła czy przepisywać dawne migracje.

Aktualne wytyczne zewnętrzne: dokumentacja transakcji Payload i kontroli dostępu w Local API (`https://payloadcms.com/docs/database/transactions`, `https://payloadcms.com/docs/local-api/access-control`) potwierdza możliwość współdzielenia `req.transactionID` i jawnego egzekwowania uprawnień. Dla zapytania o v3 Context7 zwrócił przykłady z wersji 3.85.0, a nie z zainstalowanej 3.94.2. Podczas implementacji należy sprawdzić działanie zainstalowanego CLI i schematu, zamiast zakładać pełną zgodność wersji. O szeregowaniu transakcji i obsłudze COMMIT rozstrzyga kod lokalnego adaptera.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-specify-the-explicit-admission-boundary-and-frozen-command"></a>

### U1. Określenie momentu przyjęcia i niezmiennej postaci polecenia

**Cel:** Zapisać R1–R7 jako jawny nowy kontrakt bez niejawnej zmiany gwarancji podglądu.
**Wymagania:** R1–R7, AE1–AE3. **Zależności:** brak.
**Pliki:** utworzyć `docs/formats/kopiec-sales-csv-admission-v1.md`; zaktualizować `docs/formats/kopiec-sales-csv-v1.md`; utworzyć `src/features/operational-balances/admission.schema.ts`, `admission.schema.test.ts`; wykorzystać istniejące w tym module `csv.ts`, `schema.ts`, `analyze.ts`, `analyze.test.ts`.
**Sposób realizacji:** Zgodnie z KTD4/KTD5 określić postać i limity surowego polecenia, niezmienny DTO rozliczenia oraz dokładne, wersjonowane reguły kodowania. Wykorzystać istniejący parser i dokładne obliczenia w groszach zamiast wprowadzać drugi mechanizm walidacji reguł biznesowych.
**Scenariusze testowe:**
1. AE1: 3×20 z rabatem 10% daje 5400 groszy; 3×0.05 z rabatem 10% po jednokrotnym zaokrągleniu daje 14 groszy.
2. Niezależnie zmieniać lokalizację, publikację i kanał, aby wykazać, że każdy z tych wymiarów grupowania rozdziela sumy. Zapobiec przekroczeniu zakresu bezpiecznych liczb całkowitych przy sumowaniu.
3. Odrzucać zbyt duże dane wejściowe, nadmierną liczbę rekordów, wadliwy plik i sfałszowane sumy klienta. Zachować zapis wartości po zdekodowaniu, a przy ustalaniu tożsamości dokładnie uwzględniać wielkość liter i białe znaki.
**Weryfikacja:** Testy schematu i analizatora potwierdzają identyczne wyniki obliczeń na kliencie i serwerze oraz przestrzeganie limitów danych wejściowych.

<a id="u2-add-immutable-storage-and-additive-migration"></a>

### U2. Niezmienny zapis i migracja rozszerzająca schemat

**Cel:** Ustanowić trwałe ograniczenia i zasady ochrony historii audytowej przez cały cykl życia danych zgodnie z R3–R8.
**Wymagania:** R3–R8. **Zależności:** U1.
**Pliki:** nowy `src/collections/sales-admissions.ts`; `access.ts` w module funkcji; `src/collections/recipes.ts`; `src/payload.config.ts`; `payload-types.ts`; nowe, wygenerowane pliki: `src/migrations/*_sales_admissions.ts` i odpowiadający mu `.json`; `src/migrations/index.ts`; nowy `src/tests/sales-admissions.integration.test.ts`.
**Sposób realizacji:** Wdrożyć KTD1/KTD3/KTD6, wymuszając unikalność tożsamości pozycji i klucza żądania. W zaufanym punkcie dopisywania danych sprawdzać spójność zapisywanego rozliczenia z pozycjami. Przechowywać relację do autora i utrwalone wartości publikacji niezależnie od zmiennych danych pobieranych do wyświetlenia.
**Scenariusze testowe:**
1. Próby utworzenia, aktualizacji lub usunięcia danych przez REST i Local API nie pozwalają sfabrykować ani zmienić historii, również przy pominięciu kontroli dostępu, sfałszowanym kontekście lub nieistniejącym identyfikatorze transakcji.
2. Migracja jedynie rozszerza bazę zawierającą dane sprzed wprowadzenia przyjęć i zachowuje receptury, publikacje, plany oraz scenariusze. Sprawdzić, czy wygenerowany DDL nie wprowadza niezwiązanych zmian w blokadach lub schemacie.
3. Odwołanie do autora blokuje usunięcie jego konta: przez niego samego, przez inną osobę, zbiorczo i z pominięciem kontroli dostępu. Inne konta, które można usuwać, nadal podlegają dotychczasowym zasadom.
**Weryfikacja:** Ograniczenia rzeczywistej bazy i funkcje kontrolne wymuszają niezmienność historii. Wygenerowane schemat i typy są spójne, a stare migracje pozostają identyczne bajt po bajcie.

<a id="u3-implement-transactional-admission-and-receipt-reads"></a>

### U3. Transakcyjne przyjęcie i odczyt rozliczeń

**Cel:** Wdrożyć po stronie serwera trwałe przejście od podglądu do zapisu oraz obsługę ponowień.
**Wymagania:** R2–R8, AE1–AE3. **Zależności:** U1, U2.
**Pliki:** nowe w module funkcji: `admission.service.ts`, `admission.actions.ts`, `admission.actions.test.ts`; rozszerzyć `src/tests/sales-admissions.integration.test.ts`; wzorować się na `src/features/production-plans/service.ts` i `plan.actions.ts`.
**Sposób realizacji:** Wdrożyć KTD2/KTD4/KTD5. Tylko dla nowego polecenia pobierać aktualne metadane publikacji dostępnych dla użytkownika. Udostępnić listę i odczyt zatwierdzonych rozliczeń ze stronicowaniem o ograniczonym rozmiarze; zwracać utrwalone pola. Nigdy nie zaliczać zapisanych konfliktów do nowej sprzedaży ani nie ujawniać przez ponowienie z kluczem wyniku innego autora.
**Kolejność prac:** Przed podłączeniem przycisku potwierdzenia wykazać na rzeczywistej bazie poprawną obsługę powtórzeń, współbieżności i awarii COMMIT.
**Scenariusze testowe:**
1. AE1: sprawdzić import, restart i ponowne otwarcie, ponowienie z tym samym kluczem, identyczną partię z nowym kluczem oraz zmiany ilości, mapowania i strefy. W każdym przypadku sumy i statusy są zgodne ze specyfikacją, a wcześniejsze pozycje nie ulegają zmianie.
2. Dwa niezależne połączenia przyjmują jednocześnie pozycje o częściowo wspólnych tożsamościach. Dla każdej wspólnej tożsamości powstaje jedna pozycja kanoniczna; druga operacja zwraca rzeczywisty wynik lub informację o rywalizacji o zapis i możliwości ponowienia. Powtórzyć test z tym samym kluczem żądania, a także ze zmienionym skrótem lub autorem.
3. Wymusić kolejno awarię odczytu publikacji, zapisu pozycji, zapisu partii i COMMIT. Nie pozostają częściowo zapisane pozycje ani partie i nie jest zwracany DTO sukcesu. Ponowienie po niejednoznacznej odpowiedzi zwraca jedno zatwierdzone rozliczenie.
4. AE3: pliki o mieszanej jakości oraz pliki z samymi powtórzeniami lub samymi błędami dają rozliczenia jawnie wskazujące odpowiednio przyjęcie częściowe lub zerowe. Awaria źródła i błąd całego pliku nie dają takiego rozliczenia.
5. Administrator może wykonać operacje; role editor i baker oraz użytkownik anonimowy otrzymują odmowę przy wywołaniu akcji i usługi, pobraniu listy, odczycie rozliczenia oraz dostępie przez REST. Sprawdzić rzeczywiste konteksty dostępu, nie tylko podstawione funkcje sprawdzające uprawnienia.
**Weryfikacja:** Wyniki testów integracyjnych i wyniki akcji odpowiadają danym odczytanym z bazy po zapisie, również po ponownym nawiązaniu połączenia.

<a id="u4-confirm-reopen-and-harden-the-local-preview"></a>

### U4. Potwierdzanie przyjęcia, ponowne otwieranie rozliczeń i zabezpieczenie lokalnego podglądu

**Cel:** Czytelnie odróżnić podgląd lokalny, oczekiwanie na zapis, potwierdzony zapis i odczyt z historii.
**Wymagania:** R1, R3, R5–R8, AE2–AE3. **Zależności:** U3.
**Pliki:** w module funkcji: `components/SalesCsvPreview.tsx`, `.module.css`, `.test.tsx`; nowe w tym module: `components/SalesAdmissionReceipt.tsx`, `.test.tsx`; `src/app/(app)/operational-balances/page.tsx`; nowy `src/app/(app)/operational-balances/[batchId]/page.tsx`.
**Sposób realizacji:** Umieścić komunikat z R1 przy wyborze pliku i potwierdzaniu przyjęcia. Niezmienne polecenie oczekujące na wynik i jego klucz przechowywać niezależnie od stanu edycji. Zapobiec przypadkowemu dwukrotnemu wysłaniu; wyświetlać rozliczenie z serwera, a nie lokalny podgląd sugerujący zapis. Połączyć odsyłaczami stronicowaną historię i widok ponownie otwartego rozliczenia. Użyć wspólnych tokenów projektowych i polskich opisów stanów.
**Scenariusze testowe:**
1. AE2: podgląd, mapowanie, edycja i wyczyszczenie nie przesyłają CSV. Plik wysyła dopiero jawne potwierdzenie; po zapisie i ponownym otwarciu widoczne są utrwalone wartości z serwera.
2. Ponowny wybór tego samego pliku: pobrać `File`, natychmiast wyzerować natywne pole wyboru, a następnie asynchronicznie odczytać plik, aby po błędzie kolejna próba ponownie uruchomiła odczyt.
3. W teście regresji wyścigu przy czyszczeniu zakończyć wcześniejszy odczyt pliku NIEPUSTYM wynikiem i poczekać na zakończenie aktualizacji w React, zanim sprawdzi się, czy stan pozostał wyczyszczony. Jeśli odczyt A zakończy się podczas oczekiwania na B, wynik A nie może trafić do podglądu ani skasować informacji o trwającym odczycie B.
4. AE3: przyjęcie częściowe, przyjęcie zerowe, awaria źródła, odmowa dostępu i brak potwierdzonej odpowiedzi mają odrębne, czytelne komunikaty. Ponowienie tego samego polecenia zachowuje klucz; zmienione polecenie otrzymuje nowy.
5. Przy obsłudze klawiaturą i przenoszeniu fokusu, na telefonie, tablecie i komputerze oraz przy powiększeniu nadal można odczytać komunikat o potwierdzeniu i statusy oraz skorzystać z tabeli i odsyłaczy do historii. Żadna informacja nie jest przekazywana wyłącznie kolorem.
**Weryfikacja:** Testy komponentów oraz potwierdzenie i ponowne otwarcie w rzeczywistej przeglądarce wykazują, kiedy następuje zapis i czy wyścigi są obsługiwane poprawnie.

<a id="u5-prove-deployed-paths-recovery-and-narrow-delivery-evidence"></a>

### U5. Sprawdzenie wdrożonych ścieżek i odtwarzania danych oraz udokumentowanie zrealizowanego zakresu

**Cel:** Udokumentować działanie ścieżki trwałego przyjęcia w określonym zakresie.
**Wymagania:** R1–R9, AE1–AE3. **Zależności:** U2–U4.
**Pliki:** `scripts/operational-balances-smoke.ts`; `src/tests/fixtures/operational-balances-smoke.ts`; `src/tests/operational-balances.integration.test.ts`; `src/tests/sales-admissions.integration.test.ts`; nowy `docs/verification/operational-balances-admission.md`; `docs/index.md`; `docs/projects/operational-balances.md`; odpowiednie uwagi eksploatacyjne w `docs/architecture/mvp-zero.md`.
**Sposób realizacji:** Od obowiązującej w całym obszarze roboczym reguły braku zapisu wprowadzić wyjątek tylko dla jawnego potwierdzenia. Zachować asercje sprawdzające brak transmisji i zapisu przed potwierdzeniem. Rozszerzyć kontrolę uprawnień ról przez HTTP na zbudowanym serwerze i próby odtworzenia w odizolowanym środowisku; udokumentować wyłącznie zaobserwowane wyniki.
**Scenariusze testowe:**
1. Zbudowany serwer i rzeczywiste ciasteczka uwierzytelnionej sesji: administrator potwierdza przyjęcie i ponownie otwiera rozliczenie; pozostałe role otrzymują odmowę. Bezpośrednie próby zapisu przez REST są odrzucane, a uprawnione odczyty przez REST zwracają prawidłowe dane.
2. Przejść w rzeczywistym interfejsie ścieżkę: wybór CSV → mapowanie → podgląd → potwierdzenie → historia → ponowne otwarcie. Sprawdzić ruch sieciowy, aby wykazać, że żadne wcześniejsze żądanie nie przesłało CSV.
3. Utworzyć kopię zapasową bazy zawierającej przyjęcia, odtworzyć ją w osobnym miejscu, ponownie uruchomić inny proces i odczytać dokładne historyczne tożsamości, statusy, odwołania do autorów oraz kwotę 5400 groszy. Ponowienie nadal rozpoznaje powtórzenia.
4. Odizolowane narzędzia do migracji i odtwarzania odrzucają nieznane lub produkcyjne środowiska docelowe przed wprowadzeniem zmian. W razie awarii pozostałe dane nie ulegają zmianie.
**Weryfikacja:** Każdy wniosek poprzeć logami ze wskazaniem źródła oraz zrzutami ekranu i wynikami odczytu oczyszczonymi z danych wrażliwych. Zaktualizować jedynie zapis stanu TASK-OPS-001, zachowując status in-progress i wymieniając pozostałe prace SAL/STK. Nie zmieniać dawnego planu podglądu ani nie usuwać jego historycznych dowodów.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Poniższe kontrole są zaplanowane; żadnej z nich nie wykonano na etapie planowania.

| Kontrola | Zakres | Wymagany dowód |
|---|---|---|
| `npm run lint` i `npm run typecheck` | U1–U5 | Zgodność nowych kolekcji, wygenerowanych typów oraz kontraktów akcji i interfejsu |
| `npm run test` | U1/U3/U4 | Wyniki scenariuszy obliczeń, obsługi poleceń, wyścigów i potwierdzania |
| `npm run test:integration` | U2/U3/U5 | Współbieżność w rzeczywistej bazie SQLite, odmowy dopisania, migracja, wycofanie i odtworzenie |
| `npm run build`, następnie `npm run test:sales:production` | U4/U5 | Działanie trasy, akcji i REST w zbudowanej aplikacji z rzeczywistymi rolami; odczyt utrwalonych danych |
| `npm run security` | Zmienione zależności i granice, których dotyczy kontrola | Wyniki oczyszczone z danych wrażliwych i ocena wykrytych problemów, bez fikcyjnych odstępstw |
| Sprawdzenie w rzeczywistej przeglądarce | U4/U5 | Jawne potwierdzenie i ponowne otwarcie, moment przesłania danych przez sieć, obsługa na telefonie, tablecie i komputerze oraz za pomocą klawiatury |

Użyć wersji określonej w `.node-version`, zablokowanych wersji zależności i jawnie odizolowanych baz z danymi syntetycznymi. W nowym protokole weryfikacji zapisać SHA kodu źródłowego, środowisko, polecenia, niepowodzenia, pominięte kontrole i wyniki. Narzędzia do generowania migracji i typów muszą pochodzić z zainstalowanego Payload 3.94.2. Dokładną treść SQL i migawki należy sprawdzić po ich wygenerowaniu podczas implementacji, a nie odtwarzać ręcznie przez zmiany w historycznych plikach.

Przed użyciem rzeczywistych kont lub danych właściciel aplikacji musi spełnić wymagania P0: kontrola dostępu i walidacja na serwerze, zachowanie wersji historycznych, odizolowane testy, zweryfikowane tworzenie i odtwarzanie kopii zapasowych, dowody z CI, ocena zagrożeń oraz ocena danych osobowych i ich retencji. Weryfikacji wymagają tożsamość rzeczywistego źródła POS i znaczenie kwot brutto oraz netto. P1/P2 obowiązują tylko w przypadkach rzeczywistego użycia określonych w odpowiednich zasadach. Poprawne rozliczenie danych syntetycznych nie oznacza zatwierdzenia ani certyfikacji.

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Etapy U1–U5 realizują R1–R9. Przykłady AE mają odsyłacze do dowodów, a żaden wykryty problem z integralnością lub dostępem nie blokuje uruchomienia.
- Przyjęte pozycje i rozliczenie partii zatwierdzane są w jednej transakcji. Historia pozostaje dostępna po restarcie i odtworzeniu z kopii, a ponowienia nigdy nie powodują podwójnego doliczenia sprzedaży.
- Użytkownik widzi, w którym momencie dane zostaną przesłane; potwierdzono to w rzeczywistym interfejsie i na zbudowanym serwerze.
- Wygenerowana migracja jedynie rozszerza schemat bazy zawierającej dane, a istniejące testy regresji aplikacji przechodzą pomyślnie.
- Usunięto pozostałości zarzuconych prób implementacji. Zakres zmian nie obejmuje uniwersalnego importera ani niezwiązanych porządków.
- TASK-OPS-001 zachowuje status in-progress. Dowody w protokole dotyczą wyłącznie trwałego przyjęcia. Nie potwierdzają kompletności danych magazynowych, zwrotów środków, rozliczeń netto ani danych za tydzień, dopuszczenia rzeczywistych danych ani zmierzonych korzyści.
