---
title: Dziennik urządzenia syntetycznego — plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="synthetic-device-journal---plan"></a>

# Dziennik urządzenia syntetycznego — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Operator może pokazać, co stało się z jednym urządzeniem, jakich dowodów brakuje i jak zareagował człowiek.
- **Środki:** Obszar roboczy z kontrolą dostępu, oparty na danych przykładowych, z dziennikiem demonstracyjnym, do którego można wyłącznie dopisywać wpisy (KTD1, KTD4).
- **Dokumenty wiążące:** Za realizację tego wycinka odpowiada [TASK-QLT-001](../projects/quality-monitoring.md#task-qlt-001). Zachowanie i warunki wydania określają [specyfikacja QLT](../specs/quality-monitoring.md) oraz [zasady zapewnienia jakości i bezpieczeństwa](../engineering-assurance.md#kontrole-zależne-od-funkcji). Plan obejmuje wyłącznie zamówiony etap prac na danych syntetycznych.
- **Zasady realizacji:** Punkt wyjścia: `40095dc`, `feat/quality-device-journal`. Zrealizuj i zweryfikuj U1–U4 wyłącznie na własnych danych jednorazowego użytku. Ewentualna późniejsza decyzja o wydaniu należy do zlecającego.
- **Warunki przerwania prac:** Nie rozszerzaj zakresu R8 po to, by zadziałała demonstracja. Przerwij pracę przed użyciem środowiska współdzielonego lub zawierającego rzeczywiste dane, podłączeniem czynnego źródła albo sformułowaniem wniosku o bezpieczeństwie żywności. Nie zmieniaj niezwiązanego z tym zadaniem planu OPT.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Zbuduj polskojęzyczny dziennik jednego fikcyjnego urządzenia. Pokaż odczyty ze wskazaniem źródła, odrębne stany alarmów i usterek oraz sposób, w jaki uprawniona osoba rejestruje czynności obsługowe i działania korygujące. Tam, gdzie powiązanie z partią jest znane, zapewnij identyfikowalność.

<a id="problem-frame"></a>

### Opis problemu

Na podstawie samego ostatniego odczytu operator nie ustali, czy monitorowanie ustało, czy odczyt był niewiarygodny ani czy ktoś podjął działanie. Zadanie określa sprawdzalne zasady działania dziennika, ale nie ma zakwalifikowanego urządzenia, procedury zakładowej ani dowodów z rzeczywistych prób awaryjnych. Demonstracja przebiegu pracy nie może sugerować, że spełniono którykolwiek z tych warunków wstępnych.

<a id="actors"></a>

### Uczestnicy

- A1. Operator demonstracyjny rejestruje czynności obsługowe fikcyjnego urządzenia, potwierdza odbiór alarmów i zapisuje działania korygujące.
- A2. Osoba przeglądająca dane na koncie demonstracyjnym ma dostęp tylko do odczytu: sprawdza te same dowody, ale nie może niczego zapisać ani zatwierdzić.
- A3. Wbudowany zestaw danych przykładowych dostarcza urządzenie demonstracyjne, odczyty, zgłoszone usterki oraz odwołania służące identyfikowalności. Nie odzwierciedla monitorowania na żywo.

<a id="requirements"></a>

### Wymagania

**Odczyty i alarmy**

- R1. Pokaż urządzenie i źródło, czas zdarzenia ze strefą czasową, temperaturę w °C, jakość odczytu oraz informację, z której wersji procedury i jakiego zakresu wynika jego ocena. Brak przypisania musi być widoczny; nigdy nie oznacza zatwierdzonego środka kontroli. QLT-REQ-001 / QLT-AC-001.
- R2. Rozróżnij przekroczenie przykładowego zakresu, awarię czujnika, utratę połączenia i nieważny pomiar lub kalibrację. Przy każdym alarmie podaj urządzenie, czas, przyczynę i stan obsługi. Gdy danych brakuje lub są nieprawidłowe, nie wolno przenosić na nie statusu ostatniego prawidłowego odczytu. QLT-REQ-002 / QLT-AC-002.
- R3. Identyczny pomiar z tego samego źródła licz tylko raz, nawet jeśli dotarł ponownie. Zachowuj oryginał i informacje o pochodzeniu każdej korekty; odróżniaj odczyt ręczny od odczytu czujnika. QLT-REQ-008 / QLT-AC-006 oraz niezmienniki cyklu życia QLT.

**Działania człowieka i identyfikowalność**

- R4. Uprawnieni operatorzy rejestrują przeglądy, czyszczenie, naprawy i awarie, wskazując osobę odpowiedzialną i czas. Zachowuj historię i uwidaczniaj brak dowodu lub potwierdzenia. QLT-REQ-003 / QLT-AC-003.
- R5. Dla alarmu lub usterki zapisz działanie korygujące wraz z osobą odpowiedzialną, czasem, wynikiem i dowodem albo wyraźną informacją o braku dowodu. Potwierdzenie alarmu oznacza wyłącznie jego odbiór. Sam zapis działania nie usuwa usterki ani nie oznacza zatwierdzenia produktu. QLT-REQ-004 / QLT-AC-003.
- R6. Powiąż temperaturę, dostarczoną syntetyczną obserwację wypieku i związane z nimi działanie z partią i produktem, jeśli wskazano je wprost. Gdy powiązania brakuje lub nie można go ustalić, pokaż `Brak identyfikowalności`, zamiast zgadywać. QLT-REQ-005 / QLT-AC-004 (tylko część dotycząca partii).
- R7. Egzekwuj uprawnienia operatora do zapisu i ustalaj tożsamość osoby dokonującej wpisu na podstawie zaufanego źródła uprawnień. Odmowa lub zapis bez potwierdzenia nie oznaczają powodzenia. Na tym etapie żaden uczestnik nie może zatwierdzić decyzji dotyczącej bezpieczeństwa żywności. QLT-REQ-008 / objęta zakresem część QLT-AC-006 oraz R8.

**Granice demonstracji**

- R8. Użyj jednego urządzenia wyraźnie oznaczonego jako syntetyczne i wyłącznie syntetycznych dowodów. Poza zakresem są progi rzeczywistych urządzeń, pobieranie danych ze źródeł, sterowanie urządzeniami, odbiorcy powiadomień, decyzje dotyczące bezpieczeństwa żywności, CV/AI/CAPP oraz certyfikacja HACCP. Demonstracja nie spełnia warunków wymagających rzeczywistego urządzenia lub rzeczywistych danych.

<a id="key-flows"></a>

### Główne przebiegi pracy

- F1. A1 lub A2 otwiera dziennik i przechodzi przez kolejne kroki scenariusza A3, aby odróżnić jakość bieżącego odczytu od odczytów historycznych i sprawdzić, czy potwierdzono odbiór alarmu lub powiązano z nim działanie. Obejmuje R1–R3, R5, R6, R8.
- F2. A1 wybiera alarm lub usterkę, potwierdza odbiór, a następnie osobno rejestruje działanie. Po potwierdzonym zapisie dziennik pokazuje nowy wpis; jeśli wynik nie został potwierdzony, zachowuje wprowadzone dane i daje użytkownikowi możliwość ponowienia zapisu. Obejmuje R4, R5, R7.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Obejmuje R1–R3. Przykłady QLT służą wyłącznie jako dane wejściowe scenariusza: fikcyjna para `R1`/`S1` ma odczyt `4°C` o `08:00` i syntetyczną procedurę `P v2`. Odczyt `9°C` wykracza poza przykładowy zakres `2–6°C`. Awarie sieci, czujnika i kalibracji mają osobne wyjaśnienia. Przy każdej z tych awarii `4°C` jest wyłącznie wartością historyczną. Ponowne dostarczenie identycznych danych daje łącznie jeden odczyt.
- AE2. Obejmuje R4, R5, R7. Potwierdzenie odbioru `A1` o `08:05` nie dodaje działania. Czyszczenie o `09:00`, naprawa o `10:00` i późniejszy wynik działania korygującego są widoczne osobno. Jeśli nie ma dowodu naprawy, nadal go brakuje; nieudany zapis działania nie skutkuje komunikatem o powodzeniu.
- AE3. Obejmuje R6. Z `P1/SKU A` powiązane są wyłącznie wpisy z jawnym dopasowaniem, w tym przykładowa obserwacja wypieku. Odczyt bez powiązania pozostaje niepowiązany, nawet gdy `P1` jest ostatnią znaną partią.

<a id="scope-boundaries"></a>

### Granice zakresu

- R8 dotyczy wszystkich ekranów, poleceń i dowodów. Obszar roboczy nie jest interfejsem API do pobierania danych, usługą powiadomień ani konsolą bezpieczeństwa. Nie udostępniaj notatek o dowolnej treści, przesyłania plików, eksportu ani edytora profili: dostarczone przypadki pozwalają przejść cały proces bez przyjmowania rzeczywistych danych i bez tworzenia publicznego kontraktu wymiany danych.
- Nie podłączaj rzeczywistych danych REC, EVT, FER, AST, PLN ani OPT. REC i EVT określają kontrakty dotyczące identyfikacji i pochodzenia danych; budowa ich schematów nie jest warunkiem wstępnym. [DEC-002](../decisions.md#dec-002) pozostaje otwarta i nie ma zastosowania do tego odizolowanego dziennika demonstracyjnego.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

- Próba sprzętowa wymaga urządzenia wybranego na podstawie oceny ryzyka, rzeczywistego źródła, zatwierdzonej procedury zakładowej ze wskazaniem wersji, zakresów i czasu reakcji, wskazania odbiorcy, ważnej kalibracji, zasad ręcznego postępowania zastępczego i zamknięcia sprawy oraz wskazania osoby uprawnionej do zatwierdzenia. Rzeczywiste użycie wymaga ponadto [TASK-ASS-008](../projects/engineering-assurance.md#task-ass-008), odpowiedniego przeglądu prawnego i przeglądu identyfikowalności oraz dowodów wymaganych przez [QLT-REQ-007](../specs/quality-monitoring.md#qlt-req-007) dla przerwy w działaniu, błędnego odczytu, kalibracji i próby ręcznej. Ten plan nie obejmuje raportowania czasu wykrycia, strat ani kompletności dokumentacji z tej próby.
- [TASK-QLT-002](../projects/quality-monitoring.md#task-qlt-002) obejmuje właściwy raport i przegląd powiązane z procedurą oraz jawną decyzję człowieka (QLT-REQ-006/007; przegląd z QLT-AC-004 oraz AC-005). Analiza obrazu to odrębne, opcjonalne zadanie [TASK-QLT-003](../projects/quality-monitoring.md#task-qlt-003) z własnymi warunkami dopuszczenia.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="assumptions"></a>

### Założenia

- Niepotwierdzone założenia domyślne demonstracji: jeden obszar roboczy dostępny bezpośrednio pod `/quality-journal`, ustalone kroki scenariusza zamiast zegara czasu rzeczywistego oraz zapis trwały w jednorazowym środowisku, aby można było pokazać zachowanie po przeładowaniu strony i po utracie odpowiedzi. Nazwane role demonstracyjne odpowiadają uprawnieniom testowym, a nie rolom w zakładzie.
- Traktuj obserwację wypieku jako ustalony z góry wpis w danych przykładowych, którego źródłem jest człowiek. Pokazanie powiązania z R6 nie wymaga nowego formularza do rejestracji wypieku.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Uzależnij dostęp do obszaru roboczego od weryfikacji jednorazowej bazy i sesji.** Wzoruj się na `src/features/owner-dashboard/access.ts`: potwierdź kanoniczny adres własnej lokalnej bazy tymczasowej, sprawdź, czy zainicjalizowany adapter wskazuje tę bazę, a następnie uwierzytelnij użytkownika i sprawdź zgodność jego identyfikatora z identyfikatorami kont syntetycznych skonfigurowanymi na serwerze. Użyj osobnego prefiksu środowiska izolowanego QLT. Uprawnienia operatora i osoby przeglądającej powiąż odpowiednio z istniejącymi rolami `baker` i `administrator`. Ani sama rola ogólna, ani sama flaga środowiskowa nie daje dostępu. Sprawdzaj te warunki przy odczycie strony i przy każdym poleceniu. W ten sposób wykorzystasz wzorce App Router i Payload obecne w `package.json` i kodzie w wersji bazowej, zamiast kierować się starszą notatką o zmianie stosu technologicznego w `AGENTS.md`.
- KTD2. **Wyznaczaj widok z niezmiennych faktów scenariusza, a nie z upływu czasu czy sygnałów sprzętowych.** Utrzymuj na serwerze jeden wersjonowany zestaw danych z ustalonymi czasami i strefami czasowymi, kolejnością kroków właściwą dla scenariusza oraz identyfikatorami `sim:qlt`. Oddziel czas zdarzenia od czasu zapisu lub nadejścia danych. Stosuj osobne wpisy dla odczytu czujnika, korekty, odczytu ręcznego, początku i końca usterki oraz obserwacji wypieku. Klucz dostarczonego pomiaru zbuduj z wersji zestawu danych, urządzenia, źródła i stałego identyfikatora pomiaru. Identyczne powtórzenia licz raz; zmieniona treść pod tym samym kluczem to konflikt, a nie drugi odczyt. Jawna, autoryzowana korekta w danych przykładowych wskazuje oryginał i ma własne uzasadnienie, autora, czas i informację o pochodzeniu; oba wpisy pozostają w historii. Skorygowane wartości nie usuwają usterek ani historycznych wpisów o alarmach. Pary partia/produkt pobieraj z wersjonowanego rejestru scenariusza na podstawie syntetycznego identyfikatora partii oraz z góry wskazanego syntetycznego produktu i jego wersji. Nie wyszukuj najnowszej partii produkcyjnej ani najnowszej publikacji. Dane wejściowe kontraktu określają [EVT-REQ-001](../specs/production-records.md#evt-req-001) i [REC-REQ-001](../specs/recipes.md#rec-req-001).
- KTD3. **Wyznaczaj stan urządzenia niezależnie od stanu obsługi alarmów.** W scenariuszu stosuj przykładową regułę liczbową wyłącznie do ważnego odczytu czujnika z ustalonym przypisaniem, gdy nie ma aktywnej usterki połączenia, czujnika, kalibracji ani pomiaru. Pokazuj wszystkie równoczesne przyczyny usterek zamiast zastępować je jedną flagą ustawianą przez ostatnie zdarzenie. Jeśli brakuje danych lub przypisania, stan pozostaje nieznany; samo przywrócenie działania źródła nie daje wiarygodnego bieżącego odczytu. Po ustąpieniu danej usterki wymagaj nowego, ważnego odczytu czujnika. Odczyt ręczny pokaż z jego własnym czasem i źródłem, nie usuwając luki w odczytach czujnika. Potwierdzenie odbioru i wpisy o powiązanych działaniach nie zmieniają stanu źródła. Jawne zdarzenie przywrócenia sprawności w scenariuszu oznacza jedynie koniec usterki źródła; nie ma automatycznego zamykania działań ani statusu jakości.
- KTD4. **Dopisuj zweryfikowane fakty zgłoszone przez operatora i wydawaj potwierdzenia po zatwierdzeniu transakcji.** Zastosuj wzorce prywatnych kolekcji i transakcji z `src/collections/fermentation-observations.ts` oraz `src/features/fermentation-observations/access.ts`. Użyj jednej osobnej, ukrytej kolekcji QLT ograniczonej do wersji scenariusza i urządzenia. Nie zezwalaj na odczyt ani modyfikację kolekcji przez interfejs publiczny czy administracyjny. Dopuszczaj wyłącznie wewnętrzne uprawnienie dla żądania, powiązane z uwierzytelnionym użytkownikiem i aktywną transakcją; w wywołaniach Local API obsługujących użytkownika jawnie stosuj jego uprawnienia. Przechowuj razem wersjonowane, wyłącznie dopisywane fakty i potwierdzenia zapisu. Wymuś unikalność numeru kolejnego wpisu oraz pary użytkownik/klucz żądania, by nadać przyjętym faktom jednoznaczną kolejność i nie dublować ich przy ponowieniach. W transakcji ponownie sprawdź konto i zakres uprawnień, zweryfikuj polecenie i jego odwołania do scenariusza lub dziennika. Jeśli klucz i kanoniczna postać polecenia są takie same, użyj istniejącego potwierdzenia, zanim sprawdzisz oczekiwany numer ostatniego wpisu. Zmienione polecenie z tym samym kluczem oznacza konflikt. Dla nowego klucza z nieaktualnym numerem ostatniego wpisu zwróć informację o nieaktualnym stanie bez zapisu. Dla danego wystąpienia alarmu można potwierdzić odbiór tylko raz; kolejne żądanie nie może dodać drugiego potwierdzenia. Po niejednoznacznym wyniku ponów żądanie z tym samym kluczem i treścią; nie generuj nowego klucza ani nie informuj o powodzeniu na wyrost. Nie kopiuj z FER modelu własności zdjęć ani partii.
- KTD5. **Stosuj zamknięty zestaw poleceń.** Dopuszczaj tylko potwierdzenie odbioru wyświetlonego alarmu ze scenariusza, dopisanie wpisu obsługowego lub dopisanie działania korygującego powiązanego z wyświetlonym alarmem lub usterką. Przesyłaj tylko dozwolony krok scenariusza, rodzaj działania, odwołania do celu, wyniku i dowodu, oczekiwany numer ostatniego wpisu i klucz żądania. Sprawdzaj, czy wskazane cele i dowody są odpowiednie dla działania i dostępne najpóźniej w wybranym kroku. Dotyczy to również alarmów historycznych, które pozostają dostępne po ustąpieniu usterki. Na tym etapie stały alias demonstracyjny przypisany do uprawnienia operatora wskazuje zarówno autora wpisu, jak i osobę odpowiedzialną. Dowód to identyfikator z listy dozwolonych danych przykładowych lub wyraźne wskazanie jego braku. Czas zapisu nadaje serwer; czas zdarzenia pochodzi z wybranego kroku scenariusza. Nie ma ogólnej operacji aktualizacji, zatwierdzania, wysyłania zdalnego alarmu, przesyłania danych źródłowych ani usuwania.

Publiczny wariant MAP działający lokalnie w przeglądarce uprościłby demonstrację, ale pozwoliłby jedynie zasymulować kontrolę uprawnień i nie dowiódłby zapisu po utracie odpowiedzi. Chroniony magazyn danych wykorzystuje granice dostępu już przyjęte w repozytorium i obejmuje wyłącznie dane jednorazowego użytku. Adapter EVT korzystający z danych na żywo nie może spełnić R8. Żaden z tych wariantów nie wymaga porównywania prototypów.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

**Ścieżka odczytu i odpowiedzialność za dane:** strona dziennika → weryfikacja środowiska izolowanego i sesji → dane przykładowe z listy dozwolonych oraz chroniony odczyt dziennika → czysta funkcja wyznaczająca widok → polskojęzyczny obszar roboczy. Obserwacje pochodzą z zestawu danych przykładowych, a fakty zarejestrowane przez ludzi — z dziennika. Usługa łączy je na podstawie stałych identyfikatorów i podczas wyznaczania widoku nie zmienia żadnego z tych źródeł.

**Ścieżka polecenia:** operator wybiera widoczny element → serwer ustala uprawnienia i sprawdza strukturę żądania → prywatna transakcja sprawdza aktualne uprawnienia, odwołania i oczekiwany numer ostatniego wpisu → dopisanie wpisu i zatwierdzenie transakcji lub rozpoznanie identycznego ponowienia → potwierdzenie zapisu i odświeżenie na podstawie stanu serwera albo odpowiedź określonego typu: odmowa, nieprawidłowe żądanie, nieaktualny stan, konflikt lub brak potwierdzenia. Brak potwierdzenia nie powoduje przejścia do nowego stanu.

| Warunek przy odczycie lub zapisie | Wynik |
|---|---|
| Brak środowiska izolowanego lub niezgodność środowiska | Funkcja niedostępna; brak dostępu do danych QLT |
| Środowisko zweryfikowane, ale brak dozwolonej sesji lub uprawnienia | Brak dostępu do danych dziennika i możliwości ich zmiany |
| Uprawnienie do przeglądania | Tylko odczyt |
| Uprawnienie operatora, prawidłowe i obsługiwane polecenie | Dopisanie przez prywatną ścieżkę zapisu |
| Uprawnienie operatora, polecenie nieprawidłowe lub nieobsługiwane | Brak wpisu i potwierdzenia zapisu |

**Cykl życia źródła:** brak danych lub przypisania → odczyt przykładowy spełniający kryteria → aktywna usterka (ostatni prawidłowy odczyt pozostaje w historii) → przywrócona sprawność, ale brak nowych danych → nowy odczyt spełniający kryteria. Niezależnie od tego stan odbioru alarmu zmienia się z niepotwierdzonego na potwierdzony. Powiązane działania pojawiają się w historii i nie zmieniają ani stanu źródła, ani stanu decyzji. Krok scenariusza określa pozycję w widoku, a nie trwałą kolejność wpisów w dzienniku; cofnięcie się nie usuwa zapisów ani nie pozwala wybierać przyszłych zdarzeń scenariusza jako celów działań.

**Pozycja w scenariuszu i widoczność potwierdzeń:** pokazuj fakty źródłowe i wpisy użytkowników tylko do wybranego kroku włącznie. Numer ostatniego trwale zapisanego wpisu przechowuj niezależnie od przefiltrowanego widoku. Polecenie wskazuje stały identyfikator alarmu, a nie pozycję wybranego wiersza. W odpowiedzi na odczyt nie wysyłaj jeszcze niewykorzystanych faktów źródłowych ani opcji wyboru dowodów z późniejszych kroków.

<a id="risks-and-dependencies"></a>

### Ryzyka i zależności

- Wygodny przełącznik demonstracji mógłby ujawnić rzeczywiste dane albo pozwolić na przyjęcie procedury wyglądającej na rzeczywistą. KTD1 blokuje dostęp do środowiska produkcyjnego, a KTD5 ogranicza dopuszczalne dane i operacje. Nie dodawaj odnośnika w zwykłej nawigacji ani nie włączaj demonstracji we współdzielonym wdrożeniu.
- Wartość historyczna, potwierdzenie odbioru lub wskaźnik kompletności mogą zostać błędnie odczytane jako sygnał, że wszystko jest w porządku. Żaden element interfejsu nie może sugerować monitorowania na żywo. Nieaktualne, nieprawidłowe lub nieznane dane, brak dowodu i stan działania opisuj wprost po polsku, zamiast polegać wyłącznie na kolorze.
- Jedyna zmiana we wspólnej warstwie przechowywania danych aplikacji to rejestracja nowej kolekcji i migracja, która jedynie dodaje elementy. Nie uzupełniaj wstecz ani nie przepisuj istniejących rekordów. Sprawdź migrację na jednorazowej bazie w stanie sprzed QLT i ustal, jak działa dotychczasowy dostęp poza demonstracją. Dokładne nazwy generowanych plików migracji i typów oraz ewentualne odwzorowanie konfliktów właściwe dla adaptera to szczegóły realizacji, a nie warunki wstępne.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-build-the-fixture-and-projection"></a>

### U1. Przygotowanie danych przykładowych i projekcji

**Cel:** Udostępnić w obszarze roboczym jedną deterministyczną oś czasu demonstracji ze wskazaniem źródeł.

**Wymagania:** R1–R3, R5, R6, R8. **Zależności:** brak.

**Pliki:** `src/features/quality-journal/schema.ts`, `src/features/quality-journal/fixtures.ts`, `src/features/quality-journal/projection.ts`, `src/features/quality-journal/projection.test.ts`.

**Sposób realizacji:** Wdróż KTD2–KTD3. Przed budową interfejsu zdefiniuj zaufane znaczniki czasu, typy faktów z kluczami, identyfikatory alarmów i ich wystąpień oraz zasady sprawdzania odwołań. Pliki `src/features/flow-map/fixtures.ts` i `src/features/owner-dashboard/projection.ts` potraktuj jako wzorce rozdzielenia danych przykładowych i projekcji; nie importuj ich w kodzie wykonywanym przez aplikację.

**Scenariusze testowe:**

- Obejmuje AE1. Wybierz początkowy krok scenariusza i sprawdź czas ze strefą czasową, źródło, °C, syntetyczną procedurę z wersją oraz jakość odczytu. Wybierz przypadek bez przypisania i sprawdź, czy ocena zgodności z zakresem się nie pojawia.
- Przejdź przez przypadki dotyczące zakresu, połączenia, czujnika i kalibracji. Sprawdź, czy przyczyny są odrębne i czy przy braku danych lub danych nieprawidłowych widok nie pokazuje bieżącego odczytu jako mieszczącego się w zakresie. Gdy dwie usterki nakładają się w czasie, zakończ jedną i sprawdź, czy druga pozostaje widoczna.
- Pokaż z góry ustaloną przerwę w działaniu i przypadający na nią odczyt ręczny z osobnego źródła. Po przywróceniu sprawności bez nowego odczytu czujnika spełniającego kryteria bieżący stan pozostaje niezweryfikowany, a luka widoczna. Późniejszy świeży odczyt nie uzupełnia luki wstecz.
- Odtwórz dwukrotnie ten sam pomiar `S1`, następnie prześlij inne dane pod jego identyfikatorem, a potem jawnie powiązaną korektę. Sprawdź, czy pozostaje jeden oryginał, rozbieżność jest oznaczona jako konflikt, można ustalić autora korekty i żaden element historii nie został usunięty.
- Obejmuje AE3. Ustal powiązania przygotowanej pary partia/produkt i obserwacji wypieku; pary brakujące, niedopasowane i nieznane pozostają bez powiązania, bez zastępczego przypisywania ostatniej partii.

**Weryfikacja:** Dla identycznych kroków scenariusza i faktów zarejestrowanych przez ludzi ponowne wyznaczenie projekcji daje te same stany źródeł, identyfikatory alarmów i powiązania zapewniające identyfikowalność.

<a id="u2-guard-and-persist-authorized-journal-entries"></a>

### U2. Kontrola dostępu i trwały zapis wpisów uprawnionych osób

**Cel:** Potwierdzać działania operatora dopiero po ich przyjęciu przez chroniony dziennik syntetyczny.

**Wymagania:** R4–R8. **Zależności:** U1.

**Pliki:** `src/features/quality-journal/access.ts`, `src/features/quality-journal/service.ts`, `src/features/quality-journal/journal.actions.ts`, `src/features/quality-journal/journal.actions.test.ts`, `src/collections/quality-journal.ts`, `src/payload.config.ts`, `src/migrations/index.ts`, wygenerowana migracja i migawka w `src/migrations/`, `src/tests/quality-journal.integration.test.ts`.

**Sposób realizacji:** Wdróż KTD1 oraz KTD4–KTD5. Przechowuj dane przykładowe na serwerze i zwracaj jedynie wybraną projekcję i dozwolone opcje poleceń. Przygotuj syntetyczne uprawnienia wyłącznie w jednorazowym środowisku testowym. Wzoruj typy błędów na `src/features/fermentation-observations/observation.actions.ts`, a sprawdzenia na rzeczywistej, izolowanej bazie — na `src/tests/fermentation-observations.integration.test.ts`. Ponownie wygeneruj artefakty Payload tylko tam, gdzie wymaga tego repozytorium.

**Scenariusze testowe:**

- Zapisz każdy z czterech rodzajów wpisów obsługowych i odczytaj autora, czasy oraz wybrany dowód lub informację o jego braku. Zapisuj działanie korygujące wyłącznie dla prawidłowego celu i zachowuj historię jego wyników i dowodów.
- Przed dopisaniem czegokolwiek do QLT odmów zapisu użytkownikom anonimowym, bez przypisania, z cofniętym uprawnieniem oraz z uprawnieniem tylko do odczytu. Odrzucaj próby nadpisania tożsamości autora, identyfikatory rzeczywiste lub nieznane, operacje zatwierdzania i cele z późniejszych kroków. Odmów bezpośredniego dostępu do kolekcji nawet po zalogowaniu na dozwolone konto demonstracyjne. Brak potwierdzenia bazy docelowej lub niezgodność bazy po inicjalizacji blokuje zarówno odczyt danych strony, jak i polecenia.
- Potwierdź odbiór jednego alarmu, a następnie prześlij kolejne potwierdzenie z nowym kluczem żądania. Historia zawiera jedno potwierdzenie odbioru i żadnego działania korygującego. Następnie można dopisać odrębne, prawidłowe działanie bez zmiany stanu źródła.
- Zasymuluj awarię przed zatwierdzeniem transakcji i sprawdź, czy nie ma zapisu ani komunikatu o powodzeniu. Zasymuluj utratę odpowiedzi po udanym zapisie i ponów pierwotne żądanie w całości; otrzymasz utrwalone potwierdzenie bez zdublowania wpisu. Ponowienie pod tym kluczem ze zmienionymi danymi powinno dać konflikt.
- Wykonaj w jednorazowej bazie dwa nowe polecenia wskazujące ten sam numer ostatniego wpisu. Dla tego numeru można zatwierdzić najwyżej jedno z nich; polecenie, które przegrało, otrzymuje odpowiedź o nieaktualnym stanie lub braku potwierdzenia. Nie pozostają częściowe wpisy, a wynik ustala się przez ponowny odczyt lub identyczne ponowienie żądania.

**Weryfikacja:** Po przeładowaniu strony historia zawiera wyłącznie zatwierdzone wpisy dokonane z odpowiednimi uprawnieniami. Ponowne użycie identyfikatora żądania nie może zdublować działania ani sprawić, że nieudany zapis będzie wyglądał na potwierdzony.

<a id="u3-expose-one-polish-demo-workspace"></a>

### U3. Udostępnienie jednego polskojęzycznego obszaru demonstracyjnego

**Cel:** Umożliwić operatorowi demonstracyjnemu przeglądanie historii alarmów i rejestrowanie dowodów bez ryzyka pomylenia demonstracji z monitorowaniem.

**Wymagania:** R1–R8. **Zależności:** U1, U2.

**Pliki:** `src/app/(app)/quality-journal/page.tsx`, `src/features/quality-journal/components/QualityJournal.tsx`, `src/features/quality-journal/components/QualityJournal.module.css`, `src/features/quality-journal/components/QualityJournal.test.tsx`.

**Sposób realizacji:** Oprzyj się na wzorcu strony dynamicznej z `src/app/(app)/owner-dashboard/page.tsx`, stanach formularza z `src/features/fermentation-observations/components/BatchWorkspace.tsx` i zasadach z `docs/design-system.md`. Na początku umieść `Dziennik urządzenia — demo` i stale widoczne oznaczenie danych syntetycznych. Jakość odczytów i historię pokaż przed formularzami operatora. Udostępnij wybór ustalonych kroków, dostępne listy alarmów i działań oraz pola partii i dowodów z informacją o ważności powiązań. Osobom z dostępem tylko do odczytu nie pokazuj elementów służących do zapisu. Po przekroczeniu czasu oczekiwania zachowaj wersję roboczą i pierwotne żądanie, blokuj powtórne wysłanie w trakcie oczekiwania, a po potwierdzonym zapisie lub odpowiedzi o nieaktualnym stanie ponownie odczytaj dane.

**Scenariusze testowe:**

- Obejmuje AE2. Potwierdź odbiór o `08:05`. Przejdź do `09:00` i `10:00`, aby dodać czyszczenie i naprawę bez dowodu, a następnie w późniejszym kroku zapisz działanie korygujące dla tego samego alarmu. Sprawdź, czy cztery wpisy pozostają odrębne, ich czasy zdarzeń ze scenariusza są zachowane po przeładowaniu strony, a brak dowodu jest opisany tekstem. Cofnij się o krok i sprawdź, czy późniejsze wpisy znikają z widoku, lecz nie są usuwane.
- Wybierz utratę połączenia po prawidłowym odczycie i sprawdź, czy poprzedni odczyt oznaczono jako historyczny. Przejdź do kroku z nieznaną partią i sprawdź, czy brak identyfikowalności wskazano wprost.
- Jeśli wynik nie jest potwierdzony, pokaż `Nie potwierdzono zapisu`, zachowaj formularz i identyfikator żądania i nie wyświetlaj wpisu jako zapisanego, dopóki nie potwierdzi tego odczyt z serwera. W razie odmowy dostępu lub przy dostępie tylko do odczytu nie pokazuj elementów sterujących operatora ani ukrytych danych.
- Używając wyłącznie klawiatury, wybierz krok, sprawdź alarm, wyślij formularz lub ponów wysyłkę i przejdź do komunikatu o stanie, zachowując logiczną kolejność fokusu. Na telefonie i tablecie etykiety dowodów pozostają czytelne bez polegania na kolorze.

**Weryfikacja:** Operator i osoba z dostępem tylko do odczytu mogą wykonać wszystkie dozwolone im kroki, korzystając z tej samej projekcji dowodów. Interfejs nie udostępnia zatwierdzania, pobierania danych ze źródeł ani sterowania urządzeniem.

<a id="u4-prove-the-built-demo-and-document-its-limits"></a>

### U4. Sprawdzenie zbudowanej demonstracji i udokumentowanie jej granic

**Cel:** Uzyskać odtwarzalne dowody ze wskazaniem źródeł, bez uznawania za spełnione kolejnych warunków dotyczących sprzętu lub wydania.

**Wymagania:** R1–R8. **Zależności:** U1–U3.

**Pliki:** `scripts/quality-journal-smoke.ts`, `src/tests/fixtures/quality-journal-smoke.ts`, `package.json`, `docs/verification/quality-journal.md`, `docs/index.md`.

**Sposób realizacji:** Zastosuj wzorzec własnego środowiska na interfejsie pętli zwrotnej i jednorazowej bazy z `scripts/owner-dashboard-smoke.ts` oraz wzorzec odczytu po zapisie z `scripts/fermentation-observations-smoke.ts`. Uruchom testy na osobnych, jednorazowych kontach syntetycznych. Usuń wyłącznie zasoby należące do środowiska testowego. Dodaj odnośnik do dowodów w indeksie dokumentacji, nie oznaczając zadania źródłowego jako w pełni ukończonego i nie zmieniając warunków wydania QLT/ASS.

**Scenariusze testowe:**

- Serwer uruchomiony ze zbudowanej wersji odmawia dostępu do obszaru roboczego bez powiązania z właściwym środowiskiem izolowanym. Po powiązaniu odmawia dostępu użytkownikom anonimowym lub bez uprawnień, osobie przeglądającej pokazuje widok tylko do odczytu i przyjmuje polecenie operatora uwierzytelnionego za pomocą pliku cookie. Bezpośrednie operacje CRUD na kolekcji QLT są niedozwolone, a inna ścieżka aplikacji nadal działa tak jak wcześniej.
- Przejdź jako operator przez usterkę, potwierdzenie odbioru i działanie korygujące. Sprawdź, czy historia scenariusza pozostaje nienaruszona i czy po ponownym uruchomieniu procesu z tą samą jednorazową bazą można odczytać zatwierdzone wpisy dziennika. Ponowienie pierwotnego polecenia zwraca pierwotne potwierdzenie zapisu.
- Zastosuj migrację dodającą nowe elementy do jednorazowej bazy w stanie sprzed QLT. Sprawdź, czy istniejące rekordy aplikacji pozostały niezmienione i czy nie są potrzebne integracje ze źródłami na żywo ani wstępnie wprowadzone rzeczywiste profile.
- W przeglądarce sprawdź przypadki znanej i nieznanej partii, brak dowodu, komunikaty po błędzie i przekroczeniu czasu oczekiwania oraz stałą widoczność oznaczenia demonstracji. Uwzględnij obsługę klawiaturą i rozmiary widoku telefonu, komputera oraz tabletu używanego na produkcji. Oddzielnie odnotuj sprawdzenia przeprowadzone i pominięte.

**Weryfikacja:** Dokumentacja dowodowa rozróżnia zachowanie zbudowanego serwera, wyniki sprawdzeń w przeglądarce i kontrole, których nie wykonano. Wskazuje objęte weryfikacją części kryteriów akceptacji QLT i wyraźnie wyłącza próby sprzętowe, zatwierdzenie z QLT-002 oraz wydanie do użytku z rzeczywistymi danymi.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Poniższe kontrole należy przeprowadzić podczas realizacji; nie są to wyniki uzyskane podczas planowania. Użyj wersji Node wskazanej w repozytorium i jednorazowych środowisk docelowych zgodnie z `docs/index.md`.

| Kontrola | Oczekiwane dowody |
|---|---|
| `npm run test` | Nowe testy projekcji, działań i interfejsu oraz dotychczasowy zestaw testów regresji |
| `npm run test:integration` | Dowody izolacji danych, obsługi zapisu współbieżnego, egzekwowania uprawnień oraz obsługi duplikatów i niepotwierdzonych zapisów |
| `npm run lint`, `npm run typecheck`, `npm run security` | Wyniki kontroli repozytorium; zgłoś wykryte problemy bezpieczeństwa lub pominięte kontrole zamiast deklarować powodzenie |
| `npm run build`, następnie planowane `npm run test:quality-journal:production` | Przebieg z uwierzytelnianiem przez plik cookie na zbudowanym serwerze, odmowy dostępu przy kontroli warunków i przy próbie dostępu do kolekcji, migracja oraz odczyt po ponownym uruchomieniu w środowiskach jednorazowych |
| Sprawdzenia w przeglądarce w U3/U4 | Opisy stanów dowodów po polsku, obsługa klawiatury i fokusu, powiększenie oraz układy dla wąskiego ekranu, komputera i tabletu |

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Wyniki weryfikacji U1–U4 są zgodne z oczekiwaniami i udokumentowane potwierdzeniami. Jeśli brakuje wymaganego dowodu, odnotuj brak zamiast uznawać dany wynik za osiągnięty. Stosuj [wspólne zasady dokumentowania dowodów](../projects/README.md#common-evidence) przy zapisywaniu wersji bazowej, daty, dokładnych wyników dla poszczególnych wymagań, uprawnień, nieudanych zapisów i pominiętych kontroli.
- Historia dziennika wskazuje autora, pochodzenie danych i braki w dowodach. Każda obserwacja źródłowa jest liczona tylko raz. Ani potwierdzenie odbioru alarmu, ani niepotwierdzony zapis nie zastępują działania korygującego.
- Poza jednorazowym środowiskiem obszar roboczy odmawia dostępu. Na tym etapie nie wolno włączać rzeczywistych progów, danych na żywo ani ścieżki sterowania. Żadne zadanie, test ani deklaracja dotycząca demonstracji nie stanowią zgody na wydanie.
- Usuń tymczasowe eksperymenty i artefakty należące do środowiska testowego. Pozostaw bez zmian niezwiązane plany i obowiązujący zakres zadania.
