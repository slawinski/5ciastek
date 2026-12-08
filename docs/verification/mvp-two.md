<a id="mvp-2--bounded-u8-evidence-receipt"></a>
# MVP-2 — protokół weryfikacji w zakresie U8

Zakres sprawdzeń MVP-2 wyznaczają [plan](../plans/2026-11-26-2012-feat-mvp-two-investment-comparison-plan.md) i źródłowe wymagania oraz kryteria akceptacji (REQ/AC) wskazane w [TASK-INV-002–005](../projects/investment-scenarios.md#task-inv-002). Bieżący stan realizacji zapisuje się wyłącznie w tych zadaniach. Przygotowane asercje wymagają uruchomienia, by uzyskać wynik testu, i same nie wystarczą do zamknięcia zadania.

<a id="source-and-environment"></a>
## Kod źródłowy i środowisko

- Data: 2026-11-27. Wersja wyjściowa: `337a7ed` (U1–U7). Protokół opisuje **zmiany U8 w drzewie roboczym, jeszcze bez commitu**; nie przypisuje im nowego SHA. Osoba wykonująca końcową weryfikację musi dołączyć do artefaktów SHA końcowej wersji oraz informację, czy drzewo robocze zawierało zmiany.
- Środowisko: lokalny macOS. Poniższe polecenia używają ustalonej wersji Node `24.22.3` przez `npm exec`. Zależności były już zainstalowane; na tym etapie nie uruchomiono `npm ci`. Do wyników końcowych dołącz system operacyjny, wersję npm, identyfikację pliku blokady zależności i kodu źródłowego oraz dokładne środowisko kompilacji.
- Dane: wyłącznie konta syntetyczne w domenie `example.invalid`, faktycznie utworzone publikacje syntetyczne i bazy SQLite w systemowym katalogu tymczasowym. W rzeczywistym użyciu dane finansowe i receptury w formacie JSON są wrażliwe biznesowo, a dane kont i identyfikatory sesji to dane osobowe. Nigdy nie załączaj tokenów, sekretów, haseł, rzeczywistych danych finansowych ani danych klientów lub pracowników.
- Zakres: wyłącznie skrypty, testy i dokumentacja. Na tym etapie nie zmieniano działania aplikacji produkcyjnej, nie wykonywano operacji zapisu w Git, kompilacji, testów przeglądarkowych ani pełnego zestawu testów i niczego nie publikowano. W `docs/ideation/` znajdowały się wcześniejsze prace użytkownika; pozostawiono je bez zmian.

<a id="observed-focused-checks"></a>
## Wyniki kontroli wybranych obszarów

| Dokładne polecenie | Zaobserwowany wynik | Źródło i ograniczenia |
|---|---|---|
| `npm exec --yes --package=node@24.22.3 -- npm run typecheck` | Powodzenie, kod wyjścia 0 | `tsc --noEmit`; wynik z lokalnego terminala. Nie potwierdza kompilacji ani działania przez HTTP. |
| `npm exec --yes --package=node@24.22.3 -- npm run test:scenarios` | Powodzenie, kod wyjścia 0; 1 test, 0 nieudanych i pominiętych | `scenario revisions are owned, immutable, idempotent and independently committed`; obejmuje wszystkie asercje z pliku integracyjnego scenariuszy oraz odtworzenie w nowym procesie. Payload wyświetlił znane ostrzeżenie o braku adaptera poczty. Nie jest to weryfikacja receptur, pełnej integracji ani działania w przeglądarce. |
| `git diff --check` | Powodzenie, kod wyjścia 0 | Sprawdzenie białych znaków w zmianach śledzonych plików; nie sprawdza odsyłaczy Markdown ani działania produktu. |

Osoba wykonująca weryfikację powinna tu zachować ścieżki do zanonimizowanych dzienników i artefaktów oraz wyniki końcowego powtórzenia testów. Źródłem powyższych obserwacji jest lokalny terminal; nie zarchiwizowano odrębnego trwałego dziennika. Nie odnotowano niepowodzenia testu przed poprawką: U8 dodaje testy opisujące i dokumentujące już wdrożone zachowanie U1–U7, a nie poprawkę błędu produkcyjnego.

<a id="acceptance-trace"></a>
## Powiązanie wyników z kryteriami akceptacji

Listą kontrolną pozostają pełne wykazy wymagań i kryteriów wraz z prefiksami identyfikatorów w opisach zadań. Poniższe zestawienie wskazuje źródła wyników i luki w zakresie tej weryfikacji. Jeden zestaw danych dla miesiąca nie zastępuje sprawdzenia wszystkich kryteriów akceptacji zadań.

| Przykład i wymagania | Test i źródło potwierdzenia | Obserwacja na tym etapie i brakujące potwierdzenia |
|---|---|---|
| AE1; R1–R3; PRC-AC-003–004, PRC-AC-009, SCN-AC-007–009 | `src/features/process-execution/evaluate.test.ts`: przewymiarowany piec, czas oczekiwania równy limitowi i brak limitu; `week.test.ts`: zachowanie niedzielnej historii i podział aktywnej rezerwacji na granicy tygodnia, część wspólna przedziałów i produkcja w toku na koniec okresu | Sprawdzono kod, **nie uruchomiono testów na tym etapie**. Weryfikujący musi uruchomić testy jednostkowe i pokazać w rzeczywistym obszarze roboczym niedzielną produkcję w toku (WIP), przekroczenie limitu kolejki, czas równy limitowi i brak okna czasowego. Test podstawowy pełnego miesiąca nie zastępuje tej demonstracji tygodnia z różnymi produktami. |
| AE2; R4; STK-AC-003–004, STK-AC-006, STK-AC-009–010, SCN-AC-010 | `src/features/stock-inventory/evaluate.test.ts`: dokładne rozliczenie gramów, rozchód ponad stan i brak sprzedaży przed osiągnięciem gotowości; `recipe-coverage.test.ts`: FEFO i przeniesienie zapasu z tej samej partii | Sprawdzono kod, **nie uruchomiono testów na tym etapie**. Weryfikujący musi potwierdzić obliczenia 20−19.5−0.5 i 100=80+10+10, pokrycie sprzedaży zapasem i brak zmian w danych operacyjnych w ramach zintegrowanej weryfikacji tygodnia w przeglądarce. |
| AE3; R5–R6; ECO-AC-005, ECO-AC-007–008 | `src/features/economics-investment/month.test.ts`: odwzorowanie 22 dni kalendarzowych, ocena zmiany zapasu z 10 do 6 z jednokrotnym uwzględnieniem 16 + 20; pętla przypadków finansowych w testach bazy scenariuszy używa `persistedMonthInput` | Odczyt miesiąca, wyniku oceny i źródeł z bazy powiódł się. **Nie powtórzono tu** jednostkowych przykładów liczbowych (w tym marży pokrycia A/B wynoszącej 2200 oraz 4 kg/36 PLN). Pozostają pełne testy oraz sprawdzenie widoku miesiąca, edycji kalendarza i oznaczenia nieaktualnego wyniku. |
| AE4; R6–R7; ECO-AC-009–010, SCN-AC-012–014 | Pętla przypadków finansowych w teście integracyjnym scenariuszy: dane kompletne, wynik zerowy, wynik ujemny, brak kaucji, czynszu, opłat lub uzupełnienia zapasu. `investment.test.ts` sprawdza uwzględnienie środków pieniężnych i niezależność zapasu początkowego. Test podstawowy zbudowanej aplikacji obejmuje pełny miesiąc i brak czynszu | Testy bazy zakończone powodzeniem: 120000/2000=60; wpływy 38000→0 i 35000→−3000 dają `no-finite-payback`; brak podstaw obliczeń daje `unverified` z uzasadnieniem. Sprawdzono dokładne dane zapisane na wejściu, niezależny odczyt przebiegu przez SQL, ponowienie z tym samym kluczem i odtworzenie. Brak jeszcze wyników testów jednostkowych oraz obserwacji HTTP i interfejsu po kompilacji. |
| AE5; R8–R10; SCN-AC-001–006, SCN-AC-011, SCN-AC-015–019, SCN-AC-021 | Test integracyjny scenariuszy: para wariantów do porównania, zachowanie wskazanej wersji po utworzeniu nowszej rewizji, rzeczywiste błędy dopisania i COMMIT, odzyskanie wyniku z tym samym kluczem oraz odmowa dostępu do cudzego przebiegu; punkt odniesienia MVP-1: 56 PLN/30 osobominut/15 min oczekiwania. `scripts/investment-scenarios-smoke.ts` wykonuje teraz rzeczywiste akcje zapisu, odczytu, przygotowania, zapisu porównania i jego odczytu | Testy bazy zakończone powodzeniem, w tym rozróżnienie między dostępnością 40/84 h a wymaganym nakładem 30/45 osobominut oraz zachowanie informacji o braku czynszu. Test podstawowy przygotowano, ale **nie uruchomiono**: obejmuje miesiąc kompletny i niekompletny, niezmienność pary po nowszej rewizji lub przebiegu, ponowienia i konflikt, odmowę wykonania akcji i dostępu REST innemu właścicielowi, redaktorowi, piekarzowi i użytkownikowi anonimowemu, odmowę dopisania sfałszowanego manifestu oraz niezmienione publikacje i historię v1. Pozostaje sprawdzenie niezmienności danych przy zmianie prezentacji oraz wylogowania w przeglądarce. |

<a id="integrity-access-and-recovery"></a>
### Integralność, dostęp i odtwarzanie

Wykonane testy bazy obejmują uprawnienia usługi do dopisywania danych, odczyt niezmiennych zapisów, potwierdzenia z niezależnego połączenia, symulowane błędy dopisania, rzeczywisty konflikt przy COMMIT w SQLite i ponowienie operacji, odmowę dostępu między właścicielami i rolami, zachowanie istniejących przebiegów v1/v2 po wycofaniu i ponownym zastosowaniu odizolowanej migracji porównań oraz odtworzenie dokładnych rewizji, przebiegów i manifestów w nowym procesie. Końcowa migawka obejmuje wszystkie siedem nowych przypadków miesiąca i okresu zwrotu. Wycofanie i ponowne zastosowanie migracji usuwa dane tylko z jednorazowych tabel porównań; nie demonstruje wycofania wdrożenia produkcyjnego.

Nie uruchomiono jeszcze rozszerzonego testu HTTP zbudowanej aplikacji. Wyniki testów bazy i kontroli typów nie potwierdzają wykrywania akcji, serializacji HTTP, rozwijania danych w REST ani odrzucenia sfałszowanych zapisów. Nie sprawdzono również trybu utrzymania serwera na potrzeby przeglądarki. GraphQL jest wyłączony i nie był weryfikowany. Zgodnie z [zasadami odtwarzania](../engineering-assurance.md#ass-recovery) właściciel usługi nadal odpowiada za zatwierdzenie docelowego środowiska produkcyjnego i kopii zapasowej oraz decyzję o odtworzeniu lub wycofaniu wdrożenia.

<a id="caller-mandatory-commands--pending-observed-outputs"></a>
## Obowiązkowe polecenia dla weryfikującego — wyniki do uzupełnienia

Uruchom polecenia na końcowej wersji kodu z jawnie ustawionym środowiskiem wymaganym przez `.env.example` i zabezpieczeniami odizolowanej bazy docelowej. W każdym wierszu zapisz dokładne polecenie, SHA, datę, środowisko, kod wyjścia, ścieżkę do zanonimizowanego dziennika lub artefaktu, zaobserwowany wynik oraz błędy i pominięcia. Zachowaj informację o niepowodzeniu, nawet jeśli kolejne uruchomienie zakończy się pomyślnie.

| Dokładne polecenie | Zaobserwowany wynik lub artefakt |
|---|---|
| `npm exec --yes --package=node@24.22.3 -- npm ci` | Do wykonania przez weryfikującego |
| `npm exec --yes --package=node@24.22.3 -- npm run lint` | Do wykonania przez weryfikującego |
| `npm exec --yes --package=node@24.22.3 -- npm run typecheck` | Wcześniejsza kontrola powiodła się (powyżej); do powtórzenia przez weryfikującego na końcowej wersji kodu |
| `npm exec --yes --package=node@24.22.3 -- npm run test` | Do wykonania przez weryfikującego |
| `npm exec --yes --package=node@24.22.3 -- npm run test:integration` | Do wykonania przez weryfikującego; wykonany test scenariuszy nie obejmuje zestawu testów receptur |
| `npm exec --yes --package=node@24.22.3 -- npm run build` | Do wykonania przez weryfikującego; zbuduj bieżącą wersję przed oboma podstawowymi testami wersji produkcyjnej |
| `npm exec --yes --package=node@24.22.3 -- npm run test:production` | Do wykonania przez weryfikującego; działanie referencyjne receptur, historii, skalowania i kontroli dostępu |
| `npm exec --yes --package=node@24.22.3 -- npm run test:scenarios:production` | Do wykonania przez weryfikującego; rozszerzone asercje HTTP i usunięcie zasobów po teście |
| `npm exec --yes --package=node@24.22.3 -- npm run security` | Do wykonania przez weryfikującego; oceń podatności, a dla każdego odstępstwa zapisz osobę odpowiedzialną, przyczynę i datę przeglądu |

Skrypt `release:validate` nie istnieje. Końcowe uproszczenie kodu i przegląd, rozpatrzenie uwag, utworzenie commitu i publikacja kodu oraz kontrole CI/LFG w środowisku hostingowym należą do weryfikującego i nie zostały wykonane na tym etapie. Rzeczywiste konta i dane nadal wymagają akceptacji P0. Weryfikacja nie potwierdza rzeczywistych zdarzeń ani nie stanowi akceptacji podatkowej, oceny bezpieczeństwa żywności, potwierdzenia popytu czy oceny zasadności finansowej.

<a id="caller-browser-checks--pending-observed-outputs"></a>
## Kontrole w przeglądarce dla weryfikującego — wyniki do uzupełnienia

Po kompilacji wykonaj opisane w dokumencie architektury [polecenie utrzymujące serwer na potrzeby testu w przeglądarce](../architecture/investment-scenarios.md#verification-commands) z `SCENARIO_BROWSER=1` oraz **jawnie podanym jednorazowym hasłem syntetycznym** `SMOKE_PASSWORD`. Poczekaj na `BROWSER_READY` pod adresem `http://127.0.0.1:3198`, otwórz wyświetlony `COMPARISON_URL` i po wyświetleniu formularza zaloguj się jako `administrator@example.invalid`. Wiersza z lokalnymi danymi logowania nie wolno umieszczać w udostępnianych artefaktach. SIGINT/SIGTERM kończy oczekiwanie, zatrzymuje serwer i usuwa jego bazę. Na tym etapie nie otwarto sesji przeglądarki.

Dla każdego wiersza dołącz SHA kodu, nazwę i wersję przeglądarki, ustawienia obszaru wyświetlania, powiększenia i animacji, zaobserwowany wynik oraz ścieżkę do zanonimizowanego zrzutu ekranu lub dziennika. Nie usuwaj informacji o błędach. Stosuj [zasady projektowania i dostępności interfejsu](../design-system.md#ui-accessibility), a nie makietę z dokumentacji.

| Przebieg lub kontrola w działającej aplikacji | Zaobserwowany wynik lub artefakt |
|---|---|
| F1: tydzień z różnymi produktami, niedzielna produkcja w toku, dostawy i zapas przeniesiony, zapis, ponowne otwarcie i uruchomienie, chronologia oraz osobne oceny dostępności personelu, maszyn, warunków technologicznych i zapasów | Do wykonania |
| F2: kalendarz, uzupełnianie zapasów i źródła kosztów; pełny miesiąc i przypadek bez czynszu; po edycji kalendarza wynik staje się nieaktualny, a wcześniejszy raport pozostaje dostępny | Do wykonania |
| F3: źródła nakładów; zwrot po 60 miesiącach i wariant bez czynszu wyraźnie oznaczony jako niezweryfikowany; ponowne przeliczenie dwóch zapisanych wariantów, zapis porównania i otwarcie go z tymi samymi rewizjami po utworzeniu nowszej | Do wykonania |
| Historyczny wynik MVP-1: 15 min oczekiwania, zakończenie o 06:50, 30 osobominut, 56 PLN; działanie referencyjne receptur, logowania, historii i skalowania | Do wykonania |
| Telefon, tablet i komputer; duże powiększenie; obsługa wyłącznie klawiaturą, kolejność przechodzenia i widoczny fokus; wygodne obszary dotykowe; źródła, błędy i oceny opisane po polsku, czytelne niezależnie od koloru | Do wykonania |
| Stan zwykły, ładowanie, odróżnienie pustego wyniku od błędu odczytu, niedostępne elementy sterujące, walidacja i błędy oraz odmowa dostępu; przy niepotwierdzonym zapisie zachowane zostają zmiany, identyfikator żądania i poprzednie potwierdzenie | Do wykonania |
| Ograniczenie ruchu lub zatrzymanie animacji nie usuwa żadnych informacji; po zmianie sposobu prezentacji lub układu dane wejściowe, liczby i źródła pozostają identyczne; dane operacyjne nie ulegają zmianie | Do wykonania |
| Wylogowanie podczas odczytu lub zapisu porównania usuwa chronione warianty z widoku, a spóźnione odpowiedzi są ignorowane | Do wykonania |

Do akceptacji brakuje wymienionych wyżej wyników poleceń i kontroli w przeglądarce, pełnego przeglądu pokrycia źródłowych kryteriów oraz decyzji osoby odpowiedzialnej za wydanie. Sam fakt niewykonania kontroli nie oznacza wykrycia przeszkody we wdrożeniu. Żadnej kontroli bez potwierdzenia nie oznaczono jako zaliczonej.

<a id="integrated-caller-verification--2026-11-27"></a>
## Wyniki weryfikacji zintegrowanej — 2026-11-27

Poniższe obserwacje zastępują wcześniejsze oznaczenia kontroli oczekujących na wykonanie. Podstawą była wersja `337a7ed` ze zmianami U8 i końcową poprawką akcji w drzewie roboczym. Ten punkt kontrolny identyfikuje późniejszy commit U8. Środowisko: macOS, ustalona wersja Node **24.22.3**, zależności zainstalowane zgodnie z plikiem blokady; wszystkie dane syntetyczne. Zanonimizowane dzienniki poleceń: `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/mvp-two-final/`. Na potrzeby kompilacji jawnie podano URI nowej bazy `build-only.db` w tym katalogu i losowy sekret nieprodukcyjny. Kompilacja nie korzystała z bazy używanej przez przeglądarkę.

| Polecenie | Zaobserwowany wynik |
|---|---|
| `npm exec --yes --package=node@24.22.3 -- npm ci` | Powodzenie; zainstalowano 630 pakietów, audyt nie wykrył podatności |
| `npm run lint` w ustalonej wersji Node | Powodzenie (`lint.log`) |
| `npm run typecheck` w ustalonej wersji Node | Powodzenie (`typecheck.log`); typy sprawdzono również podczas końcowej kompilacji produkcyjnej |
| `npm run test` w ustalonej wersji Node | Powodzenie; **167 testów w 25 plikach**, w tym testy domenowe i komponentowe potwierdzające AE1–AE5 (`test.log`) |
| `npm run test:integration` w ustalonej wersji Node | Powodzenie; **5 testów najwyższego poziomu**, bez błędów ani pominięć; niezależne zatwierdzenie COMMIT i odczyt, uprawnienia, migracja bazy zawierającej dane i odtworzenie (`test-integration.log`) |
| `npm run build` w ustalonej wersji Node | Powodzenie; zoptymalizowana kompilacja Next obejmuje trasę zapisanego porównania (`build.log`) |
| `npm run test:production` w ustalonej wersji Node | Powodzenie; działanie referencyjne receptur, logowania, publikacji, historii, skalowania i ról (`test-production.log`) |
| `npm run test:scenarios:production` w ustalonej wersji Node | Powodzenie; po uwierzytelnieniu sprawdzono miesiąc kompletny i niekompletny, zwrot po 60 miesiącach, porównanie ustalonych rewizji, ponowienia oraz odmowę wykonania akcji i dostępu REST (`test-scenarios-production.log`) |
| `npm run security` w ustalonej wersji Node | Powodzenie; ograniczone wyszukiwanie wzorców w śledzonych ścieżkach i **0 podatności wykrytych przez npm audit** (`security.log`) |

Polecenia wywołano przez `npm exec --yes --package=node@24.22.3 -- node /var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/mvp-two-checks.mjs <script names>`. W tym samym katalogu dzienników zapisano wersję Node i kod wyjścia każdego polecenia. Skrypt zatrzymuje się po niepowodzeniu polecenia. W historii zachowano wcześniejsze niepowodzenia:

- Początkowo po teście migracji receptur pozostawały dwie nowe tabele porównań, ponieważ przed wycofaniem MVP-0 wycofywano tylko MVP-1. Test wycofuje teraz najpierw migrację rozszerzającą MVP-2. Po zmianie wszystkie pięć testów integracyjnych zakończyło się pomyślnie.
- Przy pierwszej próbie HTTP port 3198 był zajęty przez skrypt utrzymujący serwer przeglądarkowy po anulowanej sesji (działał od ponad 14 godzin). Zidentyfikowano i zakończono jego proces nadrzędny oraz usunięto tymczasową bazę. Nie zatrzymano żadnego innego procesu nasłuchującego.
- Kolejny test HTTP wykazał błąd klasyfikacji w zbudowanej aplikacji: błąd uprawnień Payload otrzymywał kategorię `persistence`, ponieważ `instanceof APIError` nie rozpoznawało klasy z innego pakietu wynikowego. Akcje porównań odczytują teraz liczbowy kod statusu, tak jak akcje scenariuszy, i zachowują błędy Zod przed ogólną normalizacją. Po ponownej kompilacji niezmieniony test regresyjny odmowy dostępu przez HTTP zakończył się pomyślnie.
- Przy pierwszym nowym uruchomieniu przeglądarki użyto syntetycznego hasła krótszego niż wymagane 32 znaki. Skrypt inicjalizacji danych odrzucił hasło. Po użyciu dłuższego jednorazowego hasła syntetycznego pełny test podstawowy osiągnął stan `BROWSER_READY`. Udostępnione materiały nie zawierają danych logowania.

<a id="observed-browser-evidence"></a>
### Wyniki obserwacji w przeglądarce

Za pomocą Playwright i Chromium sprawdzono zoptymalizowaną aplikację pod adresem `127.0.0.1:3198`, korzystającą z syntetycznej bazy utworzonej przez test. Do logowania użyto rzeczywistego formularza `/recipes`. Otwarto oba warianty w ustalonych rewizjach i potwierdzono okres zwrotu **60.00 miesięcy** w jednym oraz niezweryfikowany okres zwrotu z powodu braku czynszu w drugim. Po utworzeniu wersji 2 ponownie otwarto historyczną wersję 1. Zmieniono datę w kalendarzu i zaobserwowano oznaczenie wyniku jako nieaktualnego. Skopiowano dane wejściowe do niezależnego wariantu, zapisano go i ponowiono obliczenia klawiszem Enter. Przeliczono dwie wybrane rewizje, zapisano manifest i otwarto trasę wskazującą dokładnie to porównanie. Utworzono też, zapisano, uruchomiono i ponownie otwarto szablon tygodnia z różnymi produktami: zachowana historia od niedzieli od 22:00 do poniedziałku do 06:00 obejmowała 480 minut. Widoczne były również drugi produkt, pokrycie zapotrzebowania zapasem i osobne oceny.

| Widok | Zaobserwowany wynik lub artefakt |
|---|---|
| Telefon 390×844 | Szerokość dokumentu 390, strona mieści się w obszarze wyświetlania; [zrzut ekranu](mvp-two-phone.png) |
| Tablet 768×1024 | Szerokość dokumentu 768, czytelne porównanie w jednej kolumnie; [zrzut ekranu](mvp-two-tablet.png) |
| Komputer 1440×1000 | Szerokość dokumentu 1440, dwie kolumny wariantów z dotychczasowymi tokenami stylów; [zrzut ekranu](mvp-two-desktop.png) |
| Powiększenie CSS 200% na komputerze | Szerokość dokumentu 1440, zachowana treść i dopasowanie układu; [zrzut ekranu](mvp-two-zoom.png) |

We wszystkich tych konfiguracjach włączono ograniczenie ruchu. Sprawdzono powiększenie CSS, a nie powiększenie z menu przeglądarki; nie był to pełny audyt dostępności. Testy domenowe obejmują czas kolejki równy granicy okna, przekroczenie granicy i brak granic, dokładny bilans stanów i zapasów przeniesionych oraz uzupełnianie zapasów poza tygodniem. Nie każdą wartość graniczną wpisano ręcznie ponownie w przeglądarce. Testy komponentów obejmują obsługę wylogowania i błędów przy opóźnionej odpowiedzi. W tej sesji przeglądarkowej nie wymuszano rzeczywistego przerwania połączenia ani wyścigu z wylogowaniem. Końcowy przegląd LFG, końcowa kontrola przeglądarkowa, PR/CI i dopuszczenie rzeczywistych danych wymagają osobnych potwierdzeń.

<a id="final-review-and-browser-gate--2026-11-27"></a>
## Końcowy przegląd i kontrola w przeglądarce — 2026-11-27

Przegląd objął kod `c5f99f5` wraz z uproszczeniem zachowującym dotychczasowe działanie. Punkt kontrolny po poprawieniu logiki domenowej: **`a8c5e09`**. Kolejne zmiany do wydania to końcowa poprawka odsyłacza w interfejsie i aktualizacja niniejszego protokołu. W przeglądzie `mvp-two-bounded-20261127` odnotowano pięć konkretnych usterek. W osobnej, niezależnej weryfikacji odtworzono wszystkie pięć przed wprowadzeniem poprawek, a następnie potwierdzono ich usunięcie:

1. Miesięczny bilans ruchów zapasów uwzględnia teraz odpady i straty oraz zachowuje identyfikację partii źródłowej. Jeśli wyprodukowano 100 sztuk, sprzedano 50, a 50 spisano na straty, nie ma zapasu na kolejną sprzedaż. Przychód wynosi 1000 PLN, a nie 2000.
2. Łączna kontrola obciążenia zasobów w czasie uwzględnia wszystkie odwzorowane rezerwacje produkcji i przygotowania, także dla urządzeń i ról niewymienionych w definicjach przygotowania. Sąsiadujące profile 48-godzinne wykorzystujące pełną zdolność pozostają niezweryfikowane; profile, które się nie nakładają, mogą uzyskać pozytywną ocenę.
3. Walidacja przygotowania odrzuca ułamkową obsadę lub pojemność zasobu, nieznane zasoby, przedziały zapotrzebowania poza czasem operacji, niespójne jednostki lub kontekst pomiaru, nakładające się okresy dostępności i cykliczne zależności. Wymagane rezerwacje muszą się też zakończyć najpóźniej w zadeklarowanym momencie gotowości uzupełnienia zapasu.
4. Przy ustalonej z góry produkcji w toku na początek okresu niepowodzenie przypisywane jest personelowi, maszynom lub obu grupom, zależnie od tego, którego zasobu zabrakło. Historyczne znaczniki czasu i nakład pracy ograniczony do badanego przedziału pozostają bez zmian.
5. Jeśli nie ustalono sposobu przypisania puli kosztów zależnych od czasu do profili, jej podział pozostaje niezweryfikowany. Nie stosuje się w zamian proporcji liczby wyprodukowanych sztuk. Nie wprowadzono API podziału kosztów ani domyślnej podstawy rozliczenia pracy.

Przed każdą poprawką zaobserwowano niepowodzenie nowego testu. W niezależnej weryfikacji po zmianach wykonano 39 testów dotyczących poprawianych obszarów i potwierdzono usunięcie wszystkich pięciu usterek. Nie pozostały nieuwzględnione uwagi z przeglądu. Zakres przeglądu wyznaczał kod źródłowy; nie było dostępne narzędzie CLI z innej rodziny. Niezależną weryfikację przeprowadzono w osobnym kontekście agenta, co nie oznacza użycia niezależnego modelu. Przegląd bezpieczeństwa potwierdził, że serwer nadal wymusza zgodność z doprecyzowanym schematem v2 przy zapisie i uruchomieniu, bez zmiany uprawnień właściciela.

Końcowe kontrole w Node **24.22.3** zakończyły się powodzeniem: analiza statyczna, kontrola typów, **188 testów jednostkowych w 26 plikach**, pięć testów integracyjnych, kompilacja produkcyjna, podstawowy test receptur w wersji produkcyjnej, rozszerzony test podstawowy scenariuszy i porównań w wersji produkcyjnej oraz kontrola bezpieczeństwa i audyt (zero podatności). Pięć testów integracyjnych, test podstawowy receptur i kontrola bezpieczeństwa zakończyły się pomyślnie po poprawkach z przeglądu domenowego. Po ostatniej zmianie dotyczącej wyłącznie odsyłacza w interfejsie zakończono pomyślnie 23 ukierunkowane testy komponentów, analizę statyczną, kontrolę typów, wszystkie 188 testów jednostkowych, nową kompilację produkcyjną i podstawowy test scenariuszy przez HTTP. Dzienniki pozostają we wskazanym wyżej katalogu `mvp-two-final/`.

W końcowym przeglądzie interfejsu wykryto niedziałający odsyłacz do miejsca uzupełnienia danych w raportach porównawczych tylko do odczytu. Odsyłacze otwierają teraz odpowiedni wariant w trybie edycji. Test regresyjny komponentu nie powiódł się przed poprawką, a po niej zakończył się pomyślnie. W przeglądarce sprawdzono ponownie zbudowaną aplikację: odsyłacz „Uzupełnij podstawę” w niekompletnym wariancie otworzył jego obszar roboczy, po czym wylogowanie się powiodło. Automatyczna kontrola interfejsu zwróciła pustą tablicę uwag.

<a id="pipeline-browser-result-pass"></a>
### Wynik kontroli przeglądarkowej w procesie weryfikacji: powodzenie

Sterowanie: interfejs przeglądarkowy Playwright udostępniony przez skrypt testowy. Serwer: zbudowana aplikacja uruchomiona przez test podstawowy pod adresem `127.0.0.1:3198`. Przed uruchomieniem sprawdzono, czy port jest wolny. Końcowa wersja kodu domenowego: `a8c5e09`; odsyłacz do uzupełnienia danych sprawdzono po przebudowaniu aplikacji ze zmianą w interfejsie.

| Sprawdzana trasa | Wynik | Zaobserwowane działanie |
|---|---|---|
| `/` | Powodzenie | Serwer zwrócił stronę główną, a przeglądarka ją wyświetliła |
| `/recipes` | Powodzenie | Logowanie przez rzeczywisty formularz na syntetyczne konto właściciela i wyświetlenie katalogu publikacji |
| `/investment-scenarios` | Powodzenie | W teście zintegrowanym utworzono, zapisano, uruchomiono i ponownie otwarto scenariusz tygodniowy; sprawdzono pusty i nowy obszar roboczy oraz wybór wariantów do porównania |
| `/investment-scenarios/[scenarioKey]` | Powodzenie | Odczyt historycznych wersji v1/v2, utworzenie i zapis kopii, uruchomienie klawiszem Enter, edycja kalendarza i oznaczenie nieaktualnego raportu, ocena miesiąca i nakładów wraz z uzasadnieniem wskazującym źródła |
| `/investment-scenarios/comparisons/[comparisonKey]` | Powodzenie | Rzeczywiste przeliczenie dwóch zapisanych rewizji, zapis i ponowne otwarcie niezmiennego porównania, wariant ze zwrotem po 60 miesiącach i wariant niekompletny, przejście do uzupełnienia danych oraz usunięcie chronionych danych z widoku po wylogowaniu |

W końcowym sprawdzeniu szerokości 390/768/1440 oraz powiększenia CSS 200% szerokość dokumentu ponownie odpowiadała szerokości widoku, bez poziomego przewijania całej strony. Powyższe zrzuty ekranu zaktualizowano. Ograniczenie ruchu nie usuwało żadnych informacji. Po naciśnięciu Tab widoczny był wskaźnik fokusu; Enter uruchamiał obliczenia. Nie zaobserwowano błędów stron aplikacji ani nowych błędów konsoli związanych ze sprawdzanym przebiegiem. Wygasły token z poprzedniej jednorazowej bazy spowodował oczekiwaną odmowę dostępu przy początkowym żądaniu przed ponownym zalogowaniem. Nie była potrzebna zewnętrzna weryfikacja przez człowieka. Nie pominięto żadnej trasy. Po kontrolach zakończono procesy testów przeglądarkowych i usunięto ich tymczasowe bazy. Żaden proces monitorujący nie utrzymuje tej sesji otwartej.

Żadnej uwagi z przeglądu nie odłożono jako długu technicznego. Wyniki PR/CI w środowisku hostingowym należą do dokumentacji wydania. O dopuszczeniu rzeczywistych kont i danych nadal decyduje właściciel repozytorium lub usługi zgodnie z P0.
