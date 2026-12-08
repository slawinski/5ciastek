# Przyjmowanie sprzedaży z pliku KoPieC CSVv1

[Format źródłowy CSVv1](kopiec-sales-csv-v1.md) pozostaje bez zmian. Ten dokument opisuje potwierdzenie przyjęcia i zapis pliku. Integracja z konkretnym systemem kasowym oraz pełny bilans operacyjny mają odrębny zakres.

<a id="preview-and-confirmation"></a>

## Podgląd i potwierdzenie

Na stronie `/operational-balances` odczyt i wklejanie pliku, wybór strefy, przypisanie SKU oraz obliczenia odbywają się w przeglądarce. **Polecenie „Potwierdź przyjęcie” wysyła na serwer plik CSV, strefę, przypisania i identyfikator żądania.** Potwierdzenie może obejmować część wierszy albo wskazywać brak nowych pozycji. Serwer ponownie sprawdza dane oraz wcześniejsze przyjęcia. Zapis potwierdza dopiero odpowiedź serwera lub odczyt z historii.

Strona `/operational-balances/[batchId]` i stronicowana historia pokazują niezmienne potwierdzenia zapisane na serwerze. Przyjmować pliki i przeglądać historię całej instalacji mogą administratorzy. Redaktor, piekarz i użytkownik anonimowy nie mają tych uprawnień. Zakres uprawnień odpowiada jednej instalacji; nie przewidziano podziału na najemców ani delegowania dostępu według źródeł.

<a id="identity-and-immutable-results"></a>

## Tożsamość wierszy i niezmienność wyników

- Klucz `(source,lineId)` obowiązuje we wszystkich sesjach i dla wszystkich administratorów. Aliasy źródeł uzgadnia się przed rzeczywistym użyciem. Identyfikator użytkownika nie staje się częścią klucza źródłowego.
- Duplikat ma identyczny zestaw zdekodowanych pól CSV, ten sam identyfikator i wersję publikacji oraz tę samą strefę zakładu. Różnica w dowolnym z tych danych oznacza konflikt. Porównanie uwzględnia wielkość liter, białe znaki i zapis liczb. Sposób cytowania pól nie zmienia zdekodowanej treści.
- Zapisane pozycje są niezmienne. Sumy sztuk brutto i kwot w groszach zwiększają wyłącznie poprawne, nowe, unikatowe wiersze. System podaje przyczynę wykluczenia powtórzeń, grup wierszy o sprzecznej treści oraz błędnych i konfliktowych pozycji.
- Plik o poprawnej strukturze, zawierający same duplikaty lub błędne pozycje, może zakończyć się potwierdzeniem z zerem nowych wierszy. Plik o błędnej strukturze, awaria infrastruktury źródła i niepotwierdzony zapis nie dają potwierdzenia sukcesu.
- Zapis utrwala pola źródłowe, identyfikator, wersję i nazwę publikacji, strefę, chwilę sprzedaży, dokładne ilości i kwoty w groszach, identyfikator użytkownika oraz czas zapisu. Późniejsze zmiany nazw receptur i cen nie zmieniają historii.
- Potwierdzenie obejmuje wynik klasyfikacji każdej pozycji. System przechowuje zdekodowane pola i klasyfikację. Surowa postać cytowania pól CSV nie jest zapisywana. Format nie obsługuje kolumn z danymi klientów; danych tych nie wolno też wpisywać w pola tekstowe.

<a id="retry-and-transaction-contract"></a>

## Ponowienia i transakcje

Gdy wynik operacji jest niejasny, przeglądarka zachowuje niezmienne polecenie i klucz żądania. Dokładne ponowienie przez tego samego administratora zwraca wcześniej zapisane potwierdzenie. Zmiana autora, surowej treści CSV, strefy lub przypisań przy tym samym kluczu wywołuje konflikt. Porównanie uwzględnia także kolejność przypisań. Nowe, świadome zgłoszenie otrzymuje nowy klucz.

Transakcja w lokalnym pliku SQLite obejmuje sprawdzenie wcześniejszego żądania, odczyt publikacji zgodnie z uprawnieniami, sprawdzenie tożsamości wierszy oraz dopisanie przyjętych pozycji i potwierdzenia. Transakcje wykonują się kolejno. Unikatowe indeksy chronią klucze źródłowe i klucze żądań. Serwer zwraca sukces po zatwierdzeniu transakcji (`COMMIT`). Awaria wycofuje wiersze i potwierdzenie. Błąd `COMMIT` pozostawia wynik niepotwierdzony. System nie ponawia operacji w tle.

Jeśli odpowiedź nie potwierdza zapisu, zachowaj dane wejściowe. Sprawdź historię lub ponów polecenie bez edycji. Zmiana danych rozpoczyna nowe polecenie; globalne wykrywanie duplikatów zapobiega ponownemu naliczeniu pozycji. Odświeżenie strony usuwa oczekujące polecenie z przeglądarki. Potwierdzenie już zapisane na serwerze pozostaje w historii i odnosi się do danych sprzed edycji.

<a id="limits-and-history-controls"></a>

## Limity i dostęp do historii

Limit pliku CSV wynosi 1 MiB w UTF-8 i 5000 rekordów. Polecenia przypisania mają osobny limit: 1 MiB po zakodowaniu w JSON i 5000 wpisów. Limit transportu wynosi 8 MiB, aby uwzględnić znaki ucieczki w JSON. Limity aplikacji nadal obowiązują. Serwer sprawdza uprawnienia przed walidacją polecenia. Kontrole pochodzenia żądania i ochrony CSRF pozostają bez zmian. Ten zakres nie dodaje pakietu, strumienia zdarzeń ani zapisu surowego CSV w dziennikach.

Do kolekcji `sales-admission-rows` i `sales-admission-batches` usługa może tylko dopisywać dane. Administratorzy mają prawo odczytu. Bezpośredni zapis przez REST oraz zapis przez Local API z pominięciem kontroli dostępu są niedozwolone. Dopisanie przez usługę wymaga wewnętrznego uprawnienia procesu oraz aktywnej sesji adaptera. Pola JSON i sam identyfikator transakcji nie nadają tego uprawnienia. Do czasu odrębnego zatwierdzenia procedury retencji usunięcie konta powiązanego z audytem jest zablokowane, także przy samodzielnym usunięciu, w operacji zbiorczej i przy pominięciu kontroli dostępu. Okres retencji i zgoda na rzeczywiste dane wymagają odrębnych decyzji.

Historia pokazuje po 20 potwierdzeń na stronę. Każde potwierdzenie odczytuje się jako jeden utrwalony dokument. Ruchy magazynowe, refundacje, zwroty fizyczne, korekty, uzgodnienie netto i brutto oraz ocena kompletności dnia, godziny i tygodnia pozostają w zakresie OPS-001.
