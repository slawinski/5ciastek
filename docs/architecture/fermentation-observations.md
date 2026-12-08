<a id="fer-batch-observations-operation-and-recovery"></a>
# Obserwacje partii w FER: obsługa i odtwarzanie danych

Ręczne obserwacje fermentacji zapisujesz w `/fermentation-observations`. Jeśli nie masz jeszcze sesji, po zalogowaniu przez wspólny formularz wrócisz do tego widoku. Kartę partii otworzysz pod adresem `/fermentation-observations/[batchKey]`; parametr `?revision=<revision-id>` otwiera wskazaną wersję tylko do odczytu. Karta nie obejmuje strumienia EVT, prognoz ani decyzji o zwolnieniu partii. Kalkulator i symulowana historia wypieków nie dostarczają danych dowodowych do karty. Realizację opisuje [TASK-FER-001](../projects/fermentation.md#task-fer-001), a zasady działania określa [specyfikacja FER](../specs/fermentation.md).

<a id="access-and-confirmation"></a>
## Dostęp i potwierdzanie zapisu

Piekarz może zapisywać i odczytywać własne karty partii. Administratorzy mają wgląd tylko do odczytu; redaktorzy i osoby niezalogowane nie mogą otwierać kart. Każdy odczyt wymaga również aktualnego dostępu do przypisanej wersji publikacji REC. Zapisany wyciąg pochodzi z tej publikacji, a nie z późniejszego szkicu receptury. Standardowe operacje CRUD w Payload nie udostępniają wersji FER ani rekordów zdjęć. Zdjęcia są przechowywane w SQLite jako ujednolicone pliki JPEG. Udostępnia je po sprawdzeniu uprawnień trasa w tym samym źródle z dyrektywą `private, no-store`; strona wersji zawiera odnośnik, a nie dane zdjęcia.

Jedna transakcja zatwierdza niezmienną wersję wraz z ewentualnym zdjęciem. Serwer ustala, kto i kiedy zarejestrował wpis; osobno przechowuje podany przez użytkownika czas zdarzenia. Jeśli zapis nie został potwierdzony, ponów polecenie z tym samym identyfikatorem i tymi samymi danymi. Nie twórz nowej operacji, aby skompensować zapis o nieznanym wyniku. Ponowne użycie identyfikatora z innymi danymi powoduje konflikt; nowa operacja oparta na nieaktualnej wersji jest przedawniona. Przed wprowadzeniem korekty z uzasadnieniem porównaj wpis bieżący z przypisanym. Nie edytuj rekordów bezpośrednio.

<a id="migration-backup-and-rollback"></a>
## Migracja, kopia zapasowa i wycofanie zmian

Migracja `20261207_111857_fermentation_observations` dodaje tabele wersji i prywatnych zdjęć. Użyj wersji Node i pliku blokady zależności z repozytorium, lokalnego URI bazy `file:` oraz jawnie wskazanego sekretu aplikacji. Uruchom skrypt migracji wymagający potwierdzenia:

```sh
CONFIRM_DATABASE_URI="$DATABASE_URI" VERIFIED_BACKUP_PATH="$VERIFIED_BACKUP_PATH" npm run db:migrate
```

W istniejącej bazie zatrzymaj procesy zapisujące lub wstrzymaj zapisy i wykonaj spójną kopię zapasową SQLite obejmującą rekordy zdjęć. Nie kopiuj wyłącznie głównego pliku działającej bazy w trybie WAL. Zabezpiecz kopię i wymaganą konfigurację, w tym zgodną wersję aplikacji i sekret przechowywany osobno z kontrolą dostępu. Odtwórz kopię w innym, niepublicznym środowisku i uruchom na niej nowy proces. Zanim uznasz kopię za sprawdzoną, zweryfikuj powiązania z wersjami REC; wpisy bieżące, skorygowane i pierwotne; tożsamość osoby dokonującej wpisu oraz czasy zdarzenia i rejestracji; skróty zdjęć; odmowy dostępu przy odczycie zależnie od roli oraz potwierdzenia ponowionych poleceń. Sprawdzenie plików przez skrypt migracji nie zastępuje tej próby. Zespół utrzymania odpowiada za częstotliwość i okres przechowywania kopii, pomiar czasu odtwarzania i rozmiaru odtwarzanych danych oraz RPO/RTO.

Aby wycofać migrację, wstrzymaj zapisy. Zalecaną metodą jest odtworzenie sprawdzonego obrazu sprzed migracji wraz ze zgodną wersją aplikacji. Zachowaj kopię nowszego stanu z ograniczonym dostępem na potrzeby odzyskiwania. Przed przełączeniem uwzględnij zapisy potwierdzone od czasu wykonania kopii. Przećwicz procedurę na odizolowanej kopii. Migracja `down` usuwa historię FER i zdjęcia; nigdy nie uruchamiaj jej automatycznie na czynnej bazie. Ponowne zastosowanie migracji tworzy puste tabele FER i nie przywraca kart partii.

Podczas awarii korzystaj z zatwierdzonego dziennika ręcznego. Notuj partię i wersję receptury, pomiar, czas zdarzenia z przesunięciem względem UTC i strefą czasową, źródło, osobę dokonującą wpisu oraz braki w danych. Nie oznaczaj niepotwierdzonego zapisu jako zarejestrowanego ani nie gromadź zdjęć poza zatwierdzoną procedurą. Po przywróceniu działania, zanim uzupełnisz brakujące fakty, uzgodnij potwierdzoną historię i oczekujące ponowienia z dziennikiem ręcznym. Zachowaj pierwotny czas zdarzenia, źródło i powód każdej korekty. System nie synchronizuje danych z trybu offline.

<a id="local-verification-and-browser-hold"></a>
## Weryfikacja lokalna i tryb interaktywny w przeglądarce

Zbuduj aplikację raz z jednorazową konfiguracją, a następnie uruchom `env -u DATABASE_URI -u CONFIRM_DATABASE_URI npm run test:fermentation:production`. Test kontrolny nie przyjmuje zewnętrznej bazy docelowej ani argumentów. Wypełnia nową tymczasową bazę SQLite danymi testowymi i uruchamia wyłącznie własny proces `next start` na porcie **3192** interfejsu pętli zwrotnej. Jeśli nie może zająć portu, kończy się błędem; nie łączy się z już działającym serwerem. Po ponownym uruchomieniu źródła i powtórzeniu operacji test zatrzymuje źródło i tworzy jego obraz za pomocą `VACUUM INTO` w osobnym katalogu tymczasowym. Nowy proces z tą samą syntetyczną konfiguracją aplikacji sprawdza obraz bez ponownego zasilania danymi ani migracji. Przy prawidłowym zakończeniu test usuwa oba swoje katalogi. Zobacz [wyniki weryfikacji](../verification/fermentation-observations.md).

Aby przeprowadzić testy interaktywne, po zbudowaniu aplikacji uruchom `env -u DATABASE_URI -u CONFIRM_DATABASE_URI FER_BROWSER=1 npm run test:fermentation:production`. Zaczekaj na `BROWSER_READY` z adresami URL wersji bieżącej i przypisanej oraz polami `ownerPid` i `credentialFile`. Zaloguj się pod adresem `/recipes` jako `baker@example.invalid`; konta `other@example.invalid`, `administrator@example.invalid` i `editor@example.invalid` służą do osobnych sesji testowych. W prywatnej sesji lokalnej użyj wygenerowanego hasła bezpośrednio z pliku o uprawnieniach 0600. Nie wyświetlaj hasła ani nie umieszczaj go w poleceniach, dziennikach czy artefaktach. Tryb interaktywny udostępnia odtworzoną kopię **po** automatycznej weryfikacji odtworzenia. Zmiany wprowadzone ręcznie są jednorazowe i nie obejmuje ich to potwierdzenie. Aby zwolnić zasoby, wyślij SIGINT lub SIGTERM do procesu `ownerPid`. Przed kolejnym uruchomieniem zwolnij port 3192.

<a id="actual-use-boundary"></a>
## Warunki pracy z rzeczywistymi danymi

Przed użyciem rzeczywistych kont lub danych osoba odpowiedzialna za wydanie musi potwierdzić role wdrożeniowe, wyniki weryfikacji dostępu i odtwarzania oraz egzekwowanie kontroli. Administrator danych musi zatwierdzić cel i podstawę prawną przetwarzania, zasady minimalizacji, odbiorców, okres przechowywania oraz zasady usuwania lub anonimizacji, również dla kopii zapasowych (P0). Fotografuj wyłącznie wypiek, bez osób i elementów umożliwiających identyfikację. Usunięcie metadanych nie usuwa informacji widocznych na zdjęciu. Rejestrowanie rzeczywistych obserwacji produkcyjnych wymaga także próby odtworzenia i przejścia na ewidencję ręczną (P1). Każda propozycja wykorzystania systemu na potrzeby HACCP, oparcia na nim kontroli jakości lub zastosowania monitoringu kamerą wymaga odpowiedniej procedury P2 i zatwierdzenia. Zobacz [zasady weryfikacji inżynierskiej](../engineering-assurance.md#ass-risk). Pozytywny wynik lokalnego testu na danych syntetycznych nie oznacza uzyskania żadnej z tych zgód.
