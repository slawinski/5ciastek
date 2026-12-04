# Fixture mapy procesu — JSON v1

Kontrakt lokalnej, syntetycznej demonstracji [TASK-MAP-001](../projects/flow-map.md#task-map-001). Właściciele reguł: [MAP — dane i autorytet](../specs/flow-map-demo.md#data-and-authority), EVT-REQ-001/009/013, PRC-REQ-001–005/007, STK-REQ-001, ECO-REQ-001. Plik nie jest formatem przyjęcia danych produkcyjnych ani API zapisu. Nie wolno umieszczać w nim rzeczywistych identyfikatorów, danych pracowników ani danych firmy.

## Wersje i granica zaufania

- `schemaVersion: 1`, `generatorVersion: "map-v1"`, `layoutVersion: 1`, `topology.version: 1`. Opcjonalny `layoutTemplate`: `rows-v1` albo `columns-v1`. Inne wersje/szablony są odrzucane, nie migrowane automatycznie.
- `source: "simulation"` na fixture i każdym zdarzeniu. Każda tożsamość i referencja, również produkt, receptura, scenariusz, aktor i rezerwacja, ma postać `sim:map:[A-Za-z0-9._:-]+`, najwyżej 120 znaków ASCII. Deklaracje tożsamości są unikalne w całym pliku; referencje mogą się powtarzać. `actorId` jest wyłącznie syntetycznym oznaczeniem pochodzenia, nie referencją do pracownika/rejestru.
- Teksty etykiet, powodów i kodów mają 1–2000 znaków. Są zwykłym tekstem, nigdy HTML. Plik nie przyjmuje autorytatywnego statusu węzła, projekcji ani geometrii.
- Maksymalnie 1 MiB UTF-8 i 16 zagnieżdżonych kontenerów (korzeń to poziom 1), 64 węzły, 128 krawędzi, 16 partii, 5000 zdarzeń. Kontrola bajtów i skan głębokości poprzedzają `JSON.parse`; dekodowanie bajtów UTF-8 jest ścisłe. Klucze `__proto__`, `prototype`, `constructor` są zabronione na każdym poziomie.
- Wszystkie obiekty są ścisłe: nieznane pola i payloady nie są ignorowane. Liczby JSON muszą być bezpiecznymi liczbami całkowitymi. Wartości dziesiętne są ciągami znaków bez wykładnika, znaku i separatora przecinkowego.
- Import sprawdza cały plik, referencje oraz historię przed zwróceniem fixture. Błąd daje wyłącznie polskie komunikaty ze ścieżkami, bez częściowego wyniku. Nie sortuje, nie naprawia ani nie planuje ponownie danych.

Nazwy zdarzeń `quantity_moved` i `loss_recorded` są dokładnymi nazwami z kanonicznego MAP/EVT. `material_transferred` i `material_lost` nie są aliasami. `event_corrected` jest jawnie **nieobsługiwane w v1**; obsługa korekt wymaga całego kontraktu zależności EVT-REQ-002.

## Pola główne

W tabelach `?` oznacza pole opcjonalne. Brak nie oznacza zera. Tablice wymienione bez `?` są wymagane, lecz mogą być puste poza strefami i węzłami. ID w każdej tabeli podlega powyższej partycji.

| Pole | Typ / znaczenie |
|---|---|
| `id`, `scenarioId` | ID fixture i scenariusza; scenariusz jest metadaną demonstracji |
| `schemaVersion`, `generatorVersion`, `layoutVersion`, `layoutTemplate?`, `source` | Wartości z listy obsługiwanych wersji powyżej; szablon nie zmienia faktów domenowych |
| `seed` | uint32: 0–4294967295. Import odtwarza zapisane zdarzenia, nie uruchamia generatora |
| `interval` | `{start, end, zone}`; ISO 8601 z jawnym offsetem/Z, poprawna strefa IANA (np. `UTC`, `Europe/Warsaw`); offset obu granic zgodny ze strefą. Koniec po początku, długość ≤31 dni |
| `topology` | `{version:1, zones, nodes, edges}` — opis poniżej |
| `products` | `{id, label}[]` — zamrożone etykiety, bez pobierania danych produktu |
| `recipes` | `{id, label, productId}[]` — zamrożone etykiety wersji receptury, zgodne z produktem partii |
| `shifts` | `{id, label, start, end}[]` — syntetyczne przedziały w obrębie fixture |
| `batches` | Do 16 `{id, label, productId, recipeId, plannedPieces?, shiftId?}`; planowane sztuki to nie zmierzony zapas |
| `parts` | `{id, batchId, label, parentPartIds: ID[]}[]`; unikalni rodzice, bez cykli. Pusta lista oznacza korzeń |
| `resources` | Tablica zasobów opisanych poniżej |
| `operations` | Tablica zamierzonych operacji opisanych poniżej |
| `sharedWork?` | Tablica jawnych pul pracy opisanych poniżej |
| `qualifications?` | `{identity, domain, code, reason}[]`; `domain`: `people`, `machines`, `technology`, `materials`, `finance`; `identity` wskazuje zadeklarowaną tożsamość. Wszystkie kwalifikacje wejściowe pozostają zachowane |
| `events` | Kompletny uporządkowany ciąg maksymalnie 5000 zdarzeń, również pusty |

`plannedPieces`, `workerCount` i kolejność stref są nieujemnymi bezpiecznymi liczbami całkowitymi. Czas zdarzeń i deklaracji jest zapisany jako ISO, nigdy liczba epoki. `occurredAt` i przedziały pracy/dostępności muszą mieścić się w fixture. `recordedAt` jest odrębnym poprawnym czasem, może być późniejszy i poza przedziałem odtwarzania.

### Topologia

| Kolekcja | Pola |
|---|---|
| `zones` | Niepusta tablica `{id, label, order}`; `order` określa stabilną kolejność stref, remisy może rozstrzygać ID |
| `nodes` | 1–64 `{id, label, zoneId, kind}`; `kind`: `source`, `stage`, `sink`, `waste` |
| `edges` | 0–128 `{id, from, to, label?}`; oba końce są ID węzłów |

Graf jest skierowany i acykliczny, bez pętli własnych i brakujących końców. Równoległe krawędzie o różnych ID są dozwolone. Dopuszczone są niezależne korzenie, złączenia i rozgałęzienia. Krawędź nie dowodzi przepływu. Każdy rzeczywisty transfer fixture musi wskazywać istniejącą krawędź `from.nodeId → to.nodeId`.

### Zasoby, zamierzenia i wspólna praca

Zasób: `{id, label, kind, capacity?, availability?}`. `kind` to `role` lub `equipment`. `capacity` to ilość (poniżej); rola wymaga jednostki `person`, sprzęt jednostki materiałowej. `availability` zawiera nienakładające się `{start,end,zone}` w obrębie fixture. Brak tablicy jest nieznaną dostępnością; `[]` oznacza znany brak dostępności.

Operacja: `{id, label, batchId, nodeId, activityType, kind, parentOperationId?, sharedWorkId?, predecessors, requestedStart, readyBy?, expectedDurationMinutes?, waitWindowMinutes?, workerCount?, demands}`.

- `activityType`: `phase` lub `task`; `kind`: `active`, `passive`, `auxiliary`. Zadanie może być zagnieżdżone przez `parentOperationId` wyłącznie w pasywnej fazie tej samej partii. Ukończenie zadania nie kończy fazy.
- `predecessors`: ID operacji; zależności i rodzicielstwo nie mogą zawierać cykli. `readyBy` nie poprzedza `requestedStart`.
- Czas trwania i okno technologiczne to nieujemne ciągi dziesiętne (do 40 znaków, do 3 miejsc po kropce), w minutach. Brak pozostaje nieznany.
- `demands`: `{resourceId, quantity?, conversion?}[]`. Są zamierzeniem, nie potwierdzonym zajęciem. `conversion` opisano poniżej. Brak ilości nie jest zerowym popytem.
- `sharedWorkId` wiąże operację z jawną pulą. Deklaracje obsady operacji i podział wspólnej pracy pozostają odrębnymi miarami, nie liczbą obecnych unikalnych ludzi.

Pula pracy: `{id, label, start, end, workerCount, allocations?}`. Czas mieści się w fixture; jedna pula jest jednym wejściem nakładu. Alokacje to `{batchId, share}[]` z unikalną partią, `share` jako dziesiętny ciąg 0–1 (do 9 miejsc po kropce), sumujący się dokładnie do 1. Brak alokacji oznacza koszt nieuzgodniony, nie dwukrotne naliczenie całej puli. Przykład 30 min × 1 osoba i udziały `0.5`/`0.5` daje 15+15 osobominut. Pozostałe tablice ogranicza rozmiar i głębokość całego pliku, bez dodatkowych arbitralnych limitów liczby elementów.

### Ilości i konwersje

Surowa ilość materiału: `{value: string, unit: "g" | "kg" | "piece"}`. `value` ma do 36 znaków; gramy dopuszczają 3 miejsca po kropce, kilogramy 6, sztuki są całkowite. Nadmiarowa precyzja jest odrzucana, nie zaokrąglana. Zera są dozwolone w otwarciu, nie w transferze/stracie ani ilości zajęcia. Ilość roli ma `{value: całkowity ciąg nieujemny do 36 znaków, unit:"person"}`.

Normalizer zachowuje surową parę w `raw`, a materiał zwraca jako `{value, unit:"g"|"piece", raw}`. `0.000001 kg` i `0.001 g` dają dokładnie `0.001 g`; `0.0000001 kg` jest błędem. Normalizacja g/kg jest wymiarowa, nie stanowi uzysku. Po dokładnym przeliczeniu używany jest współdzielony schemat ilości g/szt. i arytmetyka STK. Nie zmienia się publicznego schematu inwestycyjnego kg.

Konwersja dla ograniczenia zasobu: `{from: ilośćMateriału, to: ilośćMateriału, source: tekst}`. Obie podstawy są dodatnie, po normalizacji mają różne jednostki. `from.unit` odpowiada żądanej ilości, a `to.unit` znanej pojemności. Jawnie sprzeczne jednostki są błędem. Brak konwersji przy różnych jednostkach lub brak pojemności daje niezweryfikowane ograniczenie. Nie ma konwersji osób na materiał. Transfery nie przeliczają masy na sztuki; przenoszą jedną zachowaną ilość w danym wymiarze.

## Koperta i payloady zdarzeń

Każde zdarzenie ma `{schemaVersion:1, eventId, scenarioId, batchId, type, occurredAt, recordedAt, sequence, source:"simulation", actorId?, payload}`. Dla aktywności, obsady i zasobu wymagane jest dodatkowo `activityRunId` na poziomie koperty. Dla pozostałych typów to pole jest niedozwolone.

`sequence` jest dodatnią bezpieczną liczbą całkowitą, ściśle rosnącą w tablicy (luki dozwolone). `occurredAt` jest niemalejący; remisy rozstrzyga sequence. `recordedAt` nigdy nie zmienia kolejności. Kolejność fixture nie wybiera polityki trwałego strumienia DEC-002.

| `type` | Dokładny payload | Historia / znaczenie |
|---|---|---|
| `batch_created` | `{parts: [{partId, nodeId, quantity?}]}` | Tworzy partię raz; część musi należeć do niej, otwarcie części jest jednorazowe i dotyczy korzenia bez rodziców. Brak ilości jest jawnie nieznany |
| `activity_started` | `{operationId, parentActivityRunId?, workerCount?}` | Nowe unikalne `activityRunId`; operacja tej partii uruchamia się raz. Zadanie wskazuje trwające uruchomienie właściwej fazy nadrzędnej |
| `activity_completed` | `{}` | Wymaga rozpoczętego, niezakończonego uruchomienia. Faza nie kończy się przed trwającym dzieckiem |
| `worker_count_changed` | `{workerCount}` | Wymaga trwającego uruchomienia. Zmiana jest punktem czasu: kończy poprzedni segment i rozpoczyna następny. Segmenty są półotwarte, kolejne według occurredAt/sequence, więc nie nakładają się. Pola importowanych przedziałów `start`/`end` nie są obsługiwane |
| `quantity_moved` | `{from:{partId,nodeId}, to:{partId,nodeId}, quantity, measurementWindow?}` | Dodatnia ilość, znane referencje, partie wcześniej utworzone; `batchId` koperty należy do części źródłowej |
| `loss_recorded` | `{from:{partId,nodeId}, to:{partId,nodeId}, quantity, reason, measurementWindow?}` | Jak transfer, ale cel to węzeł `waste`. Jeden debit źródła i jeden zapis w odpadzie, bez drugiego „transferu straty” |
| `resource_reserved` | `{reservationId, resourceId, quantity?, conversion?}` | Nowa unikalna tożsamość rezerwacji i trwające uruchomienie; potwierdzony fakt zajęcia, nie zamiar operacji |
| `resource_released` | `{reservationId, resourceId}` | Referencja do wcześniejszego zajęcia tego samego zasobu, uruchomienia i partii. Ponowne zgodne zwolnienie tej samej tożsamości jest idempotentne |

`measurementWindow` ma `{start,end,zone}`; brak nie uprawnia do kg/h ani szt./h. Stan obsady startowej bierze jawny `workerCount` zdarzenia, a przy jego braku deklarację operacji; brak obu pozostaje nieznany. Zmiany obsady nie dowodzą obecności unikalnych ludzi.

Bilans jest sprawdzany dokładnie dla części, węzła i jednostki. Transfer wymaga istniejącego zapasu źródła w danym wymiarze/lokalizacji; znanego zapasu nie wolno przekroczyć. Nieznana ilość otwarcia pozostaje kwalifikowana, nie jest błędem ani zerem. Zmiana części w transferze wymaga wpisu źródła w `parentPartIds` celu. Każde zadeklarowane źródło użytego złączenia musi rzeczywiście zasilić cel. Rozdzielenie zachowuje wspólny debit źródła; sumy wychodzące nie mogą przekroczyć jego zapasu. Same starty, zakończenia i krawędzie nie przenoszą materiału.

Jawne odchylenia od gotowości, poprzedników, terminów, okna technologicznego, dostępności i znanej łącznej pojemności są zachowywane z przyczyną. Nie zmieniają zapisanych czasów. Brak ilości, pojemności, dostępności, estymaty, obsady, konwersji, okna pomiaru lub alokacji nie staje się fikcyjnym zerem. Niepoprawna historia (np. koniec bez początku, obce zwolnienie, błędna genealogia lub znany ujemny bilans) odrzuca cały plik.

## Interfejs TypeScript dla konsumentów

- `schema.ts`: `flowMapFixtureSchema` jest **tylko** schematem strukturalnym; nie uprawnia do odtwarzania. `FlowMapFixtureInput` opisuje surowy JSON. `FlowMapFixture`, `FlowMapEvent`, `FlowMapQuantity`, `FlowMapTopology`, `FlowMapNode`, `FlowMapOperation`, `FlowMapResource`, `FlowMapQualification` opisują znormalizowane dane. `flowMapQuantitySchema` udostępnia dokładną normalizację; `FLOW_MAP_LIMITS` podaje granice.
- `validation.ts`: `parseFlowMapJson(string | Uint8Array)` dla lokalnego JSON i `validateFlowMapFixture(unknown)` dla autora generatora zwracają `FlowMapValidationResult`: `{success:true, fixture:ValidatedFlowMapFixture, qualifications}` albo `{success:false, errors:[{path,message}]}`. To jedyna ścieżka do markowanego, głęboko zamrożonego fixture z poprawną historią. Projekcja i geometria powinny przyjmować `ValidatedFlowMapFixture` (geometria może konsumować jego `topology` i wersję układu).
- Wynik zawiera wszystkie wejściowe kwalifikacje oraz wyprowadzone braki/odchylenia. Pola `code` nadają się do rozróżnienia braków od naruszeń, a `reason` do prezentacji. To nie statusy ani autorytet do zmiany faktów.
- Eksport późniejszej warstwy wymiany pliku musi zapisać `FlowMapFixtureInput`: dla każdej znormalizowanej ilości używa `quantity.raw`, bez wewnętrznego pola `raw`. Sam `JSON.stringify` znormalizowanego fixture **nie** jest eksportem v1. Pełny ciąg `events` jest obowiązkowy; stan odtwarzacza, czas odczytu pliku i geometria nie należą do tego formatu.

Kontrakt nie implementuje generatora, projekcji, harmonogramowania, UI, odczytu produkcji, zapisu, korekt ani przyjęcia pliku do rejestru. Syntetyczny odpowiednik manual w testach parytetu pozostaje adapterem testowym poza publicznym importem v1.
