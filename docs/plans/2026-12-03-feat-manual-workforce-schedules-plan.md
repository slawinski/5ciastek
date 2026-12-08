---
title: Ręczne układanie grafików zespołu — plan
type: feat
date: 2026-12-03
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="manual-workforce-schedules---plan"></a>

# Ręczne układanie grafików zespołu — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Kierownik może przygotować, ponownie otworzyć i opublikować grafik zespołu oraz zmienić go lub anulować bez utraty poprzedniej treści.
- **Sposób realizacji:** Ekran pracy w zakresie TASK-WRK-001, zbudowany na zainstalowanym stosie Next/Payload z własnym adapterem SQLite, wykorzystuje niezmienne migawki grafiku i potwierdzenia publikacji oraz anulowania (KTD1–KTD7).
- **Dokumenty rozstrzygające:** `docs/product-plan.md` → `docs/projects/workforce.md#task-wrk-001` → `docs/specs/workforce.md` → `docs/engineering-assurance.md` i `docs/design-system.md`.
- **Wybór zadania:** Zgodnie z kolejnością w `docs/plans/2026-11-27-1647-feat-approved-production-plans-plan.md` prace nad WRK następują po zakończeniu wyznaczonego etapu przyjmowania danych sprzedaży. Według informacji od zlecającego PR59 scalono w `0d2d5d6523be1347361c76f0605b45cc8aff83df`; wskazuje to pochodzenie wersji bazowej, ale nie jest nowym potwierdzeniem weryfikacji. Zakres nie obejmuje kolejnego etapu OPS.
- **Organizacja prac:** Pięć zależnych od siebie etapów obejmuje cały przebieg ręcznego układania grafiku. Wykonawca wdraża zmiany, przeprowadza zaplanowane sprawdzenia i dokumentuje wyniki. Plan nie poleca tworzenia gałęzi ani drzewa roboczego ani publikowania zmian.
- **Warunki wstrzymania prac:** Wstrzymać prace, jeśli zainstalowany adapter nie zapewnia atomowości, niezmienne migawki nie pozwalają zachować historii lub ustalenia ze źródeł podważają przyjęty zakres kontraktu. Użycie danych rzeczywistych pracowników wymaga ponadto spełnienia WRK-REQ-020 i odpowiednich zgód P0 osób odpowiedzialnych za wdrożenie, prywatność i kwestie prawne.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Jeden interfejs obsługuje ręczny grafik dla 1, 2, 5 i większej liczby osób.
Zapis szkicu, publikacja, zmiana, anulowanie, historia i widoki dnia/tygodnia/miesiąca są odrębnymi, widocznymi czynnościami.

<a id="problem-frame"></a>

### Opis problemu

Zapisane ilości produkcji i import sprzedaży nie odpowiadają na pytanie, kto ma przyjść i kiedy.
Kierownik potrzebuje trwałej wersji grafiku, którą można odczytać podczas przygotowania następcy, bez utożsamiania planu z obecnością lub zgodnością prawną.

<a id="requirements"></a>

### Wymagania

**Osoby i planowanie ręczne**

- R1. Kierownik opisuje osoby przez stabilne identyfikatory, role, formę współpracy, dostępność i jawne kwalifikacje, używając tych samych modeli i formularzy dla 1/2/5/N osób. Usunięcie osoby z następnego szkicu nie usuwa jej z historii. Źródła: WRK-REQ-002/003; WRK-AC-002.
- R2. Ręczna zmiana wskazuje istniejącą osobę, jednoznaczny dodatni przedział i przerwy wewnątrz zmiany; błędy wskazują pole bez częściowego zapisu. Nie wymaga planu PLN. Źródła: WRK-REQ-004/023; WRK-AC-002/019.
- R3. Grafik ma dostępny widok dnia, tygodnia i miesiąca z lokalnymi datami, godzinami i przerwami; podane powiązania opisowe pozycji pozostają widoczne bez integracji PLN. Źródła: WRK-REQ-004; WRK-AC-002; zasady interfejsu w systemie projektowym.

**Czas i warunki jego rozliczania**

- R4. Czas przyjmuje lokalną datę/godzinę, strefę zakładu domyślnie Europe/Warsaw i jawny offset; luka DST jest błędem, powtórzenie wymaga wyboru wystąpienia. Zmiana strefy wyświetlania nie zmienia zapisanych chwil ani upływu czasu. Źródła: WRK-REQ-007; WRK-AC-004/005.
- R5. Wynik pokazuje godziny planowane netto na osobę i razem bez podwajania nakładających się zmian oraz odrębnie kwalifikuje znaną dostępność i płatne planowane godziny. Nieznana dostępność, kwalifikacja, reguła płatności lub zastosowanie prawa pozostają jawnie niezweryfikowane. Źródła: WRK-REQ-003/006/008/020; część WRK-AC-006 dotycząca planu.

**Cykl życia, dostęp i awarie**

- R6. Publikacja wiąże konkretną zapisaną wersję; nowy szkic nie zastępuje publikacji. Zmiana i anulowanie zachowują poprzednią treść, autora, czas i historię, a anulowanie także powód. Źródła: WRK-REQ-005; WRK-AC-003.
- R7. Serwer odmawia nieuprawnionego odczytu i zapisu na każdej dostępnej ścieżce; konflikt wersji, ponowienie i awaria nie mogą częściowo zmienić publikacji ani dawać fałszywego sukcesu. Odczyty nie zapisują faktów domenowych. Źródła: WRK-REQ-014/021; WRK-AC-011/017.
- R8. Polski interfejs zapewnia formularze osób/dostępności/umiejętności oraz zmian/przerw, odrębne przyciski publikacji i anulowania, odczyt tylko do podglądu historii i publikacji oraz stany pusty, oczekiwanie, błąd pola, odmowa i awaria źródła. Źródło: zasady interfejsu i dostępności w systemie projektowym; przebieg TASK-WRK-001.
- R9. ShiftPlan nie tworzy WorkSession, LaborSegment, płac ani formalnej ewidencji; dane rzeczywistych osób wymagają zewnętrznej oceny WRK-REQ-020. Nie wolno wymyślać norm ani deklarować zgodności. Źródła: WRK-REQ-001/020; część WRK-AC-001/012 określająca granice zastosowania.

<a id="key-flows-and-acceptance-examples"></a>

### Główne przebiegi pracy i przykłady akceptacyjne

- F1. Osoby → zmiany/przerwy → zapis → ponowne otwarcie → dzień/tydzień/miesiąc (R1–R5, R8).
- F2. Publikacja G/v1 → szkic następcy → odczyt nadal oficjalnego G/v1 → publikacja następcy albo jawne anulowanie aktualnego grafiku → historia (R6–R9).
- AE1. **Obejmuje R1–R3, R6, R8.** Ten sam ekran zapisuje tydzień właściciela, potem 2 i 5 osób; usunięcie jednej w następcy nie zmienia G/v1. Dwie rozłączne zmiany po 8 h dają 16 osobogodzin.
- AE2. **Obejmuje R4.** Warszawskie noce 22:00–06:00: 2026-03-28/29 = 7 h, 2026-10-24/25 = 9 h, 2026-11-17/18 = 8 h przed przerwami. 2026-03-29 02:30 jest błędem; 2026-10-25 02:30 wymaga +02:00 lub +01:00.
- AE3. **Obejmuje R2, R5.** Nieistniejąca osoba, koniec przed początkiem i przerwa poza zmianą blokują zapis. 06:00–14:00 z 30 min przerwy daje 7,5 h planu netto; płatność zależy od jawnej reguły, nigdy od samej długości przerwy.
- AE4. **Obejmuje R6, R7.** Publikacja v1, zapis v2 i anulowanie v1 pozostawiają szkic v2 i historyczną treść v1; ponowienie starej udanej publikacji nie przywraca jej do stanu aktualnego.
- AE5. **Obejmuje R6–R9.** Konkurencyjne publikacje/anulowania, odmowa sesji i rzeczywisty błąd COMMIT nie zmieniają poprzedniego spójnego odczytu ani nie pokazują sukcesu.

<a id="scope-boundaries-and-coverage-qualification"></a>

### Granice zakresu i stopień pokrycia kryteriów

Plan obejmuje część TASK-WRK-001 poświęconą ręcznej pracy z Worker/ShiftPlan, w tym rzeczywiste formularze dla operatora i cały cykl życia grafiku, a nie tylko zapis danych.
Poza zakresem są WorkSession, LaborSegment, faktyczna obecność, rejestr nieobecności i urlopów, algorytm automatycznego układania grafików, rekomendacje, adapter PLN, koszty, płace, globalny rejestr kadrowy i powiązanie kont aplikacji z Worker.
Opcjonalne etykiety pozycji wprowadzane ręcznie nie potwierdzają zweryfikowanego powiązania z planem produkcji.
Nie przewidziano eksportu. WRK-AC-012 uwzględniono jedynie przez jawne ograniczenie formalnego zastosowania i zewnętrzny warunek dopuszczenia do wydania; nie deklaruje się pełnej realizacji kryterium.
W ramach WRK-AC-006 uwzględniono tylko sposób traktowania planowanych przerw i ich odpłatności; porównanie planu z wykonaniem pozostaje w TASK-WRK-004. WRK-AC-001 potwierdza jedynie rozdzielenie obszarów, nie operacyjne wyliczenia pracy ani kosztów. WRK-AC-011 potwierdza odmowę dostępu przez serwer w obrębie grafiku, nie w nieobjętych planem procesach eksportu i obsługi urlopów.
Dla WRK-AC-002/003/004/005/017/019 przewidziano bezpośrednie dowody w wyznaczonym zakresie; część AC-004 dotycząca WorkSession pozostaje poza tym etapem.

Rozważono automatyczne ponawianie i synchronizację offline, zależność od widżetu kalendarza oraz uniwersalny magazyn zdarzeń. Nie przewidziano ich budowy: jawne ponowienie, dostępne listy i potwierdzenia domenowe wystarczają do obsługi tego przebiegu bez dodawania synchronizacji ani rozszerzania zakresu DEC-002.
Do tych rozwiązań należy wrócić tylko wtedy, gdy pojawi się odrębnie udokumentowana potrzeba operatora.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="assumptions"></a>

### Założenia

Poniższe założenia to niepotwierdzone wybory techniczne wynikające z propozycji zlecającego. Skonfrontowano je z wzorcami stosowanymi w zainstalowanej aplikacji, ale nie rozstrzygnięto ich w tej sesji.

- AS1. Istniejąca rola `administrator` reprezentuje kierownika danej instalacji i jako jedyna pozwala odczytywać, zapisywać, publikować i anulować wszystkie grafiki. Piekarz, redaktor i użytkownik anonimowy nie mają dostępu do modułu zespołu. Nie trzeba więc wnioskować o tożsamości pracownika na podstawie loginu; delegowanie uprawnień pracownikom i samoobsługa wymagają odrębnego zakresu prac.
- AS2. Definicje Worker są migawkami osadzonymi w każdej wersji grafiku, a nie globalną kolekcją osób podlegającą edycji. Należy zachować identyfikatory Worker między wersjami danego grafiku; nie określają one tożsamości kadrowej w całej instalacji ani tożsamości osoby w niezależnie utworzonych grafikach.
- AS3. Dostępność jest nieznana albo określona przez jawnie podane przedziały; znana, pusta lista przedziałów oznacza potwierdzony brak dostępności. Dla każdej umiejętności jawnie wskazuje się jej potwierdzenie, brak lub brak wiedzy (confirmed/absent/unknown); nie wyprowadza się z tego wymagań. Nieznana forma współpracy jest dopuszczalna i musi być widoczna jako nieokreślona.
- AS4. Filtr kalendarza wybiera zmiany przypadające choćby częściowo na wyświetlane daty lokalne. Sumy zawsze dotyczą całego grafiku i mają etykietę `Cały grafik`; plan nie przewiduje sum dla wybranego okresu ani przeliczania lokalnej północy na chwilę w danej strefie.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Rozbudować zainstalowaną aplikację zgodnie z jej faktycznym stosem, nie z nieaktualnym opisem ogólnym.** `package.json` wskazuje Next 16.4.6, Payload 3.94.2, React 19.3.1 i Zod 4; `src/db/sqlite.ts` dostarcza adapter trwałego zapisu w pliku lokalnym. Nie trzeba migrować stosu ani dodawać biblioteki (R1–R9).
- KTD2. **Dwie kolekcje bez blokowania dokumentów, umożliwiające tylko dopisywanie.** Dodać `workforce-plan-versions` i `workforce-publications`, obie z ustawieniem `lockDocuments: false`. Każda wersja zawiera klucz grafiku, rosnący numer wersji, odwołanie do poprzedniej wersji, wersję schematu, niezmienną treść, autora, czas zapisu, klucz żądania i jego odcisk. Treść obejmuje strefę zakładu, migawki Worker, stabilne identyfikatory ShiftPlan i przerw oraz czas w postaci wprowadzonej przez użytkownika i w UTC. Rola i forma współpracy to osobne pola; kategorie współpracy to owner/employment/contract/other/unknown. Potwierdzenia publikacji zawierają klucz grafiku, rosnący numer kolejny, rodzaj operacji publish/cancel, odwołania do poprzedniego potwierdzenia i konkretnej wersji, autora oraz czas; anulowanie dodatkowo wskazuje potwierdzenie bieżącej publikacji i powód. Stan należy wyznaczać z zapisów, bez modyfikowania historii (R1, R6; AS2).
- KTD3. **Własna transakcja powiązana z użytkownikiem, z szeregowaniem zapisów.** Zastosować wzorzec przekazywania żądania z usługi PLN, ale niezależnie sprawdzać uprawnienia według AS1. Wszystkie odczyty i zapisy polecenia korzystają z tego samego uwierzytelnionego żądania, prywatnego znacznika uprawnień Symbol dostępnego tylko w module oraz aktywnej transakcji. BEGIN musi zwrócić wartość inną niż null; wewnątrz transakcji trzeba ponownie odczytać najnowszą wersję i bieżące potwierdzenie, a sukces zwrócić dopiero po COMMIT. Zajętość bazy przy BEGIN i naruszenie unikalności wskutek równoległego zapisu na nieaktualnej podstawie to konflikty, po których można ponowić próbę; błąd COMMIT oznacza awarię zapisu bez potwierdzenia jego wyniku. Zachować tożsamość polecenia na potrzeby jawnego ponowienia (R7).
- KTD4. **Powiązać polecenia ze stanem i treścią.** Zapis wymaga wskazania oczekiwanej najnowszej wersji i bieżącego potwierdzenia, w tym jawnego wskazania ich braku. Publikacja wymaga wskazania oczekiwanej najnowszej wersji i bieżącego potwierdzenia; anulowanie — potwierdzenia aktualnej publikacji i zaobserwowanej najnowszej wersji, którą może już być szkic następcy. O unikalności żądania decydują łącznie użytkownik, rodzaj polecenia i klucz żądania. Odcisk wylicza się z całego znormalizowanego polecenia wraz ze stanem wyjściowym i celem. Przed odtworzeniem wyniku ponownie sprawdzić aktualne uprawnienia użytkownika. Zgodne ponowienie zatwierdzonego polecenia zwraca pierwotny wynik oraz osobno odczytany stan bieżący; użycie tego samego klucza przy niezgodności powoduje konflikt. Dla wersji już opublikowanej zwraca się pierwotne potwierdzenie publikacji bez dopisywania go i bez przywracania publikacji, nawet przy nowym kluczu żądania. Ponowna publikacja po zastąpieniu lub anulowaniu wymaga zapisu nowej wersji. Nowe polecenie anulowania musi dotyczyć wciąż aktualnej publikacji; ponowienie pierwotnego anulowania nie wywołuje dodatkowych skutków (R6, R7).
- KTD5. **Działania na zbiorach przedziałów o utrwalonych granicach czasowych.** Sprawdzać wszystkie przedziały jako lewostronnie domknięte i prawostronnie otwarte, z końcem późniejszym niż początek. Serwer wymaga unikalnych identyfikatorów, odwołań do istniejących rekordów Worker i przerw o dodatniej długości mieszczących się w zmianie. Zgodnie ze wzorcem `src/features/production-plans/deadline.ts` sprawdzić czas lokalny i wybrane przesunięcie przez przeliczenie w obie strony w strefie IANA, a następnie utrwalić UTC wraz z wprowadzonymi wartościami. Dla każdej osoby najpierw wyznaczyć sumę przedziałów zmian, a potem odjąć sumę wszystkich zadeklarowanych przerw, tak aby nakładająca się zmiana nie wypełniła przerwy. Zsumować długości przedziałów netto, aby uzyskać planowane godziny. Ich część wspólna z sumą znanych przedziałów dostępności daje potwierdzony czas pracy przypadający na dostępność. Przy nieznanej dostępności czas ten jest nieznany; nie przyjmuje się ani zera, ani pełnej dostępności. Osobno podać znany czas poza dostępnością. Planowany czas płatny to suma przedziałów zmian brutto pomniejszona o sumę przedziałów przerw jawnie niepłatnych. Nieznana odpłatność lub sprzeczne deklaracje dla pokrywających się przerw płatnych i niepłatnych oznaczają wynik nieznany. Informacje o umiejętnościach i nierozstrzygniętym zastosowaniu prawa muszą być widoczne jako zastrzeżenia do wyniku; nie należy na ich podstawie tworzyć pozornych kontroli prawnych (R2, R4, R5).
- KTD6. **Chronić wszystkie ścieżki dostępu do danych.** Reguły odczytu kolekcji (ACL) egzekwują AS1 przy pobieraniu list, rekordów po ID, rozwiniętych powiązań, historii i treści. Tworzenie rekordów przez uprawnioną usługę wymaga dodatkowo prywatnego znacznika Symbol i transakcji; mechanizmy chroniące niezmienność odrzucają aktualizację i usuwanie, także przy wywołaniach Local API omijających kontrolę dostępu bez rzeczywistych uprawnień. Operacje użytkownika jawnie sprawdzają uprawnienia na podstawie rzeczywistej sesji z ciasteczka, nigdy na podstawie użytkownika lub roli z danych wejściowych. W `src/collections/recipes.ts` zabezpieczyć przed usunięciem użytkowników powiązanych z historią audytową, bez dodawania relacji Worker–konto. GraphQL pozostaje wyłączony (R7).
- KTD7. **Migracja wyłącznie rozszerzająca schemat.** Indeksy unikalne obejmują pary grafik/wersja i grafik/numer kolejny potwierdzenia, kombinację użytkownik/rodzaj/klucz żądania w każdej kolekcji oraz jedną publikację na wersję (ograniczenie dotyczy tylko publikacji, nie odwołania do wersji przy anulowaniu). Zapisać anulowanie dla tej samej wersji bez naruszania unikalności publikacji. Wygenerować zgodne ze sobą SQL, typy i migawkę schematu, a następnie wykluczyć z nowego zestawu zmian i migawki niezwiązaną z zadaniem przebudowę dotychczasowych kluczy obcych. Nie edytować historycznych migracji. Sprawdzić na kopii z danymi, że zachowano dotychczasowe rekordy receptur, scenariuszy, PLN i sprzedaży (R6, R7).

Odrzucono modyfikowalne rekordy Worker, ponieważ bieżące zmiany utrudniałyby odczyt historii. AS2 świadomie dopuszcza powielenie danych dla każdego grafiku zamiast wprowadzania rejestru.
Zamiast modyfikowalnych flag publikacji wybrano stosowany już wzorzec niezmiennych potwierdzeń. Nie trzeba porównywać konkurencyjnych implementacji: o wyborze przesądzają lokalne wzorce i określony przebieg pracy użytkownika.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

**Przepływ danych (KTD1–KTD3, KTD6):** typowane formularze → akcje uwierzytelnione na podstawie sesji → usługa grafików → uwierzytelniona transakcja → niezmienne kolekcje. Obiekty DTO migawek, filtrowane zgodnie z uprawnieniami, wracają przez usługę do widoków kalendarza i historii. Podstawowe komponenty interfejsu pozostają wspólne; formularze i kalendarz grafiku należą do modułu zespołu.

**Cykl życia (KTD2, KTD4):** niezapisany grafik → zapisany szkic v1 → potwierdzenie publikacji v1 → zapisany szkic v2 przy nadal oficjalnej v1 → publikacja v2 albo anulowanie oficjalnej v1. Po anulowaniu nie ma oficjalnego grafiku aż do jawnej publikacji nowej wersji. Kierownik z uprawnieniami nadal może odczytać treść każdej poprzedniej wersji i każde potwierdzenie.

**Przebieg transakcji (KTD3, KTD4):** uwierzytelnienie i walidacja → BEGIN IMMEDIATE → sprawdzenie, czy żądanie jest ponowieniem → weryfikacja odcisku i aktualnych uprawnień albo oczekiwanego stanu wyjściowego i celu → dopisanie rekordu → COMMIT → potwierdzenie wyniku. Każde niepowodzenie przed potwierdzonym COMMIT skutkuje błędem; nie ma częściowego sukcesu.

**Reguły rozstrzygania poleceń (KTD4):** zgodne ponowienie zwraca pierwotnie zapisany fakt; zmiana odcisku powoduje konflikt, podobnie jak nieaktualna oczekiwana wersja lub potwierdzenie. Próba publikacji starej, już opublikowanej wersji zwraca pierwotny fakt bez zapisu; poprawne nowe przejście dopisuje rekord. O stanie oficjalnym decyduje zatwierdzone potwierdzenie o najwyższym numerze: publish wskazuje przypisaną do niego wersję, cancel oznacza brak bieżącej publikacji. Szkic o najwyższym numerze nigdy nie zastępuje tego potwierdzenia.

**Wyliczanie i prezentacja czasu (KTD5, AS4):** przedziały o utrwalonych chwilach początku i końca → sumy i różnice zbiorów dla każdej osoby → sumy dla grafiku oraz wyniki dotyczące dostępności i odpłatności z odpowiednimi zastrzeżeniami. Niezależnie od tych obliczeń należy przedstawiać początek i koniec w wybranej strefie wyświetlania i wybierać przedziały przecinające daną datę lokalną. Przy porównywaniu dat korzysta się z lokalnej daty obu końców i wyłącza koniec przypadający dokładnie o lokalnej północy; nie wyznacza się sztucznie chwili odpowiadającej północy na granicy dat. Sumy dla całego grafiku są niezależne od filtrów kalendarza.

<a id="source-trace-and-impact"></a>

### Ustalenia z analizy źródeł i skutki zmian

Jednorazowa analiza statyczna przebiegu: `src/features/production-plans/service.ts` tworzy żądanie powiązane z użytkownikiem, rozpoczyna transakcję trwałego zapisu, przekazuje ją przy odczytach i dopisywaniu przez Local API, sprawdza ponowienie i najnowszą wersję, a przed zwróceniem wyniku zatwierdza transakcję. `access.ts` i `src/collections/production-plans.ts` chronią niezmienność zapisów; nie należy kopiować do modułu zespołu uprawnień piekarza ani globalnego rejestru Symbol.
`src/db/sqlite.ts` zarządza wydzielonymi połączeniami dla BEGIN IMMEDIATE i przekazuje błędy COMMIT. Wskazuje to miejsce, w którym można przeprowadzić test, ale nie dowodzi poprawności nowej usługi.
`src/collections/recipes.ts` już blokuje usuwanie użytkownika, jeśli istnieją odwołania audytowe w sprzedaży lub PLN; należy rozszerzyć tę ochronę tylko o odwołania z modułu zespołu.
W przeszukanych funkcjach i modułach nie znaleziono kodu wytwarzającego dane zespołu. Ani skonfigurowane pakiety, ani odpowiadające temu zadaniu zasoby bazy rozwiązań nie wskazały dodatkowych ograniczeń.

[Transakcje w Payload](https://payloadcms.com/docs/database/transactions) i [kontrola dostępu w Local API](https://payloadcms.com/docs/local-api/access-control) pozwalają współdzielić kontekst żądania i jawnie egzekwować uprawnienia. Context7 nie ma w indeksie wersji 3.94.2 i udostępnił bieżącą dokumentację; opisane w niej ustawienia domyślne nie dowodzą, jak działa ten własny adapter SQLite dla v3. Należy jawnie sprawdzać uprawnienia i wykazać atomowość na rzeczywistej bazie, zamiast zakładać standardowe działanie transakcji SQLite.

Dane osobowe obejmują nazwy i etykiety osób Worker, ich dostępność, role, umiejętności, formy współpracy oraz odwołania audytowe do użytkowników wykonujących operacje. Zgodnie z AS1 migawki Worker i treść rekordów będących podstawą wyliczeń zbiorczych są prywatne. Nie zbierać przyczyn medycznych ani nie wysyłać danych do systemów AI lub odbiorców zewnętrznych.
Wykonawca odpowiada za dowody kontroli dostępu, integralności i poprawności migracji. Administrator danych danego wdrożenia oraz osoby odpowiedzialne za sprawy pracownicze i prawne odpowiadają za określenie celu i podstawy prawnej przetwarzania rzeczywistych danych, ich minimalizację, retencję, realizację praw osób i decyzje dotyczące WRK-REQ-020. Ograniczenie aplikacji do dopisywania rekordów nie stanowi podstawy do bezterminowego przechowywania danych.
Zmiany migracyjne wymagają dowodu wykonania i odtworzenia kopii zapasowej; nie przyjmuje się bez podstaw wartości RPO/RTO, okresu retencji, norm pracy, interpretacji płacowych ani certyfikacji zgodności.

---

<a id="implementation-units"></a>

## Etapy realizacji

<a id="u1-define-snapshots-interval-arithmetic-and-validation"></a>

### U1. Zdefiniowanie migawek, działań na przedziałach i walidacji

**Cel:** Jeden typowany schemat Worker/ShiftPlan zapewnia powtarzalne wyliczenia czasu i ocenę warunków, od których zależy wynik.
**Wymagania:** R1–R5, R9; F1; AE1–AE3. **Zależności:** Zainstalowany stos i istniejący wzorzec jawnego podawania przesunięcia czasu.
**Pliki:** Utworzyć `src/features/workforce/schema.ts`, `time.ts`, `intervals.ts`, `snapshot.ts` oraz obok nich `schema.test.ts`, `time.test.ts`, `intervals.test.ts`, `snapshot.test.ts`; dodać `src/tests/fixtures/workforce.ts`.
**Sposób realizacji:** Wdrożyć KTD5 i AS2/AS3; oddzielić niezaufane polecenia z formularzy od niezmiennych migawek tworzonych przez serwer. Zachować identyfikatory podczas edycji i uwzględnić opcjonalne, ręcznie wprowadzane etykiety pozycji. Nie importować schematów domen inwestycji ani PLN jako modeli zespołu.
**Wzorce:** `src/features/production-plans/deadline.ts`, `schema.ts`, `snapshot.ts`.
**Scenariusze testowe:**
1. Obejmuje AE1/AE3. Ten sam schemat obsługuje 1/2/5 osób; brak lub powtórzenie identyfikatora Worker, ShiftPlan lub przerwy oraz odwołanie do nieistniejącego rekordu powodują błąd przy właściwym polu.
2. Obejmuje AE2. Potwierdzić długość warszawskich zmian nocnych 7/9/8 h, odrzucenie czasu w wiosennej luce, obsługę obu jesiennych przesunięć i niezmienny czas trwania po zmianie strefy wyświetlania; odrzucać niemożliwe daty, strefy i przesunięcia.
3. Obejmuje AE3. Odrzucać przedziały zerowe i odwrócone oraz przerwy poza zmianą; 8 h minus 30 min daje 7,5 h netto, z rozróżnieniem przerwy płatnej, niepłatnej i o nieznanej odpłatności.
4. Nakładające się zmiany 06:00–10:00 i 08:00–12:00 dają 6 h brutto, nie 8; przerwa 09:00–09:30 w którejkolwiek z nich odejmuje pół godziny od czasu netto mimo nakładania się zmian.
5. Przed wyznaczeniem części wspólnej połączyć nakładające się przedziały dostępności. Potwierdzony brak dostępności daje zerowy potwierdzony czas wspólny; przy nieznanej dostępności wynik pozostaje nieznany. Sprzeczne deklaracje odpłatności nakładających się przerw oraz nieznana odpłatność przerwy dają nieznany czas płatny; przerwy jawnie płatne nie zmniejszają liczby płatnych godzin.
**Weryfikacja:** Testy czystych funkcji sprawdzają znaczenie przedziałów i ścieżki pól bez mechanizmu ewidencji obecności ani reguł prawnych.

<a id="u2-persist-immutable-revisions-and-publicationcancellation-receipts"></a>

### U2. Trwały zapis niezmiennych wersji i potwierdzeń publikacji oraz anulowania

**Cel:** Zapis, publikacja, anulowanie i odczyt zachowują jeden spójny stan oficjalny i treść historycznych wersji.
**Wymagania:** R1, R2, R6, R7, R9; F1/F2; AE1, AE4/AE5. **Zależności:** U1.
**Pliki:** Utworzyć `src/features/workforce/access.ts`, `service.ts`, `src/collections/workforce.ts`, `src/tests/workforce.integration.test.ts`; zmienić `src/payload.config.ts`, `src/collections/recipes.ts`, `payload-types.ts`, `src/migrations/index.ts`; dodać jedną migrację modułu zespołu w pliku `.ts` i odpowiadającą jej migawkę `.json` w `src/migrations/` (znacznik czasu nadać przy generowaniu).
**Sposób realizacji:** Wdrożyć KTD2–KTD4/KTD6/KTD7. Zapewnić spójne obiekty DTO dla listy, najnowszej wersji, bieżącej publikacji, wskazanej wersji i historii; przy ponowieniu wyraźnie odróżnić pierwotny wynik od bieżącego stanu. Nie uzależniać rozwiązania od funkcji pomocniczych autoryzacji scenariuszy ani PLN.
**Uwaga wykonawcza:** Na wczesnym etapie wykazać skutki rzeczywistej rywalizacji o dostęp do SQLite i nieudanego COMMIT; atrapy funkcji zwrotnych transakcji nie pozwalają sprawdzić tego zachowania.
**Wzorce:** `src/features/production-plans/service.ts`, `src/tests/production-plans.integration.test.ts`, `src/db/sqlite.ts` oraz istniejący mechanizm blokady usuwania ze względu na historię audytową sprzedaży.
**Scenariusze testowe:**
1. Obejmuje AE1/AE4. Zapisać i opublikować v1, zapisać v2 po usunięciu osoby i ponownie otworzyć niezmienioną v1. Anulować v1 przy istniejącej v2; sprawdzić zachowanie obu treści, autora, czasu i powodu w potwierdzeniu oraz brak oficjalnej wersji.
2. Ponowna publikacja anulowanej v1 wymaga zapisu nowej wersji; istniejącą najnowszą v2, jeśli jeszcze jej nie publikowano, można opublikować po ponownym odczycie potwierdzenia anulowania. Ponowienie dawnego zapisu, publikacji lub anulowania zwraca pierwotny identyfikator bez przywracania publikacji. Nowy klucz dla wersji już opublikowanej nie powoduje dopisania potwierdzenia; przy ponownym użyciu klucza ze zmienioną treścią, podstawą lub rodzajem polecenia obowiązują reguły unikalności KTD4.
3. Obejmuje AE5. Niezależne procesy rywalizujące o zapis w parach zapis/zapis, publikacja/publikacja i publikacja/anulowanie dają jedno zatwierdzone przejście i jawny konflikt nieaktualnego stanu lub zajętości bazy. Nieaktualne anulowanie nie może anulować późniejszej publikacji.
4. Obejmuje AE5. Wywołać awarię przed zatwierdzeniem i rzeczywisty błąd zajętości przy COMMIT. Niezależne połączenie nie widzi częściowego przejścia, ponowienie z tym samym kluczem po usunięciu awarii skutkuje co najwyżej jednym zatwierdzeniem, a przy niedostępnym BEGIN operacja jest odrzucana.
5. Odmówić odczytu i zapisu użytkownikowi anonimowemu, piekarzowi i redaktorowi; odrzucać sfałszowany JSON lub kontekst, bezpośrednie i zbiorcze aktualizacje i usunięcia oraz nieuprawnione dopisywanie przez Local API z pominięciem kontroli dostępu. Wywołanie usługi przez rzeczywistego administratora ma się powieść. Powiązania audytowe z modułem zespołu blokują usunięcie użytkownika zarówno pojedynczo, jak i zbiorczo.
6. Wielokrotne odczyty listy, bieżącej publikacji, wskazanej wersji i historii nie dodają rekordów. Dwukrotne anulowanie z nowymi kluczami nie może utworzyć powtórnych wpisów o anulowaniu; wycofanie transakcji zachowuje poprzedni łańcuch potwierdzeń.
**Weryfikacja:** Rzeczywista tymczasowa baza po migracji, niezależne połączenia i sprawdzenie liczby niezmiennych wierszy pozwalają wykazać atomowość, unikalność i dostęp do historii wyłącznie do odczytu.

<a id="u3-expose-actual-session-commands-and-error-contracts"></a>

### U3. Udostępnienie poleceń powiązanych z rzeczywistą sesją i określenie postaci błędów

**Cel:** Przeglądarka otrzymuje bezpieczne wyniki filtrowane zgodnie z uprawnieniami użytkownika oraz polskie komunikaty błędów wskazujące, co można zrobić.
**Wymagania:** R2, R6–R8; F1/F2; AE3–AE5. **Zależności:** U2.
**Pliki:** Utworzyć `src/features/workforce/workforce.actions.ts`, `validation.ts`, `workforce.actions.test.ts`, `validation.test.ts`.
**Sposób realizacji:** Wzorując się na `src/features/production-plans/plan.actions.ts`, uwierzytelniać sesję na podstawie ciasteczka i przekazywać operacje usłudze grafików. Rozróżniać błędy pola, odmowę dostępu, konflikt, awarię źródła i błąd zapisu bez ujawniania treści Worker ani wewnętrznych wyjątków. Zachować tożsamość polecenia, jeśli wynik zapisu jest niepewny.
**Scenariusze testowe:**
1. Użytkownik ani rola przesłani w żądaniu nie mogą zastąpić rzeczywistej sesji; brak uwierzytelnienia, wygaśnięcie sesji lub utrata wymaganych uprawnień skutkują odmową wszystkich poleceń i odczytów.
2. Obejmuje AE3. Ścieżki pól Worker, czasu i przerw są przekazywane w komunikatach pozwalających zlokalizować błąd; podane przez klienta wartości UTC ani sumy nie omijają walidacji serwera.
3. Obejmuje AE5. Awaria źródła nie oznacza pustego grafiku; niepotwierdzony zapis nie oznacza zapisania ani opublikowania grafiku. Ponowienie dawnej, udanej operacji wskazuje zarówno pierwotny wynik, jak i różniący się od niego stan bieżący.
**Weryfikacja:** Testy kontraktu akcji sprawdzają bezpieczną serializację; dowody z rzeczywistych żądań HTTP i sesji należą do U5.

<a id="u4-deliver-typed-peopleshift-forms-and-calendarhistory-workspace"></a>

### U4. Przygotowanie typowanych formularzy osób i zmian oraz ekranu kalendarza i historii

**Cel:** Kierownik przechodzi przez F1/F2 bez edytowania JSON.
**Wymagania:** R1–R9; AE1–AE5. **Zależności:** U3.
**Pliki:** Utworzyć `src/features/workforce/components/WorkforceWorkspace.tsx`, `WorkerForm.tsx`, `ShiftForm.tsx`, `ScheduleCalendar.tsx`, `WorkforceWorkspace.module.css`, `WorkforceWorkspace.test.tsx`, `ScheduleCalendar.test.tsx`; utworzyć `src/app/(app)/workforce/page.tsx`, `src/app/(app)/workforce/[scheduleKey]/page.tsx`; zmienić `src/components/Header/index.tsx` i `src/tests/navigation-modal.test.tsx`.
**Sposób realizacji:** Wykorzystać istniejące PageLayout/InputField/Button i tokeny CSS. Formularze Worker pozwalają podać rolę, formę współpracy, stan umiejętności (confirmed/absent/unknown) i dostępność (znana lub nieznana) z wierszami przedziałów. W formularzu zmiany podaje się osobę, lokalny początek i koniec, strefę, przesunięcie, przerwy wraz z rodzajem i odpłatnością oraz opcjonalne etykiety pozycji. Kalendarz zgodnie z AS4 przedstawia dostępne listy dla dnia, tygodnia i miesiąca. Osobno pokazać edytowalny szkic, oficjalny grafik tylko do odczytu i podgląd wskazanej wersji historycznej. Zapewnić wyraźne przyciski publikacji i anulowania, a przy anulowaniu wymagać powodu. Obok sum dla całego grafiku pokazać warunki i ograniczenia wyliczeń. Stabilne klucze wierszy i sprawdzanie, do której generacji żądania należy odpowiedź, chronią nawigację oraz wprowadzone zmiany.
**Scenariusze testowe:**
1. Obejmuje AE1. W rzeczywistych formularzach zwiększyć liczbę osób 1→2→5, dodać zmiany i przerwy, zapisać, ponownie otworzyć i opublikować grafik, utworzyć następcę i usunąć osobę. Sprawdzić, że nadal można odczytać oficjalną wersję i historię.
2. Obejmuje AE4. Anulować oficjalny grafik, gdy istnieje szkic następcy; historia zachowuje treść, powód i autora, nie można opublikować niezapisanych zmian, a widok historyczny nie udostępnia operacji modyfikujących.
3. Obejmuje AE2/AE3. Sprawdzić wybór przesunięcia, powiązanie błędu z polem i przeniesienie na nie fokusu, uwzględnianie zmian przechodzących przez północ w widokach dnia, tygodnia i miesiąca oraz wyłączenie końca przypadającego o północy. Zmiana filtra nie może opisać sum dla całego grafiku jako sum dla wybranego dnia.
4. Obejmuje AE5. Rozróżnić oczekiwanie, brak danych, odmowę dostępu, awarię źródła i błąd zapisu; stosownie do sytuacji zachować dane formularza i tożsamość żądania. Spóźniona odpowiedź dotycząca grafiku A nie może zastąpić grafiku B ani nadpisać nowszych zmian.
5. Za pomocą klawiatury można edytować osoby, dostępność, umiejętności, zmiany i przerwy oraz przejść przez cały cykl życia grafiku; etykiety i informacje o stanie pozostają zrozumiałe bez koloru i animacji. Ukrycie nawigacji i przycisków przed użytkownikami bez roli administratora uzupełnia odmowę dostępu przez serwer, lecz jej nie zastępuje.
**Weryfikacja:** Sprawdzić interakcje z komponentami odpowiadające pracy użytkownika oraz rzeczywisty ekran w U5; rozwiązanie nie może ograniczać się do edytora JSON ani wymagać przeprojektowania kalendarza.

<a id="u5-prove-the-connected-runtime-migration-and-restoration"></a>

### U5. Sprawdzenie działania całego systemu, migracji i odtworzenia danych

**Cel:** Udokumentować powtarzalne próby na danych syntetycznych dla całego przebiegu pracy w ustalonym zakresie.
**Wymagania:** R1–R9; F1/F2; AE1–AE5. **Zależności:** U4.
**Pliki:** Rozszerzyć `src/tests/workforce.integration.test.ts`; utworzyć `scripts/workforce-smoke.ts`, `src/tests/fixtures/workforce-smoke.ts`, `docs/architecture/workforce.md`, `docs/verification/workforce.md`; zmienić `package.json`, `docs/index.md`, a w `docs/projects/workforce.md` wyłącznie wpis TASK-WRK-001.
**Sposób realizacji:** Wzorując się na `scripts/production-plans-smoke.ts` i `scripts/operational-balances-smoke.ts`, używać własnych jednorazowych środowisk testowych oraz akcji i żądań REST uwierzytelnianych ciasteczkiem. Dodać proponowany skrypt `test:workforce:production`. Wykonać kopię zapasową bazy zawierającej dane sprzed WRK, przeprowadzić migrację, zapis, publikację i anulowanie, odtworzyć dane w innym własnym środowisku testowym i odczytać je w osobnym procesie. Zachować historyczny SQL migracji bez zmian i sprawdzić wygenerowaną różnicę oraz migawkę pod kątem niezwiązanej z zadaniem przebudowy kluczy obcych.
**Scenariusze testowe:**
1. Obejmuje AE1/AE4. W zbudowanej aplikacji przejść przez interfejs i akcje: zwiększyć liczbę osób 1→2→5, zapisać grafik, ponownie go otworzyć, opublikować, utworzyć następny szkic, anulować publikację i po ponownym uruchomieniu odczytać wskazaną wersję oraz historię. Wstępne wczytanie migawki JSON nie zastępuje dowodu działania formularzy.
2. Obejmuje AE5. Sprawdzić odmowę bez ujawniania danych przy żądaniach HTTP bez sesji, z sesją nieprawidłową lub wygasłą oraz przy akcjach piekarza i redaktora. Sprawdzić ją również w REST dla listy, odczytu po ID, głębokości rozwijania relacji, rozwiniętych rekordów, treści oraz bezpośrednich i zbiorczych operacji modyfikujących. Przetestować odebranie uprawnień przy otwartym formularzu.
3. Po migracji bazy zawierającej dane i po odtworzeniu ich w osobnym procesie nadal można odczytać publikacje receptur, scenariusze i porównania, PLN oraz przyjęte dane sprzedaży, a także treść grafików i łańcuch potwierdzeń. Usunięcie użytkownika nie może wymazać historii audytowej. Awarię migracji testować wyłącznie we wskazanym, odizolowanym środowisku.
4. Sprawdzić na telefonie, tablecie i komputerze, przy dużym powiększeniu, obsłudze klawiaturą z widocznym fokusem oraz ograniczeniu animacji, czy można korzystać z formularzy i kalendarza, odczytać zastrzeżenia do wyliczeń i stany błędów oraz użyć wyraźnych przycisków obsługi cyklu życia grafiku.
**Weryfikacja:** Dokumentacja dowodów podaje dokładny SHA, środowisko, rzeczywiście wykonane polecenia, wyniki, niepowodzenia i pominięcia. Próba odzyskania obejmuje odczyt odtworzonych danych, nie tylko pomyślne wykonanie zrzutu. TASK-WRK-001 pozostaje w stanie in-progress z wyszczególnionymi warunkami wydania, dopóki nie będą dostępne wszystkie wymagane dowody i zgody.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Podczas opracowywania planu nie uruchamia się testów ani kompilacji aplikacji. Na weryfikację wdrożenia przewiduje się jeden ukierunkowany przebieg sprawdzeń na etap, jeden końcowy przebieg wymaganego zestawu testów i kompilacji, jeden nowy test podstawowego działania zbudowanego serwera, jedną próbę migracji i odtworzenia bazy zawierającej dane oraz jedną serię prób w przeglądarce według macierzy. Próby powtarzać tylko po zmianach, niepowodzeniach lub gdy dowody nie rozstrzygają wyniku; przewidziany nakład nie zwalnia z żadnego wymaganego przypadku.

| Sprawdzenie | Polecenie lub metoda na etapie wdrożenia | Dowód |
|---|---|---|
| Odtwarzalny stan początkowy | Wersja Node z `.node-version`, w razie potrzeby instalacja według pliku blokady zależności | Brak niezwiązanych z zadaniem zmian zależności |
| Domena, akcje i komponenty | W poszczególnych etapach uruchamiać nowe, ukierunkowane pliki testowe; na końcu `npm run test` | U1/U3/U4 oraz dotychczasowe testy regresji |
| Analiza statyczna | `npm run lint`, `npm run typecheck` | Brak nowych błędów |
| Trwałość zapisu | `npm run test:integration` | Rzeczywiste przypadki rywalizacji o zapis, COMMIT, usuwania i odzyskiwania z U2/U5 |
| Działanie aplikacji | `npm run build`; proponowane `npm run test:workforce:production` | Rzeczywiste uwierzytelnione akcje i odmowy dostępu w REST |
| Regresje w obszarach wspólnych | Jednorazowe uruchomienie istniejących skryptów sprawdzających podstawowe działanie produkcji, scenariuszy, planów i sprzedaży w jednorazowych środowiskach | Uwierzytelnianie, kolekcje i rozszerzony schemat zachowują zgodność |
| Bezpieczeństwo | `npm run security` | Ocena wyników według zasad zapewnienia jakości i bezpieczeństwa; dla każdego odstępstwa wskazać osobę odpowiedzialną, uzasadnienie i datę przeglądu |
| Interfejs użytkownika | Macierz interakcji w przeglądarce w U5 | Dowody z rzeczywistego ekranu, nie tylko testy komponentów |
| Odzyskiwanie | Migracja kopii zawierającej dane i odczyt po odtworzeniu w odrębnym procesie | Zachowanie historycznych wartości i relacji |

Powiązania: U1/U4 → WRK-AC-002/004/005/019 oraz część AC-006 dotycząca planu; U2/U3/U5 → AC-003/011/017; U4/U5 → kryteria akceptacji systemu projektowego. Dla AC-001/006/011/012 obowiązują zastrzeżenia z sekcji „Granice zakresu i stopień pokrycia kryteriów”. Nie zakłada się istnienia skryptu `release:validate` ani wyniku niezależnego przeglądu.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- F1/F2 i AE1–AE5 mają dowody z rzeczywiście wykonanych prób i interakcji w przeglądarce, w tym obsługi 1/2/5 osób tym samym modelem, anulowania przy istniejącym szkicu następcy i odczytu historycznej treści.
- Wszystkie wymagane przypadki walidacji, dostępu, ponowień i współbieżności, COMMIT, migracji bazy z danymi i niezależnego odtworzenia zakończyły się powodzeniem lub mają jawne rozstrzygnięcie poddane przeglądowi; pominiętej próby nie uznaje się za zaliczoną.
- Nie występują modyfikowalne flagi publikacji, częściowe publikacje, fałszywe komunikaty sukcesu, nadpisywanie danych przez spóźnioną odpowiedź ani zależność od treści rekordu Worker przy odczycie historii.
- Stan realizacji i dowody zapisuje się wyłącznie w TASK-WRK-001. Pozostawić stan in-progress, dopóki pozostają warunki przeglądu lub wydania do spełnienia; nie oznaczać całych kanonicznych kryteriów AC-006/012 jako zrealizowanych.
- Dokumentacja architektury i dowodów opisuje klasy danych, macierz uprawnień użytkowników, granicę zaufania, migrację i odzyskiwanie oraz odpowiedzialność za zgodę na użycie danych rzeczywistych pracowników, bez wymyślania reguł prawnych ani okresów retencji.
- Zestaw zmian obejmuje opisany przebieg pracy z grafikiem i wymagane dowody; należy usunąć pozostałości porzuconych prób wdrożenia i niekontrolowane artefakty testowe.

<a id="deferred-implementation-details-and-external-gates"></a>

### Odłożone szczegóły wdrożenia i warunki zewnętrzne

Znacznik czasu migracji, nazwy w SQL i wybór wolnego portu do jednorazowego testu podstawowego działania to szczegóły wykonawcze, a nie decyzje produktowe.
W U2 sprawdzić na zainstalowanym pakiecie działanie wygenerowanych blokad, indeksów i schematu dla v3. Jeśli unikalności ograniczonej do publikacji z KTD7 nie da się wyrazić bezpośrednio, zaimplementować to samo ograniczenie w migracji rozszerzającej i odpowiadającej jej migawce, zamiast osłabiać gwarancje dotyczące anulowania lub historii.
Warunki ponownego użycia Bake Along w TASK-WRK-001 obowiązują tylko w razie użycia tej funkcji; opisany przepływ wykorzystuje istniejące uwierzytelnianie, podstawowe komponenty i mechanizmy zapisu, ale nie reguły planowania Bake Along.
Określenie celu użycia danych rzeczywistych pracowników, ocena zastosowania prawa, retencja, realizacja praw osób, przekazanie do eksploatacji i zatwierdzenie wdrożenia pozostają zewnętrznymi warunkami WRK-REQ-020/ASS-005. Realizacja na danych syntetycznych nie wymaga czekania na dane rzeczywistych pracowników ani nie daje zgody na ich użycie.
