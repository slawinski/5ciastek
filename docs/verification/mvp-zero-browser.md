<a id="mvp-0-interactive-browser-verification--2026-11-25"></a>
# MVP-0: interaktywna weryfikacja w przeglądarce — 2026-11-25

<a id="run-identity-and-result"></a>
## Środowisko testowe i wynik

- **Wynik początkowy: negatywny. Weryfikacja poprawek F1–F5: pozytywna** dla niezatwierdzonych zmian wprowadzonych po `2333056`; zob. [wyniki weryfikacji poprawek](#correction-recheck--2026-11-25). Poniższe zestawienie tras i kluczowych scenariuszy dotyczy pierwszego przebiegu, a nie ponownej weryfikacji wszystkich scenariuszy od początku do końca. Scenariusze obejmujące publikację, katalog, skalowanie i powrót do pracy po błędzie od razu zakończyły się powodzeniem. Odnotowano jednak błędy kalkulatorów w konsoli, błąd pulpitu administratora oraz problemy z dostępnością wspólnej nawigacji.
- Gałąź: `feat/mvp-zero-recipes`; testowany HEAD: `2333056` (`fix(review): apply review findings`).
- Procedura: `ce-test-browser mode:pipeline`; wyłącznie weryfikacja bez nadzoru. Nie poprawiano aplikacji, nie tworzono commitów ani nie wysyłano zmian do repozytorium zdalnego.
- Sterownik: **agent-browser 0.39.1**; izolowana, nazwana sesja Chromium bez interfejsu graficznego, której identyfikator wyznaczono poleceniem `session id --scope worktree --prefix mvp-zero-2333056`. Dostępne integracje przeglądarkowe MCP skonfigurowano osobno; żadna nie spełniała wymogu natywnej integracji ze środowiskiem testowym. Przez cały test korzystano więc z mechanizmu zastępczego przewidzianego w procedurze. Nie używano drugiego sterownika. Po weryfikacji zamknięto sesję przeglądarki.
- **Serwer: http://localhost:3002** — własny serwer deweloperski Next, Node **24.22.3** uruchomiony przez `npm exec --yes --package=node@24.22.3`. Ten przebieg nie zastępuje ani nie powtarza opisanego osobno budowania wersji produkcyjnej.
- Port wybrał skrypt procedury `resolve-port.sh --free` w tym samym bloku poleceń powłoki, w którym uruchomiono serwer. Polecenie `node node_modules/next/dist/bin/next dev --webpack -p "$PORT"` jawnie zastąpiło port 3000 wpisany na stałe w skrypcie pakietu.
- Nowa, wydzielona baza danych syntetycznych: `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/5ciastek-demo-browser-vVOX5l/browser.db`. Dziennik serwera: `server.log` w tym samym katalogu. Serwer pozostawiono do dyspozycji procesu nadrzędnego, aby można było odtworzyć zaobserwowane problemy.
- Migrację wykonano po wyraźnym potwierdzeniu, że URI wskazuje nową bazę. Następnie uruchomiono `scripts/seed-demo.ts` z `NODE_ENV=test`, zgodną wartością `SYNTHETIC_DATABASE_URI`, wygenerowanym tymczasowym sekretem Payload i hasłem przeznaczonym wyłącznie do danych syntetycznych. Dodano tylko konta `admin@example.invalid`, `editor@example.invalid`, `baker@example.invalid` oraz syntetyczne składniki i receptury. Nie wykorzystano istniejącej bazy ani środowiska z rzeczywistymi danymi.
- W śledzonym pliku `next-env.d.ts` przywrócono pierwotną treść po zmianach ścieżek deweloperskich wygenerowanych w czasie działania. Zachowano istniejący nieśledzony katalog `docs/ideation/`.

<a id="scope-and-route-outcomes"></a>
## Zakres i wyniki dla poszczególnych tras

Zakres wynika z porównania `main...HEAD`: migracja do App Router, wspólny układ i nagłówek, kalkulatory, kreator, profil, kolekcje receptur, publikacja, katalog i skalowanie dotyczą łącznie wszystkich siedmiu wskazanych tras. Podstawę weryfikacji stanowiły `docs/index.md`, zadania TASK-REC-001–005/007 w `docs/projects/recipes.md`, `docs/architecture/mvp-zero.md`, `docs/design-system.md` oraz kontrakty publikacji i skalowania obowiązujące w implementacji.

Odwiedzono i sprawdzono wszystkie siedem tras. Zebrano materiały dla szerokości 1280 (komputer), 390 (telefon) i 768 (tablet). Poniższe wyniki uwzględniają problemy lokalne dla tras. Błędy F4/F5 we wspólnej nawigacji dotyczą **wszystkich sześciu tras interfejsu użytkownika**, również tych, na których treść lokalna przeszła testy. Wynik pozytywny dla takiej trasy nie oznacza potwierdzenia dostępności wspólnej części interfejsu.

| Trasa | Wynik | Przebieg i obserwacje |
| --- | --- | --- |
| `/` | Negatywny | Zmieniono temperaturę i hydrację ciasta; wyniki zostały przeliczone. Otwarto pomoc do wyników. Podczas renderowania wystąpiły błąd aktualizacji Router i błąd flagi statycznej React (F1/F2). Po wymuszonym błędzie żądania udało się ponowić próbę, a następnie wykonać obliczenia dla zmienionych danych. |
| `/hydration` | Negatywny | Zmieniono ilość mąki na 1000 g, a hydrację na 75%; wyświetlono 725 g wody do dodania, 200 g zakwasu i 1100 g mąki łącznie. Podczas renderowania wystąpił błąd aktualizacji Router (F1). |
| `/bake-a-long` | Pozytywny | Za pomocą przycisków kreatora przechodzono przez kolejne etapy: godzina gotowości wypieku → ciasto → zaczyn → wygenerowany harmonogram. Zmieniono temperaturę ciasta na 24°C; harmonogram był zgodny z podsumowaniem. Początkowe etapy wyświetliły się na telefonie i tablecie. Nadal występują wspólne błędy F4/F5. |
| `/bake-history` | Pozytywny | Przy wszystkich trzech szerokościach wyświetliło się sześć istniejących kart przykładowych wypieków. Nie potwierdzono zapisu nowych wpisów historii ani powiązania z kreatorem. Nadal występują wspólne błędy F4/F5. |
| `/profile` | Pozytywny | Przy każdej szerokości wyświetliły się istniejący profil demonstracyjny, statystyki, preferencje i osiągnięcia. Kliknięcie przycisku edycji profilu niczego nie zmieniło (istniejące ograniczenie L1 opisane niżej). Nadal występują wspólne błędy F4/F5. |
| `/recipes` | Negatywny | Powiodły się logowanie piekarza, wyszukiwanie, wybór wersji, skalowanie i ponowienie po błędzie w jednym scenariuszu. Wybór i ponowienie za pomocą klawiatury również zadziałały. Na tej trasie odtworzono wspólne błędy wysuwanego menu: obsługi fokusu i klawisza Escape oraz ignorowania preferencji ograniczenia ruchu (F4/F5). |
| `/admin` | Negatywny | Użytkownik niezalogowany zobaczył formularz logowania, a piekarzowi prawidłowo odmówiono dostępu. Na stronach kolekcji administrator utworzył i opublikował v1, zmienił recepturę i opublikował v2 oraz sprawdził niezmienną wersję v1. Po zalogowaniu na pulpicie brakowało kart kolekcji; zgłoszono błąd brakującego komponentu w mapie importów (F3). |

<a id="connected-critical-flow-evidence"></a>
## Wyniki kluczowych scenariuszy sprawdzonych od początku do końca

| Próba | Wynik | Obserwacje |
| --- | --- | --- |
| Utworzenie i publikacja w panelu administracyjnym | Pozytywny | Zalogowano się przez natywny formularz. Utworzono recepturę o ID 5, `QA chleb interaktywny`, z kodem `QA-2333056`, wydajnością 5 sztuk, 2000 g mąki, 1500 g wody i jedną instrukcją technologiczną. Zaznaczono osobne pole publikacji i zapisano recepturę; wyświetliły się powiadomienie o powodzeniu oraz numer publikacji 1. |
| Druga publikacja w panelu administracyjnym | Pozytywny | Zwiększono ilość wody do 1600 g, zmieniono opis, zaznaczono pole publikacji i zapisano zmiany. Wyświetliły się powiadomienie o powodzeniu, numer publikacji 2 i wpisy historii `5:2`/`5:1`. |
| Niezmienna migawka historyczna | Pozytywny | Otwarto wpis `5:1` w historii panelu administracyjnego (ID publikacji 4). W danych JSON tylko do odczytu nadal widniały: woda 1500 g, masa całkowita `3500.000` g, masa porcji `700.000` g i pierwszy opis. Po publikacji v2 piekarz nadal widział te wartości w v1. |
| Logowanie piekarza i błędne dane logowania | Pozytywny | Po celowym jednokrotnym wpisaniu błędnego hasła do konta syntetycznego wyświetlił się komunikat po polsku. Po podaniu właściwego hasła wczytały się cztery pozycje katalogu; najnowsza v2 pojawiła się raz, a nieopublikowanego szkicu nie było na liście. |
| Wybór wersji z historii | Pozytywny | Piekarz za pomocą natywnej listy wyboru wersji wybrał najpierw v2 receptury QA, a następnie v1. Dla v2 masa bazowa wynosiła 3600 g, a masa porcji 720 g; dla v1 odpowiednio 3500 g i 700 g. Po przeliczeniu v1 na 30 sztuk wyświetliły się masa 21 kg, mąka 12 kg i woda 9 kg. |
| Skalowanie do 10/15/20/30 sztuk | Pozytywny | Dla przykładowego chleba wiejskiego wyświetliły się odpowiednio 8/12/16/24 kg. Na 10 sztuk: mąka 4 kg, woda 3.12 kg, sól 0.08 kg, dodatek 0.8 kg. Na 15 sztuk: odpowiednio 6/4.68/0.12/1.2 kg. Masa porcji pozostała równa 800 g. |
| g / kg / procent piekarski | Pozytywny | Przyciski przełączały jednostki. Na 20 sztuk: mąka 8 kg, woda 6.24 kg, sól 0.16 kg, dodatek 1.6 kg; udziały w procentach piekarskich 100/78/2/20, hydracja 78%. |
| Udział zakwasu | Pozytywny | Na 20 sztuk: do odważenia 8 kg mąki i 4 kg zakwasu, łącznie 12 kg ciasta. Po uwzględnieniu składu zakwasu: 10 kg mąki ogółem (80% pszennej i 20% żytniej), hydracja 20%. Na liście do odważenia zakwas uwzględniono tylko raz. |
| Nieznany skład zakwasu | Pozytywny | Wyraźnie oznaczono niepełny skład; zamiast procentów widnieje `Brak danych`. Nie podano wyliczonej całkowitej ilości mąki ani hydracji. Znane masy do odważenia na 20 sztuk to nadal 8 kg mąki i 4 kg zakwasu. |
| Wyszukiwanie i brak wyników | Pozytywny | Gdy nie było dopasowań, pojawił się komunikat `Brak pasujących opublikowanych receptur.`; po wyszukaniu `wiejski` na liście pozostała pasująca receptura. Podczas filtrowania listy nadal widać szczegóły wcześniej wybranej pozycji. |
| Błąd katalogu i ponowienie | Pozytywny | Przed otwarciem strony sterownik skonfigurowano tak, by przerywał żądania `**/api/publications*`; stan błędu różnił się od stanu bez wyników. Po wyłączeniu przechwytywania żądań wybrano `SPRÓBUJ PONOWNIE` klawiszem Enter; katalog ponownie wczytał dane. |
| Powrót kalkulatora do pracy po błędzie zapytania Query | Pozytywny | Wczytano `/`, przechwycono żądanie do `http://localhost:3002/` i zmieniono temperaturę na 27°C. Mechanizm obsługi błędów wyświetlił komunikat o niepotwierdzonym wyniku. Po wyłączeniu przechwytywania i kliknięciu przycisku ponowienia wyświetliły się wyniki dla domyślnych 23°C. Następnie zmieniono temperaturę na 28°C i uzyskano nowe czasy: fermentacja w masie 2 godz. 44 min, rozrost końcowy 2 godz. 01 min, łącznie 4 godz. 45 min. Ponowne zamontowanie komponentu po błędzie przywraca wartości domyślne; próba nie potwierdza zachowania 27°C. |
| Obsługa katalogu klawiaturą | Pozytywny | Ustawiono fokus w polu wyszukiwania, a następnie klawiszami Tab i Enter wybrano chleb wiejski. Ustawienie fokusu na przycisku ponowienia i naciśnięcie Enter przywróciło katalog. Aktywnym elementem był przycisk wybranej receptury. Problem z obsługą wspólnego menu za pomocą klawiatury opisano osobno. |
| Odmowa odczytu i zapisu bez logowania | Pozytywny | Po wylogowaniu w testowanej przeglądarce żądanie GET publikacji zwróciło 403; żądanie POST utworzenia i publikacji receptury również zwróciło 403. Panel administracyjny wyświetlił formularz logowania. |
| Odmowa zapisu, odczytu szkicu i dostępu do panelu dla piekarza | Pozytywny | W sesji zalogowanego piekarza serwer zwrócił 403 na żądanie GET dotyczące szkicu receptury oraz 403 na żądanie POST dotyczące utworzenia i publikacji receptury. Wejście na `/admin` przekierowało do `/admin/unauthorized` z jednoznacznym komunikatem odmowy. |
| Próba zmiany niezmiennej publikacji | Pozytywny | Nawet żądanie PATCH administratora dotyczące publikacji o ID 4 zwróciło 403. Nie udało się zmienić migawki. |
| Odczyt eksportu przez uprawnionego użytkownika | Pozytywny | Żądanie GET pod adresem eksportu w przeglądarce piekarza zwróciło 200 i pięć publikacji przeznaczonych dla piekarzy (trzy przykładowe oraz QA v1/v2), bez szkicu. Sprawdzono odpowiedź, ale nie cały proces pobierania pliku. |
| Responsywność treści | Pozytywny | Wszystkie trasy interfejsu użytkownika wyświetliły się przy szerokościach 390/768/1280; w sprawdzonych stanach przy 390/768 zmierzona szerokość dokumentu odpowiadała szerokości obszaru widoku. W panelu administracyjnym wykonano zrzuty szczegółów receptury przy 390/768 oraz tworzenia receptury i historii na komputerze. Nie zaobserwowano poziomego przewijania całego dokumentu; tabela receptury ma własny kontener. |
| Ograniczenie ruchu | Negatywny | Emulacja preferencji użytkownika potwierdziła `matchMedia('(prefers-reduced-motion: reduce)').matches === true`; obliczony styl panelu bocznego nadal zawierał `transition-duration: 0.3s`, a panel przesuwał się przy otwieraniu (F5). |
| Emulacja powiększenia do 200% i zmiany układu treści | Pozytywny | Wykonano zrzut katalogu przy szerokości 1280 z powiększeniem CSS równym 2 na elemencie głównym oraz osobny zrzut przy obszarze widoku 640×450 pikseli CSS i DPR 2 (odpowiednik 1280×900 pikseli fizycznych). Tekst i elementy sterujące pozostały widoczne; przy szerokości 640 dokument nadal miał szerokość 640. To emulacja, nie potwierdzenie działania powiększenia z menu przeglądarki. |
| Powiększenie z menu przeglądarki | Pominięto | Udokumentowane ustawienia sterownika pozwalają zmieniać obszar widoku i DPR, ale nie powiększenie z menu przeglądarki. Powyżej sprawdzono powiększenie CSS i równoważną zmianę układu; nie potwierdzono wyniku dla natywnej funkcji menu. |
| Dostarczanie poczty zewnętrznej i reset hasła | Pominięto | Nie używano zewnętrznego adaptera poczty ani skrzynki odbiorczej; procedura bez nadzoru nie weryfikuje zewnętrznej korespondencji. |
| Edycja profilu i zapis historii wypieków | Pominięto | Zachowane ekrany zawierają dane demonstracyjne; przycisk profilu nie ma procedury obsługi (tak samo na `main`). Ten przebieg nie potwierdza trwałego zapisu profilu ani historii. Wynik kliknięcia przycisku edycji opisano w L1. |

<a id="failures-and-exact-reproductions"></a>
## Błędy i dokładne kroki odtworzenia

<a id="f1--calculators-update-router-while-rendering"></a>
### F1 — kalkulatory aktualizują Router podczas renderowania

1. Otwórz `/`, poczekaj na obliczenie wyniku, zmień temperaturę (np. na 26) i ustaw hydrację na 80%.
2. Sprawdź konsolę przeglądarki: `Cannot update a component (Router) while rendering a different component (FermentationResults)`.
3. Otwórz `/hydration`, ustaw ilość mąki na 1000 i hydrację na 75%.
4. W konsoli pojawia się takie samo ostrzeżenie dla `HydrationResults`.

Kalkulatory mimo to obliczają i wyświetlają wyniki. Te nieoczekiwane błędy aplikacji w konsoli nie wynikają z celowo wymuszonej awarii sieci. Materiały: `home-1280.png`, `hydration-1280.png`, `console.json`.

<a id="f2--react-static-flag-error-when-opening-fermentation-help"></a>
### F2 — błąd flagi statycznej React przy otwieraniu pomocy kalkulatora fermentacji

Po pomyślnym przeliczeniu wyniku dla zmienionej temperatury i hydracji kliknij przycisk pomocy `Learn more about results`. Pomoc się otwiera, ale konsola zgłasza `Internal React error: Expected static flag was missing. Please notify the React team.` W migawce drzewa dostępności przycisk zamykania otwartej pomocy nie ma nazwy. Materiały: `home-1280.png`, `console.json`. Na tym etapie jedynie weryfikowano działanie; nie ustalano przyczyny błędu.

<a id="f3--authenticated-payload-dashboard-has-no-collection-cards"></a>
### F3 — brak kart kolekcji na pulpicie Payload po zalogowaniu

1. Zaloguj się na `/admin` za pomocą syntetycznego konta administratora.
2. Na pulpicie widać nagłówek i elementy obsługi konta, ale główny obszar pozostaje pusty, również po późniejszym powrocie na pulpit w tej samej sesji.
3. Konsola zgłasza `getFromImportMap: PayloadComponent not found in importMap` dla klucza `@payloadcms/next/rsc#CollectionCards`.
4. Bezpośrednie strony kolekcji nadal działają; to na nich utworzono i opublikowano recepturę.

Materiały: `admin-dashboard-1280.png`, `admin-dashboard-768.png`, `console.json`. Nie generowano ani nie naprawiano mapy importów.

<a id="f4--mobile-drawer-keyboard-focus-and-escape-handling"></a>
### F4 — fokus klawiatury i obsługa Escape w wysuwanym menu mobilnym

1. Przy obszarze widoku 390×844 otwórz od nowa `/recipes` z zamkniętym menu.
2. Ustaw fokus na przycisku otwierania menu i dwukrotnie naciśnij Tab.
3. Fokus trafia na przycisk zamykania menu poza ekranem. Prostokąt przycisku zajmuje zakres x=-71..-27, a panel menu x=-280..0. Zamknięta nawigacja pozostaje w drzewie dostępności i w kolejności przechodzenia klawiszem Tab.
4. Otwórz menu i naciśnij Escape. Po zakończeniu przejścia panel nadal jest otwarty (`Header_sidebar-open__OjSqU`, x=0..280).

Tak zachowuje się wspólny nagłówek na wszystkich trasach interfejsu użytkownika. Materiały: `mobile-closed-menu-tab.png`, `mobile-escape-settled.png`, `mobile-menu-open.png`. Kliknięcie przycisku zamykania działa, ale nie rozwiązuje problemu ukrytych elementów dostępnych przez Tab ani braku reakcji na Escape.

<a id="f5--drawer-animation-ignores-reduced-motion-preference"></a>
### F5 — animacja menu ignoruje preferencję ograniczenia ruchu

Włącz emulację preferencji ograniczenia ruchu, potwierdź, że jest aktywna, a następnie otwórz i zamknij nawigację w widoku telefonu. Obliczony czas przejścia nadal wynosi `0.3s`; transformacja przesuwa panel między położeniem poza ekranem a położeniem widocznym. Materiały: `mobile-escape-settled.png` (stan po zakończeniu przejścia) i powyższe pomiary. Sam statyczny zrzut nie dowodzi ruchu; ustalenie opiera się na obliczonym stylu i zaobserwowanych zmianach położenia.

<a id="l1--existing-profile-edit-control-is-inert"></a>
### L1 — istniejący przycisk edycji profilu nie reaguje

Na stronie `/profile` kliknij `EDIT PROFILE`: adres URL i wyświetlany profil się nie zmieniają; nie pojawia się formularz edycji. W `src/features/profile/components/ProfileDashboard.tsx` przycisk nie ma procedury obsługi. Polecenie `git show main:src/features/profile/components/ProfileDashboard.tsx` potwierdziło, że to ograniczenie występowało już wcześniej. Materiał: `profile-edit-click.png`. Wyświetlanie zachowanego profilu demonstracyjnego przeszło test. Nie zaliczono testu edycji ani nie uznano tego ograniczenia za nową regresję.

<a id="console-and-runtime-errors"></a>
## Błędy w konsoli i podczas działania aplikacji

Zaobserwowano cztery rodzaje nieoczekiwanych błędów w konsoli. Wszystkie wystąpienia, również powtórzenia, zachowano w [`console.json`](mvp-zero-browser/console.json):

1. Aktualizacja Router podczas renderowania `FermentationResults`.
2. Aktualizacja Router podczas renderowania `HydrationResults`.
3. Komunikat React: `Expected static flag was missing`.
4. Brak komponentu `@payloadcms/next/rsc#CollectionCards` w mapie importów Payload.

Celowe przerwanie żądania kalkulatora zarejestrowano również jako obsłużony wyjątek `TypeError: Failed to fetch` w `FermentationResults`; powrót do pracy opisano powyżej. To oczekiwany skutek wymuszenia awarii, a nie dodatkowy niewyjaśniony błąd. Przerwanie żądania katalogu oraz próby wykonania niedozwolonych żądań także były zamierzone. Lista nieprzechwyconych błędów strony w sterowniku była pusta: [`page-errors.json`](mvp-zero-browser/page-errors.json). Komunikaty informacyjne React DevTools i HMR nie oznaczają błędu.

<a id="screenshot-artifact-index"></a>
## Wykaz zrzutów ekranu

Poniższe ścieżki podano względem `docs/verification/mvp-zero-browser/`:

- Trasy i ich zawartość: `home-1280.png`, `home-768.png`, `home-390.png`; `hydration-1280.png`, `hydration-768.png`, `hydration-390.png`; `bake-a-long-1280.png`, `bake-a-long-768.png`, `bake-a-long-390.png`; `bake-history-1280.png`, `bake-history-768.png`, `bake-history-390.png`; `profile-1280.png`, `profile-768.png`, `profile-390.png`.
- Panel administracyjny: `admin-anonymous.png`, `admin-baker-denied.png`, `admin-dashboard-1280.png`, `admin-dashboard-768.png`, `admin-created-v1.png`, `admin-published-v2.png`, `admin-frozen-v1.png`, `admin-frozen-v1-settled.png`, `admin-recipe-768.png`, `admin-recipe-390.png`. Na zrzucie niezmiennej v1 po ustabilizowaniu widoku widać migawkę JSON.
- Katalog: `catalog-invalid-login.png`, `catalog-v2-1280.png`, `catalog-frozen-v1.png`, `catalog-percent.png`, `catalog-starter.png`, `catalog-unknown.png`, `catalog-empty-search.png`, `catalog-network-error.png`, `catalog-recovered.png`, `catalog-390.png`, `catalog-390-percent.png`, `catalog-768.png`, `catalog-zoom200-css.png`, `catalog-zoom200-reflow.png`.
- Powrót do pracy po błędzie zapytania: `query-error.png`, `query-recovered.png`, `query-new-input.png`.
- Wspólna nawigacja i profil: `mobile-menu-open.png`, `mobile-keyboard.png`, `mobile-closed-menu-tab.png`, `mobile-escape.png`, `mobile-escape-settled.png`, `profile-edit-click.png`. Otwarcie panelu po naciśnięciu Escape należy oceniać na podstawie zrzutu po ustabilizowaniu widoku; wcześniejszy zrzut mógł powstać przed przejściem.

Wykonywano zarówno zrzuty obszaru widoku, jak i zrzuty za pomocą `screenshot --full`. W interfejsie użytkownika główny obszar przewija się wewnętrznie, więc zrzut całego dokumentu nie rozwija wszystkich przewijanych paneli. Niektóre zrzuty katalogu celowo pokazują obszar szczegółów i elementów sterujących po przewinięciu. Zrzuty całego dokumentu w panelu administracyjnym obejmują dłuższe formularze i treść migawek. Zrzuty pochodzą z tego przebiegu; nie wykorzystano wcześniejszych materiałów autora.

<a id="handoff"></a>
## Przekazanie wyników

Za poprawki i ewentualną ponowną weryfikację odpowiada proces nadrzędny. Raport nie zmienia stanu realizacji zadań ani statusu warunków przejścia do kolejnych etapów i nie zatwierdza wydania do pracy z rzeczywistymi danymi. Nie przeprowadzono zewnętrznej weryfikacji z udziałem człowieka. Wyniki obejmują ten raport oraz katalog ze zrzutami ekranu i dziennikami konsoli; kod aplikacji pozostał bez zmian.

<a id="correction-recheck--2026-11-25"></a>
## Ponowna weryfikacja po poprawkach — 2026-11-25

`ce-debug mode:return-to-caller`, z wyraźnym zastrzeżeniem użytkownika: **bez commitu, wysyłania zmian i otwierania PR**. Na początku HEAD nadal wskazywał `2333056` na gałęzi `feat/mvp-zero-recipes`. Pierwotny nieśledzony raport, materiały z testów i `docs/ideation/` istniały przed poprawką; materiałów koncepcyjnych nie zmieniano. Opis pierwszego przebiegu powyżej pozostaje zapisem historycznym. Ta sekcja zastępuje wcześniejsze wyniki wyłącznie dla F1–F5 i powiązanej próby powrotu do pracy po błędzie.

<a id="reproduction-and-causal-chains"></a>
### Odtworzenie błędów i ustalenie przyczyn

Przed wprowadzeniem poprawek odtworzono wszystkie pięć błędów, używając **wyłącznie agent-browser 0.39.1** w izolowanej sesji `mvp-zero-debug`. Korzystano z tego samego wydzielonego serwera deweloperskiego pod `http://localhost:3002` (PID 75556) i opisanej powyżej syntetycznej bazy `browser.db`. Nie używano środowiska z rzeczywistymi danymi. Aby umożliwić logowanie przez formularz w przeglądarce, zmieniono hasło syntetycznego administratora przez Local API wyłącznie w tej wydzielonej bazie tymczasowej. Użyto tymczasowego profilu uwierzytelniania sterownika i usunięto go po testach.

| Błąd | Potwierdzona przyczyna i poprawka | Wynik po poprawce |
| --- | --- | --- |
| F1 | Oba komponenty wyników podczas renderowania uruchamiały funkcje zapytań `useSuspenseQuery`, gdy wynik nie był w pamięci podręcznej. Funkcje te wywołują akcje serwerowe Next, których wywołanie po stronie klienta aktualizuje Router. Komponenty wyników korzystają teraz z `useQuery`, jawnie wyświetlają panel ładowania w stanie `isPending` i stosują `throwOnError: true`. Klucze zapytań, walidacja na serwerze, obliczenia, opóźnienie reakcji na zmiany danych oraz wartości domyślne po hydratacji pozostały bez zmian. | `/`: przy 26°C/80% fermentacja w masie trwała 2 godz. 57 min, rozrost końcowy 2 godz. 10 min, łącznie 5 godz. 07 min. `/hydration`: dla 1000 g/75% wyliczono 725 g wody, 200 g zakwasu i 1100 g mąki ogółem. Nie było ostrzeżeń o aktualizacji Router podczas renderowania. |
| F2 | Gdy okno było zamknięte, `Modal` kończył działanie przed `useRef` i `useEffect`, a po otwarciu dodawał te hooki. Teraz hooki wywoływane są bezwarunkowo; nasłuchiwanie kliknięć poza oknem działa tylko wtedy, gdy jest ono otwarte. Przycisk zamykania ma teraz nazwę dostępną dla technologii asystujących: `Zamknij pomoc`. | Wielokrotnie otwarto i zamknięto pomoc; błąd flagi statycznej nie wystąpił. |
| F3 | Pusty plik `admin/importMap.ts` przesłaniał wygenerowany przez Payload plik `importMap.js`. Dostępne w instalacji polecenie `payload generate:importmap` wygenerowało wpis CollectionCards, ale nie wystarczyło to w miejscach, w których import nadal wskazywał pusty plik TS. Usunięto ten plik, zachowano wygenerowaną mapę JS i w plikach strony oraz układu jawnie wskazano rozszerzenie `.js` przy imporcie. | Po zalogowaniu na syntetyczne konto administratora natywny pulpit wyświetla karty użytkowników (Users), surowców, receptur i historii publikacji przy szerokościach 1280 i 768. Błąd brakującego komponentu w mapie importów nie wystąpił. |
| F4 | Sama transformacja nie usuwała zamkniętej nawigacji z drzewa dostępności ani z kolejności fokusu; nie było też obsługi Escape. Zamknięta nawigacja mobilna ma teraz `visibility: hidden`; reguła ta jest nadpisywana po otwarciu i w widoku komputerowym. Po otwarciu fokus trafia na przycisk zamykania, a po użyciu Escape lub przycisku zamykania wraca na przycisk otwierania. Przycisk otwierania udostępnia informację o stanie rozwinięcia i wskazuje sterowany element. | Przy szerokości 390: po ustawieniu fokusu na przycisku otwierania dwa naciśnięcia Tab prowadzą do `recipe-search`, a nie do menu; zamkniętego panelu nie ma w migawce. Po otwarciu fokus trafia na przycisk zamykania. Escape ukrywa panel, ustawia stan rozwinięcia na fałsz i przywraca fokus. Przycisk zamykania nadal działa. Przy 768 zamknięty panel jest ukryty, a przy 1280 panel boczny pozostaje widoczny na pozycji x=0. |
| F5 | Panel boczny zawsze stosował przejście trwające 0.3 s; brakowało reguły dla ograniczenia ruchu. Zwykłe przejście trwa teraz 0.1 s zgodnie z zasadami projektowymi, a preferencja ograniczenia ruchu wyłącza je całkowicie. Zachowano tokeny projektowe, obramowania, cienie i układ. | Emulacja preferencji w przeglądarce: ograniczenie wyłączone → 0.1 s; włączone → 0 s. Po otwarciu x=0, wszystkie odsyłacze nawigacyjne są dostępne; Escape zamyka menu bez animacji. |

Wykluczono inne możliwe przyczyny: błąd rachunkowy, usterkę danej wersji React, uprawnienia do kolekcji i przekroczenie szerokości obszaru widoku. Podstawą były poprawne wyniki obliczeń, odtworzenie problemu hooków w izolacji, działające bezpośrednie strony kolekcji w panelu administracyjnym i pomiary szerokości dokumentu przy 390/768. Wyszukiwanie w GitHubie pod kątem komunikatów o fladze statycznej i CollectionCards nie wykazało pasującego otwartego PR ani wcześniejszego zgłoszenia; nie utworzono nowego zgłoszenia.

<a id="regression-and-recovery-evidence"></a>
### Wyniki testów regresji i powrotu do pracy po błędzie

- `src/tests/query-recovery.test.tsx`: testowano właściwe komponenty kalkulatorów; jedynie na granicy transportu akcji serwerowych dodano mechanizm emulujący przekazanie akcji do Router. Przed poprawką oba nowe przypadki kończyły się niepowodzeniem z dokładnie tym samym ostrzeżeniem o aktualizacji Router podczas renderowania; po poprawce oba przeszły. Istniejące przypadki powrotu do pracy po błędzie dla danego klucza, z danymi domyślnymi i po ponownym zamontowaniu komponentu sprawdzają teraz `useQuery` z przekazaniem błędu do granicy błędów, tak jak w komponentach wyników.
- `src/tests/navigation-modal.test.tsx`: sekwencja stanów pomocy zamknięta → otwarta → zamknięta przed poprawką odtwarzała dokładnie ten sam błąd flagi statycznej; nie przechodził też test fokusu nawigacji i obsługi Escape. Po poprawce oba testy przechodzą. Widoczność wynikającą z CSS, dostępność i animację sprawdzono w rzeczywistej przeglądarce; nie wyciągano tych wniosków z jsdom.
- Przerwano rzeczywiste żądanie POST kalkulatora na `/` przy temperaturze 27°C. Wyświetlił się komunikat `Wynik nie został potwierdzony.`. Po wyłączeniu przechwytywania żądań i kliknięciu przycisku ponowienia przywrócono domyślne 23°C; zmiana na 28°C dała nowe wyniki: fermentacja w masie 2 godz. 44 min, rozrost końcowy 2 godz. 01 min, łącznie 4 godz. 45 min. Nie potwierdzono zachowania wprowadzonych danych. Początkowo próby z wymuszoną awarią utknęły na etapie oczekiwania, ponieważ karta przeglądarki bez interfejsu graficznego była ukryta (Query wstrzymuje ponowienia). Wybranie stałej karty `t1` tego samego sterownika przywróciło jej widoczność i pozwoliło ukończyć próbę przerwania i ponowienia rzeczywistego żądania. Przejście na stronę przed końcową próbą sieciową usunęło eksperymentalne podmiany funkcji fetch.
- [`debug-before-console.json`](mvp-zero-browser/debug-before-console.json) zawiera cztery odtworzone rodzaje nieoczekiwanych błędów. [`debug-after-console.json`](mvp-zero-browser/debug-after-console.json) zawiera błędy celowo wywołanych awarii transportu z prób rozpoznawczych oraz próby końcowej, ale nie zawiera pierwotnych komunikatów F1–F3. [`debug-clean-console.json`](mvp-zero-browser/debug-clean-console.json) pochodzi z oddzielnego sprawdzenia obu kalkulatorów, pomocy i panelu administracyjnego bez wymuszania awarii; nie ma w nim wpisów o błędach. [`debug-after-page-errors.json`](mvp-zero-browser/debug-after-page-errors.json) nie odnotowuje nieprzechwyconych błędów strony.
- Wartości wyznaczone przez przeglądarkę: [`debug-navigation-open.json`](mvp-zero-browser/debug-navigation-open.json), [`debug-navigation-escape.json`](mvp-zero-browser/debug-navigation-escape.json).
- Nowe zrzuty ekranu (ścieżki względem katalogu materiałów z testów): `fixed-home-1280.png`, `fixed-help-1280.png`, `fixed-hydration-1280.png`, `fixed-admin-1280.png`, `fixed-admin-768.png`, `fixed-mobile-closed-tab.png`, `fixed-mobile-open.png`, `fixed-mobile-escape.png`, `fixed-desktop-navigation.png`, `fixed-query-error.png`, `fixed-query-recovered.png`. Porównano je z pierwotnymi materiałami: nie zmieniono palety kolorów, typografii, obramowań ani cieni. Przy szerokościach 390/768 dokument nadal mieścił się w obszarze widoku.

<a id="checks-and-remaining-scope"></a>
### Przeprowadzone kontrole i pozostały zakres

Użyto Node 24.22.3 zgodnie z `.node-version`. Kolejno wykonano `npm run lint`, `npm test` (8 plików / 31 testów), `npm run test:integration` (4 testy), `npm run build` (pełna kompilacja produkcyjna za pomocą webpacka), a następnie `npm run typecheck`. Wszystkie kontrole zakończyły się powodzeniem. W ramach `npm run security` pomyślnie zakończono wyszukiwanie sekretów ograniczone do śledzonych ścieżek; `npm audit` wykrył 0 podatności. Nie zmieniono zależności ani reguł autoryzacji.

Ponownie sprawdzono konkretne poprawki. Nie powtarzano wszystkich powiązanych czynności publikacji, skalowania i przeglądania historii, zestawu testów przeglądarkowych po uruchomieniu wersji produkcyjnej, powiększenia z menu przeglądarki ani prób z zewnętrzną pocztą. Ograniczenie L1 dotyczące edycji profilu demonstracyjnego pozostało bez zmian i poza zakresem. Zadania TASK-REC-002/003/004/005/007 nadal mają status **weryfikacja w toku**; ta weryfikacja nie zatwierdza nadrzędnego przeglądu, wydania, CI ani spełnienia warunków P0 dla rzeczywistych danych. Serwer QA i baza z danymi syntetycznymi pozostają do dyspozycji procesu nadrzędnego. Po weryfikacji zamknięto izolowaną sesję przeglądarki i usunięto tymczasowy profil uwierzytelniania.

<a id="final-browser-closure--2026-11-25"></a>
## Zakończenie weryfikacji w przeglądarce — 2026-11-25

**Wynik końcowy: pozytywny dla testów w przeglądarce w określonym zakresie, na danych syntetycznych, z pominięciami wymienionymi poniżej.** Końcowe sprawdzenie siedmiu tras wraz z wynikami weryfikacji poprawek zastępuje pierwotne negatywne wyniki F1–F5. Powyżej zachowano historyczny zapis błędów. Nie zaobserwowano nowych problemów wymagających działania.

<a id="exact-tested-source-and-runtime"></a>
### Testowana wersja kodu i środowisko uruchomieniowe

- Gałąź `feat/mvp-zero-recipes`; HEAD `23330561b28a3aa4b9b0904c981deba4fa6603dd` **wraz z niezatwierdzonymi poprawkami F1–F5**, a nie sam pierwotny commit.
- Poprawki objęły: `useQuery` oraz obsługę oczekiwania i błędów w kalkulatorach; bezwarunkowe wywołania hooków w komponencie Modal i nazwę przycisku zamykania; wygenerowaną mapę importów Payload w JS, jawne odwołania do niej i usunięcie przesłaniającego ją pliku TS; widoczność nawigacji, fokus, obsługę Escape i ARIA w nagłówku oraz reguły CSS ograniczające ruch. Dodano powiązane testy regresji dla powrotu do pracy po błędzie zapytania, nawigacji i okna modalnego.
- SHA-256 wyniku `git diff --binary -- src`: `09f222d9e5b91655939c3c1afdabdb0c067c5ba54fe68f02801a2945257ad386`.
- SHA-256 wygenerowanego, nieśledzonego pliku `src/app/(payload)/admin/importMap.js`: `7630c56d60fdc374e380cccd866768274f4a865e667d03cd2d12b83a2c2908f4`.
- SHA-256 nieśledzonego pliku `src/tests/navigation-modal.test.tsx`: `d7f6fa6a9a5c29e3eb38f9b4a273e5c668c22f2615e9275988a26a8197620c9a`.
- Sumy kontrolne były identyczne przed testami w przeglądarce i po nich. Nie naruszono istniejących zmian w `docs/projects/recipes.md` ani w materiałach koncepcyjnych.
- Ponownie użyto **http://localhost:3002**, czyli tego samego wydzielonego serwera deweloperskiego (PID 75556) i opisanej powyżej bazy z danymi syntetycznymi. Nie używano zastępczego serwera, innej bazy ani konfiguracji dla rzeczywistych danych. Po zmianie hasła w trakcie weryfikacji poprawek ponownie zmieniono dane logowania syntetycznego administratora przez Local API w tej bazie, aby zalogować się od nowa przez natywny formularz panelu. Końcowa weryfikacja nie wymagała zapisu receptur ani publikacji.
- Nadal używano **wyłącznie sterownika agent-browser 0.39.1**, w nowej izolowanej sesji bez interfejsu graficznego, której identyfikator wyznaczono za pomocą `session id --scope worktree --prefix mvp-zero-final-2333056`. Wybrano kartę `t1` należącą do tej sesji. Po zebraniu materiałów sesję zamknięto.

<a id="final-route-outcome-table--seven-routes-exercised"></a>
### Wyniki końcowe dla siedmiu sprawdzonych tras

| Trasa | Wynik końcowy | Obserwacje z końcowej weryfikacji |
| --- | --- | --- |
| `/` | Pozytywny | Strona główna się wczytała; po zmianie parametrów na 26°C/80% łączny czas wyniósł 5 godz. 07 min. Dwukrotnie otwarto pomoc do wyników i zamknięto ją przyciskiem z nadaną nazwą. W konsoli nie było błędów F1/F2. |
| `/hydration` | Pozytywny | Przejście przez odsyłacz w interfejsie, a następnie zmiana parametrów na 1000 g/75% dały wynik 725 g wody do dodania. Nie wystąpił błąd aktualizacji Router podczas renderowania. |
| `/bake-a-long` | Pozytywny | Po przejściu przez odsyłacz w interfejsie wykonano kolejne kroki: godzina gotowości wypieku → ciasto → zaczyn → wygenerowany harmonogram wypieku. |
| `/bake-history` | Pozytywny | Po przejściu przez odsyłacz w interfejsie wyświetliło się wszystkich sześć istniejących kart demonstracyjnych, aż po kartę nocnego rozrostu w chłodzie (Overnight Cold Proof). |
| `/profile` | Pozytywny | Po ponownym wejściu na stronę wyświetliły się profil, statystyki, preferencje i osiągnięcia. Wynik pozytywny dotyczy zachowanego widoku demonstracyjnego; próbę edycji nadal pominięto. |
| `/recipes` | Pozytywny | Po ponownym zalogowaniu piekarza przez formularz wczytano publikacje z bazy syntetycznej. Wybrano chleb wiejski i zmieniano liczbę sztuk: **10 → 30 → 10**; masa zmieniała się odpowiednio: **8 → 24 → 8 kg**. W widoku procentów piekarskich hydracja wynosiła 78%, a udziały składników 100/78/2/20. Opisane niżej próby obsługi klawiaturą, klawisza Escape i ograniczenia ruchu na urządzeniu mobilnym zakończyły się powodzeniem. |
| `/admin` | Pozytywny | Po ponownym zalogowaniu administratora przez natywny formularz pulpit wyświetlił **karty użytkowników (Users), surowców, receptur i historii publikacji**. Kliknięto na karcie receptur odsyłacz do wszystkich pozycji i otwarto wypełnioną listę kolekcji, w tym recepturę QA o numerze publikacji 2. Błąd mapy importów nie wystąpił. |

<a id="shared-correction-checks-and-console"></a>
### Weryfikacja poprawek we wspólnej nawigacji i kontrola konsoli

- Przy **390×844** obliczony styl zamkniętego panelu zawierał `visibility: hidden`. Po ustawieniu fokusu na przycisku otwierania menu dwa naciśnięcia Tab prowadziły do `recipe-search`, a nie do nawigacji poza ekranem. W migawce drzewa dostępności po ustabilizowaniu widoku nie było odsyłaczy zamkniętego panelu ani przycisku zamykania.
- Po otwarciu panelu fokus trafiał na **przycisk zamykania menu**. Przy potwierdzonej emulacji ograniczenia ruchu obliczony czas przejścia wynosił **0 s**. Escape ukrywał panel, przywracał fokus na **przycisk otwierania menu** i ustawiał `aria-expanded=false`. Przed włączeniem emulacji zmierzony czas zwykłego przejścia wynosił **0.1 s**.
- Przy **768×1024** zamknięty panel pozostawał ukryty, a dokument miał szerokość 768. W widoku telefonu szerokość wynosiła 390. Nawigację na komputerze i standardowe scenariusze sprawdzono przy **1280×900**. Wcześniejsze materiały dla poszczególnych tras i szerokości nadal są miarodajne; w końcowej weryfikacji nie powtarzano wszystkich wcześniejszych kombinacji ani wszystkich czynności zapisu.
- **Nieoczekiwane błędy w konsoli: 0. Nieprzechwycone błędy strony: 0.** Dzienniki z końcowego przebiegu standardowych scenariuszy: [`final-clean-console.json`](mvp-zero-browser/final-clean-console.json), [`final-page-errors.json`](mvp-zero-browser/final-page-errors.json). Odnotowano wyłącznie komunikaty informacyjne HMR i React DevTools. W przebiegu, z którego pochodzą te dzienniki, nie wymuszano błędów sieciowych.
- Kolejna próba z awarią transportu nie była potrzebna: sekcja poświęcona poprawkom dokumentuje już przerwanie rzeczywistego żądania, pomyślne ponowienie i późniejsze obliczenie dla nowego klucza na tej samej poprawionej wersji kodu. Niezmienione sumy kontrolne kodu oraz ponowne próby kalkulatorów ze zmienionymi danymi uzasadniają zachowanie wyników tamtej weryfikacji. Nie powtarzano jej w przebiegu końcowym.

<a id="remaining-explicit-skips"></a>
### Próby pominięte w końcowej weryfikacji

| Próba | Status | Przyczyna |
| --- | --- | --- |
| Powiększenie z menu przeglądarki | Pominięto | Sterownik emuluje obszar widoku i DPR, ale nie ma udokumentowanego mechanizmu sterowania powiększeniem z menu przeglądarki. Zachowano wcześniejsze wyniki dla powiększenia CSS do 200% i równoważnej zmiany układu; nie stanowią one potwierdzenia działania natywnego powiększenia. |
| Dostarczanie poczty zewnętrznej i reset hasła | Pominięto | Nie skonfigurowano zewnętrznego adaptera poczty ani skrzynki odbiorczej; procedura bez nadzoru nie obejmuje zewnętrznej weryfikacji z udziałem człowieka. |
| Edycja profilu i trwały zapis historii demonstracyjnej | Pominięto | Na istniejących ekranach demonstracyjnych nie zaimplementowano obsługi edycji profilu ani procesu trwałego zapisu historii. Ograniczenie L1 pozostało bez zmian i nie jest nową regresją. |

<a id="final-closure-artifacts-and-boundary"></a>
### Materiały końcowe i granice weryfikacji

Nowe zrzuty ekranu w `docs/verification/mvp-zero-browser/`: `final-home-help-1280.png`, `final-hydration-1280.png`, `final-bake-a-long-1280.png`, `final-bake-history-1280.png`, `final-profile-1280.png`, `final-recipes-10.png`, `final-recipes-30.png`, `final-recipes-768.png`, `final-mobile-closed-tab.png`, `final-mobile-escape-reduced.png`, `final-admin-1280.png`, `final-admin-recipes.png`. Obejrzano zrzuty pulpitu administratora oraz widoku mobilnego po naciśnięciu Escape. Do zrzutów całego dokumentu w interfejsie użytkownika nadal odnosi się opisane wyżej ograniczenie związane z przewijaniem wewnętrznych paneli.

Polecenie `git diff --check` zakończyło się pomyślnie. W ramach końcowej weryfikacji zaktualizowano tylko ten raport i dodano nowe materiały z testów; nie modyfikowano poprawek w aplikacji, statusów zadań ani materiałów koncepcyjnych użytkownika. Nie utworzono commitu ani nie wysłano zmian do repozytorium zdalnego. Pozytywny wynik końcowych testów w przeglądarce nie zatwierdza spełnienia warunków P0 dla rzeczywistych danych, CI w środowisku zdalnym, wdrożenia ani zewnętrznej weryfikacji. Serwer pozostaje do dyspozycji procesu nadrzędnego; sesję przeglądarki zamknięto.
