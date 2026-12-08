<a id="ops-csv-admission-preview--verification"></a>
# OPS: weryfikacja podglądu kwalifikacji danych z CSV

Data: **2026-11-30**. Pierwszy etap TASK-OPS-001 ma ograniczony zakres i obejmuje wyłącznie dane syntetyczne. Funkcję podglądu określają [plan](../plans/2026-11-30-feat-sales-csv-preview-plan.md) i [specyfikacja formatu](../formats/kopiec-sales-csv-v1.md). Weryfikacja nie potwierdza trwałego importu, bilansu zapasów, obsługi zwrotów pieniędzy lub towarów, dostępności, kompletności danych tygodniowych, popytu, uzgodnienia VAT ani zgodności z rzeczywistymi systemami kasowymi.

<a id="source-and-boundaries"></a>
## Punkt wyjścia i zakres

Punkt wyjścia: PR [#57](https://github.com/slawinski/5ciastek/pull/57), scalony **2026-11-30T12:36:52Z** jako **193bdd0c1ef4486d37b1f11ce811765248d99840** po pomyślnym przebiegu CI dla ówczesnej najnowszej wersji gałęzi. Implementacja: gałąź `feat/sales-csv-preview`, pierwszy commit funkcji **d298e3046283d4923011ba65d6d8f0b7d39aad9c**. Kolejne zmiany rozszerzają testy i dokumentację wyników; ostateczne identyfikatory dostarczonych zmian są w historii PR.

Strona administratora i akcja, którą można wywołać bezpośrednio, stosują te same zasady dostępu do metadanych: wymagają uwierzytelnienia i filtrują dane według uprawnień użytkownika. Poza serwer trafiają wyłącznie identyfikator publikacji, klucz wersji i nazwa. Żądania osób niezalogowanych, użytkowników z nieważną sesją, redaktorów i piekarzy kończą się odmową, która nie ujawnia nazw publikacji, migawek ani oznaczeń szkiców. Dotychczasowe uprawnienia do receptur przez REST pozostają bez zmian.

Dane CSV i przypisania pozostają w pamięci przeglądarki. Wielkość liter w identyfikatorach źródłowych ma znaczenie; dopasowanie nigdy nie odbywa się po nazwie. Przed sumowaniem wyklucza się całe grupy sprzecznych wierszy o dokładnie tym samym identyfikatorze źródłowym, również gdy wśród wariantów są wiersze niepoprawne. Ceny oblicza się w całkowitych groszach, a rabaty w punktach bazowych. Wynik zaokrągla się raz na wiersz, przy połowie grosza — w górę. Limity dla całego pliku to 1 MiB w UTF-8 i 5,000 rekordów. Błędna składnia CSV lub przekroczenie limitu sum powoduje błąd zamiast zwrócenia częściowych sum. Nie ma punktu końcowego zapisu sprzedaży, kolekcji, migracji, komunikatu o powodzeniu importu ani zapisu w magazynie danych przeglądarki.

<a id="execution-and-failures"></a>
## Przebieg testów i błędy

Środowisko: macOS, **Node 24.22.3**; wersje zainstalowane zgodnie z plikiem blokady zależności: Next **16.4.6**, Payload **3.94.2**, React **19.3.1**. Do manifestu dodano skrypt bez zmiany zależności. Testy korzystają z nowo utworzonych, własnych baz SQLite w katalogu tymczasowym systemu oraz z wygenerowanych sekretów i kont. Nie użyto rzeczywistych danych klientów, pracowników ani rekordów operacyjnych.

| Kontrola | Wynik uzyskany dla zaimplementowanej funkcji |
|---|---|
| Pierwszy przebieg U1 przed implementacją | Trzy zestawy testów zakończyły się błędem braku modułu, zanim zaimplementowano parser, schemat i analizator |
| Wybrane testy U1/U2 i nawigacji | Przed dodaniem ostatnich przypadków brzegowych przeszło 17 testów |
| Pełny zestaw testów jednostkowych i komponentowych | Początkowo przeszło 230 testów w 37 plikach; po dodaniu przypadków dokładności kwot, kolejności danych w pliku i testu regresji dla poprawki po przeglądzie — **234 testy w 37 plikach** |
| Pełne testy integracyjne | 7 zaliczonych, 0 pominiętych; sprawdzono m.in. rzeczywisty odczyt metadanych przez Payload po migracji i zachowanie rekordów publikacji |
| Sprawdzanie typów i kontrola statyczna kodu | Obie kontrole przeszły po poprawieniu typów ProcessEnv i nagłówków w skrypcie testowym. Początkowe błędy typów dotyczyły narzędzi testowych, nie regresji produktu |
| Budowanie wersji produkcyjnej | Powiodło się z jawnie podanym syntetycznym sekretem i bezwzględnym URI odizolowanej bazy na potrzeby budowania |
| `npm run test:sales:production` | Potwierdzono zwrócenie administratorowi dozwolonego DTO oraz odmowy dla strony i bezpośrednich wywołań akcji przy niewłaściwej roli lub sesji. Następnie w osobnym procesie potwierdzono odczytem, że rekordy biznesowe pozostały bez zmian |
| Dotychczasowe testy kontrolne HTTP dla receptur, scenariuszy i PLN | Wszystkie przeszły, w tym odczyt odtworzonych danych PLN w osobnym procesie |
| Bezpieczeństwo | Po dodaniu wszystkich przewidzianych plików do indeksu ograniczone skanowanie objęło **525 śledzonych ścieżek**, a audyt wykazał **0 podatności**. Nie był to wyczerpujący audyt bezpieczeństwa |
| Automatyczny detektor problemów interfejsu | `[]` dla nowego komponentu funkcji i CSS |

Na potrzeby testu nie złagodzono żadnej reguły działania aplikacji produkcyjnej. Początkowo asercja przeglądarkowa sprawdzała tekst zagnieżdżonego elementu `strong` w podsumowaniu zamiast całego akapitu i błędnie zgłosiła brak sumy 54 PLN. W drzewie dostępności suma była poprawna; po zmianie asercji na sprawdzającą akapit test przeszedł. Przy pierwszej próbie przygotowania danych logowania środowisko testowe przeglądarki nie miało dostępu do importów Node. Konto testowe uwierzytelniono więc rzeczywistym żądaniem logowania bez wyświetlania danych dostępowych. Były to problemy narzędzi weryfikacyjnych, nie awarie aplikacji.

<a id="actual-built-browser-evidence"></a>
## Wyniki testów zbudowanej aplikacji w przeglądarce

Przeglądarka zintegrowana z Playwright łączyła się ze zbudowanym serwerem przez interfejs pętli zwrotnej na porcie **3196**, korzystając z jednorazowego konta administratora utworzonego przez test. Użyto rzeczywistej głównej części interfejsu i metadanych publikacji, bez atrap. Plik przykładowy wczytano przez pole wyboru pliku, podano strefę czasową zakładu i jawnie przypisano P/CH do `Chleb CSV · 1:1`.

- Spośród sześciu przykładowych wierszy **1 przyjęto, 1 był duplikatem, 2 miały konflikt, a 2 zawierały błędy**. Jednokrotnie naliczono **3 sztuki brutto / 54,00 PLN brutto po rabacie**.
- Przy nieobsługiwanym wierszu z kwotą netto i przy nieprzypisanym SKU wyświetlono osobne, zrozumiałe przyczyny. Usunięcie i przywrócenie przypisania aktualizowało klasyfikację bez ponownego doliczania wartości.
- Po załadowaniu obszaru roboczego wczytanie pliku, wklejenie danych, przypisanie produktów i analiza **nie wywołały żadnych żądań sieciowych z przeglądarki**. Test rejestrował żądania podczas tych interakcji. Uwierzytelnienie i załadowanie strony z metadanymi to osobne operacje sieciowe. Danych CSV nie wysyłano do akcji pobierającej metadane.
- Enter uruchamiał walidację, a w razie błędnych nagłówków fokus przechodził na komunikat błędu. Tab w ostatnim polu przypisania przenosił fokus do tabeli wierszy, która ma dostępną nazwę i pozwala na przewijanie klawiaturą. Statusy opisano tekstem, niezależnie od koloru.
- Wyczyszczenie usuwało dane wejściowe i sumy; po ponownym załadowaniu strony podgląd był pusty. Testy komponentów obejmują też spóźnione odczyty po wyczyszczeniu, nakładające się wybory plików, błędy odczytu, ponowne zamontowanie komponentu i wyświetlanie znaczników jako zwykłego tekstu.
- Sprawdzono zrzuty ekranu dla komputera (**1440×1000**), telefonu (**390×844**) i tabletu (**768×1024 przy powiększeniu CSS do 200%**) oraz ustawienie ograniczenia animacji. W żadnym przypadku dokument nie wykraczał poza ekran w poziomie. Na małych ekranach tabela z dostępną nazwą przewija się poziomo we własnym obszarze. Powiększenie CSS nie zastępuje testu powiększenia z paska przeglądarki ani testu na fizycznym urządzeniu.
- Na stronie podglądu nie było nieoczekiwanych ostrzeżeń ani błędów w konsoli przeglądarki. Początkowe anonimowe żądanie logowania w obszarze receptur zwróciło oczekiwany kod 403.

Lokalne zrzuty ekranu w zatwierdzonym katalogu tymczasowym `opencode`: `sales-entry-desktop.png`, `sales-desktop.png`, `sales-phone.png`, `sales-tablet-zoom.png`. To pliki lokalne; nie przesłano ich jako załączników CI. Przy zamykaniu test odczytał dane w osobnym procesie, potwierdził brak zmian w rekordach receptur, publikacji, planów i scenariuszy, a następnie usunął własny katalog bazy. Porównanie stanu biznesowego celowo nie obejmuje zwykłych zmian rekordów uwierzytelniania.

<a id="acceptance-trace-and-remaining-work"></a>
## Pokrycie wymagań odbiorowych i dalsze prace

| Wymaganie planu | Podstawa weryfikacji |
|---|---|
| R1/R2 | Specyfikacja i przykład CSV, testy składni i limitów, jawna walidacja czasu z przesunięciem względem UTC i strefą IANA, rzeczywiste wczytanie pliku przez pole formularza |
| R3 | Testy przypisań i pole wyboru w przeglądarce, wykluczenie sfabrykowanej publikacji, DTO zawierający tylko niezbędne dane objęte uprawnieniami |
| R4/R6 | Dokładna suma 54 PLN i przypadki połowy grosza; nieobsługiwana jednostka, kwota netto, kanał i ilości; przyczyny podane przy wierszach, sumy grup i błędy strukturalne całego pliku |
| R5 | Wykluczenie konfliktów niezależnie od kolejności, także przy niepoprawnych wariantach; rozróżnianie duplikatów i odmiennych zapisów liczb |
| R7 | Testy czyszczenia, przeładowania i kolejnych generacji odczytu pliku, brak żądań z CSV i brak zmian rekordów biznesowych |
| R8 | Odmowa bez zapytania w teście z atrapą oraz rzeczywiste odmowy w Payload i przy dostępie do strony i akcji z uwierzytelnieniem przez plik cookie |
| R9 | Rzeczywiste testy układu responsywnego, powiększenia, ograniczenia animacji, fokusu przy błędzie i obsługi tabeli klawiaturą; wykorzystanie istniejących tokenów projektowych |

Testy nawigacji rozszerzają istniejący `src/tests/navigation-modal.test.tsx`, zamiast powielać je w nowym `Header.test.tsx`. Nie wprowadzono komponentu ogólnego przeznaczenia, nowego systemu ról ani platformy do przyjmowania danych. Istniejący proces CI uruchamia teraz test kontrolny HTTP dla sprzedaży; pozytywny wynik nie dowodzi, że włączono ochronę gałęzi.

Korzyść biznesowa pozostaje niezmierzoną hipotezą. Zanim zadeklaruje się oszczędność pracy, trzeba na tym samym pliku porównać liczbę minut i poprawek przy uzgadnianiu ręcznym oraz przy pracy z podglądem. Nie podano fikcyjnego zwrotu z inwestycji ani niepotwierdzonej zgodności z rzeczywistymi źródłami. Osobno pozostają do realizacji: zgoda na rzeczywiste dane, specyfikacje poszczególnych źródeł, trwała obsługa idempotentności i historii korekt, zwroty towarów i pieniędzy klientom, ruchy magazynowe oraz kompletne raporty dzienne, godzinowe i tygodniowe. Status TASK-OPS-001 pozostaje `in-progress`; podgląd nie spełnia wszystkich kryteriów odbioru SAL/STK tego zadania.

<a id="completed-review-and-follow-up"></a>
## Wyniki przeglądu i działania następcze

Pełny przegląd (`sales-review`) objął dziesięć lokalnych ocen z różnych perspektyw, osobny etap scalania ustaleń i niezależną weryfikację. Nie instalowano narzędzia CLI innego dostawcy; nie potwierdzono niezależności ocen pochodzących z różnych modeli. Przegląd potwierdził trzy ustalenia P2; nie stwierdzono problemu blokującego o priorytecie P0/P1. Surowy zapis przeglądu znajduje się w zatwierdzonym katalogu tymczasowym pod ścieżką `opencode/sales-review/review.json`.

- **#1, pewność 100 — poprawiono:** błąd przekroczenia limitu sumy ukrywał pola wyboru przypisań, choć przypisania powodujące błąd pozostawały aktywne. Nowy test regresji początkowo nie przeszedł, ponieważ znikało pole wyboru OTHER. Obecnie błędy składni są oddzielone od błędów analizy: niepoprawny CSV usuwa przypisania, ale poprawny CSV z nadmiernymi sumami pozostawia pola wyboru i wstrzymuje prezentację wyników. Operator może wtedy usunąć przypisanie problematycznej grupy. Po poprawce przeszły wszystkie 234 testy, kontrola statyczna kodu i sprawdzanie typów.
- **#2, pewność 75, jeden recenzent — poprawki nie zastosowano:** w teście spóźnionego odczytu po wyczyszczeniu odczyt zwraca pusty bufor. Test nie wykryłby więc sytuacji, w której spóźniony, niepusty odczyt przywraca wyczyszczone dane. Należy użyć niepustych danych UTF-8 i poczekać na zakończenie aktualizacji przez React. Nie wykazano wycieku podczas działania aplikacji; zabezpieczenia sprawdzające generację odczytu pozostają aktywne. Ustalenie nie osiągnęło progu LFG dla samodzielnego wdrożenia poprawki.
- **#3, pewność 75, jeden recenzent — poprawki nie zastosowano:** po wybraniu pliku A i wklejeniu danych B ponowny wybór niezmienionego A w systemowym oknie wyboru może wywołać `cancel` zamiast `change` i pozostawić B w podglądzie. Proponowana poprawka: zachować wybrany plik i wyczyścić wartość natywnego pola przed odczytem, a następnie sprawdzić w przeglądarce ponowne zastąpienie danych tym samym plikiem. Nie udało się empirycznie odtworzyć tego zachowania okna wyboru. Do czasu rozstrzygnięcia należy wyczyścić podgląd przed ponownym wyborem tego samego pliku. To ustalenie również nie osiągnęło progu dla samodzielnego wdrożenia poprawki.

Luki w testach, które jedynie odnotowano: przy sprawdzaniu kluczy grup sumowania należy niezależnie zmieniać lokalizację, kanał i publikację; trzeba też sprawdzić powodzenie i błąd nieaktualnego odczytu, gdy nowszy odczyt jeszcze trwa. Nie zgłoszono obejścia zabezpieczeń. Oba ustalenia z niewdrożonymi poprawkami muszą pozostać w PR do decyzji recenzenta; pozytywny wynik testów ich nie zamyka.

Poprawkę po przeglądzie zapisano w commicie **085a05f**. Podczas osobnego, końcowego przeglądu wizualnego zalecono, aby informacja o braku zapisu była widoczna przy wynikach również wtedy, gdy początkowy komunikat zniknie po przewinięciu strony. Komunikat jest teraz powtórzony w sekcji wyników. Po tej zmianie samego tekstu interfejsu ponownie przeszły **234 testy w 37 plikach**, kontrola statyczna kodu, sprawdzanie typów i budowanie wersji produkcyjnej. Podczas końcowej sesji w przeglądarce na zbudowanej aplikacji ponownie sprawdzono odmowy dostępu do akcji metadanych i strony, odtworzono przekroczenie limitu sumy, usunięto powodujące je przypisanie OTHER i uzyskano poprawne kwoty co do grosza bez resetowania CSV. Następnie powtórzono próbę z sześcioma wierszami oraz kontrole dla komputera, telefonu i tabletu (powiększenie CSS do 200% na tablecie); dokument nie wykraczał poza ekran w poziomie. Końcowe zrzuty ekranu: `sales-final-desktop.png`, `sales-final-phone.png`, `sales-final-tablet-zoom.png`; są to wyłącznie artefakty lokalne. Po zatrzymaniu serwera zarządzającego testem osobny proces ponownie potwierdził identyczność rekordów biznesowych. Końcowe kontrole dotyczyły wybranych przypadków i uzupełniają wcześniejszy, szerszy zapis prób przeglądarkowych; nie zmieniają jego zakresu. Nie uruchamiano ponownie automatycznego detektora problemów interfejsu.
