---
title: Bazowa prognoza popytu i porównanie z wynikiem – plan
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task-spec
execution: code
---

<a id="demand-baseline-and-outcome-review---plan"></a>

# Bazowa prognoza popytu i porównanie z wynikiem – plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Planista może wyjaśnić, skąd bierze się zalecana liczba sztuk na dany dzień, zapisać powód jej zmiany i porównać obie ilości z późniejszymi obserwacjami.
- **Metoda:** Mediana z dni zakwalifikowanych na podstawie danych źródłowych oraz historia rekomendacji, do której można tylko dopisywać wpisy (KTD1, KTD3).
- **Dokumenty rozstrzygające:** [TASK-DEM-002](../projects/demand.md#task-dem-002) wyznacza zakres prac; [specyfikacja DEM](../specs/demand.md) określa zachowanie funkcji, a ECO definiuje pojęcia ekonomiczne. Ten plan określa metodę i sposób implementacji; nie określa stanu realizacji zadania ani nie zatwierdza wydania.
- **Sposób realizacji:** Ograniczony zakres zmian na gałęzi `feat/demand-baseline` od rewizji `e63ff6b`; najpierw weryfikacja na danych syntetycznych. Osoba wdrażająca dostarcza dowody, a o użyciu rzeczywistych danych decyduje osoba odpowiedzialna za wydanie. Prace kończą się na porównaniu w DEM, przed przekazaniem czegokolwiek do produkcji.

---

<a id="product-contract"></a>

## Ustalenia produktowe

<a id="summary"></a>

### Podsumowanie

Rozszerzyć chroniony obszar roboczy popytu o prognozę bazową na konkretny dzień, korekty z historią zmian oraz porównanie z wynikiem dla tego samego dnia i SKU.

<a id="problem-frame"></a>

### Opis problemu

Historia godzinowa pozwala odróżnić potwierdzoną sprzedaż, okresy braku towaru i luki w danych. Nie wspiera jednak jeszcze decyzji planistycznej na dany dzień ani nie zachowuje propozycji sporządzonej przed poznaniem wyniku. Bez tego łatwo uznać częściowo zaobserwowaną sprzedaż za pełny popyt, a brak danych o kosztach za zerową stratę.

<a id="requirements"></a>

### Wymagania

**Rekomendacja**

- R1. Wybrać porównywalne dni kwalifikujące się na podstawie danych źródłowych i pokazać medianę dziennej sprzedaży docelowego SKU wraz z uwzględnionymi datami. Jeśli historia nie wystarcza, wyraźnie wskazać brak podstaw. [DEM-REQ-002](../specs/demand.md#dem-req-002)
- R2. Pokazać ilości wraz z datami, metodę, datę danych, zaobserwowany rozrzut i ograniczenia. Partie i godziny przedstawiać wyłącznie jako niepotwierdzoną propozycję, nigdy jako dowód dostępności mocy produkcyjnych. [DEM-REQ-006](../specs/demand.md#dem-req-006)

**Korekta i wynik**

- R3. Umożliwić uprawnionemu planiście dopisanie uzasadnionej korekty. Zachować oryginał i każdą korektę wraz z tożsamością uwierzytelnionego autora i czasem zapisu. Porównać zarówno oryginał, jak i wybraną korektę z późniejszymi obserwacjami. [DEM-REQ-008](../specs/demand.md#dem-req-008)
- R4. Dla tego samego zakresu pokazać zaobserwowaną sprzedaż, czas braku towaru, liczbę sztuk odpadu, wartość odpadu i wkład do zysku. Wskazać brakujące lub częściowe obserwacje oraz podstawę wyliczeń ekonomicznych. [DEM-REQ-010](../specs/demand.md#dem-req-010)

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Dotyczy R1–R2. [DEM-AC-002](../specs/demand.md#dem-ac-002): dla trzech kwalifikujących się poniedziałków ze sprzedażą 10, 14 i 18 sztuk pokazać wszystkie trzy daty, medianę 14 i zaobserwowany zakres 10–18. Wykluczenie wszystkich dni daje brak podstaw, a nie zero.
- AE2. Dotyczy R2. [DEM-AC-006](../specs/demand.md#dem-ac-006), tylko część dotycząca propozycji: dla 30 sztuk i zaobserwowanego zakresu 24–36 wyraźnie oznaczyć jako niepotwierdzoną propozycję 30 sztuk w dwóch partiach po 15, gotowych o 06:00 i 09:00. Bez operacji skalowania.
- AE3. Dotyczy R3–R4. [DEM-AC-007](../specs/demand.md#dem-ac-007): zmiana 30 → 34 z uzasadnieniem „lokalne wydarzenie” zachowuje autora, czas i oryginał. Późniejsze dane dla tego samego zakresu pokazują 31 sprzedanych sztuk, 3 sztuki odpadu i 0 minut **zaobserwowanego** braku towaru, a także wartości ECO ze wskazaniem źródła lub wyraźną informację o braku podstaw do ich wyliczenia. Użytkownik bez uprawnień do korekty nie może zmienić historii.

<a id="scope-boundaries"></a>

### Granice zakresu

- Bez zatwierdzania, potwierdzania mocy produkcyjnych, skalowania receptur, przekazywania do PLN ani zapisu danych kadrowych czy potwierdzonych zamówień B2B. Skalowanie i przekazywanie wersji roboczej należą do [TASK-DEM-003](../projects/demand.md#task-dem-003).
- Bez wyboru modelu, uczenia maszynowego, deklaracji o empirycznie potwierdzonej trafności, szacowania utraconej sprzedaży ani oceny w przesuwającym się oknie; zob. [TASK-DEM-004](../projects/demand.md#task-dem-004). Bez bieżącego importu z POS/CSV i bez nowego mechanizmu obliczeń ECO.
- Bez archiwum surowych plików, rejestru wyników ani zadań w tle. Zapisane rekomendacje można trwale przechowywać i otwierać ponownie; osoba oceniająca w razie potrzeby ponownie wybiera źródło obserwacji. Wymóg przechowywania podpisanych potwierdzeń oceny zmieniłby tę granicę.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="assumptions"></a>

### Założenia

- Na potrzeby tej ograniczonej demonstracji uprawnienia planisty daje istniejąca rola administratora. Nie wprowadzać macierzy ról. Źródło wybiera się ręcznie; funkcja nie uwierzytelnia go niezależnie.
- Poniższe decyzje dotyczące metody obowiązują tylko na tym etapie prac. Okno 31 dni i próg trzech dat służą zademonstrowaniu przebiegu pracy; żadne z tych założeń nie potwierdza przydatności rzeczywistych danych ani nie gwarantuje jakości prognozy. Wymóg obserwacji całej doby lokalnej jest ostrożnościowy: w wersji v1 nie można potwierdzić, że brak danych za daną godzinę oznacza, że punkt był wtedy zamknięty.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Zakwalifikować dni przed obliczeniem mediany (R1–R2).** Użyć jednej poprawnej rewizji `dem-hourly/v1`, dokładnie tej samej lokalizacji, strefy czasowej i SKU oraz istniejącego okna historii o długości od 1 do 31 dni kalendarzowych włącznie, kończącego się przed dniem docelowym. Aby zapisać propozycję z wyprzedzeniem, serwer musi odebrać źródło i utrwalić stan obliczeń przed początkiem lokalnej doby docelowej; klient nie może wskazywać chwili, na którą wykonano obliczenia, ani antydatować zapisu. Wybrać dni o tym samym lokalnym dniu tygodnia i tej samej oczekiwanej długości doby co dzień docelowy. Każda oczekiwana godzina musi mieć status `uncensored`. Planista jawnie wybiera porównywalne daty; dla każdej uwzględnionej daty podaje podstawę porównania z dniem docelowym pod względem warunków, promocji, wydarzenia lub sezonu oraz odsyłacz do dowodu. Odrzucać dni o znanych istotnych różnicach i nie wliczać dni, dla których nie wiadomo, czy istotny warunek był porównywalny. Uwzględniać wyłącznie dane o cechach, które mają wartość, źródło i `firstKnownAt` nie późniejsze niż chwila odcięcia danych dla obliczeń. Brakujące lub nieocenione cechy pokazywać jako ograniczenia, nie jako wartości zgodne. Format godzinowy nie zawiera znacznika czasu dostępności wierszy sprzedaży: czas odbioru przez serwer określa, kiedy aplikacja otrzymała plik, a nie kiedy jego producent po raz pierwszy znał te wartości. Pokazać rozpatrywane i wykluczone daty wraz z uzasadnieniem oraz dzienne sumy dla dni spełniających kryteria. Wymagać co najmniej trzech uwzględnionych dat. Przyjąć środkową sumę dzienną lub średnią arytmetyczną dwóch środkowych sum; pokazać dokładną medianę, a zalecaną liczbę całych sztuk podać osobno po zaokrągleniu w górę, wyjaśniając tę zasadę. Pokazać minimum i maksimum dziennej sprzedaży w uwzględnionych dniach wraz z liczebnością próby; nie przedstawiać tego zakresu jako przedziału ufności, przedziału predykcji ani gwarantowanych granic. Przy wystarczającym pokryciu obserwacji zarówno zaobserwowane zero, jak i jednakowe minimum i maksimum są prawidłowe; ograniczenia nadal obowiązują. Mediana ogranicza wpływ pojedynczych dni o skrajnych wynikach. Ani uśrednianie, ani arbitralne przypisanie poziomu ufności nie rozwiązuje problemu małej próby.
- KTD2. **Zapisywać proponowane partie jako dane jawnie podane przez planistę (R2–R3).** Planista może podać partie o dodatniej, całkowitej liczbie sztuk, sumujące się do wyświetlonej ilości, oraz proponowane godziny wypieku lub gotowości w lokalnym dniu docelowym, ze wskazaniem rodzaju godziny. Sprawdzać rzeczywiste przesunięcia względem UTC w przypadku niejednoznacznych lub nieistniejących godzin lokalnych. Gdy nie podano partii ani godzin, pokazać „Nie podano propozycji partii i godzin”, zamiast generować godziny. Zero oznacza brak partii; przy braku podstaw nie ma propozycji liczbowej, którą można skorygować. Przy zmianie ilości należy podać nowy, zgodny z nią podział albo pozostawić propozycję partii w korekcie nieokreśloną. Nigdy nie przedstawiać starego podziału jako aktualnego.
- KTD3. **Utrwalać decyzję, nie import (R1–R3).** Historia dostępna tylko w przeglądarce nie wystarcza do ponownego otwarcia i odtworzenia danych, a zapis samej korekty nie pozwala udokumentować oryginału. Dodać jedną kolekcję należącą do DEM, do której można tylko dopisywać wpisy. Treść prognozy bazowej i korekt podlega wersjonowaniu pod stałym kluczem rekomendacji, z rosnącymi numerami rewizji. Oryginał spełniający kryteria zapisywać na wyraźne polecenie. Dopiero wtedy przekazać plik źródłowy o ograniczonym rozmiarze i dane planistyczne do akcji wymagającej uwierzytelnienia; ponownie sprawdzić dane istniejącym parserem i przeliczyć je na serwerze, zamiast ufać sumom podanym przez klienta. Utrwalić bez możliwości zmian: zakres docelowy i zakres historii, chwilę odcięcia ustaloną przez serwer, wersję metody, zadeklarowany identyfikator i wersję źródła oraz skrót pliku, wynik kwalifikacji dat i odsyłacze do dowodów, uwzględnione sumy dzienne i identyfikatory rekordów składających się na te sumy, dokładną medianę i zakres, wyliczoną ilość oraz proponowane partie i godziny. Nie przechowywać surowych wierszy, pełnych danych o cechach ani zawartości pliku. Korekta zawiera odwołania do oryginału i bezpośrednio poprzedzającej rewizji, zmienioną ilość, opcjonalny nowy podział na partie, uzasadnienie o ograniczonej długości, niepuste po usunięciu skrajnych białych znaków, identyfikator uwierzytelnionego użytkownika i znacznik czasu serwera. Korekta wprowadzona w chwili rozpoczęcia lokalnej doby docelowej lub później pozostaje widoczna, ale jest oznaczona jako retrospektywna, a nie jako decyzja podjęta z wyprzedzeniem. Przy ponownym otwarciu pokazać utrwalony oryginał i rewizje. Zmiana źródła wymaga jawnego utworzenia nowej, datowanej prognozy bazowej; jeśli powstaje ona przez przeliczenie wcześniejszej prognozy, powiązać je ze sobą. Odrzucić ponowne użycie zadeklarowanej rewizji źródła wcześniejszej prognozy z innym skrótem pliku. Nie wolno modyfikować ani usuwać istniejących wpisów.
- KTD4. **Stosować istniejące zasady trwałego zapisu (R3).** `src/features/workforce/service.ts` pokazuje obsługę transakcji, oczekiwanej rewizji i ponowienia polecenia; `src/features/b2b-orders/access.ts` i `src/collections/b2b-orders.ts` pokazują lokalne uprawnienie do dopisywania powiązane z użytkownikiem oraz procedury wymuszające niezmienność wpisów. Przy każdym chronionym odczycie i zapisie sprawdzać sesję na nowo. Zablokować bezpośrednie operacje CRUD na kolekcji i dopuszczać odczyty serwerowe wyłącznie w kontekście autoryzowanego żądania, z egzekwowaniem reguł dostępu. Użytkownika i czas zapisu ustalać na serwerze. Zarówno reguły dostępu, jak i procedury wywoływane przy zapisie muszą wymagać lokalnego uprawnienia do dopisania wpisu w ramach danego żądania. W jednej transakcji sprawdzić cel i oczekiwaną ostatnią rewizję oraz dopisać wpis. Zwrócić sukces dopiero po potwierdzeniu zatwierdzenia transakcji. Unikalność par rekomendacja/rewizja i użytkownik/klucz żądania wraz z odciskiem kanonicznej postaci polecenia sprawia, że ponowienie tego samego polecenia zwraca pierwotne potwierdzenie, a polecenie zmienione lub nieaktualne zostaje odrzucone bez dopisania wpisu. Jeśli nie można ustalić, czy transakcja została zatwierdzona, polecić użytkownikowi ponowne otwarcie rekomendacji lub ponowienie żądania z tym samym kluczem. Wystarczą migracja dodająca nowe elementy i kontrolny odczyt po odtworzeniu danych; nie potrzeba uzupełniania danych historycznych ani alternatywnego magazynu.
- KTD5. **Porównywać obserwacje, nie rekonstruować popytu (R3–R4).** Po zakończeniu lokalnej doby docelowej sprawdzić uprawnienia do przetwarzania i zastosować istniejący parser oraz projekcję na jedną dobę do osobno wybranego pliku późniejszych obserwacji od tego samego producenta danych, dla tej samej lokalizacji, SKU i strefy czasowej. Pokazać rewizję danych obserwacyjnych, datę docelową, czas odczytu oraz pokrycie obserwacjami względem oczekiwanego, osobno dla każdego wskaźnika. Brak wierszy lub brak informacji o niedostępności towaru nigdy nie oznacza zera. Jeśli stwierdzono brak towaru lub dane o sprzedaży bądź dostępności nie obejmują całego okresu, pokazać zaobserwowane wartości, ograniczenia obserwacji popytu z powodu braku towaru i luki w danych. Nie wyliczać miary błędu prognozy ani utraconej liczby sztuk. Wyniki pozostają lokalne; utrwalone oryginały i korekty służą wyłącznie do odczytu. Przyjmować tylko jawnie podane wyniki ECO o zgodnym zakresie, osobno dla wyceny odpadu i wkładu do zysku, wraz z kwotą w PLN, źródłem, wersją i podstawą wyliczenia. Odróżniać wartości raportowane od scenariuszy lub założeń i dla każdego wskaźnika wskazywać brak lub niezgodność podstawy. Wkład do zysku to przychód netto ustalony na podanej podstawie, pomniejszony o wskazane koszty zmienne, w tym odpowiednie koszty odpadu; nie jest to marża brutto, zysk ani gotówka. Nie doliczać odpadu dwukrotnie, nie wymyślać kosztu utraconej sprzedaży ani nie wyprowadzać wartości ekonomicznych z samej liczby sztuk lub minut. Zob. [ECO-REQ-006](../specs/economics-investment.md#eco-req-006) i [ECO-REQ-011](../specs/economics-investment.md#eco-req-011).

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

```mermaid
flowchart TB
  File[Wybrane źródło danych godzinowych] --> Qual{Sprawdzenie zakresu i kwalifikacja dni}
  Qual -->|Za mało danych| None[Brak podstaw z wykazem wykluczeń]
  Qual -->|Wystarczające dane| Preview[Mediana i niepotwierdzona propozycja]
  Preview --> Save{Jawny zapis i ponowne obliczenia na serwerze}
  Save -->|Brak uprawnień lub błędne dane| Reject[Bez dopisania wpisu]
  Save -->|Zatwierdzono transakcję| Original[Niezmienny oryginał]
  Original --> Edit{Korekta z uzasadnieniem przez uprawnioną osobę}
  Edit -->|Błędna lub nieaktualna| Reject
  Edit -->|Zatwierdzono transakcję| Revision[Dopisanie korekty]
  Original --> Compare[Porównanie tylko do odczytu]
  Revision --> Compare
  Later[Późniejszy plik obserwacji z tego samego zakresu i opcjonalne wyniki ECO] --> Compare
```

Widok porównawczy odczytuje jedną utrwaloną prognozę bazową i co najwyżej jedną wybraną korektę. Nie modyfikuje żadnego z tych rekordów. W istniejącym audycie godzinowym nadal sprawdza się uprawnienia bez odbierania pliku, a przeładowanie strony nadal czyści dane audytu. Tylko nowa, jawna operacja zapisu przesyła dane historyczne. Przed wysłaniem ostrzec użytkownika; nie umieszczać w logach zawartości pliku, materiału źródłowego ani uzasadnień. Jest to zgodne z granicą przetwarzania widoczną w `src/features/demand-history/processing.actions.ts`, `schema.ts`, `series.ts` i `docs/verification/demand-history.md`.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-qualify-daily-history-and-build-the-proposal"></a>

### U1. Kwalifikacja dni z historii i przygotowanie propozycji

- **Cel:** Utworzyć jeden odtwarzalny model widoku prognozy bazowej na podstawie zweryfikowanych danych godzinowych.
- **Wymagania:** R1–R2. **Zależności:** Kod `TASK-DEM-001` po zmianie #64 oraz `docs/formats/dem-hourly-v1.md`.
- **Pliki:** Dodać `src/features/demand-history/baseline.ts`, `src/features/demand-history/baseline.test.ts`; wykorzystać `src/features/demand-history/schema.ts` i `src/features/demand-history/series.ts`.
- **Sposób realizacji:** Na projekcji w czasie lokalnym oprzeć czystą funkcję kwalifikującą dni i wyliczającą propozycję zgodnie z KTD1–KTD2. Zwracać jawny wynik oznaczający brak podstaw, odrębny od błędu źródła lub wyboru.
- **Wzorce:** `buildHourlySeries` jako wzorzec porównywania pokrycia obserwacjami z oczekiwanym i porządkowania według przesunięcia czasu; `series.test.ts` jako wzorzec obsługi powtórzonych lub nieistniejących godzin lokalnych.
- **Scenariusze testowe:**
  - Dotyczy AE1. Zmienić kolejność tych samych obserwacji 10/14/18 bez zmiany dat ani wyników. Wykluczenie wszystkich dat zwraca brak podstaw.
  - Wykluczyć dzień, jeśli brakuje godziny, stwierdzono brak towaru, nie są znane istotne warunki, dane o cesze stały się dostępne dopiero później, dzień tygodnia jest inny lub długość doby nie zgadza się z powodu zmiany czasu. Dwie pozostałe daty nie wystarczą; trzy dni z pełnymi obserwacjami i zerową sprzedażą mogą stanowić podstawę.
  - Dla czterech zakwalifikowanych sum 9/10/11/20 pokazać dokładną medianę 10.5, propozycję 11 sztuk i zaobserwowany zakres 9–20.
  - Dotyczy AE2. Dla 30 sztuk przyjąć propozycję dwóch datowanych partii po 15; odrzucić niezgodne sumy i nieistniejące godziny lokalne; odróżniać brak podanego harmonogramu od zera.
- **Weryfikacja:** Testy czystych funkcji bez bazy danych potwierdzają deterministyczny wybór dni, materiału dowodowego i wyniku.

<a id="u2-persist-and-reopen-original-and-correction-history"></a>

### U2. Zapis i ponowne otwieranie oryginału oraz historii korekt

- **Cel:** Zachować oryginał i dopisywane do niego korekty po przeładowaniu strony, ponownym uruchomieniu i odtworzeniu danych.
- **Wymagania:** R1–R3. **Zależności:** U1.
- **Pliki:** Dodać `src/collections/demand-recommendations.ts`, `src/features/demand-history/recommendation.actions.ts`, `src/features/demand-history/recommendation.service.ts`, `src/features/demand-history/recommendation.actions.test.ts`, `src/tests/demand-recommendations.integration.test.ts`; zaktualizować `src/payload.config.ts`, `payload-types.ts`, `src/migrations/index.ts` i dodać w `src/migrations/` parę plików migracji TS/JSON ze znacznikiem czasu.
- **Sposób realizacji:** Wdrożyć KTD3–KTD4. Wysyłać plik formularzem, zachowując istniejący limit 1 MiB dla źródła i ograniczając pola planistyczne, bez zwiększania globalnego limitu dla akcji. Po sprawdzeniu sesji i żądania najpierw rozpoznać ponowienie identycznej, już zatwierdzonej operacji i zwrócić jej wynik; dopiero dla nowego zapisu sprawdzać ograniczenie czasowe pierwszego zapisu lub oczekiwaną ostatnią rewizję. Nowe prognozy bazowe obliczać z bajtów pliku zweryfikowanych na serwerze i danych wyboru o określonym typie. Udostępnić po uwierzytelnieniu minimalny zestaw danych dla listy i widoku szczegółowego; przy odczycie konkretnej utrwalonej wersji sprawdzać po kluczu rekomendacji, czy rekord do niej należy. Obsługę transakcji i procedury wymuszające niezmienność pozostawić w obrębie tej funkcji.
- **Wzorce:** Usługa trwałego zapisu rewizji w module kadrowym, wzorce kolekcji i dostępu z B2B oraz `src/tests/b2b-orders-recovery.integration.test.ts` jako wzorzec odczytu konkretnej wersji po odtworzeniu danych.
- **Scenariusze testowe:**
  - Dotyczy AE3. Zapisać 30, skorygować do 34 z podaniem powodu, po czym ponownie otworzyć oryginał i korektę z użytkownikiem i czasem zapisu ustalonymi przez serwer. Druga korekta zachowuje obie wcześniejsze rewizje. Korekta po rozpoczęciu dnia jest wyraźnie oznaczona jako retrospektywna.
  - Na wyraźne polecenie przeliczyć prognozę z nowej rewizji źródła i ponownie otworzyć niezmienioną wcześniejszą migawkę. Przy przeliczaniu odrzucić inny skrót pliku dla tej samej rewizji źródła; odrzucić zapis po rozpoczęciu dnia docelowego.
  - Odrzucić próbę podania sfałszowanej sumy, brak uzasadnienia, odwołanie do niewłaściwego rekordu nadrzędnego, nieaktualną ostatnią rewizję, żądanie bez sesji lub z sesją unieważnioną i operację użytkownika bez roli administratora. Bezpośrednie zapisy do kolekcji oraz modyfikacja lub usuwanie historii są zabronione.
  - Ponowienie tego samego żądania, także po rozpoczęciu dnia docelowego, zwraca potwierdzenie zatwierdzonej operacji. Zmieniona treść żądania z tym samym kluczem powoduje konflikt, a konkurujące próby dopisania wpisu tworzą tylko jedną kolejną rewizję. Nieudana transakcja nie pozostawia częściowego rekordu. Ponownie otworzyć rekomendację z niezależnie odtworzonej, jednorazowej bazy danych.
- **Weryfikacja:** Testy akcji i próby na bazie po migracji pozwalają osobno potwierdzić komunikat o sukcesie w interfejsie, trwałość zatwierdzonego zapisu i możliwość odtworzenia danych.

<a id="u3-expose-the-complete-planner-flow-and-later-comparison"></a>

### U3. Udostępnienie pełnej ścieżki planisty i późniejszego porównania

- **Cel:** Umożliwić korzystanie z rekomendacji, historii i porównania z obserwacjami w istniejącym chronionym obszarze roboczym.
- **Wymagania:** R1–R4. **Zależności:** U1, U2.
- **Pliki:** Rozszerzyć `src/app/(app)/demand-history/page.tsx`, `src/features/demand-history/components/DemandHistoryWorkspace.tsx` i jego moduł CSS; dodać `src/features/demand-history/components/DemandBaselinePanel.tsx`, `src/features/demand-history/components/DemandBaselinePanel.test.tsx`, `src/features/demand-history/outcomes.ts`, `src/features/demand-history/outcomes.test.ts`; rozszerzyć `scripts/demand-history-smoke.ts` i dodać `docs/verification/demand-baseline.md` na rzeczywiste dowody z weryfikacji po implementacji.
- **Sposób realizacji:** Dodać polskojęzyczny widok propozycji i elementy sterujące jawnym zapisem, ponownym otwarciem utrwalonej wersji i korektą, bez zmiany dotychczasowego trybu audytu. Do porównania według KTD5 użyć zakresu z wybranej zapisanej rekomendacji. Rozróżniać stany oczekiwania, błędnych danych, braku danych, częściowych obserwacji i dostępnych obserwacji. Po zmianie pliku lub wyboru usuwać nieaktualne wyniki operacji asynchronicznych. Porównywać oryginał i wybraną korektę z jedną migawką obserwacji, bez przypisywania którejkolwiek z ilości hipotetycznych skutków jej wyboru.
- **Wzorce:** Istniejąca obsługa wczytywania pliku, autoryzacji i nieaktualnych wyników w obszarze roboczym popytu; `src/app/(app)/workforce/[scheduleKey]/page.tsx` jako wzorzec uwierzytelnionego dostępu do widoków utrwalonych wersji; `docs/design-system.md` jako wzorzec dostępnych elementów sterujących.
- **Scenariusze testowe:**
  - Dotyczy AE1 i AE2. Na podstawie wybranej historii pokazać daty, zakres, pominięcia i propozycje godzin 06:00/09:00 z wyraźnym oznaczeniem, że nie zostały potwierdzone. Przy braku podstaw nie można ani wprowadzić korekty, ani zapisać propozycji.
  - Dotyczy AE3. Po przeładowaniu strony ponownie otworzyć 30 i 34, wczytać późniejszy plik i pokazać 31/3/0. Przy braku danych ECO obserwacje operacyjne pozostają dostępne, a kwoty nieznane. Podać wartości odpadu i wkładu do zysku wraz ze źródłami i pokazać ich odrębne podstawy wyliczenia, nie określając wkładu do zysku jako zysku.
  - Odrzucić obserwacje o niezgodnym zakresie. Odróżniać dzień, który jeszcze się nie zakończył, brak pasujących wierszy, częściowe obserwacje, potwierdzone zero i potwierdzony okres braku towaru dłuższy od zera. Błąd odczytu lub porównania nie zmienia historii. Unieważnić sesję po wczytaniu strony i potwierdzić, że zapis zostaje zablokowany.
  - Sprawdzić obsługę klawiaturą i zachowanie fokusu, widok przy małym obszarze wyświetlania, rozróżnialne komunikaty o stanie oraz brak elementów do zatwierdzania, skalowania lub publikowania. Dotychczasowa autoryzacja audytu godzinowego nadal nie przesyła pliku.
- **Weryfikacja:** Dowody z testów komponentów i z testów zbudowanej aplikacji w przeglądarce pokazują pełną ścieżkę. Podstawowy test chronionych operacji HTTP sprawdza na danych syntetycznych rzeczywiste mechanizmy kontroli sesji, odczytu i zapisu.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

- Podczas implementacji uruchomić polecenia z manifestu na jednorazowych zasobach testowych: `npm run test`, `npm run test:integration`, `npm run lint`, `npm run typecheck`, `npm run build` i `npm run test:demand:production`. Zastosować obowiązujące w repozytorium kontrole bezpieczeństwa i wydania. Dowody z testów podstawowych i odtworzeniowych oddzielić od dowodów z testów przeglądarkowych i jednostkowych.
- Zademonstrować AE1–AE3 od początku do końca na w pełni syntetycznych danych wejściowych obejmujących całe doby. Istniejący plik `docs/examples/dem-hourly-v1.json` jest celowo niekompletny: służy jako przykład do sprawdzenia odrzucenia danych i ich pokrycia, a nie jako historia wystarczająca do wyliczenia mediany.
- Zapisać SHA, środowisko, klasyfikację źródła, dowody sprawdzenia ról, odtworzenia danych i dostępności, pominięcia oraz osobę odpowiedzialną w formacie określonym we [wspólnych zasadach dokumentowania dowodów](../projects/README.md#common-evidence). Dopuszczenie rzeczywistych danych nadal wymaga kwalifikacji źródła oraz kontroli prywatności, dostępu i wydania zgodnie z [TASK-ASS-005](../projects/engineering-assurance.md#task-ass-005), [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) i [DEM-REQ-005](../specs/demand.md#dem-req-005). Dowody na danych syntetycznych nie potwierdzają przydatności metody do danych rzeczywistych.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- U1–U3 spełniają swoje kryteria weryfikacji. Po odtworzeniu danych można ponownie otworzyć oryginał, korekty i ich podstawę źródłową, a późniejsze porównanie dla tego samego zakresu zachowuje informacje o niewiadomych i ograniczeniach wyliczeń ekonomicznych.
- Dotychczasowy audyt godzinowy i powiązane procesy działają bez zmian. Nie pozostają porzucone ścieżki implementacji, integracje spoza zamówionego zakresu ani surowe przesłane pliki w trwałym magazynie danych.
