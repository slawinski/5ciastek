<a id="connected-synthetic-scheduler-evidence"></a>
# Weryfikacja harmonogramowania na połączonych danych syntetycznych

Testy wykonano 2026-12-07 na gałęzi `feat/connected-scheduler-demo`, na podstawie wersji `4c06e04` z lokalnymi zmianami U1–U3 z [planu integracji](../plans/2026-12-07-1747-feat-connected-scheduler-demo-plan.md). Użyto Node `24.22.3`, Payload i jego adaptera SQLite w wersji `3.94.2`, istniejącego pliku blokady wersji oraz zainstalowanych zależności. Stan realizacji określa zadanie [TASK-OPT-001](../projects/optimization.md#task-opt-001).

<a id="existing-offline-proof"></a>
## Dotychczasowa weryfikacja w trybie offline

Polecenie `npm run --silent demo:constraint-scheduler -- basic` nadal zwracało `proven_optimum`, `exhausted`, `known_subset`, z zastrzeżeniem dotyczącym trybu offline i bez metadanych `connected`. [Wyniki weryfikacji offline](constraint-scheduler.md) opisano osobno. Testy jednostkowe obejmują limity przeszukiwania, sprawdzanie świadectw rozwiązania i blokowanie budowy modelu. Interfejs wiersza poleceń dla danych połączonych korzysta z tego samego kompilatora, solvera i mechanizmu weryfikacji, bez zmian ograniczeń ani funkcji celu.

<a id="new-connected-proof"></a>
## Nowa weryfikacja na połączonych danych

Uruchom `npm run --silent demo:connected-scheduler -- evidence`, aby uzyskać protokół JSON z oznaczeniem wersji. Poszczególne wbudowane warianty to `baseline`, `plan-v2`, `workforce-v2` i `both-v2`. Polecenie nie przyjmuje ścieżek, adresów URL, surowych identyfikatorów, danych logowania ani importu danych. Każde wywołanie wykonuje migrację własnego, prywatnego, jednorazowego pliku SQLite. Wariant `evidence` wykonuje cztery próby z poniższej tabeli na **tym samym** pliku (w tym próbę powtórną), a następnie sprawdza przypadki odmowy dostępu.

W tym przebiegu rekordy nadrzędne miały klucze `synthetic-plan` i `synthetic-workforce`. W obu przypadkach wersje 1 i 2 miały odpowiednio identyfikatory `1` i `2`. We wszystkich czterech próbach wykorzystano publikacje receptur chleba `(1, 1:1)` i bułek `(2, 2:1)` oraz `synthetic-process@1`. Założenia dotyczące pracy określał zestaw `connected-synthetic-rest-and-extra@1` dla WRK v1 i `@2` dla WRK v2; v2 nie dodaje domyślnie żadnych okresów dodatkowej pracy ani odpoczynku dla `baker-b`. W tym przebiegu dla wersji `1` aktualne pozostały zatwierdzenie PLN `1` i publikacja WRK `1`. Jawnie wybraną v2 oznaczono jako `draft_variant`, a nie jako wersję aktualną. Wariant `both-v2` niezależnie zwrócił oba oznaczenia wersji roboczych.

| Przypadek | PLN / WRK | Termin dla bułek w Warszawie (w nawiasie UTC, 8 grudnia) | Godzina zakończenia produkcji bułek w Warszawie | Osoba formująca | Minuty opóźnienia / dodatkowe osobominuty | Identyfikator danych wejściowych | Węzły |
|---|---|---|---|---|---|---|---:|
| Wariant bazowy | 1 / 1 | 07:00 (06:00Z) | 07:00 | `baker-a` | 0 / 0 | `8c6f8e78d42d49f4d324637f8acacfef689e0759051813fbaeae908f3029d994` | 152 |
| Zmieniony PLN | 2 / 1 | 06:55 (05:55Z) | 07:00 | `baker-a` | 5 / 0 | `9da91994d59a2dc7437f611b6e0fcab37c637691dbf9b41fb69954dd2ee4bd3d` | 152 |
| Zmieniony WRK | 1 / 2 | 07:00 (06:00Z) | 07:00 | `baker-b` | 0 / 0 | `45fd6bdd945091e64abed03c5fc4a19e3827f6486f84a45e9fb6caf8ae91dfaa` | 159 |
| Powtórzenie | 1 / 1 | 07:00 (06:00Z) | 07:00 | `baker-a` | 0 / 0 | Jak w wariancie bazowym | 152 |

W każdym przypadku uzyskano funkcję celu v1, wynik `proven_optimum`, dowód `optimality`, przyczynę zatrzymania `exhausted` i zakres `known_subset`. Nadal brakowało przedziału dopuszczalnego oczekiwania na wypiek chleba. Test integracyjny SQLite zestawił faktycznie zapisany termin i płatną przerwę 06:20–06:40 ze zmienionym wynikiem i świadectwem przydziału pracy. Sprawdził również dwa wsady chleba po 12 sztuk, 15-minutowe przygotowanie, nieprzerwaną rezerwację chłodni od 20:00 do 06:00 bez naliczania pracy podczas biernego oczekiwania oraz osobną obsadę składania ciasta. Zapisany grafik z nieznanymi kwalifikacjami i dostępnością nie został utożsamiony z potwierdzoną nieobecnością: wynikiem było `not_evaluated` bez propozycji harmonogramu. Po zastąpieniu zatwierdzenia PLN nowszym i anulowaniu publikacji WRK podczas przygotowania testu kompilacja v1/v1 nadal dawała ten sam identyfikator danych wejściowych. Wybrane wersje oznaczono jako historyczne, a po anulowaniu publikacji grafik nie miał oficjalnej wersji.

Interfejs wiersza poleceń nie zwrócił raportu ani dla sesji anonimowej, ani dla sesji piekarza będącego właścicielem planu. W teście integracyjnym próba kontrolna potwierdziła dostęp piekarza do PLN, a osobne sprawdzenie — odmowę dostępu do WRK. Inny właściciel, któremu obniżono uprawnienia, mógł odczytać publiczny plan kontrolny, ale nie plan innego właściciela ani publiczną v1 własnego planu, którego wersje miały różną widoczność. Obie próby odczytu PLN zakończyły się odmową jeszcze przed sprawdzeniem WRK. Nieprawidłowe sesje i niezgodne wskazania rekordu nadrzędnego, identyfikatora, wersji lub publikacji również powodowały błędy bez ujawniania szczegółów. Test śledzący wywołania potwierdził, że w razie błędu solver nie jest uruchamiany. Żaden dozwolony odczyt nie opierał się na tożsamości innego użytkownika ani na treści źródła pobranej z zestawu danych testowych.

Za pomocą niezależnego połączenia SQLite porównano uporządkowane, kompletne wiersze `publications`, `plan_revisions`, `plan_revisions_rels`, `plan_approvals`, `workforce_plan_versions` i `workforce_publications` przed obliczeniami i próbami zakończonymi odmową oraz po nich. Wiersze się nie zmieniły. Porównanie nie obejmowało tworzenia kont, logowania, zapisu danych testowych ani przygotowania testów cyklu życia; propozycje harmonogramów nie są zapisywane. Testy interfejsu wiersza poleceń sprawdziły bajt po bajcie kontrolną bazę otaczającego środowiska, odrzucenie zewnętrznych wyborów przed przygotowaniem testu, wykrycie niezgodności z istniejącym plikiem SQLite pod zapamiętaną, faktycznie używaną ścieżką adaptera oraz usuwanie danych tymczasowych zarówno po powodzeniu, jak i po błędzie wykonania.

<a id="executed-checks"></a>
### Wykonane kontrole

| Polecenie | Zaobserwowany wynik |
|---|---|
| `NODE_ENV=test node --import tsx --test src/tests/connected-scheduler.integration.test.ts` | 2 testy zakończone powodzeniem |
| `npm run --silent demo:connected-scheduler -- evidence` | Cztery sprawdzone protokoły, dwie odmowy bez raportu, rekordy biznesowe bez zmian |
| `npm run --silent demo:connected-scheduler -- both-v2` | Dokładnie wskazane wersje v2/v2, oba oznaczenia wersji roboczej i pięć minut opóźnienia |
| `npm run --silent demo:constraint-scheduler -- basic` | Zachowane działanie interfejsu wiersza poleceń w trybie offline |
| `npm run test:integration` | 45 testów zakończonych powodzeniem, w tym zestawy PLN i WRK |
| `npm run test` | W ostatnim powtórzeniu zaliczono 673 testy w 96 plikach. We wcześniejszych przebiegach podczas równoległej weryfikacji dwukrotnie przekroczono limit czasu w niezwiązanych testach interfejsu B2B/FlowMap i raz nie powiodła się asercja dotycząca fokusu w historii zapotrzebowania. Po ponowieniu testy te przeszły bez zmian. |
| `npm run typecheck`; `npm run lint` | Obie kontrole zakończone powodzeniem |

<a id="untested-release-concerns"></a>
## Kwestie niesprawdzone przed wydaniem

Weryfikacja dotyczy lokalnego interfejsu wiersza poleceń na danych syntetycznych. Nie obejmuje ścieżki HTTP w zbudowanej aplikacji ani obsługi w przeglądarce. Nie sprawdzono rzeczywistych kont, pracy w warunkach produkcyjnych, równoczesnych zapisów do źródeł, certyfikacji odtwarzania ani CI i ochrony gałęzi. Niezmienne wskazania wersji odczytywano niezależnie w środowisku bez konkurencyjnego zapisu do źródeł. Nie dowodzi to atomowego odczytu wskazań aktualnych wersji z wielu usług. Sprawdzona propozycja harmonogramu nie jest zatwierdzeniem, ewidencją obecności, obserwacją zajętości zasobu ani dowodem wykonalności planu w rzeczywistym dniu pracy. Nie podjęto decyzji dotyczących płac, kwestii prawnych, bezpieczeństwa żywności, zasad rejestrowania zdarzeń ani dopuszczenia rzeczywistych danych.
