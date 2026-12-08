<a id="synthetic-flow-map"></a>
# Mapa procesu na danych syntetycznych

<a id="authority-and-boundary"></a>
## Zakres i podział odpowiedzialności

Publiczna strona `/flow-map` pokazuje przebieg produkcji wyłącznie na danych syntetycznych ([TASK-MAP-001](../projects/flow-map.md#task-map-001)). [MAP](../specs/flow-map-demo.md) określa sposób prezentacji; reguły dziedzinowe pozostają w EVT/PRC/STK/ECO. R1–R9 i KTD1–KTD7 opisuje [plan implementacji](../plans/2026-12-04-1446-feat-deterministic-flow-map-plan.md). Wykonane próby opisano w [wynikach weryfikacji](../verification/flow-map.md).

Konto nie jest potrzebne. Strona serwerowa przekazuje obsługę komponentowi `FlowMapWorkspace` w istniejącym szkielecie aplikacji. Ani moduł trasy, ani obszar roboczy nie importują Payload, nie odczytują chronionych receptur, nie wywołują akcji serwerowych, nie przesyłają plików na serwer ani nie dodają danych testowych do kolekcji. Etykieta w nawigacji brzmi „Mapa procesu — demo”. Wszystkie identyfikatory danych testowych mają prefiks `sim:map:`, a ich źródło to `simulation`. Pochodzenie danych jest stale oznaczone etykietą **SYMULACJA**. Nie importuj rzeczywistych danych firmowych ani osobowych.

<a id="data-flow"></a>
## Przepływ danych

1. `fixtures.ts` tworzy wersjonowane zdarzenia A/B/C/D na podstawie ziarna typu uint32; alternatywnie przeglądarka odczytuje jawnie wskazany lokalny plik JSON.
2. Przed zastąpieniem danych `schema.ts` i `validation.ts` sprawdzają zgodność z [formatem fixture-v1](../formats/flow-map-fixture-v1.md), poprawność odwołań i historii oraz limity danych wejściowych. Nieobsługiwane korekty są odrzucane w całości.
3. `playbackMachine.ts` i `clock.ts` odpowiadają za kolejne początkowe fragmenty uporządkowanej sekwencji zdarzeń, czas wirtualny, stany odtwarzania (gotowość, odtwarzanie, pauza, koniec), prędkości 1×/60× oraz anulowanie. Jeden krok przetwarza dokładnie jedno zdarzenie, nawet gdy kilka ma ten sam znacznik czasu. W końcowym okresie oczekiwania czas może płynąć bez dodawania fikcyjnych zdarzeń.
4. `projection.ts` odtwarza fakty; `selectors.ts` wybiera z tej samej projekcji dane dla mapy, listy, szczegółów, historii i podsumowań. Ruch można zaznaczyć tylko na podstawie jawnego zapisu przesunięcia lub straty. Brak danych o ilości, zdolności produkcyjnej, okresie pomiaru lub alokacji pozostaje oznaczony jako brak danych, a nie zero. Anonimowa obsada nie pozwala ustalić liczby różnych osób obecnych w pracy.
5. `geometry.ts` korzysta wyłącznie z topologii, wersji i szablonu. Natywne SVG i natywne kontrolki HTML używają tej samej stałej geometrii `rows-v1` / `columns-v1`. Powiększanie, przesuwanie i dopasowywanie widoku oraz filtrowanie nie zmieniają faktów produkcyjnych. Za czas trwania efektów wizualnych osobno odpowiada `TransferOverlay`.

Granicę zaufania przy imporcie wyznacza lokalny plik JSON w UTF-8. Limity to 1 MiB, głębokość 16, 64 węzły, 128 krawędzi, 16 partii, 5000 zdarzeń i przedział 31 dni. Wymagane są ściśle określone wersje i struktury obiektów, syntetyczne identyfikatory, porządek chronologiczny, bezpieczne wartości i poprawne historie. Kod nie jest wykonywany, a importowane etykiety nie są interpretowane jako HTML. Po błędzie odczytu poprzednia symulacja pozostaje wstrzymana i można ją wznowić. Znaczniki generacji zapobiegają zastąpieniu nowszego wyboru wynikiem wcześniejszego odczytu.

Eksport obejmuje całą wygenerowaną historię zdarzeń, oryginalne jednostki ilości i wybrany szablon. Po ponownym otwarciu odtwarzanie zaczyna się w ustalonym punkcie początkowym, a nie od zapisanej pozycji. Metadane ziarna nigdy nie służą do ponownego generowania zaimportowanej tablicy zdarzeń. Dane odzyskuje się przez eksport i ponowny import lokalnego pliku JSON. **Nie ma kolekcji MAP, migracji, trwałych tabel EVT, zmian okresu przechowywania, automatycznego zapisu w localStorage ani osobnej procedury tworzenia kopii zapasowych tej funkcji**. DEC-002 pozostaje otwarta w kwestii kolejności, współbieżności i odtwarzania trwale zapisanego strumienia. Obowiązuje precyzja przyjęta w DEC-001; jej zakresu nie rozszerzono. Tryb LIVE i trwały tryb REPLAY należą do TASK-MAP-002/003. Demonstracja nie pozwala wyciągać wniosków o rzeczywistym wykorzystaniu ani o zwrocie z inwestycji.

<a id="verification-commands"></a>
## Polecenia weryfikacyjne

Użyj przewidzianej w repozytorium wersji Node 24 i zależności zainstalowanych zgodnie z plikiem blokady. Testy integracyjne nie wymagają kompilacji `.next`:

```sh
NODE_ENV=test node --import tsx --test src/tests/flow-map-isolation.integration.test.ts
npx vitest run src/features/flow-map
```

Najpierw zbuduj aplikację z aktualnych źródeł w standardowym, jawnie skonfigurowanym środowisku kompilacji. Test podstawowy **nie buduje aplikacji**, nie sprawdza aktualności kompilacji względem czystego drzewa roboczego, nie naprawia informacji o pochodzeniu danych B2B ani nie podłącza się do działającej usługi:

```sh
npm run test:map:production
MAP_BROWSER=1 npm run test:map:production
```

Port 3193 musi być wolny. Skrypt testowy rezerwuje port na interfejsie pętli zwrotnej przed utworzeniem bazy i migracją. Zwalnia rezerwację tuż przed uruchomieniem własnego procesu potomnego Next, czeka na sygnał gotowości właśnie tego procesu i sprawdza jego stan przed wysłaniem żądań. Jeśli w międzyczasie inny proces zajmie port, uruchomienie zakończy się błędem bez zastępczej próby połączenia HTTP. Brak kompilacji, błąd uruchomienia lub zajęty port przerywają test. Test HTTP potwierdza jedynie obecność etykiet, wersji i szkieletu kontrolek w HTML z serwera, lokalne dostarczanie JS/CSS oraz odmowę anonimowego dostępu do chronionego API lub pusty wynik odczytu. Nie weryfikuje interakcji po stronie klienta ani ruchu sieciowego przeglądarki.

Każde uruchomienie tworzy w systemowym katalogu tymczasowym wyłącznie katalog `5ciastek-map-smoke-*`, generuje `PAYLOAD_SECRET`, wskazuje i potwierdza własną jednorazową bazę SQLite oraz wykonuje istniejące migracje. Przez istniejącą, chronioną ścieżkę dziedzinową wprowadza syntetyczne dane: administratora, składnik, prywatną recepturę i niezmienną publikację. Nie wypisuje danych logowania ani treści danych kontaktowych. Utrwala stan odniesienia w pliku `baseline.json` z uprawnieniami 0600. Plik zawiera rejestr tabel i schematów oraz dokładne liczby wierszy i skróty pełnych wierszy w postaci kanonicznej dla każdej tabeli poza `payload_*` i `sqlite_*`. Obejmuje użytkowników, rekordy podrzędne i historię receptur, wszystkie istniejące tabele rewizji i potwierdzeń dziedzinowych, a także puste tabele. Prywatny skrót uwzględnia kolumny uwierzytelniania; ich zawartość nigdy nie trafia do dziennika. Wiersze infrastruktury Payload są pomijane, ponieważ mogą się zmieniać w trakcie prawidłowej pracy; rejestr tabel nadal podlega kontroli. Stan odniesienia nie ogranicza się do sprawdzenia, czy tabele są puste, ani nie stanowi nowego trwałego rejestru zdarzeń.

<a id="browser-hold-and-independent-readback"></a>
### Pozostawienie serwera do prób w przeglądarce i niezależny odczyt kontrolny

Przy ustawieniu `MAP_BROWSER=1` skrypt wypisuje `BROWSER_READY http://127.0.0.1:3193/flow-map ownerPid=<pid> serverPid=<pid> baselineReceipt=<temp-path>`. Logowanie nie jest potrzebne. Pozostaw polecenie uruchomione na czas wykonywania i dokumentowania na hoście [zestawu prób w przeglądarce](../verification/flow-map.md#browser-matrix). Zapisuj tylko materiały z ekranu, sieci i konsoli w granicach syntetycznego testu. Nigdy nie zapisuj prywatnego pliku potwierdzenia ani danych środowiska.

Po zakończeniu prób w przeglądarce wykonaj `kill -TERM <ownerPid>` (użyj wyświetlonego PID procesu sterującego testem, **nie** procesu pośredniczącego npm ani procesu Next). Proces sterujący zatrzymuje proces potomny Next i czeka na jego zakończenie, a następnie uruchamia **nowy, osobny proces**, który niezależnie odczytuje stan bazy SQLite i porównuje go ze stanem odniesienia. Dopiero po potwierdzeniu zgodności skrypt wypisuje końcowe PASS. Usuwa wyłącznie utworzony przez siebie katalog tymczasowy. Nieudana kontrola kończy się kodem różnym od zera i nie oznacza zaliczenia prób w przeglądarce. SIGINT uruchamia tę samą procedurę. Do zwykłego zakończenia nie używaj SIGKILL: pomija odczyt kontrolny i sprzątanie. W normalnym przebiegu test celowo nie pozostawia żadnego działającego procesu.

Aby dodatkowo sprawdzić bazę w trybie tylko do odczytu, gdy serwer nadal działa, ustal ścieżkę bazy na podstawie wyświetlonego katalogu pliku potwierdzenia i wykonaj:

```sh
DATABASE_URI="file:<printed-temp-directory>/smoke.db" \
CONFIRM_DATABASE_URI="file:<printed-temp-directory>/smoke.db" \
node --import tsx src/tests/fixtures/flow-map-smoke.ts check
```

Ta kontrola nie wymaga sekretu, logowania ani ciasteczka przeglądarki. Zwraca wyłącznie informację o zgodności, bez wierszy i skrótów. Rozstrzygająca kontrola po próbach w przeglądarce nadal odbywa się **po** zatrzymaniu procesu potomnego; sprawdzenie równoległe jej nie zastępuje. Plik potwierdzenia jest tymczasowy i zostaje usunięty przy normalnym zakończeniu. Zachowaj zatem pozbawione danych wrażliwych metadane wyniku PASS, kompilacji i źródeł oraz zapis czynności wykonanych na hoście, a nie zawartość pliku potwierdzenia.

Test zapisuje w dzienniku HEAD, skrót i rozmiar zaobserwowanych różnic w kodzie wykonywanym przez aplikację, nieśledzone ścieżki, identyfikator i czas modyfikacji istniejącej kompilacji oraz czas obserwacji. Same te dane nie dowodzą, że kompilacja odpowiada źródłom. Osoba uruchamiająca dokumentuje rzeczywistą kolejność: kompilacja → własny serwer testowy → test podstawowy i próby w przeglądarce. Po zmianach kodu aplikację należy zbudować ponownie. W konfiguracji CI test ten następuje po dotychczasowych krokach kompilacji i testach podstawowych; sama konfiguracja nie potwierdza wykonania CI ani egzekwowania jego wyniku przy scalaniu.
