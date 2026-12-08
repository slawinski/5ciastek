---
title: Podgląd kwalifikacji pozycji sprzedaży z pliku CSV — plan
type: feat
date: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="sales-csv-admission-preview---plan"></a>

# Podgląd kwalifikacji pozycji sprzedaży z pliku CSV — plan

<a id="goal-capsule"></a>

## Cel i warunki realizacji

- **Cel:** Administrator rozpoznaje błędne i powtórzone pozycje sprzedaży przed ręcznym uzgodnieniem danych.
- **Sposób realizacji:** Podgląd kwalifikuje pozycje lokalnie w przeglądarce na podstawie kontraktu KoPieC CSVv1. Metadane publikacji udostępnia akcja dostępna wyłącznie dla administratora (KTD1–KTD3).
- **Dokumenty nadrzędne:** `docs/product-plan.md` → `docs/projects/operational-balances.md#task-ops-001` → `docs/specs/sales-returns.md` i przywołane tam reguły STK/REC → `docs/engineering-assurance.md` i `docs/design-system.md`. Plan zawęża zakres realizacji, ale nie zmienia zachowania określonego w specyfikacjach.
- **Punkt wyjścia:** Pobrana gałąź `origin/main` wskazuje na commit `193bdd0c1ef4486d37b1f11ce811765248d99840`, który scala PR57 metodą squash. Drzewo śledzonych plików odpowiada sprawdzonemu stanowi źródeł HEAD `130f40f` (po scaleniu metodą squash identyfikatory commitów się różnią). Zgodnie z manifestem instalowane są Next 16.4.6, Payload 3.94.2, React 19.3.1 i Zod 4. Należy korzystać z istniejącej architektury aplikacji mimo nieaktualnego opisu technologii w instrukcji dla agentów.
- **Przebieg prac:** Jeden ograniczony zakres funkcjonalny obejmuje wszystkie warstwy aplikacji: U1 → U2 → U3. Inżynier realizujący zadanie odpowiada za implementację i dowody weryfikacji, a właściciel repozytorium — za zatwierdzenie wydania. Wdrożenie wymaga odrębnej zgody.
- **Warunki wstrzymania prac:** Jeśli potrzebne okażą się trwały zapis transakcji, deklaracja zgodności z konkretnym systemem POS, obsługa masy lub zdarzeń bądź dostęp dla szerszego grona ról, należy ponownie ustalić zakres. Podgląd kontraktu na danych syntetycznych nie wymaga dostarczenia danych z rzeczywistego systemu POS.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Opis funkcji

Administrator otwiera `/operational-balances`, wczytuje lokalny plik CSV, jawnie przypisuje SKU do opublikowanej receptury i widzi wynik kwalifikacji każdej pozycji oraz sumy pozycji dopuszczonych do podglądu.
Widok stale pokazuje „Podgląd — nie zapisuje transakcji”.

<a id="problem-frame"></a>

### Opis problemu

Ręczne uzgadnianie plików sprzedaży wymaga znalezienia nieznanych SKU, duplikatów i sprzecznych pozycji oraz ponownego sprawdzenia rabatów.
Nie dostarczono rzeczywistego eksportu POS, więc zgodność z konkretnym dostawcą pozostaje niezweryfikowana.
Hipoteza biznesowa: jawna lista przyczyn skróci czas ponownego sprawdzania tych samych pozycji.

<a id="requirements"></a>

### Wymagania

**Źródło danych i kwalifikacja pozycji**

- R1. Jedyny obsługiwany kontrakt to **KoPieC CSVv1 — gross sale-line** (pozycja sprzedaży brutto), opisany w `docs/formats/kopiec-sales-csv-v1.md` z przykładem syntetycznym w `docs/examples/kopiec-sales-csv-v1.csv`. Nie oznacza to zgodności z eksportem POS.
- R2. Każda pozycja zawiera `source,lineId,sourceSku,location,occurredAt,quantity,unit,unitPricePLN,discountPercent,channel,basis`. Podgląd wymaga jawnego podania strefy czasowej IANA zakładu. Pole `occurredAt` zawiera lokalną datę i czas z dokładnością do sekund oraz przesunięcie względem UTC w formacie `±HH:MM`, zgodne ze strefą dla danej chwili.
- R3. Operator jawnie przypisuje parze `(source,sourceSku)` niezmienny identyfikator publikacji receptury z listy dopuszczonej przez serwer. Nazwa służy wyłącznie jako etykieta, nigdy jako podstawa dopasowania. Brak przypisania, nieznane SKU lub wskazanie publikacji spoza listy wyklucza pozycję z sum; podgląd podaje czytelną przyczynę.
- R4. Dopuszczalne są: dodatnia, całkowita liczba sztuk (`unit=piece`), nieujemna cena w PLN z najwyżej dwoma miejscami po przecinku, rabat 0–100% z najwyżej dwoma miejscami po przecinku oraz `channel=retail|b2b`, `basis=gross`. Nieprawidłowy czas, strefa lub przesunięcie, brak jednostki, błędna kwota i `basis=net` są błędami. Nie wolno odtwarzać wydań brutto z wartości netto ani interpretować ujemnej sprzedaży jako zwrotu pieniędzy.
- R5. Tożsamość pozycji określa dokładna para `(source,lineId)` w bieżącym pliku. Identyczną treść uwzględnia się raz, a kolejne identyczne wiersze oznacza jako powtórzenia. Jakakolwiek różnica treści dla tej samej tożsamości oznacza konflikt całej grupy i wyklucza wszystkie jej wiersze z sum niezależnie od kolejności, także wtedy, gdy sprzeczny wiersz jest błędny.

**Prezentacja i poufność**

- R6. Dla każdego wiersza, który można odczytać zgodnie ze składnią CSV, podgląd pokazuje numer rekordu, tożsamość, status i wszystkie istotne przyczyny. Błędy struktury pliku blokują obliczenia. Sumy obejmują wyłącznie dopuszczone, niepowtarzające się pozycje i pokazują liczbę wydanych sztuk brutto oraz przychód brutto po rabacie, a nie kwotę netto bez VAT.
- R7. CSV, mapowania i wyniki pozostają wyłącznie w pamięci bieżącego widoku po stronie klienta. Ponowny wybór pliku zastępuje poprzedni zestaw, a wyczyszczenie widoku lub odmontowanie komponentu usuwa stan. Podgląd nie przesyła CSV na serwer, nie korzysta z local/sessionStorage, nie rejestruje surowych danych w logach, nie zapisuje transakcji ani nie informuje o udanym imporcie.
- R8. Wyłącznie uwierzytelniony `administrator` ma dostęp do obszaru roboczego i jego akcji pobierania metadanych. Serwer odmawia dostępu użytkownikom anonimowym oraz rolom `editor` i `baker`, nie ujawniając metadanych. Akcja zwraca jedynie identyfikatory publikacji, wersję i nazwę, bez pełnych receptur, szkiców, danych klientów i danych kont.
- R9. Widok ma polskie etykiety, jasno określa ograniczenia podglądu i odróżnia stany ładowania, błędu, braku publikacji i braku pliku. Można go obsługiwać klawiaturą i odczytać statusy bez rozpoznawania kolorów. Widok korzysta z istniejących tokenów i komponentów.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Dotyczy R2–R6 i tylko części SAL-AC-001 odnoszącej się do podglądu: po jawnym przypisaniu SKU pozycja P/7, CH, sklep A, `2026-11-30T10:00:00+01:00`, Europe/Warsaw, 3 piece, 20.00 PLN, 10%, retail, gross daje 3 sztuki i 54.00 PLN. Identyczny wiersz liczy się raz; zastąpienie pliku tym samym plikiem nie kumuluje wyników.
- AE2. Dotyczy R5: dwa wiersze P/7 z ilościami 3 i 4 oraz trzeci wiersz identyczny z pierwszym dają, niezależnie od kolejności, konflikt wszystkich trzech. Grupa nie wnosi nic do sum.
- AE3. Dotyczy R3–R4: pozycje z nieznanym lub nieprzypisanym SKU, nieistniejącą publikacją, `kg`, `net`, brakiem przesunięcia względem UTC lub godziną nieistniejącą po wiosennej zmianie czasu są wykluczone z podaniem konkretnej przyczyny.
- AE4. Dotyczy R6–R8 i tylko części SAL-AC-006 odnoszącej się do podglądu: administrator widzi metadane bez danych klientów. Pozostałe role i użytkownik anonimowy nie uzyskują ich ani przez bezpośrednie wywołanie akcji, ani przez stronę. Błędu pobrania metadanych nie przedstawia się jako pustej listy ani jako powodzenia. Import nie powoduje żadnego zapisu.
- AE5. Dotyczy R4/R6: 3 × 0.05 PLN z rabatem 10% daje 0.14 PLN po zaokrągleniu kwoty całej pozycji; dwa niezależne takie wiersze dają 0.28 PLN.

<a id="scope-boundaries-and-canonical-coverage"></a>

### Granice zakresu i pokrycie wymagań specyfikacji

`TASK-OPS-001` ma obecnie status `not-started`. Podczas realizacji należy zmienić status na `in-progress` wyłącznie w opisie realizacji tego zadania, odnotowując zakres zrealizowany w podglądzie oraz pozostałe prace. Samo przygotowanie planu nie zmienia stanu realizacji.

| Wymaganie lub kryterium nadrzędne | Zakres tego etapu | Ograniczenie |
|---|---|---|
| SAL-REQ-001 / SAL-AC-001 | R1–R4, R6; AE1/AE3 | Tylko podgląd kwalifikacji; bez zapisu sprzedaży ani zwrotu pieniędzy |
| SAL-REQ-002 / SAL-AC-001 | R5/R7; AE2 | Klasyfikacja w obrębie jednego pliku; bez trwałej gwarancji idempotencji między importami |
| SAL-REQ-003 / SAL-AC-002 | R4 odrzuca nieobsługiwane wartości netto | Bez uzgadniania brutto z netto, fizycznych zwrotów towaru i zwrotów pieniędzy |
| SAL-REQ-008 / SAL-AC-006 | R7–R9; AE4 | Tylko nowe interfejsy metadanych i podglądu; bez pełnych kryteriów akceptacji raportów i importu |
| REC-REQ-001 | R3/R8 | Niezmienna tożsamość publikacji; bez powiązania przez bieżącą nazwę |
| STK-REQ-001/002/004 | Wyłącznie określenie granicy zakresu | Bez przyjęć magazynowych, ruchów, przeliczania jednostek ani dowodów potwierdzających saldo |

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

Trwałe przyjmowanie danych źródłowych, eliminacja duplikatów między sesjami, historia korekt, zwroty pieniędzy, fizyczne zwroty towaru, stany i ruchy magazynowe oraz FEFO, dostępność, salda otwarcia, raporty tygodniowe i godzinowe oraz kompletność źródeł pozostają w zakresie prac określonym dla OPS.
Ten etap nie realizuje w całości SAL-REQ-004–007 ani SAL-AC-002–005.
Ten etap nie korzysta z reguł trwałego zapisu masy z DEC-001 ani z semantyki strumienia z DEC-002.

Rozważono, lecz nie przewidziano do realizacji: uniwersalnego mechanizmu importu, eksportu CSV, pakietu do analizy składni, infrastruktury procesów roboczych ani nowego systemu ról. Lokalny podgląd w przyjętym zakresie nie wymaga żadnego z tych mechanizmów.
Sumy w podglądzie nie potwierdzają poprawności raportów, stanów magazynowych, popytu ani rozliczeń VAT i nie oznaczają zgody na wydanie do pracy z rzeczywistymi danymi.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Analizator działa po stronie klienta i nie ma skutków ubocznych.** W `src/features/operational-balances/` należy rozdzielić tokenizację CSV, schemat wiersza i analizę całego pliku. React zarządza wyłącznie stanem sesji. Takie podejście wynika z R7 i pozwala uniknąć tworzenia serwerowego interfejsu przyjmowania danych, zanim pojawi się rzeczywiste źródło. Napisanie własnego parsera o ograniczonym zakresie wymaga więcej pracy niż użycie pakietu, ale spełnia wymóg niedodawania pakietów. Parser ma zgłosić widoczny błąd składni, zamiast zgadywać znaczenie danych.
- KTD2. **Osobna akcja pobierania metadanych sprawdza uprawnienia.** Wzorować uwierzytelnianie na `src/features/production-plans/plan.actions.ts`, ale nie przejmować szerszych uprawnień do planowania ani odpowiedzi obszaru roboczego zawierającej migawki. Uwierzytelnić użytkownika na podstawie nagłówków żądania, przed zapytaniem sprawdzić rolę administratora, a do Payload przekazać użytkownika, `overrideAccess: false` i głębokość zero. Jawnie zbudować i zwalidować DTO wyłącznie z danych publikacji; nie wysyłać migawek. Strona serwerowa korzysta z tej samej kontroli przed wyrenderowaniem obszaru roboczego klienta. Bezpośrednie wywołanie akcji ponownie sprawdza uprawnienia. Aktualna dokumentacja bezpieczeństwa danych Next potwierdza, że samo uzależnienie renderowania od uprawnień nie wystarcza, a wartości zwracane przez akcje są serializowane.
- KTD3. **Kwoty obliczać dokładnie na liczbach całkowitych i zaokrąglać na poziomie pozycji.** Z tekstu w zapisie dziesiętnym odczytywać cenę jako całkowitą liczbę groszy, a rabat jako całkowitą liczbę punktów bazowych. Nie używać liczb zmiennoprzecinkowych dla kwot. Obliczyć ilość × cena w groszach × (10000 − rabat w punktach bazowych), podzielić przez 10000 i zaokrąglić raz dla całej pozycji do najbliższego grosza, przy połowie grosza w górę. Do obliczeń używać typu bigint, a wartości wyświetlać jako tekst w zapisie dziesiętnym. Sumować zaokrąglone kwoty dopuszczonych pozycji. Sprawdzać, czy ilości i wyświetlane sumy mieszczą się w obsługiwanych zakresach, zamiast wymuszać konwersję po przepełnieniu.
- KTD4. **Przed sumowaniem sklasyfikować całe grupy wierszy o tej samej tożsamości.** Porównywać uporządkowane krotki zdekodowanych pól źródłowych, pomijając jedynie sposób użycia cudzysłowów w CSV i zapis końców wierszy. Różnej wielkości liter w identyfikatorach i różnych zapisów liczb nie uznawać za równoważne. Najpierw ustalić wszystkie grupy i oznaczyć te, w których krotki się różnią. Następnie zwalidować i zmapować grupy o jednolitej treści, które mogą zostać dopuszczone. Błędne wiersze z rozpoznawalną tożsamością uczestniczą w wykrywaniu konfliktów; brak tożsamości jest zwykłym błędem wiersza. Dzięki temu o zaliczeniu pozycji nie decyduje jej pierwszy wiersz (R5).
- KTD5. **Powtórzyć wzorzec walidacji czasu bez tworzenia zależności wykonawczej.** `src/features/production-plans/deadline.ts` pokazuje, jak za pomocą Intl i Zod przeliczać czas w obie strony, aby potwierdzić zgodność czasu lokalnego, strefy i przesunięcia. W nowym schemacie zastosować tę samą kontrolę z polskimi komunikatami dotyczącymi sprzedaży. Nie powstaje przy tym termin produkcji ani zdarzenie produkcyjne.

<a id="assumptions"></a>

### Założenia

Poniższe założenia przyjęto jawnie na potrzeby planu. Nie zostały zweryfikowane i nie opisują dostarczonego systemu POS:

- CSVv1 korzysta z UTF-8, przecinka jako separatora, cudzysłowów podwójnych do ujmowania pól, jednego opcjonalnego znacznika BOM na początku oraz zakończeń rekordów LF/CRLF. W polu ujętym w cudzysłowy dozwolone są przecinki, znaki nowego wiersza i cudzysłowy zapisane podwójnie. Nagłówki muszą mieć dokładnie nazwy z R2, każdy ma wystąpić raz, w dowolnej kolejności. Dodatkowe nagłówki są odrzucane, aby pola z danymi klientów pozostały poza kontraktem. Puste wiersze na końcu pliku są pomijane, puste rekordy wewnątrz pliku są błędami, a błędne użycie cudzysłowów lub niezgodna liczba kolumn unieważnia cały plik.
- Ograniczyć dane wejściowe do 1 MiB w UTF-8 i 5000 rekordów danych, wliczając duplikaty i błędne rekordy. Sprawdzić rozmiar pliku w bajtach przed odczytem, jeśli jest dostępny, rozmiar tekstu w bajtach przed analizą składni, a liczbę rekordów podczas tokenizacji. Po przekroczeniu dowolnego limitu odrzucić dane bez podawania sum z niepełnego zestawu. Te same limity dotyczą wyboru pliku i wklejania tekstu.
- Identyfikatory są ciągami znaków o długości do 128 znaków; wielkość liter ma znaczenie, a wartość nie może być pusta ani składać się z samych białych znaków. Lokalizacja może mieć do 128 znaków, a strefa zakładu do 100. Nie usuwać po cichu różnic w tożsamości przez obcinanie białych znaków. Ilość musi być dodatnią liczbą całkowitą z bezpiecznego zakresu. Cenę jednostkową i rabat zapisuje się z kropką dziesiętną, bez wykładników, separatorów tysięcy, znaków plus lub minus i niejawnego zaokrąglania. Puste pole rabatu jest błędem, a nie zerem.
- Dla jednego podglądu podaje się jedną strefę czasową zakładu. Każdy wiersz zachowuje lokalizację i źródło. Sumy pokazywać w grupach według lokalizacji, przypisanej publikacji i kanału sprzedaży. Jeśli podawana jest suma ogólna, wyraźnie zaznaczyć, że obejmuje wyświetlane grupy. Nie jest to raport kompletności danych za wybrany tydzień.
- Nie jest znana wartość bazowa, względem której można ocenić powodzenie funkcji. Dla tego samego syntetycznego pliku z danymi różnej jakości najpierw odnotować czas ręcznego uzgadniania w minutach i liczbę korekt bez podglądu, a następnie wykonać ten sam pomiar z podglądem. Podać zaobserwowaną oszczędność pracy i niepewność pomiaru; nie wymyślać wskaźnika ROI ani docelowych oszczędności. Próby na rzeczywistym źródle wymagają odrębnego kontraktu źródła i odpowiedniej zgody P0.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

Poniższe schematy pokazują zamierzony sposób działania, a nie kod implementacji:

- **Granice i komponenty:** strona serwerowa wymagająca uwierzytelnienia → własna akcja pobierania metadanych → publikacje dostępne dla danego użytkownika → minimalny DTO → obszar roboczy po stronie klienta. Lokalny CSV → tokenizator → schemat wiersza → analizator grup → wyniki wierszy i wartości zbiorcze. Żadna strzałka nie prowadzi od danych CSV do akcji serwerowej.
- **Przebieg:** pobranie metadanych po sprawdzeniu uprawnień → wybór pliku lub wklejenie treści i wskazanie strefy zakładu → analiza składni tekstu z uwzględnieniem limitów → przypisanie źródłowych SKU → analiza całego pliku → wyświetlenie statusów i sum. Błąd pobrania metadanych blokuje analizę. Zmiana mapowania powoduje przeliczenie wyników, a nie dopisanie kolejnych.
- **Cykl życia:** ładowanie metadanych → gotowość bez danych → dane odczytane, wymagane mapowanie → podgląd. Odmowa dostępu do metadanych, błąd ich pobrania i błąd pliku mają osobne, widoczne stany. Zastąpienie lub wyczyszczenie danych synchronicznie unieważnia poprzednie wyniki. Spóźnione zakończenie odczytu pliku nie może przywrócić zastąpionych danych.
- **Klasyfikacja:** błąd struktury → brak sum; grupa o rozpoznanej tożsamości ze sprzecznymi krotkami → konflikt wszystkich wierszy; grupa identycznych wierszy z błędem walidacji lub mapowania → błędy wierszy bez udziału w sumach; grupa identycznych poprawnych wierszy → jeden wiersz dopuszczony, pozostałe oznaczone jako powtórzenia. O wyborze reprezentanta identycznych wierszy decyduje kolejność rekordów w źródle, natomiast wkład grupy do sum nie zależy od kolejności.
- **Składnia CSV:** pole może być zapisane bez cudzysłowów lub ujęte w cudzysłowy podwójne, przy czym cudzysłów wewnątrz pola zapisuje się dwukrotnie. Poza cudzysłowami przecinek oddziela pola, a LF/CRLF oddziela rekordy. Koniec pliku (EOF) zamyka tylko kompletny rekord. Cudzysłów wewnątrz pola nieujętego w cudzysłowy lub jakiekolwiek znaki między zamykającym cudzysłowem a separatorem lub końcem rekordu stanowią błąd składni.

<a id="system-wide-impact-and-risks"></a>

### Wpływ na cały system i ryzyko

Plik CSV zawierający poufne dane handlowe pozostaje w pamięci przeglądarki. Dane uwierzytelniające sesję używane w żądaniach pozostają pod kontrolą istniejącego mechanizmu uwierzytelniania. Niezaufana treść jest wyświetlana jako zwykły tekst, nigdy jako wykonywalny kod znaczników, odsyłacz lub formuła. Ten etap nie wprowadza nowej kolekcji, migracji, zadania w tle ani trwałego śladu audytowego i nie rozszerza zakresu odtwarzania danych.
Trzy konkretne zagrożenia to: bezpośrednie wywołanie akcji z pominięciem strony (KTD2), nadmierne ujawnienie danych receptur lub klientów (minimalny DTO i ścisłe reguły nagłówków) oraz celowo spreparowany CSV, który wyczerpuje zasoby karty przeglądarki lub zniekształca sumy (limity, ścisła gramatyka, KTD3/KTD4).
Właściciel repozytorium odpowiada za użycie rzeczywistych danych i weryfikację źródła. Inżynier realizujący zadanie dostarcza dowody z prób na danych syntetycznych, oczyszczone z informacji wrażliwych. Nadal obowiązują dotychczasowe wymagania jakości i bezpieczeństwa dotyczące wydania. Plan nie stanowi nowej deklaracji zgodności z prawem.

<a id="sources-and-behavior-trace"></a>

### Źródła i ustalenia dotyczące działania systemu

Podstawę prac stanowią `docs/index.md`, `docs/product-plan.md#selection-guidance`, wskazane wyżej dokumenty nadrzędne SAL/OPS, `docs/engineering-assurance.md#ass-access` i `#ass-release-evidence` oraz `docs/design-system.md#ui-accessibility`.
Ustalenia z jednorazowego przeglądu źródeł: `plan.actions.ts` najpierw uwierzytelnia użytkownika, następnie sprawdza uprawnienia i odczytuje publikacje z zachowaniem kontroli dostępu. Odpowiedź zawiera przetworzone migawki, więc nie może służyć jako DTO z R8. `src/collections/recipes.ts` definiuje listy kontroli dostępu do publikacji, niezmienną tożsamość wersji oraz role administrator/editor/baker. Za odsyłacze do obszarów roboczych odpowiada `src/components/Header/index.tsx`. Żaden z zaobserwowanych serwerowych mechanizmów przyjmowania danych nie jest wykorzystywany ponownie.
Zewnętrzne wytyczne implementacyjne: [Bezpieczeństwo danych w Next](https://nextjs.org/docs/app/guides/data-security), dokumentacja pobrana przez Context7. Dokumentacja dokładnie dla wersji 16.4.6 nie była dostępna, dlatego aktualne wytyczne uzupełniają wzorce znalezione w zainstalowanych źródłach, ale nie stanowią dowodu dla tej konkretnej wersji.
Nie trzeba porównywać konkurencyjnych implementacji: wybór lokalnej analizy składni zamiast serwerowej i podglądu zamiast trwałego zapisu został jawnie narzucony. W przyjętym zakresie nie pozostała żadna istotna nierozstrzygnięta alternatywa implementacyjna.

---

<a id="implementation-units"></a>

## Etapy realizacji

<a id="u1-bounded-csv-contract-and-pure-admission-analysis"></a>

### U1. Kontrakt CSV z limitami i analiza kwalifikacji bez skutków ubocznych

**Cel:** Uzyskać deterministyczne wyniki dla poszczególnych wierszy i dokładne sumy w podglądzie.

**Wymagania:** R1–R7, AE1–AE3/AE5; KTD1/KTD3–KTD5. **Zależności:** brak.

**Pliki:** Utworzyć `src/features/operational-balances/csv.ts`, `schema.ts`, `analyze.ts`, `csv.test.ts`, `schema.test.ts`, `analyze.test.ts`; utworzyć `docs/formats/kopiec-sales-csv-v1.md` i `docs/examples/kopiec-sales-csv-v1.csv`.

**Sposób realizacji:** Oddzielić tokenizację od walidacji i obliczania wartości zbiorczych. Zwracać błędy w uporządkowanej postaci, z kodami, polskimi komunikatami i wskazaniem rekordów. Opublikować założenia jako propozycję kontraktu formatu CSVv1 wraz z przykładem syntetycznym zawierającym wiersze dopuszczone, powtórzone, sprzeczne i błędne. Nie dodawać uniwersalnego importera ani interfejsu trwałego zapisu.

**Wzorce:** `src/features/production-plans/deadline.ts`, `src/features/recipes/schema.ts` oraz konwencje testów umieszczonych obok tych plików.

**Scenariusze testowe:**

1. Dotyczy AE1: po przypisaniu SKU pozycja 3 × 20.00 z rabatem 10% daje 5400 groszy. Powtórzenie pozycji w pliku liczy się raz, a zastąpienie danych podglądu nie kumuluje wyników.
2. Dotyczy AE2: dla każdej kolejności dwóch różnych treści P/7 wykluczona jest cała grupa, także w wariantach z trzecią, identyczną kopią oraz z błędną wartością powodującą konflikt.
3. Dotyczy AE3: nieprzypisane lub nieznane SKU, zmyślony identyfikator publikacji, brak jednostki, kg, ujemna lub ułamkowa ilość, błędny zapis ceny, podstawa net i nieobsługiwany kanał dają odrębne błędy bez podstawiania wymyślonych wartości.
4. Sprawdzić lukę przy wiosennej zmianie czasu w Europe/Warsaw, obie chwile odpowiadające powtórzonej jesienią godzinie z jawnie podanymi przesunięciami, niezgodne przesunięcie, błędną datę, błędną strefę i brak przesunięcia.
5. Dotyczy AE5: zaokrąglanie połowy grosza na poziomie pozycji, rabaty 0%/100%, rabaty z częścią ułamkową oraz bardzo duże ilości, ceny i sumy nie mogą powodować błędów arytmetyki zmiennoprzecinkowej ani niezasygnalizowanego przepełnienia.
6. Przecinki i znaki nowego wiersza w polach ujętych w cudzysłowy, podwojone cudzysłowy, BOM, LF/CRLF i końcowy znak nowego wiersza są odczytywane poprawnie. Niedomknięte lub nieoczekiwane cudzysłowy, powtórzone, brakujące lub nadmiarowe nagłówki i niezgodna liczba kolumn powodują błąd bez częściowych sum.
7. Sprawdzić przewidywalne zachowanie dla pustego pliku, pliku zawierającego tylko nagłówek, danych dokładnie na granicy liczby bajtów lub wierszy, przekroczenia każdego limitu o jeden oraz danych z licznymi powtórzeniami. Brakujące tożsamości nigdy nie tworzą sztucznej grupy.

**Weryfikacja:** Testy jednostkowe umieszczone obok kodu potwierdzają wyniki parsera, schematu i analizatora niezależnie od React i Payload.

<a id="u2-administrator-metadata-boundary-and-local-workspace"></a>

### U2. Dostęp administratora do metadanych i lokalny obszar roboczy

**Cel:** Udostępnić operatorowi pełny przebieg podglądu; uprawnienia do metadanych ma egzekwować serwer.

**Wymagania:** R3/R6–R9, AE1–AE4; KTD1/KTD2. **Zależności:** U1.

**Pliki:** Utworzyć `src/features/operational-balances/access.ts`, `metadata.actions.ts`, `metadata.actions.test.ts`, `components/SalesCsvPreview.tsx`, `components/SalesCsvPreview.module.css`, `components/SalesCsvPreview.test.tsx`, `src/app/(app)/operational-balances/page.tsx`; zmienić `src/components/Header/index.tsx`; utworzyć `src/components/Header/Header.test.tsx`, aby sprawdzić dodane zachowanie nawigacji.

**Sposób realizacji:**
1. Przed każdym zapytaniem o metadane sprawdzić uprawnienia, zbudować DTO zgodny z R8, a niepowodzenia zwracać jako wyniki o określonym typie z ogólnymi polskimi komunikatami bez danych wrażliwych. Nie kopiować wszystkich pól rekordu Payload do odpowiedzi ani logów.
2. Najpierw pokazać informację o ograniczeniu podglądu, następnie wybór pliku lub pole do wklejenia treści i strefę zakładu, kontrolki do jawnego przypisywania SKU, zestawienie statusów, sumy według grup i semantyczną tabelę wyników poszczególnych wierszy. Po zmianie danych wejściowych lub błędzie nie pozostawiać poprzednich sum.
3. Wykorzystać `PageLayout`, `InputField` z unikatowymi identyfikatorami, `Button`, CSS Modules, tokeny z `src/styles.css` i `src/media-queries.css`. Dodać do nawigacji polski odsyłacz do obszaru roboczego. Widoczność odsyłacza nie zastępuje kontroli uprawnień.

**Scenariusze testowe:**

1. Dotyczy AE4: zarówno akcja, jak i strona odmawiają dostępu użytkownikowi anonimowemu oraz rolom editor/baker przed wykonaniem zapytania. Odpowiedź dla administratora zawiera tylko dozwolony identyfikator, wersję i nazwę publikacji, bez migawki ani danych użytkownika.
2. Odmowa dostępu do metadanych, awaria ich pobrania i pusta lista publikacji mają odrębne stany interfejsu. Nie wyświetlać zastępczego zerowego utargu ani nie umożliwiać analizy bez spełnienia warunków wstępnych.
3. Dotyczy AE1/AE3: wybrać plik przykładowy lub wkleić jego treść, podać strefę, wskazać przypisanie i sprawdzić zmianę klasyfikacji oraz sum. Unieważnienie przypisania natychmiast usuwa wkład pozycji do sum.
4. Dotyczy AE2: grupy sprzeczne pozostają wykluczone po zmianie przypisań i kolejności wierszy. Błędy wierszy można nadal sprawdzać za pomocą klawiatury i nazw dostępnych dla technologii wspomagających.
5. Wyczyszczenie, zastąpienie, nieudany odczyt i wybór kolejnego pliku przed zakończeniem poprzedniego odczytu nie mogą pozostawić nieaktualnych wyników ani przywrócić wyczyszczonej treści. Po ponownym zamontowaniu komponent zaczyna z pustym stanem.
6. Tekst CSV, w tym składnia znaczników lub formuł, wyświetla się dosłownie. Żadne wywołanie akcji nie otrzymuje danych pliku ani mapowań. Podgląd nie korzysta z interfejsów składowania danych w przeglądarce.
7. Dodany odsyłacz prowadzi do obszaru roboczego i zamyka istniejące menu mobilne, nie zakłócając zachowania fokusu klawiatury.

**Weryfikacja:** Testy akcji, komponentów i nawigacji potwierdzają strukturę DTO, odmowę dostępu i zachowanie stanu sesji. Etap U3 dostarcza dowodów z rzeczywistych żądań HTTP i przeglądarki.

<a id="u3-built-server-evidence-and-accurate-partial-delivery-documentation"></a>

### U3. Dowody z produkcyjnej kompilacji serwera i dokumentacja częściowej realizacji

**Cel:** Sprawdzić działanie dostarczonej funkcji i dokładnie udokumentować, które zachowania określone w specyfikacji potwierdzono.

**Wymagania:** R1–R9, AE1–AE5 oraz tabela pokrycia wymagań specyfikacji. **Zależności:** U1/U2.

**Pliki:** Utworzyć `scripts/operational-balances-smoke.ts`, `src/tests/operational-balances.integration.test.ts`, `docs/verification/operational-balances-preview.md`; w `package.json` dodać skrypt podstawowego testu podglądu w kompilacji produkcyjnej, w `docs/index.md` dodać wpis dotyczący trasy i weryfikacji, a w `docs/projects/operational-balances.md` zmienić wyłącznie opis realizacji zadania TASK-OPS-001 i dowodów jego weryfikacji.

**Wzorce:** `scripts/production-plans-smoke.ts`, `src/tests/production-plans.integration.test.ts` i `docs/verification/production-plans.md`. Wykorzystać istniejący sposób jawnego wskazywania odizolowanej bazy z danymi syntetycznymi i obsługi danych uwierzytelniających.

**Scenariusze testowe:**

1. Dotyczy AE4: na serwerze uruchomionym z kompilacji produkcyjnej przetestować stronę i bezpośrednie żądania wysyłane ustalonym mechanizmem wywołania akcji. Sprawdzić sesje uwierzytelniane plikiem cookie dla ról administrator, editor i baker, a także brak sesji i sesję nieprawidłową. Odpowiedzi odmowne opakowane przez framework nie mogą ujawniać nazw publikacji ani migawek. Odpowiedź HTTP 200 zawierająca błąd nie oznacza przyznania dostępu.
2. Na rzeczywistych rekordach testowych publikacji potwierdzić, że DTO metadanych uwzględnia uprawnienia użytkownika, a zserializowana odpowiedź nie zawiera chronionych danych receptur ani szkiców. Dotychczasowy dostęp do publikacji przez REST nadal określa lista kontroli dostępu kolekcji; nie wprowadzać globalnego ograniczenia dostępu do administratorów.
3. W rzeczywistej przeglądarce przejść przez logowanie → nawigację → wybór pliku lub wklejenie treści → mapowanie → podgląd wierszy o różnych wynikach → wyczyszczenie i ponowne wczytanie strony. Sprawdzić AE1–AE5 i potwierdzić dokładny wynik 54.00 PLN, konflikty i błędy nieobsługiwanych pozycji netto.
4. Sprawdzić żądania sieciowe przeglądarki, aby wykazać, że dane CSV i przypisania nie są wysyłane. Porównać trwale zapisane rekordy aplikacji w odizolowanej bazie przed podglądem i po nim, aby wykazać brak zapisów sprzedaży, pomijając zwykłe skutki uwierzytelniania.
5. Na podstawie istniejącego wzorca stylów sprawdzić obsługę samą klawiaturą, widok na telefonie, tablecie i komputerze, duże powiększenie, tekst statusów i widoczność fokusu. Zachować zrzuty ekranu oczyszczone z danych wrażliwych i odnotować rzeczywiste niepowodzenia oddzielnie od prób zakończonych powodzeniem.

**Weryfikacja:** W dokumentacji prób z kompilacją aplikacji oraz odizolowanych prób HTTP i przeglądarkowych podać SHA źródeł, wersje, polecenia, wyniki i pominięte kontrole. Zmienić status TASK-OPS-001 na `in-progress`, podając dowody dotyczące wyłącznie podglądu i wszystkie pozostałe procesy wymagane przez specyfikację. Nie oznaczać pełnych kryteriów akceptacji SAL ani prac OPS jako ukończonych.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Wszystkie poniższe polecenia służą do sprawdzenia przyszłej implementacji. Żadne nie stanowi wyniku testu wykonanego na etapie planowania.
Do instalacji użyć pliku blokady zależności i jawnie ustawić jednorazowe wartości `PAYLOAD_SECRET`/`DATABASE_URI` zgodnie z `docs/index.md` i istniejącymi zasadami izolacji testów podstawowych. Nigdy nie używać niezidentyfikowanej bazy docelowej.

| Kontrola | Etapy | Wymagane dowody |
|---|---|---|
| `npm run test` | U1/U2 | Wyniki testów dokładności obliczeń, permutacji, cudzysłowów w CSV, walidacji, akcji i komponentów |
| `npm run test:integration` | U3 | Dostęp do metadanych w rzeczywistym Payload i brak zmian w zapisanych rekordach |
| `npm run lint` | Wszystkie | Wynik analizy statycznej dla ostatecznej wersji zmian |
| `npm run typecheck` | Wszystkie | Brak błędów typów |
| `npm run build` | U2/U3 | Pomyślna końcowa kompilacja produkcyjna |
| `npm run security` | Wszystkie | Rzeczywiste wyniki skanowania i ocena mających zastosowanie odstępstw przez właściciela |
| Nowy skrypt podstawowego testu podglądu w kompilacji produkcyjnej | U3 | Odmowa dostępu do strony i akcji na zbudowanym serwerze oraz minimalny DTO przy dozwolonym dostępie |
| Sprawdzenie w rzeczywistej przeglądarce | U3 | Lokalne przetwarzanie danych, wartości liczbowe, mapowanie, obsługa błędów i czyszczenia stanu oraz zgodność z systemem projektowym |

Skrypt podstawowego testu z U3 i odpowiadający mu wpis w manifeście pakietu dopiero mają powstać. Plan nie przypisuje im wyniku pozytywnego jako istniejącym poleceniom.
Obserwacje biznesowe sprzed użycia podglądu i po jego użyciu zapisać osobno od dowodów działania funkcji na danych syntetycznych.
Powyższe kontrole nie potwierdzają zgodności z rzeczywistym źródłem, nie stanowią szerszej zgody P0 na wydanie ani nie dają gwarancji trwałości importu.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Testy parsera, schematu i analizatora w U1 potwierdzają zgodność z kontraktem, dokładność kwot co do grosza i wykluczanie konfliktów niezależne od kolejności wierszy.
- W U2 metadane dostępne wyłącznie administratorowi i lokalny podgląd działają w istniejącym interfejsie aplikacji. Polski interfejs jest dostępny i zgodnie z wymaganiami sygnalizuje błędy oraz umożliwia wyczyszczenie stanu.
- U3 dostarcza rzeczywistych dowodów z żądań HTTP do serwera uruchomionego z kompilacji produkcyjnej, prób przeglądarkowych i odpowiednich kontroli repozytorium. Dokumentacja rzetelnie wskazuje próby nieudane i pominięte.
- Dokumentacja formatu i przykład syntetyczny odpowiadają implementacji. W protokole weryfikacji każda pozycja R/AE odsyła do testu lub dowodu z obserwacji.
- Po tym etapie TASK-OPS-001 pozostaje w stanie `in-progress`, z dokładnym opisem częściowej realizacji oraz zachowań wymaganych przez specyfikację, które odłożono na później.
- W zmianach implementacyjnych nie ma mechanizmu trwałego zapisu importu podczas działania aplikacji, nowego pakietu, pól z danymi klientów, semantyki zdarzeń produkcyjnych lub masy ani porzuconego kodu eksperymentalnego.
