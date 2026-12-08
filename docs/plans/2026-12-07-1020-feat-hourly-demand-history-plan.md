---
title: Godzinowa historia popytu — plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="hourly-demand-history---plan"></a>

# Godzinowa historia popytu — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Uprawniony analityk może sprawdzić, co się sprzedało, kiedy zabrakło towaru oraz jakie dane wejściowe były znane w danym momencie. Widok odróżnia brak obserwacji od potwierdzonego zera i pokazuje sprzedaż jako obserwację, bez szacowania popytu.
- **Środki:** Lokalny obszar roboczy tylko do odczytu, w którym serwer sprawdza uprawnienia przy każdym uruchomieniu (KTD1), oraz jeden wersjonowany plik z danymi godzinowymi (KTD2).
- **Podstawa:** [TASK-DEM-001](../projects/demand.md#task-dem-001) określa zakres prac, a [DEM-REQ-001](../specs/demand.md#dem-req-001) i [DEM-AC-001](../specs/demand.md#dem-ac-001) określają zachowanie i kryteria akceptacji. Docelowy punkt wyjścia: `feat/demand-history` w rewizji `dcb090d`.
- **Realizacja:** U1 → U2 → U3. Po uzyskaniu zgody można wykonać te etapy kolejno w bieżącej sesji. Weryfikację należy zakończyć na dowodach z danych syntetycznych. Za zgodę na użycie rzeczywistych kont i danych odpowiadają osoba odpowiedzialna za wydanie oraz osoba weryfikująca jakość i bezpieczeństwo.

---

<a id="product-contract"></a>

## Ustalenia produktowe

<a id="summary"></a>

### Podsumowanie

Dodać polskojęzyczny obszar roboczy `Historia sprzedaży i dostępności`, w którym można przeglądać jedną niezależną migawkę danych godzinowych, podając dokładny identyfikator SKU, zakres dat lokalnych i strefę czasową.

<a id="problem-frame"></a>

### Opis problemu

Pozycja sprzedaży nie mówi analitykowi, czy później w tej samej godzinie nadal można było kupić produkt. Brak obserwacji sprzedaży lub dostępności można pomylić z zerem. Zapis pogody może sprawiać wrażenie, że dane były znane już w chwili obserwacji, choć dotarły dopiero następnego dnia.

<a id="requirements"></a>

### Wymagania

**Historia i dane źródłowe**

- R1. Wybrać jedno wersjonowane źródło danych godzinowych dostarczone z zewnątrz. Pokazać dokładny, stabilny identyfikator SKU i zakres dat lokalnych w zadeklarowanej strefie, z uwzględnieniem godzin pominiętych i powtórzonych przy zmianie czasu (DEM-REQ-001).
- R2. Oddzielić zaobserwowaną sprzedaż od czasu niedostępności towaru. Dla każdej z tych miar odróżnić jawne zero od wartości nieznanej. Wskazać godziny ocenzurowane i nieocenzurowane, nie przedstawiając sprzedaży jako popytu ani nie przypisując wartości utraconej sprzedaży bez podstaw (DEM-REQ-001 / DEM-AC-001).
- R3. Pokazać dostarczone wartości cech, ich znaczenie w postaci źródłowej, pochodzenie oraz moment, od którego były znane. Jawnie oznaczyć brak wartości lub informacji o jej dostępności. Nie wywodzić momentu dostępności z czasu obserwacji (DEM-REQ-001).

**Dostęp i komunikaty**

- R4. Tylko uprawniony użytkownik może otworzyć obszar roboczy i uruchomić w nim przetwarzanie. Odróżnić poprawny pusty wynik, błąd pliku, odczytu lub walidacji oraz odmowę dostępu (weryfikacja TASK-DEM-001).
- R5. Zastosować polski interfejs i obowiązujące [zasady projektowania i dostępności](../design-system.md#ui-accessibility). Zweryfikować tę część funkcji wyłącznie na danych syntetycznych.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Obejmuje R1–R3 / DEM-AC-001.** Dla SKU `A` odnotowano sprzedaż 20 sztuk przed 10:00 i brak towaru przez cały okres 10:00–12:00. Dla wybranego zakresu widok pokazuje sprzedaż 20 sztuk objętą obserwacją i 120 minut potwierdzonej niedostępności. Brak danych pogodowych jest jawnie oznaczony. Nie pojawia się ani oszacowanie popytu, ani zero jako wartość utraconej sprzedaży.

<a id="scope-boundaries"></a>

### Granice zakresu

- Zakres nie obejmuje modelu popytu, wartości bazowej ani rekomendacji (od TASK-DEM-002), uzgadniania kosztów i zwrotów, wnioskowania o stanie zapasów, eksportu, automatycznego pobierania danych ani nowego systemu ról.
- Bez przyjmowania danych do systemu i bez zapisywania wyniku: do ponownego wykonania analizy służy zewnętrzna migawka. Nowszą rewizję źródła trzeba wczytać jawnie. Zakres nie obejmuje zmian w OPS, mapowania receptur ani zatwierdzania użycia rzeczywistych danych.

---

<a id="planning-contract"></a>

## Ustalenia dotyczące realizacji

<a id="assumptions"></a>

### Założenia

Na potrzeby tej ograniczonej weryfikacji przypisać analitykowi istniejącą rolę `administrator`, tak jak w OPS. Jeden plik odpowiada jednej lokalizacji i jednej strefie czasowej. Daty lokalne muszą mieścić się w latach 2000–2099, a wybierany zakres może obejmować najwyżej 31 dni, licząc oba dni graniczne. Na początek obsługiwać `Europe/Warsaw` i `UTC`; pozostałe strefy odrzucać z wyraźnym komunikatem. Są to granice zakresu wersji v1, a nie progi jakości ani założenia dotyczące przyszłego dostawcy danych.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Sprawdzać uprawnienia przy każdym uruchomieniu; analizować dane w pamięci przeglądarki.** Strona po stronie serwera i akcja przetwarzania wywoływana bez danych korzystają ze wspólnej kontroli roli DEM na podstawie uwierzytelnienia bieżącego żądania w Payload. Każde użycie przycisku `Przygotuj szereg` wymaga nowej decyzji serwera. Odczyt bajtów wolno rozpocząć dopiero po uzyskaniu zgody dla bieżącej próby. Nie wykorzystywać wcześniejszej decyzji ani nie wysyłać na serwer bajtów pliku, metadanych, SKU, dat czy wyników. Wyjątek w usłudze uwierzytelniania blokuje operację: należy zgłosić błąd sprawdzania uprawnień, a nie odmowę dostępu czy puste źródło. Kontrola chroni przebieg operacji w aplikacji, nie pliki już znajdujące się na urządzeniu użytkownika. Nie wprowadzać dla DEM odczytów ani zapisów przez Local API, kolekcji, migracji, przechowywania danych, pamięci podręcznej ani telemetrii. Jedynym sposobem odtworzenia analizy DEM jest ponowne wybranie pierwotnej migawki. Rozwiązanie ma węższy zakres niż przesyłanie plików na serwer czy przyjmowanie danych w OPS i spełnia wymóg audytu bez zapisywania wyniku.
- KTD2. **Ścisły format JSON dla danych godzinowych w UTF-8.** Przed dekodowaniem sprawdzić limit 1 MiB; dopuścić najwyżej 5000 wierszy. Wymagać, aby `schemaVersion` było ciągiem znaków `dem-hourly/v1`. Wymagane są też `sourceId`, `sourceVersion` (niezmienna rewizja nadana przez dostawcę), `locationId`, `zone` i `rows`. Każdy wiersz zawiera dokładny identyfikator `sku` z rozróżnieniem wielkości liter, stabilny `recordId`, lokalny początek godziny `hourStart` z przesunięciem względem UTC (`YYYY-MM-DDTHH:00:00±HH:mm`), `soldPieces` (liczba sztuk brutto: nieujemna bezpieczna liczba całkowita lub null), `stockoutMinutes` (liczba całkowita od 0 do 60 lub null), `wastePieces` (nieujemna bezpieczna liczba całkowita lub null) oraz `features`. Liczba sztuk lub minut inna niż null oznacza, że dostawca objął obserwacją całą daną godzinę. Zero minut niedostępności potwierdza, że godzina była objęta obserwacją i nie zabrakło towaru; nie świadczy o dostępności towaru w godzinach zamknięcia ani poza obserwacją. Przy częściowym lub niepotwierdzonym pokryciu stosować null. Straty towaru wykazywać osobno; zwroty towaru i pieniędzy nie zmieniają obserwacji sprzedaży brutto ani nie potwierdzają dostępności. Odrzucić cały plik bez zwracania częściowych wyników, jeśli zawiera nieznaną wersję schematu lub nieznane pola, błędne bajty lub wiersze, powtórzony identyfikator rekordu lub parę `(sku, instant)` (nawet przy identycznej treści), niemożliwy czas lub przesunięcie, niebezpieczną sumę albo wartość poza dopuszczalnymi granicami. Identyfikatory nie mogą być puste ani składać się z samych białych znaków. Obowiązuje limit 128 znaków, bez białych znaków na początku i końcu oraz bez znaków sterujących. To format inny niż [OPS CSVv1](../formats/kopiec-sales-csv-v1.md): tamten zawiera pozycje sprzedaży brutto z cenami, ale nie opisuje pokrycia godzin obserwacjami, czasu niedostępności ani metadanych cech.
- KTD3. **Zachować źródłowe wartości cech i informację o czasie ich dostępności.** W wymaganym obiekcie `features` opcjonalne są wpisy `weekday`, `season`, `holiday`, `weather`, `promotion`, `localEvent`. Każdy obecny wpis zawiera skalarną wartość JSON bez konwersji typu lub null (`rawValue`), niepuste `sourceRef` (wskazanie dostawcy oraz rekordu lub wersji, nie same białe znaki) i `firstKnownAt` (chwila w formacie RFC 3339 z przesunięciem względem UTC lub null; nie podstawiać północy, czasu obserwacji ani wczytania). Stosować daty kalendarzowe i przesunięcia w zapisie ISO, sprawdzać, czy daty istnieją w kalendarzu, i porównywać chwile w czasie. Znaczniki czasu ze źródła nie muszą być podane w strefie zakładu. Ciągi znaków w wartościach cech i odwołania do źródeł ograniczyć do 256 znaków. Wyświetlać je jako zwykły tekst, nigdy jako odnośniki lub HTML. Zachować źródłowy znacznik czasu i wartość, również false i zero. Dla wartości nieobecnej lub równej null wyświetlić `Brak cechy`, a gdy nie wiadomo, od kiedy zaobserwowana wartość była dostępna — `Nieznany moment dostępności`. Pokazać podany moment, od którego wartość była znana, nawet jeśli przypada po danym przedziale godzinowym. Nie przesądzać, czy wartość można wykorzystać w prognozie. Pochodzenie danych o sprzedaży, niedostępności i stratach ustalać na podstawie metadanych całego pliku oraz `recordId`.
- KTD4. **Filtrować według dokładnych kluczy, a godziny kwalifikować niezależnie.** Wymagać dokładnej zgodności SKU i strefy z danymi źródłowymi. Sprawdzić obie daty kalendarzowe, następnie wyznaczyć przedział `[local start midnight, midnight after inclusive end)` od lokalnej północy na początku pierwszego dnia do północy po ostatnim dniu (bez niej) i przechodzić przez niego co godzinę czasu UTC. Dla każdego podanego czasu lokalnego z przesunięciem sprawdzić, czy przeliczenie tam i z powrotem w zadeklarowanej strefie daje ten sam czas i przesunięcie. Sortować według rzeczywistej kolejności chwil, a przy czasie lokalnym wyświetlać przesunięcie. Jeśli po sprawdzeniu całego pliku nie ma dopasowań, wyświetlić `Brak danych dla wybranego SKU i okresu`. Przy niepustym wyniku oznaczyć godziny bez pasującego wiersza jako brak danych, a nie zaobserwowane zero. Dla każdej godziny: potwierdzony dodatni czas niedostępności → `Ocenzurowana`, nawet przy nieznanej sprzedaży; potwierdzony zerowy czas niedostępności i znana sprzedaż → `Nieocenzurowana`; w pozostałych przypadkach → `Brak danych do kwalifikacji`. Braki danych o sprzedaży i niedostępności wskazywać osobno, niezależnie od tej etykiety. Nie wnioskować o rzeczywistym popycie nawet w godzinach nieocenzurowanych. Sumować tylko znane wartości. Dla każdej miary pokazać liczbę godzin objętych obserwacją na tle oczekiwanej liczby godzin. Gdy nie jest znana żadna wartość, zamiast zera wskazać brak danych.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

```mermaid
flowchart LR
    Session[Bieżąca sesja] --> Guard[Kontrola uprawnień DEM na serwerze]
    Guard --> Page[Szkielet chronionej strony]
    Guard --> Gate[Decyzja o uprawnieniach dla danej próby]
    Gate --> Reader[Odczyt pliku w przeglądarce]
    File[Niezależna migawka] --> Reader
    Reader --> Series[Walidacja i tworzenie szeregu godzinowego]
    Series --> View[Widok audytowy w języku polskim]
```

- **Przebieg:** bezczynność → sprawdzanie uprawnień → odczyt → wynik z danymi lub wynik pusty. Odmowa lub niedostępność usługi sprawdzającej uprawnienia zatrzymuje operację przed odczytem; źródło nieczytelne lub niepoprawne zatrzymuje ją przed utworzeniem szeregu. Zmiana wyboru, wyczyszczenie formularza lub odmontowanie komponentu unieważnia każdą trwającą próbę i usuwa wcześniejsze wyniki. Ponowienie wymaga nowej decyzji serwera.
- **Kwalifikacja:** sprawdzić strukturę pliku i wiersze → wybrać wiersze pasujące zarówno do SKU, jak i do lokalnego zakresu dat → utworzyć przedziały godzinowe identyfikowane przez chwilę ich rozpoczęcia → sklasyfikować pokrycie obserwacjami i wyświetlić fakty ze źródła. Brak źródła, brak dopasowań i brak danych dla pojedynczej godziny to różne stany.

<a id="risks-and-dependencies"></a>

### Ryzyka i zależności

Produkcyjne dane sprzedażowe mogą być wrażliwe handlowo. Do tej weryfikacji używa się wyłącznie fikcyjnych danych i tymczasowych kont testowych. Przed rzeczywistym użyciem potrzebne są próbka od dostawcy oraz udokumentowane mapowanie: stabilnych identyfikatorów SKU i lokalizacji, liczby sztuk brutto i jawnie określonego zakresu obserwacji dostępności, strefy i zmian czasu, pochodzenia cech i momentu, od którego były znane, a także znaczenia wersji i rewizji. Osoba odpowiedzialna za wydanie musi udokumentować zgodne, niezależne źródło lub spełnienie odpowiedniego warunku wstępnego OPS, uprawnienia do źródła, przegląd [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005) oraz zastosowanie właściwych [zabezpieczeń P0](../engineering-assurance.md#poziomy-wdrożenia). Ani etykiety danych testowych, ani kontrola dostępu do odczytu lokalnego pliku nie potwierdzają zatwierdzenia źródła. Realizacja tej części nie zależy od OPS, DEC-001 ani DEC-002. Podstawę interpretacji danych stanowią [SAL-REQ-001 / SAL-REQ-004](../specs/sales-returns.md#sal-req-001) oraz [STK-REQ-002](../specs/stock-inventory.md#stk-req-002).

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-source-profile-and-hourly-series"></a>

### U1. Profil źródła i szereg godzinowy

- **Cel:** Uzyskać deterministyczny szereg do audytu na podstawie jednej zweryfikowanej migawki. **Wymagania:** R1–R3, AE1. **Zależności:** brak.
- **Pliki:** Nowy `src/features/demand-history/schema.ts` oraz `series.ts` i `series.test.ts` w tym samym katalogu funkcji; osobne pliki `docs/examples/dem-hourly-v1.json` i `docs/formats/dem-hourly-v1.md`.
- **Sposób realizacji:** Zaimplementować KTD2–KTD4 jako czyste funkcje walidacji i tworzenia szeregu. Wersjonować opis mapowania. Dane testowe dostarczyć w pliku wybieranym przez analityka; nie wczytywać ich automatycznie ani nie dołączać do pakietu aplikacji. Wzorować się na ścisłej walidacji źródła w `src/features/operational-balances/csv.ts` i sprawdzaniu przesunięcia przez przeliczenie w obie strony w `src/features/workforce/time.ts`, nie dodając zależności między modułami funkcji.
- **Scenariusze testowe:**
  - Obejmuje AE1. Wczytać fikcyjny szereg dla `A` ze sprzedażą 20 sztuk o 09:00 i dwoma przedziałami po 60 minut niedostępności. W jednej z godzin bez towaru jawnie zapisać zerową sprzedaż, a w drugiej pozostawić sprzedaż nieznaną. Oczekiwany wynik: 20 potwierdzonych sztuk sprzedaży, 120 potwierdzonych minut niedostępności, obie godziny ocenzurowane, niepełne pokrycie obserwacjami sprzedaży i brak danych pogodowych.
  - Dodać godzinę z obserwacją `0/0`, godziny z `null/0` i `0/null` oraz godzinę bez wiersza. Tylko `0/0` powinna być nieocenzurowana. Pozostałe trzy pozostają bez kwalifikacji, a braki są oznaczone w odpowiednich komórkach osobno.
  - Uwzględnić `A1`, `a`, wiersze spoza lokalnego zakresu dat i jeden wiersz przypadający dokładnie o północy rozpoczynającej kolejny dzień, już poza zakresem. Nie wliczać ich do `A`. Poprawna pusta lista wierszy albo brak dokładnego dopasowania daje pusty wynik, a nie błąd; wybór poprawnej strefy niezgodnej ze źródłem daje błąd wyboru.
  - W strefie Warszawy dzień 2026-03-29 daje 23 przedziały godzinowe bez 02:00, a 2026-10-25 daje 25 przedziałów z dwiema godzinami 02:00 o różnych przesunięciach, w rzeczywistej kolejności. Błędne przesunięcia i wiersze z nieistniejącym czasem lokalnym powodują odrzucenie pliku. Dzień w UTC ma 24 przedziały.
  - Zachować obserwację pogody, która według źródła stała się znana dopiero następnego dnia, wartość false dla promocji, zero dla cechy liczbowej i wartość, dla której nie wiadomo, od kiedy była znana. Nie uzupełniać brakującego czasu dostępności znacznikiem czasu przedziału godzinowego.
  - Odrzucić błędne bajty lub niezgodny schemat, niepoprawny lub odwrócony zakres dat, powtórzone klucze identyfikujące dane, dane wejściowe przekraczające limity i sumy poza bezpiecznym zakresem. Nie zwracać częściowych wyników.
- **Weryfikacja:** Plik testowy, opis formatu i testy czystych funkcji są zgodne co do wszystkich jednostek, limitów, kluczy i sposobu oznaczania braków.

<a id="u2-authenticated-read-and-processing-boundary"></a>

### U2. Kontrola dostępu do odczytu i przetwarzania

- **Cel:** Uniemożliwić zarówno otwarcie strony, jak i rozpoczęcie przetwarzania, jeśli nie uda się potwierdzić uprawnień. **Wymagania:** R4–R5. **Zależności:** U1 do weryfikacji pełnego przebiegu na pliku testowym.
- **Pliki:** Nowe `src/app/(app)/demand-history/page.tsx`, `src/features/demand-history/access.ts`, `src/features/demand-history/processing.actions.ts`, `src/features/demand-history/processing.actions.test.ts`; nowy `scripts/demand-history-smoke.ts` i odpowiadający mu skrypt `test:demand:production` w `package.json`.
- **Sposób realizacji:** Wdrożyć KTD1, wzorując kontrolę uprawnień na `src/features/operational-balances/metadata.actions.ts` i `access.ts`, a nie na akcji przyjmowania danych. Wykorzystać istniejące logowanie `/recipes`. Zarówno przy wejściu na stronę, jak i w samej akcji odróżniać odmowę dostępu od błędu sprawdzania uprawnień. Przygotować izolowaną sesję na serwerze uruchomionym ze zbudowanej aplikacji według wzoru z `scripts/operational-balances-smoke.ts`, pomijając ścieżki trwałego zapisu potwierdzeń.
- **Scenariusze testowe:**
  - W zbudowanej aplikacji strona pokazuje elementy sterujące użytkownikowi tymczasowego konta administratora. Osoba niezalogowana ani użytkownik bez roli administratora nie widzą danych ani elementów sterujących obszaru roboczego. Bezpośrednie wywołanie przetwarzania osobno sprawdza uprawnienia: zezwala administratorowi i odmawia w obu pozostałych przypadkach.
  - Administrator otwiera obszar roboczy, traci sesję, a następnie wysyła formularz. Serwer odmawia dostępu i odczyt pliku w ogóle się nie rozpoczyna (połączyć z U3). Wyjątek po stronie infrastruktury skutkuje błędem sprawdzania uprawnień, a nie odmową dostępu ani błędem źródła.
- **Weryfikacja:** W zbudowanej aplikacji zarówno trasa, jak i akcja korzystają z bieżącej sesji przy każdej próbie. DEM nie udostępnia mechanizmu trwałego zapisu ani interfejsu API, a zasoby statyczne nie zawierają chronionego źródła.

<a id="u3-polish-audit-workspace-and-proof"></a>

### U3. Polski obszar roboczy do audytu i jego weryfikacja

- **Cel:** Przygotować użyteczny ekran, który wyjaśnia, co źródło mierzy, a czego nie mierzy. **Wymagania:** R1–R5, AE1. **Zależności:** U1, U2.
- **Pliki:** Nowy `src/features/demand-history/components/DemandHistoryWorkspace.tsx` oraz w tym samym katalogu `DemandHistoryWorkspace.module.css` i `DemandHistoryWorkspace.test.tsx`; zmienić `src/components/Header/index.tsx` i `src/tests/navigation-modal.test.tsx`. Po wykonaniu prac dodać notatkę z weryfikacji `docs/verification/demand-history.md`.
- **Sposób realizacji:** Zachować spójność z `PageLayout`, `InputField`, `Button` i wzorcami obsługi pliku lokalnego, komunikatów o stanie i tabeli w `SalesCsvPreview.tsx`, bez przejmowania interfejsu historii i przyjmowania danych. Umieścić wybór pliku, dokładny SKU, daty graniczne włącznie i strefę w jednej karcie filtrów, z jedną akcją główną i przyciskiem `Wyczyść`. Przed wysłaniem formularza wyjaśnić, jaki format pliku wybrać. Jeśli nie wybrano pliku, poprosić o jego wskazanie bez uruchamiania sprawdzania uprawnień ani odczytu. W trakcie operacji zablokować ponowne wysłanie formularza, pozostawiając możliwość wyczyszczenia. Zarówno przy wyniku z danymi, jak i przy wyniku pustym pokazać wybrany zakres i identyfikatory sprawdzonej migawki, aby analityk wiedział, co zostało sprawdzone. Po pomyślnym uzyskaniu danych pokazać pod tymi informacjami sumy z obserwacji, pokrycie obserwacjami oraz tabelę w kolejności chronologicznej z podpisem, tekstowymi etykietami stanu, lokalnym przesunięciem względem UTC i rozwijanymi szczegółami danych źródłowych. Przygotować krótkie polskie komunikaty dopasowane do sytuacji: stan początkowy, operacja w toku, błędny wybór, nieczytelne lub niepoprawne źródło, pusty wynik, odmowa dostępu i błąd sprawdzania uprawnień. Umieścić tabelę w obszarze z etykietą, który można przewijać klawiaturą; nie dopuścić do przekroczenia szerokości strony. Wykorzystać istniejące tokeny projektowe, cienie o ostrych krawędziach i CSS Modules. Zapewnić widoczny fokus, ogłaszanie błędów przez technologie asystujące i wygodną obsługę dotykową elementów sterujących. Sprawdzać numer generacji uruchomienia jak w OPS, aby spóźniona odpowiedź dotycząca uprawnień lub odczytu pliku nie wyświetliła ponownie danych po wyczyszczeniu lub zmianie wyboru.
- **Scenariusze testowe:**
  - Przetworzyć plik testowy AE1 i sprawdzić wiersz: wartości, jednostki, kwalifikacja, wersja źródła i odwołanie do wiersza oraz moment, od którego wartość była znana, lub oznaczenie braku są dostępne jako tekst. Oba wiersze dla 02:00 w strefie Warszawy pokazują różne przesunięcia.
  - Przy braku pliku pojawia się prośba o jego wybranie, bez sprawdzania uprawnień. Przy poprawnym pustym wyniku nadal widać sprawdzony zakres i identyfikatory migawki. Nieudany odczyt pliku, niezgodny schemat, błędny wybór, odmowa dostępu i awaria usługi sprawdzającej uprawnienia dają rozróżnialne wyniki; w żadnym z tych stanów nie widać poprzedniego wyniku. Ponowienie po usunięciu przyczyny błędu wymaga nowego sprawdzenia uprawnień.
  - Wyczyścić lub zmienić filtry w trakcie sprawdzania uprawnień lub odczytu pliku; spóźniona odpowiedź nigdy nie zmienia widoku. Po odmowie dostępu odczyt pliku nigdy się nie rozpoczyna. W przeglądarce ze zbudowaną aplikacją potwierdzić, że żądanie sprawdzenia uprawnień nie zawiera danych źródłowych ani parametrów wyboru, a ponowne wczytanie strony nie przywraca wyniku.
- **Weryfikacja:** Porównać widoki na telefonie, tablecie i komputerze z dotychczasową stylistyką OPS. Sprawdzić obsługę klawiatury i fokusu, powiększenie, wielkość obszarów dotyku, kontrast i działanie przy włączonym ograniczeniu ruchu. Sprawdzić odnośnik w nagłówku i ścieżkę powrotu po zalogowaniu.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

- Po implementacji uruchomić testy dotyczące DEM i nawigacji poleceniem `npm run test`; wykonać `npm run lint`, `npm run typecheck`, `npm run test:integration`, `npm run security`, a następnie `npm run build` i planowany `npm run test:demand:production` na tymczasowych lokalnych kontach i danych. Odnotować powodzenie, niepowodzenie lub pominięcie wraz z przyczyną. Test komponentu z atrapą nie dowodzi poprawności kontroli uprawnień w zbudowanej aplikacji.
- Udokumentować w przeglądarce ze zbudowaną aplikacją: spełnienie AE1, rozróżnienie godzin przy zmianie czasu, brak nieaktualnego wyniku, rozdzielenie danych przesyłanych przez sieć od pozostających w pamięci lokalnej oraz wyniki kontroli dostępności z U3 w układzie macierzowym. Zapisywać wyłącznie potwierdzenia z prób na danych syntetycznych. Nie umieszczać sekretów w dziennikach ani na zrzutach ekranu.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

Trzy etapy potwierdzają spełnienie DEM-REQ-001 / DEM-AC-001 oraz przewidzianą w zadaniu obsługę błędnego okresu, uprawnień i awarii źródła. W notatce z weryfikacji zapisać rewizję, datę, dokładne wyniki, pominięte kontrole i niespełnione jeszcze warunki wydania zgodnie ze [wspólnymi zasadami dokumentowania dowodów](../projects/README.md#common-evidence). Usunąć porzucony kod i artefakty testowe. Nie deklarować zgody na użycie rzeczywistych danych ani realizacji któregokolwiek zachowania z DEM-002.
