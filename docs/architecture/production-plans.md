<a id="production-plans--implementation-and-operations"></a>
# Plany produkcji — implementacja i eksploatacja

W aplikacji Next/Payload można zapisywać plany produkcji i zatwierdzać ich konkretne wersje. Zasady działania określa [PLN](../specs/production-plans.md) w zakresie [TASK-PLN-001](../projects/production-planning.md#task-pln-001). Poza zakresem pozostają rejestrator zdarzeń, solver, adapter MRP i nowy model obsługi wielu organizacji.

<a id="workspace-and-frozen-data"></a>
## Obszar roboczy i dane utrwalane przy zapisie

- Po zalogowaniu przez wspólny mechanizm uwierzytelniania `/production-plans` tworzy szkic z publikacji receptur, które użytkownik jawnie wybrał i do których ma dostęp.
- `/production-plans/[planKey]` ponownie otwiera ostatnią zapisaną wersję i pokazuje **osobno** aktualną wersję zatwierdzoną.
- `?revision=<saved-record-id>` otwiera niezmienny zapis historyczny tylko do odczytu. Identyfikator nie jest wyświetlanym numerem wersji; zawsze rozpatruje się go łącznie z identyfikatorem planu. Nieznany zapis historyczny powoduje błąd. System nie wybiera w jego miejsce najnowszego szkicu.
- Każda zapisana pozycja zachowuje stały identyfikator pozycji, identyfikator publikacji i klucz jej wersji, pierwotną migawkę, dodatnią całkowitą liczbę sztuk, opcjonalny SKU, jawnie podany termin lokalny z przesunięciem względem UTC i strefą IANA oraz odpowiadający mu czas w UTC. Jeśli nie podano SKU, pole pozostaje niewypełnione.
- Funkcja `scaleRecipe` modułu REC wylicza po stronie serwera masy w gramach i zapisuje je jako ciągi znaków w zapisie dziesiętnym. Nawet przy nieznanym składzie zakwasu można korzystać ze znanych naważek; udziały procentowe i nawodnienie nadal wymagają zastrzeżenia. Wyświetlanie masy w kg nie zmienia zapisu w gramach. Serwer nie przyjmuje od klienta ani masy, ani deklaracji tożsamości użytkownika.

<a id="actor-and-trust-boundaries"></a>
## Role i granice zaufania

| Użytkownik | Odczyt | Zapis i wprowadzanie zmian | Zatwierdzanie |
|---|---|---|---|
| Użytkownik anonimowy / redaktor | Brak dostępu do PLN | Nie | Nie |
| Piekarz | Własne plany, pod warunkiem dostępu do źródeł | Własne plany | Nie |
| Administrator (początkowo pełni funkcję kierownika) | Plany danej instalacji, pod warunkiem dostępu do źródeł | Plany danej instalacji | Tak |

Akcje ustalają tożsamość na podstawie sesyjnego pliku cookie, sprawdzają polecenia według ścisłych schematów i przekazują tożsamość użytkownika do wywołań Local API z `overrideAccess: false`. Przez REST nie można dopisywać wersji ani zatwierdzeń, nawet jako administrator. Mechanizmy kontrolne kolekcji blokują również aktualizacje, usuwanie i niezaufane próby tworzenia rekordów z pominięciem kontroli dostępu. Uprawnienie usługi do dopisywania rekordów ma postać symbolu stałego w obrębie procesu, a nie flagi JSON; wymaga aktywnej transakcji. Rozwiązanie nie wprowadza nowej hierarchii ról ani systemu uprawnień dla wielu firm.

Mechanizm ACL korzysta z uprzywilejowanego wewnętrznego przeglądania rekordów **wyłącznie** po to, aby przed serializacją ustalić identyfikatory dostępnych rekordów. Nie zwraca ich treści bez filtrowania. Filtr ograniczający dostęp piekarza do własnych planów oraz aktualne reguły dostępu do publikacji obowiązują przy odczycie zapisanych migawek, rekordów wskazanych bezpośrednio identyfikatorem, list i danych pobieranych przez relacje. Jeśli publikacja użyta w którejkolwiek wersji jest niedostępna, cały plan pozostaje ukryty: wcześniejszej, widocznej wersji zatwierdzonej nie wolno przedstawiać odbiorcy jako aktualnej. Odczyt zatwierdzeń dziedziczy filtr wersji. Testy sprawdzają odmowę dostępu po obniżeniu uprawnień i w przypadku prywatnego źródła zarówno na poziomie usługi, jak i przez HTTP po zbudowaniu aplikacji.

Przy obecnej, ograniczonej skali instalacji system tworzy listy dostępnych identyfikatorów na potrzeby tych filtrów kolekcji. Zapewnia to jawną, przetestowaną izolację źródeł; nie oznacza, że stronicowanie będzie wydajne w dużej instalacji. Jeśli skala wzrośnie, należy ponownie ocenić strategię zapytań na podstawie pomiarów, nie osłabiając kontroli dostępu do źródeł.

<a id="history-and-transactions"></a>
## Historia i transakcje

Do `plan-revisions` i `plan-approvals` można jedynie dopisywać rekordy. Każda wersja wskazuje twórcę planu, autora wersji, poprzednią wersję, wersję schematu oraz identyfikator i odcisk żądania zapisu w obrębie danego użytkownika. Baza wymusza unikatowość par plan/numer wersji i autor/klucz żądania. Poświadczenie zatwierdzenia wiąże zapisaną wersję, osobę zatwierdzającą, poprzednie zatwierdzenie i rosnący numer zatwierdzenia. Unikatowe muszą być: zatwierdzana wersja, para plan/numer zatwierdzenia oraz para osoba zatwierdzająca/klucz żądania.

Obowiązuje zatwierdzenie o najwyższym numerze utrwalonym w bazie. Nowszy zapis wersji nie zmienia zatwierdzenia. System ustala, które zatwierdzenia zastąpiono, bez modyfikowania zapisów historycznych. Ponowienie utrwalonego polecenia zwraca jego pierwotny identyfikator; inna treść lub wersja bazowa pod tym samym kluczem powoduje konflikt. Użycie nowego klucza dla już zatwierdzonej wersji zwraca pierwotne poświadczenie. Jeśli w międzyczasie zatwierdzono następcę, ponowienie dawnego skutecznego zatwierdzenia zwraca zapis historyczny i nie przywraca dawnej wersji jako aktualnej.

PLN sam kontroluje tożsamość użytkownika przy pracy z [adapterem SQLite zapisującym dane trwale w lokalnym pliku](mvp-zero.md); nie używa mechanizmu transakcyjnego scenariuszy działającego z uprawnieniami administratora-właściciela. BEGIN IMMEDIATE, odczyt źródeł i uprawnień, sprawdzenie oczekiwanej wersji najnowszej i bazowej, dopisanie rekordu i COMMIT odbywają się w ramach jednego uwierzytelnionego żądania i jednego połączenia. Bez transakcji operacja jest blokowana. Nieuzyskanie blokady zapisu oznacza konflikt, po którym można ponowić próbę; nieudany COMMIT oznacza **niepotwierdzony zapis**, nigdy sukces. Przy jawnym ponowieniu identyfikator polecenia pozostaje ten sam. System nie ponawia prób automatycznie w tle ani nie synchronizuje danych offline.

Przy tworzeniu widoku dla odbiorcy odczyty wersji i poświadczeń również odbywają się w jednej serializowanej transakcji. Operacja niczego nie dopisuje, ale może zgłosić konflikt blokad: adapter działający na jednym hoście ma zapewniać spójność stanu aktualnego z historią, zamiast łączyć nowo zatwierdzoną wersję ze starą listą wersji. Test integracyjny podejmuje rzeczywistą próbę równoczesnego zapisu podczas odczytu i sprawdza, że nie może wskutek tego powstać widok łączący różne stany.

<a id="additive-migration-and-recovery"></a>
## Rozszerzenie schematu i odtwarzanie danych

Nowy schemat: `20261127_160015_production_plans`. Istniejące migracje pozostają bez zmian. Migracji towarzyszą wygenerowane typy Payload i migawka schematu. Wymagane relacje do twórcy, autora i osoby zatwierdzającej nie powodują kaskadowego usuwania rekordów planu. Mechanizmy obsługi cyklu życia użytkowników blokują usuwanie kont powiązanych ze śladem audytowym, zarówno pojedynczo, jak i zbiorczo, nawet jeśli później obniżono uprawnienia konta. Jest to techniczne zabezpieczenie historii, a nie polityka bezterminowego przechowywania danych.

Użyj wersji Node wskazanej w `.node-version`, polecenia `npm ci`, jawnie ustawionej zmiennej `PAYLOAD_SECRET` oraz `DATABASE_URI` z bezwzględną ścieżką lokalną. Nadal obowiązuje dotychczasowy skrypt migracji wymagający potwierdzenia:

```sh
CONFIRM_DATABASE_URI="$DATABASE_URI" VERIFIED_BACKUP_PATH="$VERIFIED_BACKUP_PATH" npm run db:migrate
```

Jeśli baza docelowa już istnieje, zatrzymaj procesy zapisujące i wykonaj kopię bazy oraz niezbędnej konfiguracji środowiska. Odtwórz kopię w **innym, niepublicznym, izolowanym środowisku docelowym**. Zanim uznasz kopię za zweryfikowaną, odczytaj publikacje, historię scenariuszy i porównań oraz treść planów PLN, ich stan aktualny i historię. Dopiero wtedy wykonaj migrację zatwierdzonej bazy docelowej. Skrypt odrzuca niepotwierdzony cel, brak kopii oraz kopię wskazującą ten sam plik. Nie uruchamiaj skryptów testowych ani migracji wstecznej na nieznanej lub czynnej bazie.

Zalecany sposób wycofania zmiany: zatrzymaj aplikację i odtwórz zweryfikowaną kopię sprzed migracji wraz ze zgodną z nią wersją aplikacji. Funkcję `down` migracji rozszerzającej schemat sprawdzono wyłącznie na jednorazowej kopii zawierającej dane: **usuwa ona historię PLN**, przy włączonych kluczach obcych usuwa najpierw obiekty zależne, a dopiero potem wymagane relacje do wersji, zachowując wcześniejsze rekordy receptur, scenariuszy i porównań. Ponowienie migracji tworzy pusty schemat PLN; nie odzyskuje usuniętych planów. Odtworzenie pełnej kopii PLN sprawdzono osobno w nowym procesie, łącznie z dokładnymi masami, punktami w czasie i łańcuchami zatwierdzeń. Istniejący zestaw testów wymuszających błąd migracji sprawdza transakcyjne wycofanie zmian DDL w potwierdzonym, izolowanym środowisku docelowym, bez zmieniania źródła.

W razie niedostępności systemu nie traktuj niepotwierdzonego polecenia jako zatwierdzenia. Zachowaj dane widoczne w formularzu i jawnie ponów próbę z tym samym identyfikatorem polecenia albo ponownie otwórz potwierdzony stan aktualny przed przygotowaniem kolejnej wersji. Pracę piekarni koordynuj poza narzędziem zgodnie z procedurą zakładu; aplikacja nie rejestruje wykonania prac offline.

<a id="local-verification"></a>
## Weryfikacja lokalna

Uruchom standardowe polecenia kontroli statycznej, sprawdzania typów, testów jednostkowych i integracyjnych, budowania aplikacji i kontroli bezpieczeństwa oraz istniejące testy podstawowego działania receptur i scenariuszy w wersji produkcyjnej. Następnie uruchom `npm run test:plans:production`. Test PLN korzysta z własnej, nowo utworzonej syntetycznej bazy w katalogu tymczasowym systemu i lokalnego portu pętli zwrotnej **3197**. Wywołuje akcje zbudowanej aplikacji z uwierzytelnianiem przez plik cookie, sprawdza odmowy dostępu przez REST, zatrzymuje serwer, odtwarza dane w osobnej lokalizacji i odczytuje je w nowym procesie. Usuwa tylko własny katalog tymczasowy. Mechanizm przygotowania danych testowych odrzuca inne docelowe przestrzenie nazw; nie wprowadza rzeczywistych użytkowników ani danych do czynnej bazy.

Aby przeprowadzić test interaktywny w przeglądarce, po zbudowaniu aplikacji uruchom `PLANS_BROWSER=1 npm run test:plans:production`, jawnie ustawiając w środowisku jednorazowe `SMOKE_PASSWORD` o długości co najmniej 32 znaków. Skrypt wypisuje `BROWSER_READY`, nie wypisuje danych logowania. Otwórz podany adres obszaru roboczego i po wyświetleniu monitu zaloguj się na syntetyczne konto `administrator@example.invalid` lub `baker@example.invalid`. Wysłanie SIGTERM/SIGINT do procesu Node prowadzącego test kończy oczekiwanie i utrwala ostatni potwierdzony stan, wraz z celowymi zmianami w przeglądarce. Przed usunięciem plików test odtwarza dane przy zatrzymanym serwerze i sprawdza ich odczyt. Nie kończ innych procesów aplikacji.

<a id="assurance-and-real-use-gate"></a>
## Zakres odpowiedzialności i warunki użycia rzeczywistych danych

Kategorie danych: wewnętrzne, wrażliwe biznesowo ilości, terminy i utrwalone receptury, a także identyfikatory kont osobowych i znaczniki czasu zapisu na potrzeby audytu twórców, autorów i osób zatwierdzających. Za znaczenie danych w domenie odpowiada PLN, za testy serwera, dostępu i integralności — wykonawca implementacji, a za hosting, kopie zapasowe, nadawanie dostępu i zgodę na rzeczywiste użycie — właściciel wdrożenia. Rozwiązanie nie dodaje wykazu pracowników, informacji o klientach, odbiorcy danych wykorzystującego AI, urządzenia ani zdarzenia produkcyjnego.

Przed użyciem rzeczywistych kont lub danych administrator danych/właściciel wdrożenia musi zatwierdzić cel, podstawę prawną, minimalny zestaw pól, uprawnionych odbiorców, zasady przechowywania i usuwania lub anonimizacji, harmonogram kopii zapasowych i cele odtwarzania. Nie ustalono tu okresu przechowywania ani RPO/RTO, nie stwierdzono korzyści operacyjnych dla piekarni ani zgodności z prawem i nie udzielono zgody P0. Usunięcie konta wymaga stosowania kontrolowanej procedury retencji zamiast niejawnego usunięcia historii. Demonstracja planowania ilości na danych syntetycznych nie stanowi podstawy do deklaracji dotyczących rejestracji zdarzeń (P1) ani urządzeń, AI czy bezpieczeństwa żywności (P2).

PR [#56](https://github.com/slawinski/5ciastek/pull/56) przeszedł przegląd i kontrole CI ostatniej wersji, po czym został scalony jako `0c26e7fc400d82f7e02fbe07b1d0d92d778683e0`. Pozostałe luki testowe objęto odrębnymi pracami o ograniczonym zakresie w ASS-006; status ich przeglądu i CI należy rozpatrywać osobno. Za włączenie wymaganych kontroli oraz zgodę na użycie rzeczywistych danych nadal odpowiada właściciel wdrożenia. [Protokoły weryfikacji](../verification/production-plans.md) odróżniają stan dostarczenia zmian, wykonane kontrole, niepowodzenia i pominięcia od zgody na wdrożenie.
