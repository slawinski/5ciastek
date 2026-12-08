---
title: Zatwierdzone plany produkcji — plan realizacji
type: feat
date: 2026-11-27
deepened: 2026-11-27
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="approved-production-plans---plan"></a>

# Zatwierdzone plany produkcji — plan realizacji

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Piekarz może ponownie otworzyć zapisane ilości i terminy produkcji, a kierownik może wskazać jedną zatwierdzoną wersję bez utraty poprzedniej.
- **Sposób realizacji:** Zrealizuj cały przebieg `TASK-PLN-001`, korzystając z przypiętych publikacji receptur oraz niezmiennych rewizji i potwierdzeń zatwierdzenia, za które odpowiada PLN (KTD1–KTD5).
- **Dokumenty wiążące:** `docs/product-plan.md` → `docs/projects/production-planning.md#task-pln-001` → `docs/specs/production-plans.md`, REC-REQ-001/002 i DEC-001 → `docs/engineering-assurance.md` i `docs/design-system.md`. Plan przekłada te kontrakty na prace do wykonania; nie zastępuje ich ani nie służy do śledzenia stanu zadania.
- **Tryb realizacji:** Jeden przyrost o określonym zakresie, pięć zależnych od siebie etapów implementacji. Wykorzystaj architekturę zainstalowanej aplikacji. Plan opiera się na analizie statycznej; podczas jego opracowywania nie wykonywano prac implementacyjnych ani nie sprawdzano działania aplikacji.
- **Odpowiedzialność za dostarczenie:** Za implementację, przegląd kodu, zebranie dowodów z przeglądarki i późniejszą publikację odpowiada proces zlecający pracę. Bieżąca gałąź `feat/mvp-two-investment-comparison` służy wyłącznie jako materiał do analizy; implementacja i publikacja wymagają osobnej, izolowanej gałęzi lub drzewa roboczego utworzonego ze świadomie wybranej podstawy.
- **Warunki wstrzymania prac:** Wstrzymaj prace, jeśli brakuje warunku koniecznego do publikacji lub skalowania, nie można wykazać atomowości zatwierdzenia na zainstalowanym adapterze albo dowody przeczą wiążącemu kontraktowi. Wydanie do użytku z rzeczywistymi danymi wymaga dowodów P0 i zgody osoby odpowiedzialnej za wdrożenie. Nie rozstrzygaj DEC-002 ani nie rozszerzaj przyrostu o rejestrowanie zdarzeń.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Piekarz zapisuje w szkicu planu opublikowaną recepturę, ilość i termin, a potem może ponownie otworzyć szkic. Kierownik jawnie zatwierdza wybraną wersję.
Podczas edycji kolejnej wersji nadal można otworzyć historię i obowiązującą zatwierdzoną wersję.

<a id="problem-frame"></a>

### Opis problemu

Istnieją katalog, historyczne publikacje i przeliczanie receptur, ale wynik kalkulatora nie jest zapisanym planem pracy.
Brak trwałego wskazania ilości, terminu i zatwierdzonej wersji wymusza ponowne przepisywanie danych oraz utrudnia późniejsze użycie planu przez inne zdolności.
Portfel dopuszcza niezależne przyrosty, więc podstawowy plan nie musi czekać na rejestrator, prognozę lub solver.

<a id="requirements"></a>

### Wymagania

Poniższe identyfikatory obowiązują tylko w tym planie i określają zakres wybranego zadania. Wiążący opis zachowania pozostaje we wskazanym dokumencie źródłowym.

**Zapis i historia**

- R1. Piekarz zapisuje i otwiera pozycje ze stabilnymi identyfikatorami, wybraną publikacją, dodatnią całkowitą liczbą sztuk, jednoznacznym terminem w strefie zakładu oraz masami ze skalowania REC. Źródło: PLN-REQ-002/003, REC-REQ-001/002; PLN-AC-001/003.
- R2. Zatwierdzenie wskazanej wersji udostępnia niezmienną treść, a dopiero zatwierdzenie następcy zastępuje poprzednią wersję aktualną. Źródło: PLN-REQ-001/002/004; PLN-AC-002.
- R3. Odczyt odbiorcy zachowuje tożsamość planu i wersji oraz pochodzenie pozycji; szkic następcy nie zmienia wcześniejszego wyniku. Źródło: PLN-REQ-004; PLN-AC-002.

**Walidacja, uprawnienia i błędy**

- R4. Niepoprawna ilość, receptura nieopublikowana, niejednoznaczny lub nieistniejący czas oraz brak źródła lub przeliczenia powodują wskazany błąd bez pozornie poprawnego zapisu. Źródło: PLN-REQ-003; PLN-AC-003.
- R5. Serwer sprawdza prawo do zapisu i zatwierdzenia, ponowienie nie dubluje zatwierdzenia, a równoczesne sprzeczne próby pozostawiają jedną wersję aktualną i jawny konflikt. Źródło: PLN-REQ-007; PLN-AC-006.
- R6. Awaria odczytu, zapisu lub zatwierdzenia pozostaje widoczna i zachowuje poprzednią wersję bez częściowej publikacji; sam odczyt nie zmienia danych. Źródło: PLN-REQ-008; PLN-AC-007.

**Granice wyniku**

- R7. Zatwierdzenie nie oznacza wykonalności, nie tworzy wykonanej partii, nie publikuje grafiku i nie wysyła zakupu. Źródło: PLN-REQ-001; PLN-AC-002; REC-REQ-012.
- R8. Ekrany planu mają polskie opisy, odrębne stany szkicu i zatwierdzenia oraz dostępny formularz na telefonie, tablecie i desktopie. Źródło: `docs/design-system.md#ui-accessibility` i dowody wspólne `docs/projects/README.md#common-evidence`.

<a id="actors-and-flows"></a>

### Uczestnicy i przebiegi pracy

- A1. Piekarz przygotowuje szkic i sprawdza masy oraz termin.
- A2. Kierownik zatwierdza wskazaną zapisaną treść.
- A3. Odbiorca odczytuje konkretną lub aktualną zatwierdzoną wersję; w tym przyroście jest to odczyt aplikacji i usługi, bez adaptera MRP.
- F1. Wybór publikacji → ilość i termin → podgląd skalowania → zapis szkicu → ponowne otwarcie (R1, R4, R6, R8).
- F2. Odczyt zapisanej wersji → jawne zatwierdzenie → edycja następcy → odczyt nadal aktualnej poprzedniej → zatwierdzenie następcy → historia obu wersji (R2, R3, R5, R7).

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Zakres: R1, R4; PLN-AC-001.** Publikacja v1, 20 sztuk, `2026-11-22T06:00:00+01:00`, `Europe/Warsaw`: po ponownym otwarciu identyfikatory, termin i masy są takie same także po późniejszej publikacji receptury v2.
- AE2. **Zakres: R2, R3, R7; PLN-AC-002.** Po zatwierdzeniu P/v1=20 szkic P/v2=30 nie zmienia odczytu odbiorcy; zatwierdzenie v2 udostępnia 30 i zachowuje historyczne 20 bez skutków operacyjnych.
- AE3. **Zakres: R4; PLN-AC-003.** 0, −1 i 1,5 sztuki, receptura szkicowa, `2026-03-29 02:30 Europe/Warsaw` oraz `2026-10-25 02:30` bez wybranego wystąpienia są odrzucone z błędem pola.
- AE4. **Zakres: R5; PLN-AC-006.** Powtórzone zatwierdzenie tej samej treści zwraca ten sam wynik; konkurencyjne próby na tej samej podstawie nie ustanawiają dwóch wersji aktualnych.
- AE5. **Zakres: R6; PLN-AC-007.** Przy aktualnej P/v1 rzeczywisty błąd COMMIT zatwierdzenia v2 pozostawia P/v1 i nie pokazuje sukcesu; ponowne otwarcie historii nie zapisuje wersji.

<a id="scope-boundaries"></a>

### Granice zakresu

Przyrost obejmuje całe `TASK-PLN-001`, a nie tylko zapis danych lub formularz. Obejmuje edycję szkicu, zatwierdzenie, odczyt wersji przypiętej i aktualnej, obsługę błędów, uprawnienia i dowody odtworzenia danych.

Poza zakresem są zdarzenia wykonania, solver, publikacja zmian roboczych, obecność, obliczenia finansowe i zakupy. Zatwierdzenie nie jest sprawdzeniem wykonalności (R7).
Rozważono automatyczne ponawianie w tle i synchronizację offline, ale nie będą one realizowane: jawne ponowienie ze stałą tożsamością żądania spełnia R5/R6, a żaden kontrakt rejestratora ani pracy offline nie ma tu zastosowania. Wróć do tego wyłącznie dla osobno wybranego przebiegu pracy, jeśli zostanie wykazana potrzeba wynikająca z warunków łączności.
Nie powstanie osobny model firm lub najemców ani nowa rola kierownika: dla tej instalacji zastosuj poniższe jawne założenie dotyczące uprawnień. Wróć do tej kwestii, gdy rzeczywiste wdrożenie będzie wymagało obsługi wielu firm lub delegowania uprawnień do zatwierdzania.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

Za przyjmowanie propozycji, adaptery analizy szkiców, eksporty wymagające SKU i przekazanie do MRP odpowiada `TASK-PLN-002` (PLN-REQ-005/006, PLN-AC-004/005). W tym przyroście brak opcjonalnego SKU ma pozostać rzeczywistym brakiem wartości; nie deklaruj realizacji tych integracji.
Wszystkie pozostałe niezależne projekty można wybrać później; poniższa ocena priorytetów nie zobowiązuje do ich wspólnej realizacji.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="portfolio-priority-and-selection"></a>

### Priorytety portfela i wybór zadania

**W pierwszej kolejności wybierz TASK-PLN-001**. Zadanie przynosi bezpośrednią korzyść pracownikowi, ma jedną sprawdzoną zależność implementacyjną, a jego zakres nie wymaga rozstrzygnięcia żadnej otwartej decyzji domenowej. Zapewnia też tożsamość zatwierdzonego planu potrzebną do późniejszego przekazywania danych do WRK, MRP, OPT i B2B.

Użytkownik powierzył wybór priorytetów agentowi. Polecenie „Zrealizuj niezależne projekty” oznacza tu wybór i dostarczenie jednego pełnego przyrostu zgodnie z `docs/product-plan.md#delivery-guidance`, a nie rozpoczęcie trzynastu projektów po części. Takie odczytanie szerokiego polecenia uwzględnia jawną zasadę dostarczania obowiązującą w repozytorium.

Poniższa kolejność uwzględnia wartość dla użytkownika, obecną gotowość, znaczenie dla projektów zależnych oraz nakład pracy na implementację, utrzymanie i szkolenia. Jest to ocena na dzień opracowania planu, a nie liczbowy wskaźnik zwrotu z inwestycji ani drugi rejestr stanu zadań. Źródłem informacji o stanie realizacji pozostają opisy zadań.

| Kolejność | Projekt / kandydat do realizacji | Ocena wartości i kosztów | Gotowość / dowody spełnienia warunków wstępnych |
|---|---|---|---|
| 1 | PLN / TASK-PLN-001 | Wysoka wartość: koniec ponownego wpisywania zatwierdzonych ilości produkcyjnych; umiarkowany koszt trwałego zapisu i interfejsu, znany sposób pracy z recepturą | Istnieje kod publikacji i skalowania REC-005; przyjęto DEC-001. DEM/OPT/OBS nie są potrzebne. Przegląd `src/payload.config.ts` i tras nie wykazał źródła wytwarzającego dane PLN. |
| 2 | ASS / zabezpieczenia w zakresie PLN | Wysoka wartość: ochrona nowego, wiążącego planu; obowiązkowe prace proporcjonalne do ryzyka w ramach tego przyrostu, a nie osobne duże zadanie wydawnicze | ASS-001/002/003/006 określają zasady dotyczące ryzyka, dostępu, odtwarzania i dowodów. Pliki ani pozytywny wynik CI nie potwierdzają egzekwowania zasad w całym systemie ani zgody prawnej. Aktywację zewnętrzną zakończ wyłącznie z udziałem właściwej osoby i przy odpowiednich uprawnieniach. |
| 3 | OPS / TASK-OPS-001, jedno źródło CSV | Wysoka wartość: bilans fizyczny i handlowy ujawnia straty i braki zapasów oraz dostarcza danych DEM; mapowanie, uzgadnianie danych i szkolenie operatorów kosztują więcej niż w PLN | Trzeba ustalić tożsamość transakcji źródłowej, SKU, znaczenie wartości netto i brutto, stan początkowy zapasów oraz godziny handlu. Nie zweryfikowano żadnego dostarczonego rzeczywistego źródła; dopuszczalne są zgodne z wymaganiami fakty wprowadzone ręcznie. Wzmianka o DEC-001 w OPS-003 jest nieaktualna względem wiążącego zapisu decyzji, ale nie blokuje całego portfela. |
| 4 | WRK / TASK-WRK-001 | Wysoka wartość: widoczność dostępności pomaga ograniczyć konflikty obsady; szerszy zakres obsługi kalendarza, zmian czasu, interfejsu i szkoleń | Ręczne układanie grafiku jest niezależne od PLN/OPT, ale dane rzeczywistych osób, zasady płatności za przerwy i ustalenie, które przepisy mają zastosowanie, wymagają udokumentowanych źródeł. Bake Along nie stanowi dowodu dostępności pracowników do pracy. |
| 5 | B2B / TASK-B2B-001 | Wysoka wartość, jeśli istnieją umowy: ochrona zamówień i mniej przepisywania; umiarkowany nakład na weryfikację handlową i wsparcie | Formularz ręczny i weryfikację można wdrożyć bez solvera i bez rozstrzygania DEC-004/005. Nie dostarczono rzeczywistego źródła umowy, minimalnej wielkości zamówienia (MOQ) ani ceny, więc nie można deklarować natychmiastowego zwrotu handlowego. |
| 6 | MAP / TASK-MAP-001 | Średnia wartość: zrozumiała demonstracja i mechanizm renderowania do ponownego użycia; rzeczywiste dane nie są warunkiem wstępnym, ale obsługa grafu, sterowania i dostępności wymaga znacznej pracy | Zadanie wprost dopuszcza gotowe dane testowe bez DEC-002 i działającego zaplecza. Musi obejmować łącznie A/B/C/D, odtwarzanie, geometrię, renderowanie, listę i JSON; sam rysunek nie realizuje zadania. |
| 7 | Rozwój INV / TASK-INV-006 | Wysoka wartość strategiczna, ale model przepływów pieniężnych i niepewności jest szerszy, a weryfikacja droższa niż w wybranym przebiegu pracy pracownika | Istniejący kod porównań INV stanowi przydatną podstawę. TASK-INV-005 nadal jest w toku; za sprawdzenie zbudowanego serwera i przeglądarki odpowiada proces zlecający. Rozszerzenie dodaje siedem rodzin i trzy warianty założeń, a nie tylko kolejny ekran porównania. |
| 8 | OBS / TASK-OBS-001 | Wysoka wartość w przyszłości: pomiary o znanym pochodzeniu mogą poprawić oszacowania; dodatkowy nakład wiąże się z rejestracją mobilną i obsługą współbieżności przy trwałym zapisie | DEC-002 wprost blokuje ustalenia dotyczące struktury trwale zapisywanych zdarzeń, ich kolejności i współbieżności. Publikacja REC istnieje, ale nie udzielono upoważnienia do samodzielnego określenia semantyki strumienia. Dlatego OBS ustępuje pracom możliwym do wykonania teraz, a nie każdemu projektowi na zawsze. |
| 9 | DEM / TASK-DEM-001, następnie wariant bazowy | Wysoka wartość po uzyskaniu odpowiedniej jakości danych źródłowych; koszty audytu, obsługi danych cenzurowanych i utrzymania oceny wyników | Potrzebne są sklasyfikowane dane historyczne w podziale na godziny i dane o dostępności; wydanie dla rzeczywistych danych wymaga OPS-001 lub niezależnego rzeczywistego źródła. Szeregi syntetyczne nie dowodzą popytu ani oszczędności. |
| 10 | FER / TASK-FER-001 | Średnia wartość do czasu zebrania obserwacji własnych partii; zbieranie danych i szkolenie wymagają nakładu pracy, zanim pojawi się wartość prognostyczna | Istniejące kalkulatory w `src/features/fermentation/` nie zapewniają wersjonowanych obserwacji partii ani ocen piekarza. Gotowość zależy od udokumentowanego kontekstu i definicji gotowości oraz wad; prognozowanie stanowi osobne zagadnienie. |
| 11 | OPT / TASK-OPT-001 | Potencjalnie wysoka wartość, lecz integracja solvera, wybór funkcji celu i weryfikacja są kosztowne | Demonstracja działania połączonych modułów w warunkach operacyjnych wymaga PLN-001 i WRK-001. Nie wybrano pakietu solvera; mechanizm oceny podanej kolejności w INV nie jest solverem ograniczeń. |
| 12 | AST / TASK-AST-001 | Średnia wartość po udostępnieniu miar operacyjnych; niemal pusty panel ma dziś małą wartość | Nie zweryfikowano źródeł rzeczywistych danych o sprzedaży, stratach, pracy i marży. Panel tylko do odczytu może powstać przed AI, lecz dokładne brzmienie trzech pytań, wybór dostawcy i zasady usuwania danych wrażliwych wymagają późniejszych ustaleń o określonym zakresie. PLN nie potrzebuje nowego interfejsu dla agenta. |
| 13 | QLT / TASK-QLT-001 | Potencjalnie duża wartość unikniętych strat po ustaleniu ryzyka związanego z urządzeniem; koszty sprzętu, procedur i regularnej kalibracji | Nie wskazano urządzenia krytycznego, źródła, procedury zakładowej, profilu progów ani osoby odpowiedzialnej za zatwierdzenie. Gotowość do testów na danych przykładowych nie oznacza gotowości rzeczywistego systemu alarmowego. |

Priorytet OBS może wzrosnąć zaraz po rozstrzygnięciu DEC-002; priorytet B2B lub QLT może wzrosnąć, gdy pojawi się rzeczywista umowa lub potrzeba dotycząca urządzenia krytycznego. Po przeglądzie wybranego przyrostu ponownie oceń kolejność na podstawie rzeczywistych danych, zamiast uznawać tabelę za obowiązującą sekwencję.

<a id="value-measurement"></a>

### Pomiar wartości

Hipoteza wartości PLN zakłada skrócenie czasu przepisywania ilości, wersji receptur i terminów oraz mniej pomyłek przy wskazywaniu aktualnej zatwierdzonej wersji. Nie jest to zaobserwowana oszczędność.
Porównaj ten sam przebieg planowania w dwóch reprezentatywnych tygodniach pracy: jednym przed wdrożeniem i jednym po nim. Dołącz źródłowe notatki z zadań oraz liczbę planów i pozycji, aby uwidocznić różnice w obciążeniu pracą. Jeśli nie można obserwować rzeczywistej pracy, podaj wyłącznie wyniki oceny użyteczności w warunkach syntetycznych.
Zapisuj czas przygotowania, ponownego otwarcia i zatwierdzenia, poprawki po przepisaniu danych oraz przypadki wyboru niewłaściwej wersji przez pracownika. Uwzględnij w porównaniu nakład na budowę rozwiązania, incydenty utrzymaniowe oraz czas wdrażania użytkowników i udzielania wsparcia. Nie wyznaczaj procentu oszczędności, fikcyjnej stawki wynagrodzenia ani terminu kalendarzowego.
Poniższe kryteria ukończenia implementacji potwierdzają działanie procesu; wykazanie korzyści biznesowej wymaga porównywalnych obserwacji i podstawy kosztowej od osoby odpowiedzialnej za wdrożenie.

<a id="assumptions"></a>

### Założenia

Są to jawne, niezweryfikowane założenia agenta, któremu użytkownik powierzył samodzielny wybór priorytetów, a nie decyzje o funkcjonalności uzgodnione podczas sesji.

- AS1. Przypisz funkcję kierownika do istniejącej roli `administrator`. Osoba z rolą `baker` może tworzyć, odczytywać i zmieniać własne plany; administrator może odczytywać, zmieniać i zatwierdzać plany w tej jednej instalacji. Osoba z rolą `editor`, która nie ma żadnej z tych ról operacyjnych, nie ma uprawnień PLN. Użytkownicy anonimowi również ich nie mają. Przy zwracaniu każdej migawki nadal obowiązują uprawnienia do publikacji. Jest to ostrożnie dobrana początkowa macierz uprawnień, a nie nowa globalna hierarchia ról.
- AS2. Wymagaj jawnego wpisania strefy zakładu według IANA; nie zgaduj wartości domyślnej. Syntetyczne dane testów akceptacyjnych wykorzystują Europe/Warsaw. Formularz wymaga lokalnej daty i godziny oraz jawnego przesunięcia liczbowego względem UTC, w tym wyboru wystąpienia powtarzającej się jesienią godziny. Pozwala to uniknąć wprowadzania niesprawdzonego pakietu do przeliczania stref czasowych.
- AS3. Demonstracja dla „odbiorcy” ogranicza się do odczytu wersji przypiętej i aktualnej w obszarze pracy z planem i w usłudze domenowej. TASK-PLN-001 nie wymaga rzeczywistej integracji z MRP/B2B ani eksportu.
- AS4. Porównanie tygodni pracy przed wdrożeniem i po nim jest proponowaną podstawą pomiaru, a nie uzgodnionym progiem biznesowym ani dowodem przyjęcia rozwiązania. Nie opóźniaj dostarczenia przyrostu z danymi syntetycznymi w oczekiwaniu na dostęp do działającej piekarni.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Wykorzystaj zainstalowaną architekturę Next/Payload bez kolejnej migracji.** `package.json`, `src/payload.config.ts` i `docs/architecture/mvp-zero.md` wskazują Next 16.4.6, Payload 3.94.2 i ograniczenie bazy SQLite do lokalnego pliku. Ogólna wzmianka o bieżącym stosie w `AGENTS.md` jest starsza niż te materiały; dostawca danych dla wybranego zadania i przyjęta architektura są już zaimplementowane. Nie przywracaj tras TanStack Start ani nie zmieniaj zależności dla zgodności z tym zdaniem.
- KTD2. **PLN odpowiada za dwie kolekcje, do których można wyłącznie dopisywać: rewizje i potwierdzenia zatwierdzenia.** Każda zapisana rewizja zawiera identyfikator planu, rosnący numer wersji, odniesienie do poprzedniej rewizji, twórcę planu, autora rewizji, tożsamość żądania, wersję schematu, utrwaloną treść pozycji i odwołania do publikacji. Każde potwierdzenie wskazuje konkretną rewizję, osobę zatwierdzającą i poprzednie zatwierdzenie oraz ma rosnący numer zatwierdzenia. Historię chronią ograniczenia unikalności par plan/wersja i plan/numer zatwierdzenia oraz zatwierdzonej rewizji; klucz żądania jest unikalny w obrębie użytkownika i rodzaju polecenia. O aktualnym zatwierdzeniu decyduje utrwalone potwierdzenie o najwyższym numerze, a nie najnowszy szkic. Status wersji zastąpionej wynika z łańcucha zatwierdzeń, bez zmieniania dawnej treści (R1–R3).
- KTD3. **Wykonuj operacje PLN w uwierzytelnionej transakcji właściwej dla tej domeny, korzystając z istniejącego adaptera trwałego zapisu.** Nie wywołuj funkcji pomocniczej transakcji scenariuszy: sprawdza ona na stałe uprawnienia administratora będącego właścicielem. Wszystkie odczyty i zapisy rewizji, źródeł i zatwierdzeń w jednym poleceniu korzystają z tego samego uwierzytelnionego żądania i tej samej transakcji. Jeśli próba rozpoczęcia transakcji jej nie zwróci, przerwij operację; sukces można zgłosić dopiero po zatwierdzeniu transakcji. W ramach serializacji zapisów operacja zapisująca musi ponownie odczytać wewnątrz transakcji najnowszą rewizję szkicu i aktualne zatwierdzenie, by porównać je z oczekiwanymi. Odmowę uzyskania blokady zapisu lub naruszenie unikalności wskutek wyścigu na nieaktualnych danych zgłoś jako widoczny konflikt z możliwością ponowienia, a nie sukces czy błąd treści biznesowej. Po błędzie COMMIT trwały zapis pozostaje niepotwierdzony; zachowaj tożsamość polecenia na potrzeby jawnego ponowienia (R5/R6).
- KTD4. **Powiąż polecenia z konkretną treścią i stosuj optymistyczną kontrolę wersji.** Polecenie zapisu zawiera oczekiwaną ostatnią zapisaną wersję i stabilny klucz żądania. Polecenie zatwierdzenia wskazuje wybraną zapisaną rewizję i oczekiwaną tożsamość aktualnego zatwierdzenia, w tym jawnie wskazuje jego początkowy brak. Najpierw sprawdź, czy ponowne użycie klucza nie powoduje konfliktu, a przed zwróceniem jakiegokolwiek utrwalonego wyniku ponownie sprawdź uprawnienia wywołującego, w tym dostęp do źródła. Dla zatwierdzonej już rewizji zwróć pierwotne potwierdzenie, nawet przy nowym kluczu żądania lub innej uprawnionej osobie zatwierdzającej; nie dopisuj drugiego potwierdzenia. Nowe zatwierdzenie wymaga, aby wybrana rewizja była ostatnią zapisaną, a aktualne zatwierdzenie odpowiadało oczekiwanemu. Ponowienie dawnego udanego zatwierdzenia po powstaniu następcy zwraca dawne potwierdzenie, ale nie przywraca mu statusu aktualnego. Inne próby oparte na nieaktualnej rewizji lub podstawie zatwierdzenia kończą się widocznym konfliktem bez zapisu (R2, R5).
- KTD5. **Korzystaj z migawek REC i `scaleRecipe`; nie ufaj przesłanym masom.** Przy zapisie pobierz wybraną publikację z uwzględnieniem uprawnień użytkownika, odczytaj strukturę jej migawki i oblicz masy na serwerze. Wraz z pozycją zapisz tożsamość publikacji i wersji, oryginalną migawkę oraz obliczone wartości w gramach jako dziesiętne ciągi znaków; przełączenie jednostki zmienia tylko sposób wyświetlania. Przy odczycie zatwierdzonej wersji korzystaj z zapisanych wartości, a nie z dzisiejszej receptury. Zachowaj stosowane w REC rozróżnienie między znaną masą a brakującym składem, zamiast odrzucać użyteczną listę do odważania lub wymyślać wartości procentowe (R1/R4).
- KTD6. **Sprawdź zgodność przesłanej chwili z przesłaną strefą czasową.** Dostosuj lokalnie do terminu wzorzec z `src/features/investment-scenarios/values.ts`, który używa jawnego przesunięcia i sprawdza wynik przeliczenia z powrotem na czas lokalny. Nie importuj schematu inwestycji ani funkcji obliczającej liczbę godzin, które upłynęły. Łącznie sprawdzaj datę kalendarzową, przesunięcie, strefę IANA i wynik przeliczenia odwrotnego. Zapisuj kanoniczną chwilę w UTC wraz ze strefą i podanym wystąpieniem godziny/przesunięciem, aby odczyt był powtarzalny; dwa prawidłowe jesienne wystąpienia tej samej godziny pozostają różnymi chwilami (R1/R4; AS2).
- KTD7. **Egzekwuj macierz AS1 na poziomie kolekcji i usługi.** W operacjach użytkownika przez Local API jawnie wyłącz pomijanie kontroli dostępu i zachowaj tożsamość uwierzytelnionego użytkownika. Przyznaj prawo zapisu PLN wyłącznie po stronie serwera, na wzór symbolu używanego przy dostępie do scenariuszy, którego nie można podrobić w JSON. Dodaj do kolekcji procedury blokujące bezpośrednią aktualizację i usuwanie oraz tworzenie zatwierdzeń przez klientów. Filtrowanie odczytów kolekcji według uprawnień musi obejmować listy, odczyty po identyfikatorze, rozwijanie relacji i zapisaną treść, z uwzględnieniem uprawnień do publikacji źródłowej; sprawdzanie wyłącznie w usłudze nie ochroni REST. Odrzucaj wszystkie nieuprawnione modyfikacje przed zmianą stanu (R5/R6).

KTD2 jest lepszym wyborem niż zmienne flagi zatwierdzenia lub wskaźniki aktualnej wersji, ponieważ wykorzystuje sprawdzony w kodzie wzorzec niezmiennej historii i ułatwia wykazanie, która wersja zastąpiła poprzednią oraz że odczyt niczego nie zmienia. Ogólny magazyn zdarzeń zależałby od DEC-002 i wprowadzałby niezwiązane z zadaniem zasady porządkowania. Nie ma potrzeby porównywania konkurencyjnych implementacji: nie pozostał żaden istotny nierozstrzygnięty mechanizm, którego ocena tego wymaga.

Bieżąca dokumentacja Payload przechodzi na v4: opisane w niej ustawienia domyślne Local API różnią się od ustawień zainstalowanej v3, a ogólna dokumentacja SQLite nie potwierdza gwarancji niestandardowej obsługi transakcji w tym repozytorium. KTD3/KTD7 celowo przewidują jawne ustawienia dostępu i użycie sprawdzonego w kodzie adaptera; U2/U5 wymagają dowodu z rzeczywistym błędem zatwierdzenia transakcji. Nie polegaj na ustawieniach domyślnych z dokumentacji ani nie zastępuj adaptera implementacją standardową.

<a id="high-level-technical-design"></a>

### Zarys projektu technicznego

**Schemat komponentów i przepływu danych — KTD1, KTD3, KTD5, KTD7**

| Etap | Wejście → wyjście | Granica odpowiedzialności |
|---|---|---|
| Obszar pracy z planem | Wybór użytkownika → zweryfikowane polecenie | Przeglądarka nie jest zaufana; wyliczony podgląd nie jest wiążący |
| Akcja serwerowa | Sesja z pliku cookie → wywołanie usługi w imieniu użytkownika | Wywołujący nie wskazuje użytkownika, twórcy ani prawa do zatwierdzenia |
| Usługa PLN | Polecenie + publikacja → niezmienna rewizja lub potwierdzenie zatwierdzenia | Jedna transakcja; sprawdzenie źródła i oczekiwanej wersji |
| Kolekcje PLN / trwały zapis w SQLite | Kontrolowane dopisanie → utrwalone rekordy | Indeksy i procedury kolekcji; bez bezpośredniej aktualizacji i usuwania |
| Projekcja do odczytu | Utrwalone rewizje + potwierdzenia → DTO wersji przypiętej, aktualnej lub historii | Filtrowanie według uprawnień przed serializacją; bez zapisów |

**Schemat cyklu życia — R2/R3 i KTD2**

| Stan początkowy | Działanie użytkownika | Widoczny wynik |
|---|---|---|
| Brak zapisanego planu | Zapisz 20 | Zapisany szkic P/v1, brak zatwierdzonej wersji |
| Szkic P/v1 | Zatwierdź P/v1 | Aktualna zatwierdzona wersja P/v1=20 |
| Zatwierdzona P/v1 | Zapisz następcę z ilością 30 | Szkic P/v2 obok aktualnej P/v1 |
| Aktualna P/v1 + szkic P/v2 | Zatwierdź P/v2 | Aktualna P/v2=30; P/v1 nadal dostępna do odczytu jako zastąpiona |
| Dowolny zapisany stan | Otwórz przypiętą wersję lub historię | Te same rekordy i wersje; bez modyfikacji |

**Schemat protokołu zatwierdzania — KTD3/KTD4**

1. Uwierzytelnij wywołującego i sprawdź strukturę polecenia.
2. Rozpocznij transakcję PLN, a następnie odszukaj istniejące potwierdzenie żądania lub sprawdź zgodność ostatniej rewizji i podstawy zatwierdzenia z oczekiwanymi.
3. Sprawdź uprawnienia i zapisaną rewizję wskazaną do zatwierdzenia, dopisz jedno potwierdzenie zatwierdzenia i zatwierdź transakcję.
4. Zwróć utrwalone potwierdzenie i osobno wskaż aktualną zatwierdzoną wersję; w razie niepowodzenia zwróć błąd i zachowaj dotychczasową wersję aktualną.

**Schemat rozstrzygania poleceń — R4–R6**

1. Nieprawidłowe dane lub brak uprawnień użytkownika bądź dostępu do źródła → błąd pola albo odmowa, bez dopisania rekordu.
2. Żądanie zgodne z już utrwalonym → pierwotny wynik, bez dopisania rekordu.
3. Niezgodne żądanie albo nieaktualna ostatnia rewizja lub podstawa zatwierdzenia → konflikt, bez dopisania rekordu.
4. Prawidłowe polecenie → dopisanie rekordu i zatwierdzenie transakcji; błąd zapisu lub zatwierdzenia transakcji → wycofanie transakcji i widoczny błąd.

**Schemat utrwalania danych — KTD2/KTD5**

Migawka publikacji dostępnej zgodnie z uprawnieniami → treść pozycji po przeliczeniu na serwerze → niezmienna zapisana rewizja → potwierdzenie zatwierdzenia wskazujące tę rewizję → odczyt aktualnej lub przypiętej wersji z zapisanej treści.
Ani nowsza publikacja receptury, ani nowy szkic nie zastępują danych historycznie użytych na którymkolwiek z tych przejść.

<a id="behavior-trace-and-research-evidence"></a>

### Przebieg działania i dowody z analizy

Jednokrotne prześledzenie kodu źródłowego wskazuje elementy możliwe do ponownego użycia i granice ich odpowiedzialności; nie daje gwarancji działania w uruchomionej aplikacji:

- `src/features/recipes/components/Catalog.tsx` wczytuje publikacje w kontekście uwierzytelnionego użytkownika, pozwala wybrać wersję z historii i wywołuje `scaleRecipe`, aby przygotować podgląd tylko do odczytu. `src/collections/recipes.ts` utrwala niezmienne migawki publikacji i ogranicza ich odczyt; nie powstaje plan.
- `src/features/recipes/scaling.ts` odczytuje strukturę historycznej migawki, wyprowadza wartości docelowe z jej wartości bazowych i za pośrednictwem `precision.ts` zwraca dokładne zapisy tekstowe zaokrąglonych liczb dziesiętnych. Przy braku składu zakwasu masy do odważania pozostają dostępne, a wyniki analityczne są opatrzone zastrzeżeniem.
- `src/features/investment-scenarios/scenario.actions.ts` uwierzytelnia użytkownika na podstawie nagłówków po stronie serwera i przekazuje obsługę usługom. `service.ts` przekazuje to samo żądanie i transakcję przez odczyty źródeł i zapisy niezmiennych rekordów, sprawdza odciski żądań i oczekiwane rewizje oraz zatwierdza transakcję przed zwróceniem wyniku.
- `src/db/sqlite.ts` zarządza osobnym klientem bazy w pliku lokalnym, rozpoczyna transakcję z natychmiastową rezerwacją zapisu i ujawnia błędy zatwierdzenia transakcji. Listy kontroli dostępu i symbole kolekcji scenariuszy są właściwe dla ich domeny; nie można po prostu użyć ich do autoryzacji zapisu planów przez piekarza.
- `src/tests/investment-scenarios.integration.test.ts` zawiera testy trwałości z niezależnym połączeniem, wymuszenie rzeczywistego błędu COMMIT przy zajętej bazie, testy konkurujących zapisów i przypadki odtworzenia. Kod tych testów pokazuje odpowiedni wzorzec; nie dowodzi poprawności przyszłej implementacji PLN ani uzyskania wyniku testu podczas tej analizy.

Ukierunkowane przeszukanie kodu nie wykazało funkcji, kolekcji ani trasy do obsługi planów produkcji. Dokumentacja projektu receptur zawiera odnośniki do dowodów implementacji, ale nadal zastrzega, że za przegląd i dopuszczenie do wydania odpowiada proces zlecający. Nie znaleziono dodatkowych dowodów w odpowiednim zbiorze rozwiązań ani w skonfigurowanych pakietach.

Zewnętrzne wytyczne implementacyjne: [Transakcje w Payload](https://payloadcms.com/docs/database/transactions) opisują współdzielenie aktywnego żądania przez zagnieżdżone operacje; [Kontrola dostępu w Local API](https://payloadcms.com/docs/local-api/access-control) odróżnia jawne egzekwowanie kontroli dostępu od jej pomijania. Oba źródła uzasadniają KTD3/KTD7 z uwzględnieniem powyższych zastrzeżeń dotyczących zainstalowanej wersji i niestandardowego adaptera.

<a id="system-wide-impact-and-risk-ownership"></a>

### Wpływ na cały system i odpowiedzialność za ryzyko

Dane obejmują wewnętrzną, wrażliwą biznesowo treść planów oraz odwołania do osób w danych kont i zapisach audytowych. Za domenę odpowiada PLN. Osoba wdrażająca rozwiązanie w kodzie przypisuje zabezpieczenia i testy do zagrożeń; osoba odpowiedzialna za wdrożenie lub wydanie zatwierdza rzeczywiste użycie oraz decyzje dotyczące kopii zapasowych i retencji. Nie wprowadza się wykazu tożsamości pracowników, nowych danych klientów ani odbiorcy danych w postaci AI.

| Ryzyko / punkt wejścia | Wymagane zabezpieczenie / dowód | Odpowiedzialność |
|---|---|---|
| Sfałszowana akcja, bezpośrednie dopisanie przez REST lub Local API | Macierz uprawnień AS1/KTD7; odmowy dla anonimowego użytkownika, redaktora, piekarza próbującego zatwierdzać, innego piekarza i sfałszowanego kontekstu | Osoba implementująca; przegląd po stronie osoby odpowiedzialnej za wydanie |
| Ujawnienie prywatnej publikacji przez zapisaną migawkę | Sprawdzanie uprawnień do publikacji przy odczycie list, szczegółów i rozwiniętych relacji oraz przy serializacji treści; testy obniżenia uprawnień i prywatnego źródła | Osoba implementująca |
| Utracone potwierdzenie odbioru, konkurencyjne działania kierowników, nieaktualne szkice | KTD3/KTD4; testy rzeczywistego wyścigu zapisów i błędu zatwierdzenia transakcji w bazie oraz ponowienia z tym samym kluczem, odczyt przez niezależne połączenie | Osoba implementująca |
| Nowa migracja uszkadza istniejące receptury lub scenariusze | Rozszerzenie schematu, migracja kopii z danymi, próba wycofania zmian i odtworzenia z potwierdzeniem niezmienionego odczytu wcześniejszych danych | Osoba implementująca; osoba odpowiedzialna za odtwarzanie zatwierdza środowisko docelowe |
| Zmiany w cyklu życia konta zmieniają znaczenie zapisów audytowych lub zatwierdzeń | Nie wywódź uprawnień z zapisanej roli ani z obecnej roli autora; zachowaj stabilne identyfikatory. Usunięcie konta nie może po cichu kaskadowo usuwać historii planu; sprawdź istniejącą obsługę usuwania użytkowników z nowymi relacjami | Osoba implementująca; zasady retencji określa osoba odpowiedzialna za wdrożenie |
| Błędne wystąpienie godziny przy zmianie czasu lub odgadnięta strefa czasowa | KTD6/AS2; testy wiosennej luki czasowej, jesiennego przesunięcia i nieprawidłowej strefy | Osoba implementująca |
| Mylne wrażenie, że plan zatwierdzono lub że jest wykonalny | Etykiety zgodne z R7/R8 i odczyt w rzeczywistym interfejsie; brak wywołań mechanizmów wywołujących skutki operacyjne | Osoba implementująca i recenzent domenowy |
| Użycie rzeczywistych kont lub danych bez dowodów wdrożeniowych | P0 zgodnie z ASS-002/003/005/006; określenie celu przetwarzania danych i ich retencji, odtworzenie oraz aktywne kontrole wydania pozostają warunkami wdrożenia | Osoba odpowiedzialna za wdrożenie lub wydanie |

Ten przebieg pracy z planem na danych syntetycznych nie uruchamia wymogów P1 dotyczących rejestrowania zdarzeń ani zatwierdzeń P2 dotyczących urządzeń, AI lub bezpieczeństwa żywności. Nadal obowiązują wymagania dotyczące dostępu, integralności i odtwarzania. Nie przyjmuje się bez podstaw okresu retencji, normy pracy, RPO/RTO ani zgody prawnej.

<a id="implementation-constraints-and-deferred-details"></a>

### Ograniczenia implementacji i szczegóły pozostawione na później

U1 → U2 → U3 → U4 → U5 składają się na jeden przebieg pracy. Etapy wyznaczają pakiety prac implementacyjnych, a nie osobne, kompletne wydania produktu.
Dokładny znacznik czasu migracji, ewentualne zmiany generowanych typów Payload i mapy importów wymagane przez narzędzia, nazwy w SQL oraz wybór portu testowego ustal podczas implementacji. Nie zmieniaj historycznych migracji ani nie generuj ponownie niezwiązanych artefaktów.
Na początku implementacji potwierdź, że wybrana wersja bazowa zawiera przeanalizowaną architekturę REC i scenariuszy. Oczekiwanie na publikację MVP-2 nie upoważnia do wydania niezwiązanej gałęzi porównań ani do uznania jej pozostałych kontroli za zaliczone.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-the-plan-input-and-snapshot-contract"></a>

### U1. Określenie kontraktu danych wejściowych i migawki planu

**Cel:** Zweryfikowane pozycje planu wykorzystują istniejące obliczenia REC i jednoznacznie wskazują chwilę w czasie.

**Wymagania:** R1, R4; F1; AE1, AE3. **Zależności:** Istniejący mechanizm publikacji i skalowania REC.

**Pliki:** Utwórz `src/features/production-plans/schema.ts`, `src/features/production-plans/deadline.ts`, `src/features/production-plans/snapshot.ts` oraz obok nich odpowiednie testy: `schema.test.ts`, `deadline.test.ts`, `snapshot.test.ts`. Dodaj `src/tests/fixtures/production-plans.ts`.

**Sposób realizacji:** Zdefiniuj dane wejściowe poleceń z przeglądarki oddzielnie od zapisywanej treści, za którą odpowiada serwer. Zastosuj KTD5/KTD6 i AS2. Przy zmianie ilości lub terminu zachowaj stabilne identyfikatory pozycji; jawnie reprezentuj brak opcjonalnego SKU. Na potrzeby U2 powiąż schematy poleceń z oczekiwanymi wersjami i tożsamością żądania.

**Wzorce do wykorzystania:** `schema.ts`, `scaling.ts`, `precision.ts` z REC; sprawdzenie przesunięcia przez przeliczenie w obie strony w inwestycyjnym `values.ts`, bez przenoszenia domeny inwestycji do PLN.

**Scenariusze testowe:**
1. Zakres: AE1. Dla prawidłowej publikacji i ilości 20 wynik obejmuje niezmienną, odtwarzalną tożsamość pozycji i masy zapisane jako dziesiętne ciągi znaków.
2. Zakres: AE3. Dla 0, −1, 1.5, liczby całkowitej spoza bezpiecznego zakresu lub braku publikacji błąd wskazuje pozycję i pole; treść nie zostaje zapisana.
3. Zakres: AE3. Odrzuć godzinę 02:30 w wiosennej luce czasowej w Warszawie oraz jesienną godzinę 02:30 bez przesunięcia; zaakceptuj jesienne wystąpienia z przesunięciami +02:00 i +01:00 jako różne chwile.
4. Odrzuć nieprawidłowe daty kalendarzowe, nieznane strefy i przesunięcia niezgodne ze strefą; zmiana strefy wyświetlania nie zmienia zapisanej chwili.
5. Przy braku składu zakwasu zachowane są znane masy do odważania i dotychczasowe zastrzeżenia REC; w sekwencji 10→30→10 podstawą jest stale ta sama publikacja.

**Weryfikacja:** Testy jednostkowe potwierdzają kontrakt umożliwiający serializację i wykorzystanie jednego mechanizmu obliczania mas. Błąd źródła w bazie danych sprawdza U2; atrapa schematu nie zastępuje tego testu.

<a id="u2-persist-revisions-and-atomic-approvals-with-actor-access"></a>

### U2. Trwały zapis rewizji i atomowe zatwierdzanie z kontrolą uprawnień użytkownika

**Cel:** Polecenia zapisu, zatwierdzenia i odczytu w rzeczywistej bazie SQLite spełniają kontrakt niezmiennej historii i aktualnej wersji.

**Wymagania:** R1–R7; F1/F2; AE1–AE5. **Zależności:** U1.

**Pliki:** Utwórz `src/features/production-plans/access.ts`, `src/features/production-plans/service.ts`, `src/collections/production-plans.ts`, `src/tests/production-plans.integration.test.ts`; zarejestruj kolekcje w `src/payload.config.ts`. Dodaj nową migrację `production_plans` ze znacznikiem czasu i migawkę w `src/migrations/`, aktualizując `src/migrations/index.ts`. Zmień `src/collections/recipes.ts` tylko wtedy, gdy dotychczasowa obsługa cyklu życia kont w kolekcji Users dopuszcza kaskadowe usuwanie lub utratę historii za pośrednictwem nowych relacji.

**Sposób realizacji:**
1. Zaimplementuj KTD2–KTD4 z użyciem istniejącego adaptera; oprócz sprawdzania oczekiwanej wersji wymuś unikalność w bazie danych.
2. Zastosuj KTD7/AS1 do odczytów kolekcji, dopisywania rekordów pod kontrolą serwera i niezmiennej historii. Egzekwuj uprawnienia do źródła także dla zapisanych migawek i przy rozwijaniu relacji.
3. Udostępnij modele odczytu listy, wybranej rewizji, historii i aktualnej zatwierdzonej wersji. Odróżniaj brak zatwierdzenia od błędu pobierania. Ustalaj, czy wersja została zastąpiona, bez zapisywania czegokolwiek przy odczycie.
4. Wygeneruj migrację rozszerzającą schemat, zachowując istniejące receptury i scenariusze oraz definiując relacje audytowe bez usuwania kaskadowego.

**Wskazówka wykonawcza:** Już na początku przygotuj w rzeczywistej bazie przypadki wyścigu przy zatwierdzaniu i błędu COMMIT; atrapy nie pozwalają zweryfikować działania wybranej warstwy trwałego zapisu.

**Wzorce do wykorzystania:** Struktura usługi scenariuszy i kontroli dostępu do jej kolekcji oraz `src/tests/investment-scenarios.integration.test.ts`; nie używaj funkcji autoryzacji dopuszczającej wyłącznie administratora.

**Scenariusze testowe:**
1. Zakres: AE1. Utwórz rzeczywistą publikację, zapisz ilość 20 i odczytaj ją przez niezależne połączenie; po edycji i ponownej publikacji receptury sprawdź, że zapisane wartości się nie zmieniły.
2. Zakres: AE2. Zatwierdź v1, zapisz v2=30, odczytaj aktualną v1, a następnie zatwierdź v2 i odczytaj v1 jako zastąpioną, z identyczną zapisaną treścią. Odczyt przypiętej v1 nadal zwraca 20.
3. Zakres: AE4. Równoczesne zatwierdzenia tej samej rewizji tym samym żądaniem skutkują jednym trwałym zapisem. Gdy odmienne treści konkurują na podstawie tego samego zatwierdzenia, tylko jeden wynik staje się aktualny; druga próba kończy się jawnym konfliktem.
4. Zakres: AE4. Powtórzenie zapisu lub zatwierdzenia zwraca utrwaloną tożsamość; zmiana treści lub podstawy przy tym samym kluczu powoduje konflikt. Użycie nowego klucza dla już zatwierdzonej rewizji również zwraca jej pierwotne potwierdzenie. Ponowienie dawnego zatwierdzenia po zatwierdzeniu v2 nie przywraca v1 jako aktualnej.
5. Zakres: AE5. Wymuś błąd po dopisaniu rekordu, a także rzeczywisty błąd COMMIT z powodu zajętej bazy podczas zatwierdzania planu; niezależne odczyty nie wykazują częściowego potwierdzenia ani zmiany aktualnej wersji. Ponowienie pierwotnego polecenia po przywróceniu działania skutkuje jednym trwałym zapisem.
6. Odrzucaj polecenia anonimowych użytkowników i redaktorów, zatwierdzenie przez piekarza, odczyt i edycję planu innego piekarza, podrobione uprawnienia lub kontekst, bezpośrednie i zbiorcze zapisy do kolekcji oraz modyfikacje niezmiennej historii. Poza wywołaniami usługi sprawdź dostęp do kolekcji przez REST z uwzględnieniem głębokości, rozwijania relacji i treści pól.
7. Brak publikacji, brak dostępu do niej lub błąd skalowania przerywa zapis; nie zapisuj zerowych mas. Po obniżeniu uprawnień lub odmowie dostępu do źródła żaden sposób odczytu nie może ujawnić wcześniej zapisanej prywatnej publikacji.
8. Dwie próby zapisu szkicu na nieaktualnej podstawie nie mogą po cichu nadpisać danych; próby zatwierdzenia nieaktualnej lub niezapisanej rewizji kończą się błędem bez zmiany aktualnego zatwierdzenia. Wielokrotne odczyty listy, historii i aktualnej wersji nie dodają wierszy.
9. Zapis i zatwierdzenie zmieniają wyłącznie rekordy PLN i niezbędne metadane techniczne; nie zmieniają publikacji receptur, danych scenariuszy ani żadnego źródła danych operacyjnych. Usunięcie konta powiązanego z zapisami audytowymi nie może po cichu usunąć dowodów wersji lub zatwierdzenia.
10. Rywalizacja o blokadę zapisu przed dopisaniem rekordu skutkuje konfliktem z możliwością ponowienia; błąd COMMIT oznacza błąd trwałego zapisu z niepotwierdzonym wynikiem. W żadnym przypadku nie zgłaszaj zatwierdzenia planu; jawne ponowienie tego samego polecenia po przywróceniu działania tworzy najwyżej jedno potwierdzenie.

**Weryfikacja:** Tymczasowa baza po migracji i niezależne połączenie pozwalają wykazać spełnienie R1–R7, w tym trwałość zapisu po ustąpieniu konfliktu dostępu. Nowe testy pasują do istniejącego wzorca ścieżek: są wykrywane jako testy integracyjne i wyłączone z uruchomień Vitest.

<a id="u3-expose-authenticated-plan-actions-and-safe-readback"></a>

### U3. Udostępnienie uwierzytelnionych akcji planu i bezpiecznego odczytu

**Cel:** Przeglądarka otrzymuje z usługi PLN wyniki przefiltrowane według uprawnień użytkownika oraz błędy wskazujące, co można zrobić.

**Wymagania:** R1–R6, R8; F1/F2. **Zależności:** U2.

**Pliki:** Utwórz `src/features/production-plans/plan.actions.ts`, `src/features/production-plans/validation.ts`, `src/features/production-plans/validation.test.ts`, `src/features/production-plans/plan.actions.test.ts`.

**Sposób realizacji:** Uwierzytelniaj na podstawie nagłówków po stronie serwera, zgodnie z istniejącym wzorcem akcji. Sprawdzaj polecenia na serwerze i przekładaj wyniki walidacji, odmowy, konflikty, błędy źródła i trwałego zapisu na komunikaty po polsku. Zwracaj dokładne identyfikatory zapisu lub zatwierdzenia oraz osobno oznaczone aktualne zatwierdzenie. W kontrakcie klienta zachowaj tożsamość żądania do ponowienia, dopóki wynik polecenia nie zostanie potwierdzony; nigdy nie przyjmuj z danych wejściowych deklaracji, kto jest twórcą lub osobą zatwierdzającą.

**Wzorce do wykorzystania:** `scenario.actions.ts` i `validation.ts` z domeny inwestycji, z autoryzacją właściwą dla PLN i obiektami DTO o wąskim zakresie.

**Scenariusze testowe:**
1. Do operacji zapisu, zatwierdzenia i odczytu trafia tożsamość użytkownika z sesji; przesłane pola użytkownika lub roli jej nie zastępują.
2. Nieudany odczyt źródła skutkuje błędem, a nie pustym planem czy zerową masą. Ścieżki pól wskazują pozycję lub termin, którego dotyczy błąd.
3. Odmowy i nieoczekiwane błędy nie ujawniają treści prywatnych receptur, danych uwierzytelniających ani wewnętrznych komunikatów wyjątków.
4. Udane ponowienie wcześniejszego żądania wyraźnie odróżnia przypięty wynik od nowszego, aktualnego zatwierdzenia; żadna akcja nie zgłasza sukcesu, zanim usługa nie zatwierdzi transakcji.

**Weryfikacja:** Testy akcji obejmują kontrakty serializacji i błędów. W U5 sprawdź uwierzytelnione akcje na zbudowanym serwerze; atrapy nagłówków nie dowodzą poprawności obsługi HTTP i sesji.

<a id="u4-deliver-the-connected-polish-planning-workspace"></a>

### U4. Udostępnienie polskiego interfejsu planowania połączonego z usługą

**Cel:** Piekarz i kierownik mogą przejść F1/F2 na rzeczywistych ekranach, z uwzględnieniem błędów i stanów tylko do odczytu.

**Wymagania:** R1–R8; F1/F2; AE1–AE5. **Zależności:** U3.

**Pliki:** Utwórz `src/features/production-plans/components/PlanWorkspace.tsx`, `PlanWorkspace.module.css`, `PlanWorkspace.test.tsx` oraz `src/app/(app)/production-plans/page.tsx` i `src/app/(app)/production-plans/[planKey]/page.tsx`. Dodaj pozycję nawigacji w `src/components/Header/index.tsx` i rozszerz o nią `src/tests/navigation-modal.test.tsx`.

**Sposób realizacji:**
1. Wykorzystaj PageLayout/InputField/Button oraz istniejące tokeny projektowe i CSS Modules. W obszarze pracy umożliw wybór konkretnej publikacji dostępnej zgodnie z uprawnieniami; pokaż wersję źródła, ilość, masy w g/kg oraz stosowne zastrzeżenie przy braku składu.
2. Pokaż zapisany szkic, aktualne zatwierdzenie i historyczną rewizję jako odrębne stany. Zatwierdzenie dotyczy zapisanej wersji wskazanej na ekranie; niezapisane zmiany nie mogą wyglądać jak zatwierdzona treść.
3. Zastosuj AS1/AS2 do kontrolek i wykorzystaj wyniki z U3 do obsługi błędów pól, odmów, wczytywania, braku danych, ponowienia i konfliktów wersji. Po błędzie zachowaj niezapisane dane formularza; po przejściu do innego planu ignoruj spóźnione odpowiedzi.

**Wzorce do wykorzystania:** Wybór publikacji i wersji historycznych oraz ochrona przed spóźnionymi odpowiedziami w katalogu receptur; oddzielenie akcji od wyniku w obszarze pracy ze scenariuszami. Kalkulator receptur pozostaje narzędziem tylko do odczytu.

**Scenariusze testowe:**
1. Zakres: AE1/AE2. Wybierz publikację, wpisz 20 i termin, zapisz i ponownie otwórz plan, zatwierdź go, zmień ilość na 30 i sprawdź, że aktualna ilość wynosi 20 aż do jawnego zatwierdzenia następcy.
2. Zakres: AE3. Nieprawidłowa ilość lub termin przenosi fokus do powiązanego z polem komunikatu błędu po polsku; interfejs nie ogłasza, że dane zapisano.
3. Zakres: AE5. Błąd źródła, zapisu lub zatwierdzenia pozostawia dane formularza i dotychczasową wersję aktualną; ponowienie tej samej operacji wykorzystuje tę samą tożsamość polecenia.
4. Piekarz nie może zatwierdzać; tryb historii nie udostępnia kontrolek modyfikacji. Jeśli uprawnienia zmienią się przy otwartym ekranie, interfejs nadal obsłuży odmowę bezpośredniego wywołania akcji.
5. Spóźniona odpowiedź dotycząca planu A nie może zastąpić planu B ani jego aktualnego zatwierdzenia. W U5 otwarcie historii nie zmienia liczby trwale zapisanych rekordów.
6. Za pomocą klawiatury można wybrać publikację, wypełnić pola, zapisać plan, zatwierdzić go i wrócić do historii; stan jest zrozumiały bez koloru i animacji.

**Weryfikacja:** Testy interakcji z komponentami oraz rzeczywisty przegląd w przeglądarce na telefonie, tablecie i komputerze, również przy dużym powiększeniu, potwierdzają R8. Nie potrzeba nowej wspólnej biblioteki projektowej ani niezwiązanej z zadaniem przebudowy nawigacji.

<a id="u5-prove-migration-recovery-and-the-built-server-flow"></a>

### U5. Potwierdzenie migracji, odtwarzania i przebiegu pracy na zbudowanym serwerze

**Cel:** Przyrost ma powtarzalne dowody spełnienia kryteriów akceptacji, obejmujące działanie uruchomionej aplikacji i zachowanie istniejących danych.

**Wymagania:** R1–R8; AE1–AE5; dowody wymagane do wydania TASK-PLN-001. **Zależności:** U4.

**Pliki:** Rozszerz `src/tests/production-plans.integration.test.ts`; utwórz `scripts/production-plans-smoke.ts` i funkcje pomocnicze wyłącznie do przygotowania danych tego testu w `src/tests/fixtures/production-plans-smoke.ts`; dodaj polecenie uruchomienia skryptu do `package.json`. Utwórz `docs/architecture/production-plans.md` i `docs/verification/production-plans.md`; w `docs/projects/production-planning.md` uzupełnij wyłącznie opis wybranego zadania o rzeczywiste potwierdzenia, a w `docs/index.md` dodaj odniesienie do trasy i polecenia.

**Sposób realizacji:** Używaj tymczasowych środowisk z danymi syntetycznymi, przeznaczonych wyłącznie dla danego testu, oraz zweryfikowanego skryptu uruchamiającego migracje. Wykonaj kopię zapasową bazy zawierającej dane sprzed PLN, przeprowadź migrację na kopii, zapisz i zatwierdź plany, odtwórz dane w innym izolowanym środowisku i w osobnym procesie sprawdź wersję przypiętą, aktualną oraz historię. Test podstawowego działania zbudowanego serwera musi wywoływać akcje uwierzytelnione za pomocą pliku cookie i sprawdzać odmowy przez REST. Udokumentuj historię błędów, dokładny SHA, środowisko i pominięte kontrole; nie wpisuj oczekiwanych wyników jako zaliczonych.

**Wzorce do wykorzystania:** `scripts/production-smoke.mjs`, `scripts/investment-scenarios-smoke.ts`, testy migracji i odtwarzania oraz `docs/architecture/mvp-zero.md`.

**Scenariusze testowe:**
1. Zakres: AE1–AE5. Zbudowana aplikacja rzeczywiście przechodzi przez publikację → zapis i ponowne otwarcie → zatwierdzenie → następcę → historię za pośrednictwem uwierzytelnionych akcji; niezależny odczyt bazy potwierdza wynik.
2. Odczyty listy, szczegółów i rozwiniętych relacji oraz bezpośrednie i zbiorcze zapisy przez REST podlegają AS1/KTD7. Sprawdź odmowy przy nieprawidłowym tokenie, wygasłej sesji lub jej braku oraz dla redaktora i innego piekarza. GraphQL pozostaje wyłączony.
3. Baza z danymi sprzed PLN zachowuje migawki receptur i historię porównań scenariuszy po migracji i odtworzeniu; po ponownym uruchomieniu rewizje PLN i łańcuch zatwierdzeń nadal istnieją, a masy i zapisane chwile nie ulegają zmianie.
4. Błąd migracji dotyczy wyłącznie potwierdzonego, izolowanego środowiska docelowego; instrukcje odtworzenia i wycofania zmian nigdy nie resetują nieznanej ani używanej operacyjnie bazy. Usunięcie rozszerzenia schematu na jednorazowej kopii zachowuje wcześniejsze dane; wyraźnie zaznacz utratę danych PLN.
5. Na rzeczywistych ekranach o rozmiarach telefonu, tabletu używanego na produkcji i komputera przy dużym powiększeniu widoczne są błędy, fokus, historia i aktualna wersja; w trybie ograniczonego ruchu wszystkie informacje pozostają dostępne.

**Weryfikacja:** Spełnienie kontraktu weryfikacyjnego i przegląd dowodów potwierdzają ukończenie tego zadania. Oszczędności biznesowe, zgoda na użycie rzeczywistych danych i egzekwowanie zasad ASS w całym systemie wymagają osobnych dowodów.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Wszystkie pozycje poniżej to zaplanowane kontrole, a nie wyniki uzyskane podczas opracowywania planu. Użyj wersji Node wskazanej w `.node-version`, zainstaluj zależności zgodnie z plikiem blokady wersji i jawnie wskaż izolowaną bazę oraz sekrety zgodnie z `docs/index.md`.

| Kontrola | Planowane polecenie lub metoda | Wymagany wynik |
|---|---|---|
| Bazowe wersje zależności | `npm ci` | Odtworzenie zainstalowanych wersji bez niezwiązanych zmian w pliku blokady wersji |
| Walidacja statyczna | `npm run lint`; `npm run typecheck` | Brak nowych błędów wykrywanych przez linter lub kontrolę typów |
| Regresja domeny i komponentów | `npm run test` | Testy U1/U3/U4 i istniejące testy regresji REC i scenariuszy przechodzą; pliki testów integracyjnych nie są wykonywane podwójnie |
| Działanie bazy po migracji | `npm run test:integration` | Testy akceptacji, odmów, współbieżności, rzeczywistego błędu zatwierdzenia transakcji i odtwarzania z U2/U5 przechodzą na tymczasowych bazach przeznaczonych wyłącznie dla tych testów |
| Zbudowanie aplikacji | `npm run build` | Cała aplikacja daje się zbudować z użyciem zainstalowanego stosu technologicznego |
| Istniejące testy regresji HTTP | `npm run test:production`; `npm run test:scenarios:production` po zbudowaniu aplikacji | Działanie receptur i scenariuszy pozostaje bez zmian |
| Testy akceptacyjne PLN przez HTTP | Proponowane polecenie `npm run test:plans:production`, dodane w U5 | Akcje z sesją opartą na pliku cookie i odmowy bezpośredniego dostępu przez REST potwierdzają nowy przebieg pracy |
| Bezpieczeństwo | `npm run security` | Ocena zgłoszonych podatności zgodnie z zasadami zapewnienia bezpieczeństwa; dla każdego zaakceptowanego odstępstwa wskazano osobę odpowiedzialną, uzasadnienie i datę przeglądu |
| Interfejs użytkownika | Przegląd `/production-plans` i przypiętej wersji w historii w przeglądarce na telefonie, tablecie i komputerze, z użyciem klawiatury, dużego powiększenia i ograniczonego ruchu | Spełnienie R8 udokumentowane rzeczywistymi zrzutami ekranu i interakcjami ze wskazaniem pominiętych kontroli |
| Odtwarzanie | Odczyt odtworzonej bazy z niezależnego procesu | Zgodność zapisanej treści, wyliczonego wskazania aktualnego zatwierdzenia i wcześniejszych rekordów; samo wykonanie zrzutu bazy nie wystarcza |
| Dowody wydania | Przed rzeczywistym użyciem sprawdź z osobą odpowiedzialną za wydanie, czy CI i kontrole faktycznie są aktywne | Dokładny SHA kodu, środowisko, wyniki poleceń i pominięte kontrole; bez dowodów aktywacji nie można deklarować egzekwowania kontroli |

W sprawdzonym manifeście nie ma skryptu `release:validate`. Nie wymyślaj go ani nie uznawaj jego braku za zaliczenie kontroli. Plan nie dodaje narzędzi dla agenta ani zachowań sterowanych poleceniami tekstowymi, więc nie wymaga oceny zachowania umiejętności agenta.

Powiązania z kryteriami: U1/U2 → PLN-AC-001/003; U2/U4/U5 → PLN-AC-002/006/007; U3/U4/U5 → zasady interfejsu, dostępu i obsługi błędów. W tym przyroście celowo nie deklaruje się spełnienia PLN-AC-004/005.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Wszystkie pięć etapów osiągnęło wymagane wyniki weryfikacji, a F1/F2 przechodzą przez rzeczywistą aplikację z użyciem syntetycznych publikacji, nie zaś wcześniej wyliczonych planów w JSON.
- Spełnienie R1–R8 i wybranych wiążących kryteriów akceptacji potwierdzają rzeczywiste dowody poddane przeglądowi. Zapis, zatwierdzenie, historia przypiętej wersji i odczyt aktualnej zatwierdzonej wersji są ze sobą zgodne po ponownym uruchomieniu, odtworzeniu oraz rywalizacji o dostęp do zapisu.
- Nie pozostał żaden niepoddany przeglądowi sposób ominięcia kontroli dostępu do źródła lub migawki, przypadek częściowego zatwierdzenia, cichego nadpisania na podstawie nieaktualnych danych ani potwierdzenia sukcesu przed COMMIT.
- Stan implementacji i odnośniki do potwierdzeń są zapisywane wyłącznie w opisie wybranego zadania. Ani tabela priorytetów, ani plan nie służą do aktualizowania postępu prac.
- Architektura, migracja i odtwarzanie oraz zakres obowiązywania zasad dotyczących pól, uczestników, zaufania i retencji są udokumentowane proporcjonalnie do potrzeb; zgodę na użycie rzeczywistych danych nadal musi jawnie wyrazić osoba odpowiedzialna za wdrożenie.
- Zestaw zmian obejmuje wyłącznie wybrany przyrost i niezbędne dowody; usunięto pozostałości porzuconych prób, tymczasowe dane testowe spoza kontrolowanych ścieżek testów i martwy kod.
- Zachowano dotychczasową pracę w `docs/ideation/`. Realizacja wykorzystuje świadomie wybraną, izolowaną podstawę implementacji; ten plan nie upoważnia do publikacji istniejącej gałęzi MVP-2.
