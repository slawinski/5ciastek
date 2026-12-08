# MAP — Mapa, demo i aktualność

[Specyfikacja MAP](../specs/flow-map-demo.md) opisuje widok przepływu. Zdarzenia pochodzą z EVT, a reguły procesu, zapasów i kosztów z PRC, STK i ECO. Geometria wyznacza położenie elementów widoku. Obowiązują [wspólne zasady opisu zadań i dowodów](README.md#task-contract).

### TASK-MAP-001

**Cel/przepływ:** demonstrator wybiera A/B/C/D i ziarno generatora, uruchamia przebieg, zatrzymuje go pauzą, wykonuje krok lub restart oraz pobiera i otwiera wersjonowany JSON. Zestaw testowy → geometria → jeden renderer i lista pokazują etapy, rozgałęzienia i transfery potwierdzone w danych. Pełny przepływ testowy obejmuje razem sterowanie, jedną geometrię oraz dostępny renderer i listę, nie sam UI. Backend danych rzeczywistych nie jest potrzebny.

**Zakres wymagań:** MAP-REQ-001–011, MAP-REQ-014, MAP-REQ-016–017 / MAP-AC-001–010, MAP-AC-013, MAP-AC-015; PRC-REQ-001–005, PRC-REQ-007, STK-REQ-001, ECO-REQ-001 jako wspólne kontrakty. Wejścia: wersjonowany uporządkowany zestaw testowy, ziarno generatora lub jawne zdarzenia, stabilne identyfikatory i jednostki. Bez rzeczywistych identyfikatorów i zapisów produkcyjnych, solvera, przeciągania i upuszczania, fizycznych tras i własnego silnika produkcji; biblioteka grafu opcjonalna.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [EVT-REQ-001](../specs/production-records.md#evt-req-001), [EVT-REQ-009](../specs/production-records.md#evt-req-009), [PRC-REQ-001](../specs/process-execution.md#prc-req-001) | Znormalizowana projekcja, nie wymaganie trwałego producenta ani rozstrzygnięcia DEC | start |
| optional-adapter | [TASK-MAP-002](#task-map-002), [OPT-REQ-007](../specs/optimization.md#opt-req-007) | Dane rzeczywiste i planowane obciążenie nie blokują demo | demonstration |
| release-gate | [TASK-REC-007](recipes.md#task-rec-007), [TASK-ASS-006](engineering-assurance.md#task-ass-006) | Izolacja demo, oznaczenie źródła, dowody UI i braku fikcyjnego ruchu | release |

**Stan:** in-progress. **Warunki decyzyjne:** zastosowano przyjętą precyzję DEC-001; przyjęta DEC-002 dotyczy trwałego źródła, nie zestawu demonstracyjnego. **Gotowość:** U1–U6 dostarczają izolowane A/B/C/D, projekcję, odtwarzanie, dwa szablony, SVG/listę i lokalny JSON; U7 dostarcza wstępne dowody integracyjne i produkcyjnego HTTP. Brak pełnego dowodu przeglądarkowego, przeglądu i CI — zadanie nie jest ukończone. **Dowody:** wykonano 117 testów MAP w 14 plikach oraz 4 testy izolacji i środowiska testowego; produkcyjny HTTP potwierdził widok SYMULACJA dostępny bez logowania, wersję, sterowanie, 15 zasobów i odmowy/pusty zakres chronionych API bez ujawnienia prywatnej receptury. Niezależny proces potwierdził niezmienność niepustej chronionej bazy syntetycznej; sprawdzono cykl zatrzymania hold bez interakcji przeglądarki. Host przekazał wyniki pełnego zestawu 447 testów w 71 plikach, analizy statycznej, kontroli typów i wcześniejszego zbudowania aktualnej wersji U6; nie są to próby powtórzone przez proces roboczy ani dowód CI. Do wykonania pozostaje macierz przeglądarkowa: pobranie/otwarcie JSON, rzeczywiste sterowanie i eksploracja, obsługa klawiaturą i widoczność fokusu, telefon/tablet/200%, ruch i sieć oraz odczyt bazy po tych interakcjach. [Wyniki wszystkich AC i źródła dowodów](../verification/flow-map.md), [architektura i polecenia hold](../architecture/flow-map.md). Klauzule LIVE, autoryzacji rzeczywistego źródła i trwałego REPLAY pozostają poza tym wycinkiem, nie jako zaliczone. Brak zgody na dane rzeczywiste i twierdzeń o ROI.

### TASK-MAP-002

**Cel/przepływ:** uprawniony użytkownik wybiera rzeczywiste źródło, odczytuje fakty, aktualność i agregaty dla określonego zakresu, traci połączenie, widzi historyczny obraz stanu ze znacznikiem czasu i wraca bez podwójnego transferu. Rozróżnia deklarowaną obsadę, unikalne osoby, maszyny i opóźnienia zależne od planu.

**Zakres wymagań:** MAP-REQ-003, MAP-REQ-007–008, MAP-REQ-010–017 / MAP-AC-003, MAP-AC-007–015. Wejścia: interwał odświeżania i próg nieaktualności jawne u adaptera; potwierdzenie źródła nie jest wiekiem zdarzenia. Plan i wersja są potrzebne tylko do porównania opóźnień. Bez obowiązku SSE/WebSocket, tożsamości lub kamery ani nieudowodnionej telemetrii.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-MAP-001](#task-map-001), [TASK-OBS-001](production-recording.md#task-obs-001) | Istniejący renderer i źródło rzeczywistych aktywności | demonstration |
| implementation-prerequisite | [TASK-OBS-003](production-recording.md#task-obs-003) | Tylko twierdzenia o rzeczywistych ilościach, transferach i stratach | demonstration |
| implementation-prerequisite | [TASK-OBS-004](production-recording.md#task-obs-004) | Tylko twierdzenia o rzeczywistym zajęciu maszyn | demonstration |
| implementation-prerequisite | [TASK-OBS-002](production-recording.md#task-obs-002) | Tylko odbiorca skorygowanej historii | demonstration |
| optional-adapter | [PLN-REQ-001](../specs/production-plans.md#pln-req-001), [WRK-REQ-012](../specs/workforce.md#wrk-req-012), [OPT-REQ-007](../specs/optimization.md#opt-req-007) | Opóźnienia, unikalne osoby i planowane obciążenie wymagają tylko swoich źródeł, nie anonimowego wariantu podstawowego | demonstration |
| release-gate | [TASK-ASS-004](engineering-assurance.md#task-ass-004), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | P1 oraz prywatność i dostęp we właściwym zakresie | release |

**Stan:** not-started. **Warunek decyzyjny:** DEC-002 przyjęta dla trwałej kolejności i wznowienia. **Gotowość:** nadal potrzebne działające źródła EVT i adapter LIVE; demo nie dowodzi gotowości do danych rzeczywistych. **Dowody:** 4 h fermentacji z poprawnym sprawdzeniem źródła zachowuje aktualność, błąd jest widoczny od razu, przekroczenie progu oznacza nieaktualność, pauza demo nie oznacza awarii. Wznowienie nie pokazuje części polecenia ani nie odtwarza transferu T ponownie; start nie oznacza transferu ani zajęcia pieca. 1+1 anonimowych deklaracji nie oznacza 2 unikalnych osób; brak planu nie oznacza 0 opóźnienia, brak alokacji nie daje dokładnych kosztów, odmowa dostępu do źródła nie ujawnia danych. Dowody: brak.

### TASK-MAP-003

**Cel/przepływ:** uprawniony użytkownik wybiera historyczną zmianę lub okres i odtwarza je tylko do odczytu w tym samym rendererze i listach z historyczną etykietą, bez zmiany źródła i nigdy jako LIVE.

**Zakres wymagań:** MAP-REQ-018 / MAP-AC-016. Wejścia: zapisana historia, projekcja, wersja i okres; nie jest to obowiązkowa bramka wcześniejszego MVP.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-MAP-001](#task-map-001), [TASK-OBS-002](production-recording.md#task-obs-002) | Istniejący renderer i odtwarzalna zapisana lub skorygowana historia; tryb danych rzeczywistych na bieżąco nie jest potrzebny | demonstration |
| release-gate | [TASK-ASS-005](engineering-assurance.md#task-ass-005), [EVT-REQ-009](../specs/production-records.md#evt-req-009) | Dostęp do historii, retencja i brak modyfikacji źródła | release |

**Stan:** not-started. **Warunek decyzyjny:** DEC-002 przyjęta dla trwałego odtwarzania. **Gotowość:** nadal potrzebna odtwarzalna historia EVT. **Dowody:** ta sama projekcja historyczna z pełnych poleceń zakładu, tylko odczyt i widoczny okres; ponowne otwarcie nie wywołuje ruchów, brak uprawnień skutkuje odmową dostępu. Dowody: brak.
