<a id="synthetic-constraint-scheduler--local-verification"></a>
# Harmonogramowanie z ograniczeniami na danych syntetycznych — weryfikacja lokalna

Weryfikacja: **2026-12-07**, macOS, Node **24.22.3** (`.node-version`), npm **11.6.0**. Testy wykonano na gałęzi `feat/constraint-scheduler` przy HEAD **`0fdebff6b0e48e0cfa2d9b654de35b765d225e50`** z lokalnymi, niezatwierdzonymi w Git zmianami U3 (program uruchomieniowy, raport i testy). Sam wskazany commit obejmuje U1/U2, bez U3. Zakres: część [TASK-OPT-001](../projects/optimization.md#task-opt-001) działająca bez połączenia z usługami, [OPT-AC-001–005](../specs/optimization.md#opt-ac-001), zgodnie z [planem harmonogramowania](../plans/2026-12-07-1322-feat-synthetic-constraint-scheduler-plan.md).

<a id="run-and-interpret-a-receipt"></a>
## Jak uruchomić obliczenia i odczytać raport

```sh
npm run --silent demo:constraint-scheduler -- basic
npm run --silent demo:constraint-scheduler -- impossible-cutoff
```

Program przyjmuje dokładnie jeden identyfikator spośród dołączonych przypadków. Dla poprawnego wyniku dziedzinowego wypisuje jeden raport JSON z oznaczeniem wersji, statusem i objaśnieniami po polsku, po czym kończy pracę z kodem 0. Dotyczy to również wyników `infeasible`, `unresolved` i `not_evaluated`. Przy błędnym wywołaniu program kończy pracę z kodem 2, wypisując instrukcję użycia na stderr, bez raportu. Błąd walidacji dołączonych danych (`invalid`) lub rozbieżność z niezależnym weryfikatorem (`engine_error`) oznacza niepowodzenie (kod 1), bez propozycji harmonogramu ani dowodu.

- G1: terminów nieprzekraczalnych trzeba dotrzymać. Funkcja celu v1 minimalizuje najpierw sumę dodatnich opóźnień względem terminów miękkich w zadeklarowanych punktach zakończenia, a następnie liczbę osobominut przydzielonych w dopuszczonych przedziałach dodatkowych. Model nie zakłada innej dodatkowej pracy ani trzeciego kryterium. G2: dokładne przeszukiwanie siatki minutowej bez zewnętrznych zależności, z niezależnym sprawdzeniem znalezionego rozwiązania. Limity: **100,000 węzłów lub 2,000 ms**; decyduje limit osiągnięty jako pierwszy. Zmierzony czas przeszukiwania nie gwarantuje ukończenia obliczeń ani nie określa czasu wykonania całego polecenia CLI.
- Model obejmuje jeden piec, jeden zasób chłodniczy, do dwóch symulowanych pracowników, dwa produkty, najwyżej 12 operacji po rozwinięciu (w tym przezbrojenia) oraz 2,160 minut od początku harmonogramu. Dane testowe obejmują okres **od 2026-12-07 00:00 do 2026-12-08 12:00**, `Europe/Warsaw`, `+01:00`. Przedziały są lewostronnie domknięte i prawostronnie otwarte. Dla każdego czasu raport podaje minuty od początku, znacznik UTC i czas lokalny. Dowód nie obejmuje innych sposobów podziału partii.
- `status` i `proof` opisują wynik przeszukiwania i jego uzasadnienie; `coverage` osobno wymienia brakujące ograniczenia i ich źródła. `complete` oznacza brak luk w danych w zadeklarowanym zakresie przypadku testowego; nie oznacza, że przerwane przeszukiwanie cokolwiek udowodniło. Przy `known_subset` wymienione ograniczenia pozostają poza modelem nawet po wyczerpaniu przestrzeni poszukiwań. `not_checked` nie rozstrzyga o wykonalności. Raport o niewykonalności przypisuje ją wyłącznie konfliktom potwierdzonym niezależnie; niepowodzenie w jednej gałęzi przeszukiwania nie jest podawane jako przyczyna niewykonalności.
- `inputId` to skrót skompilowanej projekcji i brakujących ograniczeń. Gdy nie można zbudować modelu, do obliczenia skrótu służą dostępne odwołania do konkretnych wersji, kontekst i wykaz braków. `resultId` identyfikuje treść wyniku (w tym przyczynę zatrzymania), niezależnie od zmierzonego czasu i statystyk węzłów. Żaden identyfikator nie oznacza zapisanego uruchomienia. Dla `basic` powtórzenie dało oba identyfikatory takie same pomimo innego zmierzonego czasu; dla `revised` oba były inne przy tej samej funkcji celu v1. CLI nie przyjmuje pliku wejściowego, adresu URL ani danych logowania i nie umożliwia zapisu w aplikacji.

<a id="executed-package-runner-results"></a>
## Wyniki uruchomienia polecenia z pakietu

Wszystkie dziesięć przypadków uruchomiono powyższym poleceniem na wskazanej wersji środowiska. W każdym przypadku kod zakończenia wyniósł 0. Znak `—` oznacza, że **nie uruchomiono przeszukiwania**, a nie że odwiedzono zero węzłów. Podane czasy przeszukiwania to zaokrąglone wyniki tego pomiaru.

| Przypadek | Status / zakres | Przyczyna zatrzymania | Węzły / ms | Ustalenia |
|---|---|---|---:|---|
| `basic` | `proven_optimum` / `known_subset` | `exhausted` | 152 / 1.26 | Wynik (0, 0); pominięte okno oczekiwania `bread-bake`, `synthetic-process` v1 |
| `revised` | `proven_optimum` / `complete` | `exhausted` | 313 / 1.57 | PLN 102 v2 / WRK 202 v2, podane okno oczekiwania, wynik (0, 0) |
| `impossible-cutoff` | `infeasible` / `complete` | `exhausted` | 146 / 0.76 | `rolls-bake/1` może zakończyć się najwcześniej o 07:01, po nieprzekraczalnym terminie 07:00 z `synthetic-plan/101` v1 |
| `missing-capacity` | `not_evaluated` / `not_checked` | — | — | Brak danych o pojemności `oven` uniemożliwia zbudowanie modelu |
| `missing-transition` | `not_evaluated` / `not_checked` | — | — | Brak danych o przejściu `oven` z 240 do 180°C uniemożliwia zbudowanie modelu |
| `fixed-overlap` | `infeasible` / `complete` | `exhausted` | 146 / 2.19 | Formowanie obu wyrobów przypada na 06:00–06:20; tylko `baker-a` ma kwalifikacje i jest dostępny |
| `unqualified-overlap` | `infeasible` / `complete` | `exhausted` | 151 / 34.67 | Drugi pracownik bez wymaganej umiejętności nie rozwiązuje tego konfliktu |
| `qualified-overlap` | `proven_optimum` / `complete` | `exhausted` | 313 / 1.62 | Dwóch wykwalifikowanych pracowników może wykonać obie operacje formowania; wynik (0, 0) |
| `wait-window` | `infeasible` / `complete` | `exhausted` | 297 / 0.88 | Czas oczekiwania na `rolls-bake/1` wynosi 45 min przy limicie 30 min podanym w źródle |
| `extra-block` | `proven_optimum` / `complete` | `exhausted` | 156 / 14.82 | Wynik: 60 min opóźnienia względem terminów miękkich, 30 dodatkowych osobominut |

W `basic` przypięto PLN **101 v1**, WRK **201 v1**, receptury **301 / `bread:1`** i **302 / `rolls:1`**, `synthetic-process` v1 oraz `synthetic-rest-and-extra` v1. W raporcie przewidziano dwa wsady po 12 bochenków w temperaturze 240°C przy pojemności pieca 20 sztuk oraz zarezerwowano piec na 15 minut w godzinach 06:40–06:55 przed wsadem bułek w temperaturze 180°C. Jedno miejsce w chłodni zarezerwowano nieprzerwanie od 20:00 do 06:00 następnego dnia, bez naliczania pracy podczas biernego chłodzenia. Na składanie ciasta przydzielono pracownika na 5 minut; łączny nakład pracy wyniósł 50 osobominut. Przy powtórzeniu dane wejściowe i wynik pozostały takie same (początki identyfikatorów: `68a1c545` i `88e7c41a`); w `revised` identyfikatory zaczynały się od `705861d2` i `015c1626`.

Brak argumentu, błędny identyfikator, ścieżka, adres URL oraz nadmiarowe argumenty za każdym razem skutkowały kodem 2 i pustym stdout. W żadnym uruchomieniu CLI nie osiągnięto rzeczywistego limitu przeszukiwania. Wymuszone zatrzymania w testach sprawdzają znaczenie zwracanych wyników, a nie wydajność.

<a id="executed-checks-and-unverified-gates"></a>
## Wykonane kontrole i otwarte kryteria weryfikacji

| Kontrola | Wynik |
|---|---|
| `npm run test` | **672 testy zakończone powodzeniem w 96 plikach** przy osobnym powtórnym uruchomieniu. Podczas pierwszego uruchomienia, równolegle z lintem, kontrolą typów i CLI, nie powiodła się asercja dotycząca fokusu w DEM, a test B2B przekroczył limit 5 s. Oba testy przeszły przy powtórzeniu bez zmian. |
| `npm run test -- src/features/optimization src/tests/constraint-scheduler-cli.test.ts` | **42 testy zakończone powodzeniem w 4 plikach**. Niezmienione zestawy testów modelu i algorytmu obejmują porównanie z osobnym algorytmem wzorcowym wyczerpującym wszystkie możliwości, deterministyczne zatrzymania oraz niezależną weryfikację. 13 nowych testów obejmuje odwzorowanie wyników w raporcie i rzeczywisty punkt wejścia. Przed implementacją ten zestaw nie przechodził z powodu braku modułu raportu i punktu wejścia CLI. |
| `npm run lint`, `npm run typecheck` | Obie kontrole zakończyły się powodzeniem. |
| `npm run --silent demo:constraint-scheduler -- <case>` | Wyniki podano wyżej; uwzględniają powtórzenie i błędne wywołania. |

Nie zmieniono wspólnych funkcji pomocniczych PRC; istniejące testy PRC uruchomiono w ramach pełnego zestawu. Nie sprawdzono usług PLN/WRK i ich autoryzacji w działającej integracji, integracji z bazą ani stanu bazy przed i po uruchomieniu. Nie wykonano testów w przeglądarce, kompilacji produkcyjnej ani weryfikacji wydania. CLI korzysta z dołączonych projekcji, bez połączenia z usługami. Rezerwacje są propozycjami, nie pomiarami zajętości. Otwarte pozostają demonstracja ze zintegrowanymi usługami, zebranie i ocena danych z rzeczywistego dnia pracy oraz mające zastosowanie [ASS-006](../projects/engineering-assurance.md#task-ass-006) i [dopuszczenie zmiany do wydania](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania).
