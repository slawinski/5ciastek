<a id="capability-specification-registry"></a>

# Rejestr specyfikacji funkcjonalnych

<a id="authority"></a>

## Źródła wiążących ustaleń

Specyfikacje funkcjonalne określają wymagania biznesowe i wymagania dla interfejsu. Realizację śledzi się wyłącznie w opisach projektów i zadań w repozytorium. Zgłoszenia w serwisie GitHub są materiałem historycznym; nie są synchronizowanym rejestrem ani wiążącym źródłem aktualnych wymagań. Kolejność lektury: [portfel projektów](../product-plan.md) → [zadanie w repozytorium](../projects/README.md) o określonym zakresie → kanoniczne REQ/AC → właściwa [decyzja](../decisions.md) i polityka → przykłady wynikające z wymagań. Portfel opisuje rezultaty bez powielania zmiennego stanu zadań.

Rejestr określa stały podział odpowiedzialności i sposób odwoływania się do dokumentów. Nie określa stopnia ukończenia produktu. Istnienie specyfikacji, zadania lub polityki nie dowodzi, że funkcja działa, kontrole wdrożono lub wydanie zatwierdzono. Czytaj tylko dokumenty właściwe dla wybranego zadania i jego zależności. Historyczny plan migracji nie jest bieżącą kolejką prac.

Reguły biznesowe, kryteria akceptacji, przykłady i tekst interfejsu zapisuje się po polsku, a nowe wytyczne inżynierskie i identyfikatory — po angielsku. Stosuj [zasady pisania po polsku](../specification-style.md) i jeden [dwujęzyczny słownik](../domain/glossary.md). Nie twórz równoległych tłumaczeń wymagań.

<a id="capability-registry"></a>

## Rejestr obszarów funkcjonalnych

Każdy prefiks ma dokładnie jedną wiążącą specyfikację w `docs/specs/`. Podział wyznacza granice funkcjonalne; nie przypisuje zakresu do wydań ani nie odwzorowuje każdego zgłoszenia w osobnym pliku. Główne źródła ułatwiają lekturę, ale nie stanowią pełnej listy materiałów do opracowania.

| Prefiks | Plik | Zakres odpowiedzialności | Główne źródła historyczne |
|---|---|---|---|
| REC | [recipes.md](recipes.md) | Surowce, pełne warianty receptur, szkice, publikacja i historia, katalog, skalowanie i procenty piekarskie | #3, #14, #15, #17 |
| EVT | [production-records.md](production-records.md) | Obserwowane partie i zdarzenia, koperta zdarzenia i pochodzenie danych, interfejs rejestratora, rzeczywiste wykorzystanie zasobów, korekty i odtwarzanie projekcji | #3, #18, #19, #34–#37 |
| PRC | [process-execution.md](process-execution.md) | Wspólne znaczenie przejść i ograniczeń procesu, czas aktywny, pasywny i pomocniczy, kolejki, konflikty ról i zasobów, zadane okna dla półproduktów | #7, #18, #30, #47; zatwierdzone korekty |
| PLN | [production-plans.md](production-plans.md) | Zapisane wersje robocze i zatwierdzone planu, przyjmowanie propozycji, identyfikacja wersji u odbiorców | #33; dane z #6, #7, #9, #11, #29 |
| WRK | [workforce.md](workforce.md) | Dostępność 1–N osób, opublikowane zmiany, indywidualna obecność, zmiany czasu i przerwy, propozycje liczone wstecz oraz integracje dotyczące zespołu | #26–#29, #38–#40 |
| STK | [stock-inventory.md](stock-inventory.md) | Wspólny bilans ilości i jednostki, zapas fizyczny i dopuszczony do sprzedaży, produkcja w toku, zapas przeniesiony i przydatność, FEFO, MRP i zatwierdzanie zakupów | #4, #9, #35, #48 |
| SAL | [sales-returns.md](sales-returns.md) | Stałe SKU, import, kanały sprzedaży, zwroty pieniędzy a potwierdzone zwroty towaru, wyczerpanie zapasu i raporty sprzedaży | #4; #11, #48 |
| ECO | [economics-investment.md](economics-investment.md) | Wspólne zasady kalkulacji i alokacji kosztów, ceny historyczne, dochód właściciela, wymagana sprzedaż, ocena kalendarza i powtarzalności, CAPEX i okres zwrotu | #5, #12, #49, #50; #1 kontrakt inwestycyjny |
| SCN | [scenarios-comparison.md](scenarios-comparison.md) | Zapis hipotetycznych danych wejściowych i ich źródeł, izolowane przebiegi, porównania, raporty z zastrzeżeniami i warianty rozwoju | #1, #12, #45–#51 |
| MAP | [flow-map-demo.md](flow-map-demo.md) | Deterministyczne sterowanie demonstracją, jeden mechanizm rysowania mapy i jedna lista, układ prezentacji, aktualność danych demonstracyjnych i bieżących, agregaty o określonym zakresie | #30–#32, #41–#43 |
| DEM | [demand.md](demand.md) | Sprzedaż ograniczona dostępnością, prognoza bazowa, walidacja w kolejnych okresach, niepewność i korekty człowieka | #6 |
| OPT | [optimization.md](optimization.md) | Cel CAPP, wyszukiwanie za pomocą solvera, raportowanie konfliktów, ręczna zmiana harmonogramu i porównanie planu z wykonaniem | #7 |
| FER | [fermentation.md](fermentation.md) | Obserwacje fermentacji, model bazowy i kalibracja, prognoza gotowości i niepewność, weryfikacja przez piekarza | #8 |
| QLT | [quality-monitoring.md](quality-monitoring.md) | Rejestry urządzeń i jakości, alarmy, konserwacja, działania korygujące i zatwierdzanie przez człowieka zgodnie z procedurą | #10 |
| B2B | [b2b-orders.md](b2b-orders.md) | Szkic, weryfikacja, potwierdzenie, produkcja i wydanie, historia duplikatów i anulowań, ocena zdolności dostawy oraz dokumenty | #11 |
| AST | [owner-assistant.md](owner-assistant.md) | Panel tylko do odczytu, odpowiedzi w języku naturalnym ze źródłami, zweryfikowane obliczenia, usuwanie danych wrażliwych i granice zatwierdzania przez człowieka | #12 |

[Polityka zapewnienia jakości technicznej](../engineering-assurance.md#ass-risk) nadal określa zasady bezpieczeństwa, integralności i odzyskiwania danych, prywatności, zgodności prawnej i dopuszczania wydań (historyczne #20–#24). [System projektowania interfejsu](../design-system.md#ui-design) odpowiada za interfejs, projektowanie i dostępność (historyczne #25). Dokumenty te nie są siedemnastą i osiemnastą specyfikacją biznesową. [Wykaz przypisań](../migrations/spec-library/coverage.md#policy-handoff) łączy każdą kontrolę źródłową z jej stałą kotwicą w polityce. Ogólny odsyłacz nie może maskować pominiętej kontroli. Treść polityki nie dowodzi egzekwowania zasad, certyfikacji ani zaliczenia kontroli. Realizacja architektury i kontroli wydań należy do zadań inżynierskich.

<a id="identifiers"></a>

## Identyfikatory

- Zarejestrowany prefiks identyfikuje specyfikację. Wymagania mają postać `PREFIX-REQ-NNN`, kryteria akceptacji `PREFIX-AC-NNN`, a przykłady `PREFIX-EX-NNN`. W nagłówku umieść sam identyfikator w znakach ASCII, np. `### REC-REQ-001`, a opis po polsku poniżej. Odsyłacz ma wówczas postać `recipes.md#rec-req-001`. Nie dopisuj zmiennego tytułu do nagłówka z identyfikatorem.
- Dla każdego prefiksu i rodzaju nadawaj kolejne, rosnące numery. Nie używaj ich ponownie i nie zmieniaj numeracji. Przy wycofanym lub podzielonym identyfikatorze pozostaw informację o miejscu docelowym, a w razie podziału wskaż wszystkie następcze identyfikatory. Podawaj pełne odwołania. Samo `REQ-01` lub `AC-01` to wyłącznie historyczna etykieta źródłowa, nigdy odwołanie kanoniczne.
- Numery REQ/AC/EX nadaje się w zarejestrowanej specyfikacji z uwzględnieniem poniższego podziału odpowiedzialności. Odbiorcy odsyłają do dokumentu źródłowego; nie tworzą drugiej reguły wspólnej ani nie zmieniają jej znaczenia. Sprawdź, czy wskazane cele istnieją.
- Decyzje mają identyfikatory `DEC-NNN` w pliku [decisions.md](../decisions.md) i nagłówki z identyfikatorem w znakach ASCII.
- Zadania mają identyfikatory `TASK-PROJECT-NNN`, gdzie PROJECT jest jednym z poniższych kluczy projektów. Przykład nagłówka: `### TASK-INV-001`. Nowy numer nadaje się w projekcie odpowiedzialnym za zadanie, bez powtórnego użycia numeru. Przy przeniesieniu zadania do innego rezultatu zachowaj identyfikator i pozostaw przekierowanie w starym miejscu.

<a id="reserved-shared-requirements"></a>

## Zastrzeżone wymagania wspólne

Ten stały podział odpowiedzialności ułatwia nawigację. Nie jest angielską kopią polskich wymagań. Pełny tekst wiążący znajduje się we wskazanej specyfikacji funkcjonalnej; odbiorcy odsyłają do niego.

| Zastrzeżony identyfikator źródłowy | Reguła obowiązująca odbiorców |
|---|---|
| REC-REQ-001 | Skład, klasyfikacja i ilości opublikowanej receptury stanowią niezmienne dane historyczne |
| REC-REQ-002 | Skalowanie wynika z pełnych mas bazowych i dodatniego całkowitego uzysku, bez kumulowania zaokrągleń |
| PRC-REQ-001 | Dozwolona kolejność procesu oraz znaczenie czasu aktywnego, pasywnego i pomocniczego są wspólne dla wykonania rzeczywistego i hipotetycznego |
| PRC-REQ-002 | Równoczesne zapotrzebowanie na role, dostępność osób i znane pojemności zasobów ograniczają zadaną kolejność wykonania |
| PRC-REQ-003 | Podane okna przydatności i maksymalnego oczekiwania półproduktów ograniczają przejścia z kolejki; brak mającego zastosowanie okna ogranicza wnioski |
| EVT-REQ-001 | Wersjonowana koperta zdarzenia i źródło obserwacji; znaczenie strumienia zależy od DEC-002 |
| EVT-REQ-002 | Uprawniona korekta sprawdza wszystkie zależności i zmienia projekcje atomowo albo zostaje odrzucona bez częściowych skutków |
| STK-REQ-001 | Zachowanie ilości i jawne przeliczenia jednostek przy ruchach, podziałach, połączeniach, produkcji w toku i ewidencji zapasu |
| STK-REQ-002 | Fizyczne przyjęcie nie oznacza dopuszczenia do sprzedaży; sam zwrot pieniędzy nie jest ruchem magazynowym |
| ECO-REQ-001 | Wspólne zasady alokacji pracy i źródła kosztów nie pozwalają liczyć tej samej pracy dwa razy |
| ECO-REQ-002 | Ocena powtarzalności miesiąca, nadwyżki i zwrotu uwzględnia zużycie zapasu na granicy okresu, uzupełnienia i przypisywalną pracę poza badanym tygodniem |
| SCN-REQ-001 | Dane hipotetyczne pozostają odizolowane i odtwarzalne; pomiary, oszacowania i braki można odróżnić |
| PLN-REQ-001 | Zatwierdzenie udostępnia niezmienną wersję planu; nie rejestruje wykonania ani nie publikuje zmian czy zakupów |
| WRK-REQ-001 | Dostępność i plan zmian, indywidualna WorkSession oraz anonimowy LaborSegment są odrębnymi faktami |

Każda wspólna reguła ma jedno wiążące źródło. EVT odpowiada za przyjmowanie i korektę obserwacji, a nie za odrębne prawo zachowania zapasów. PRC określa ograniczenia przejść, a nie transport zdarzeń ani podział trwałego strumienia. STK rozlicza ilości i przydatność. ECO ocenia ekonomiczną powtarzalność, a SCN przedstawia tę ocenę. Mapa, demonstracja i OPT korzystają z tych reguł zamiast tworzyć własny model wykonania. Potwierdzone zdarzenia pozostają obserwacjami także wtedy, gdy ujawniają odstępstwo od planu: reguły poprawności scenariusza nie mogą usuwać rzeczywistych faktów.

<a id="authoring-bar"></a>

## Wymagania jakościowe dla specyfikacji

Na wszystkich etapach, również dla późniejszych funkcji operacyjnych i rozwojowych, obowiązują te same wymagania analizy biznesowej dotyczące kompletności i testowalności. Równa jakość nie oznacza równej liczby słów. Porządkuj materiał według funkcji i wspólnych kontraktów; w razie potrzeby łącz lub dziel źródła. Nie zastępuj treści płytką tabelą utworzoną z samych nagłówków źródła.

Przed regułami szczegółowymi opisz uczestników, cel biznesowy, zakres i wyłączenia, dane wejściowe i wyniki wraz z jednostkami, wiążące źródła danych, cykl życia, przejścia i niezmienniki. Określ właściwe uprawnienia, błędne dane wejściowe, braki i nieaktualność danych, warunki graniczne, ponowienia, konflikty oraz widoczne skutki błędów. Jeśli pole rzeczywiście nie ma zastosowania, krótko wyjaśnij dlaczego. Zachowaj źródłowe rozróżnienia etapów cyklu życia i wartości historycznych.

Każde pojedyncze wymaganie określa warunek, uczestnika i czynność oraz obserwowalny wynik. Każde AC podaje dokładne identyfikatory sprawdzanych REQ, konkretne dane i stan początkowy, czynność oraz oczekiwany, obserwowalny wynik. Uwzględnij odpowiednie przypadki powodzenia, błędu, wartości granicznych i uprawnień. Każdy przykład wskazuje właściwe REQ/AC. Przykładowe liczby nie są zatwierdzonymi parametrami domeny. Odróżnij obowiązkowe wyniki biznesowe od propozycji technicznych; sugestie pozostają opcjonalne. Dopóki nie wybrano bazy danych, algorytmu zaokrąglania czy obsługi strumienia, pozostają one przedmiotem decyzji. Nie wywódź nakazów implementacyjnych z przykładów.

Odsyłacze do wspólnej polityki mogą zastąpić powtarzalne zapisy dopiero po rozliczeniu każdej istotnej kontroli źródłowej. Zapisuj wspólne bloki raz, we właściwym dokumencie, również gdy obowiązek leży poza numerowaną listą REQ/AC. Wymóg oceny wartości ekonomicznej i kosztu wdrożenia zapisz raz w zasadach wyboru projektów, zamiast tworzyć szesnaście kopii. Gotowość specyfikacji opisuje kompletność kontraktu i otwarte decyzje; nie dowodzi działania funkcji.

<a id="dependencies-and-readiness"></a>

## Zależności i gotowość

Opis zależności zawiera **typ, lokalny identyfikator celu, zakres, warunek i fazę** (`start`, `demonstration` lub `release`). Jeden cel może pełnić kilka ról o jawnie określonych zakresach. Zachowaj poniższe znaczenia:

| Typ | Znaczenie |
|---|---|
| `parent` | Określa zakres zadania nadrzędnego; nie wymaga wcześniejszej realizacji wszystkich pozostałych zadań tego samego poziomu |
| `contract-input` | Wymaga zgodnego znaczenia danych i interfejsu, ale nie działającej implementacji dostawcy |
| `implementation-prerequisite` | Wskazuje działanie rzeczywiście niezbędne w podanym zakresie i warunkach; określ fazę, którą blokuje jego brak |
| `optional-adapter` | Dodaje integrację bez blokowania samodzielnej demonstracji, która jej nie używa |
| `release-gate` | Ogranicza użycie na wskazanych danych lub etapie wydania; demonstracja syntetyczna nie oznacza zgody na dane rzeczywiste |

Tylko rzeczywiste warunki wstępne implementacji tworzą acykliczny graf zależności blokujących. Decyzje to osobne, jawne warunki, a nie fikcyjne zadania poprzedzające. Nie twórz cyklicznych warunków rozpoczęcia z opcjonalnych adapterów i nie pomijaj obowiązków integracyjnych zadania nadrzędnego. Scenariusz może na przykład korzystać z kontraktu receptury i ręcznie dostarczonych pomiarów bez pełnego rejestratora. Funkcja pracująca na żywo może natomiast w określonym zakresie wymagać rzeczywistego źródła zdarzeń.

| Decyzja | Stan i zakres oddziaływania |
|---|---|
| DEC-001 | Przyjęta. Publikacja receptury i zależne utrwalane obliczenia muszą stosować [regułę precyzji i zaokrąglania masy](../decisions.md#dec-001). Przyjęcie reguły nie dowodzi poprawności implementacji. |
| DEC-002 | Tożsamość i kolejność strumienia oraz znaczenie odtwarzania. Zachowaj tożsamość koperty i kolejność wewnątrz strumienia bez przesądzania, czy podział ma być globalny, czy według partii. Dla odbiorców zdarzeń, korekt i danych bieżących decyzja warunkuje trwały zapis współbieżny. Izolowane, wersjonowane dane testowe jej nie rozstrzygają. |

Właściciel repozytorium nadal musi wskazać osobę uprawnioną do podjęcia każdej otwartej decyzji domenowej. Blokuj tylko przyszłą pracę objętą decyzją, a nie niezwiązaną z nią dokumentację. Brak danych scenariusza ogranicza odpowiedni wynik; nie jest decyzją globalną i nie może stać się domyślnym założeniem ani zerem.

<a id="project-and-task-conventions"></a>

## Zasady opisu projektów i zadań

[Indeks projektów](../projects/README.md) wskazuje kanoniczne pliki zadań w `docs/projects/`. Rejestr ustala klucze i miejsca opisu projektów; nie tworzy zadań ani nie nadaje im stanu realizacji.

| Klucz projektu | Plik | Zakres realizacji |
|---|---|---|
| REC | `recipes.md` | Próba architektoniczna i ADR, migracja stosu bez zmiany zachowania, publikacja i historia, katalog, skalowanie oraz właściwe kontrole realizacji |
| INV | `investment-scenarios.md` | Spójny scenariusz inwestycyjny z ręcznymi danymi, następnie realistyczne porównanie wielu produktów, bilanse i okna czasowe, powtarzalność i zwrot |
| OBS | `production-recording.md` | Odcinki czynności i pracy osób, rejestrator, ilości, podziały i straty, rzeczywiste zajęcie zasobów, korekty i odtwarzanie |
| PLN | `production-planning.md` | Zapis wersji planu, zatwierdzanie i przekazywanie propozycji |
| WRK | `workforce.md` | Zmiany, szacowanie wstecz, konflikty, obecność i eksport, rekomendacje oraz opcjonalne integracje |
| OPS | `operational-balances.md` | Sprzedaż, import, zwroty i wyczerpanie zapasu, rzeczywisty koszt SKU, zapasy i FEFO, MRP z zatwierdzonego planu i zatwierdzanie zakupów |
| MAP | `flow-map.md` | Dane testowe i sterowanie demonstracją, rysowanie mapy i lista, układ, aktualność oraz agregaty bez podwójnego liczenia |
| DEM | `demand.md` | Dane ocenzurowane przez brak towaru, prognoza bazowa i zatwierdzenie, porównanie w kolejnych okresach oraz warunkowa ocena ML |
| OPT | `optimization.md` | Harmonogram solvera, konflikty i zmiany planu, wykorzystanie zasobów, porównanie planu z wykonaniem i opcjonalne adaptery |
| FER | `fermentation.md` | Obserwacje, historia temperatur i czasu, model bazowy i kalibracja, weryfikacja prognozy i niepewności |
| QLT | `quality-monitoring.md` | Rejestry urządzeń, alarmy i działania korygujące, przegląd zgodny z procedurą i opcjonalna analiza obrazu wymagająca odrębnego dopuszczenia |
| B2B | `b2b-orders.md` | Weryfikacja, cykl życia, wydanie i historia zamówienia, adaptery zdolności dostawy i eksport danych handlowych |
| AST | `owner-assistant.md` | Panel tylko do odczytu, odpowiedzi ze źródłami, ograniczony dostęp AI i usuwanie danych wrażliwych, zgoda człowieka i wykorzystanie SCN/ECO do analizy rozwoju |
| ASS | `engineering-assurance.md` | Kontrole dostępu, integralność i odzyskiwanie, prywatność i kwestie prawne oraz dowody wydania w zakresie proporcjonalnym do ryzyka; odpowiedzialność za polityki pozostaje bez zmian |

Zadanie opisuje ograniczony proces, który można zademonstrować od początku do końca, a nie warstwę techniczną ani rozległe przedsięwzięcie jedynie nazwane pracą gotową do realizacji. Podaj cel, uczestnika i przebieg, dokładny zakres kanonicznych REQ/AC, dane wejściowe, wyłączenia, typy zależności, warunki decyzyjne, stan realizacji, osobną ocenę gotowości i odsyłacze do dowodów. Tabela zakresów nie zastępuje opisów zadań.

Stan realizacji przyjmuje wartość `not-started`, `in-progress`, `blocked` lub `done`. Początkowo stosuj `not-started`, chyba że dowody w repozytorium uzasadniają inny stan; nie oznacza to, że żadna funkcja nie istnieje. Przy stanie `blocked` wskaż rzeczywisty niespełniony warunek lub brakującą decyzję. Stan `done` wymaga identyfikacji artefaktu, PR lub rewizji, wyników właściwych kontroli i daty. Stan zgłoszenia, zaznaczone pola i zatwierdzenie dokumentacji nie dowodzą ukończenia. Oddzielnie zapisz, które warunki rozpoczęcia, demonstracji i wydania są spełnione, a które nie. Dobrze opisane zadanie może być zablokowane; zadanie gotowe do rozpoczęcia może nie mieć dowodów wymaganych do demonstracji lub wydania.

W kanonicznych zależnościach i opisie pokrycia stosuj stałe, pełne identyfikatory celów zamiast tymczasowych etykiet roboczych. Stan zadania zapisuj wyłącznie w jego sekcji w projekcie; nie powielaj go w specyfikacjach, portfelu, serwisie GitHub ani tym rejestrze.

<a id="historical-source-archive"></a>

## Archiwum źródeł historycznych

Trwała [kopia źródeł](../migrations/spec-library/source-baseline.json) ma **charakter historyczny i niewiążący**; dotyczy to również komentarzy z dawnymi instrukcjami. Nie jest drugą specyfikacją ani czynnym rejestrem zadań. Zachowuje cały dostarczony plik `baseline.json` jako obiekt `capture`, bez pomijania ani zmiany któregokolwiek pola, treści zgłoszenia czy rekordu komentarza. Struktura zewnętrzna dodaje dane o pochodzeniu, tekst zatwierdzonego zakresu i wykazy skrótów SHA-256. Serializacja archiwum różni się od oryginalnego pliku, ale zdekodowana zawartość kopii jest taka sama.

- Dostarczony pakiet: `spec-library-migration-20261121`; SHA-256 oryginalnego pliku: `f07346de148f636e5c1f2b5d1cf9be3d64bac6f9ec2c781f0e5931e39750b53c`.
- Dokładna zawartość: **50 zgłoszeń, #1–#43 i #45–#51, oraz 44 pełne rekordy komentarzy**. #44 jest PR, a nie brakującym zgłoszeniem. Dostarczone widoki `issues/NN.md` odwzorowują wyłącznie treści zgłoszeń; komentarze należy czytać z `capture.issues[].comments`.
- Dane o pochodzeniu zachowują oryginalne `head`, `status` obszaru roboczego, `source_hashes`, adres URL zgłoszenia i czas jego aktualizacji oraz wszystkie dostarczone pola identyfikatora, autora i czasu komentarzy. Źródła pobrano poleceniem `gh issue list` wraz z treścią, komentarzami i metadanymi. Kopia nie podaje chwili pobrania; nazwa pakietu jej nie dowodzi. Nie uzupełniaj domysłem brakującej daty aktualizacji komentarza.
- `content_hashes` zawiera SHA-256 dokładnej zdekodowanej treści każdego zgłoszenia i komentarza w UTF-8 bez normalizacji końców wierszy ani znaków Unicode. Wpisy komentarzy zachowują źródłowe `id` i adres URL. `provenance.source_file_sha256` jest skrótem oryginalnych bajtów pliku. Zachowaj kopię również tam, gdzie późniejsze rozstrzygnięcie redakcyjne zastępuje jej treść.

Kontrole integralności potwierdzają wierność dostarczonej kopii. Nie stanowią nowego audytu kompletności lub zmian w zdalnym źródle ani dowodu zakończenia analizy zapisów. Brakujące lub ucięte rekordy blokują akceptację; nie naprawiaj ich na podstawie domysłów. Tymczasowa ścieżka pakietu służy do wykonania pracy i nie jest przenośnym odsyłaczem do wymagań. Zarchiwizowane fakty o obszarze roboczym, w tym skróty wyłączonych plików HTML, są wyłącznie dowodem, a nie upoważnieniem do edycji tych plików.

<a id="source-coverage-protocol"></a>

## Zasady rozliczania treści źródłowej

Każdemu istotnemu blokowi źródła przypisz wiersz rejestru; bloki zawierające niezależne obowiązki podziel. Nazwa pliku lub streszczenie całego zgłoszenia nie dowodzi pokrycia. Rozlicz cele, listy zadań, zależności, nienumerowane reguły, kontrole, obowiązki MVP/KPI/DoD i komentarze, a także każdy pierwotny numerowany REQ/AC, nawet jeśli powtarza zakres zadania nadrzędnego.

<a id="source-keys"></a>

### Klucze źródłowe

Osoby opracowujące źródła nadają klucze na podstawie niezmiennej kopii, a nie zredagowanego tekstu specyfikacji. Stosuj następującą notację:

`issue:NN | body OR comment:CAPTURED_ID | heading:PATH | occurrence:N | item:N OR paragraph:N | legacy:ID-or-none | quote:SHORT_QUOTE | sha256:FULL_BLOCK_HASH`

PATH zawiera oryginalne nagłówki od korzenia do najniższego poziomu (lub `root`). Kolejne wystąpienia powtarzającej się ścieżki numeruje się od jednego. Elementy i akapity numeruje się od jednego w obrębie danego wystąpienia nagłówka. Zachowaj zagnieżdżone numery elementów listy (np. `item:2.1`); w razie potrzeby wskaż akapit wewnątrz elementu. Powtarzający się dawny identyfikator zachowaj dosłownie; nie zakładaj jego unikalności. Krótki, dokładny cytat pozwala czytelnikowi rozpoznać blok. SHA-256 obejmuje dokładnie wybrany fragment źródła zakodowany w UTF-8 bez normalizacji. Zapisz granice fragmentu w pakiecie, aby inny autor mógł odtworzyć skrót. Skróty treści zgłoszenia i komentarzy w wykazie dotyczą całego rekordu, nie tego mniejszego bloku.

Dzięki temu `issue:17 | body | heading:Wymagania | occurrence:1 | item:1 | legacy:REQ-01 | ...` nie koliduje z `REQ-01` ze zgłoszenia 14. Nienumerowany akapit o kopercie zdarzenia w zgłoszeniu 18 używa `legacy:none` wraz ze wskazaniem nagłówka i numeru akapitu, cytatem i skrótem. Komentarz identyfikuje się przez zapisany identyfikator, nie przez kolejność wyświetlania. Nagłówki i numery mają zakres lokalny w komentarzu. Są to przykłady zapisu, a nie gotowe wiersze ani wymyślone cytaty czy skróty. Dla bloku bez nagłówków i etykiet list użyj `heading:root` i numeru akapitu.

Każdy wiersz podaje klucz, rolę źródła (`current`, `historical`, `proposal`), sposób rozliczenia (`preserved`, `split`, `consolidated`, `superseded`, `non-normative`), dokładny dokument wiążący i identyfikator REQ/AC lub zadania/kontroli, uzasadnienie i wynik przeglądu. Przy podziale podaj wszystkie miejsca docelowe. Przy scaleniu wskaż wspólne wiążące źródło zamiast kopii reguły. Dawne opisy porównuj pod kątem nadal obowiązujących zapisów, bez ich ponownego wprowadzania. Wyjaśnij, dlaczego różniące się zapisy zostały zastąpione lub gdzie już je zachowano. Powtarzające się informacje nawigacyjne i historyczne można jawnie oznaczyć jako niewiążące. Bieżące sprzeczności wstrzymują prace nad danym fragmentem do rozstrzygnięcia. Sam powtarzalny tekst archiwalny nie tworzy nowego konfliktu.

<a id="extraction-ownership"></a>

### Odpowiedzialność za wyodrębnienie treści

Historyczny przydział prac nad źródłami i rozstrzygnięcia dotyczące poszczególnych zapisów znajdują się w [rejestrze pokrycia migracji](../migrations/spec-library/coverage.md), a nie w bieżącym procesie redakcyjnym. Odpowiedzialność za opracowanie źródła różni się od odpowiedzialności za wiążącą specyfikację: blok źródłowy może zostać podzielony między kilka obszarów funkcjonalnych, każdy z jednym właścicielem. Korzystaj z zapisanego klucza źródła zamiast nadawać konkurencyjne klucze.

<a id="authoring-packets"></a>

### Pakiety materiałów dla autorów

Historyczne pakiety redakcyjne dokumentują podstawę wpisów w rejestrze migracji. Nie są wymagane przy zwykłym utrzymaniu dokumentacji. Weryfikując twierdzenie o migracji, porównaj cały dokładnie wskazany fragment źródłowy i jego zastrzeżenia z każdym miejscem docelowym. Same liczby nie dowodzą zachowania treści. Zatwierdzone poprawki odróżniaj od zapisów zgłoszeń; podaj ich pochodzenie i uzasadnienie zamiast przypisywać nowe zachowanie dawnemu zgłoszeniu. Zachowaj zakres późniejszych funkcji i właściwe dla źródła kontrole bez przywracania przestarzałych zależności między wydaniami.
