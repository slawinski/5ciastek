---
title: "Biblioteka specyfikacji w repozytorium — plan"
type: refactor
date: 2026-11-21
artifact_contract: ce-unified-plan/v1
product_contract_source: approved-scope-and-source-inventory
execution: code
---

<a id="repository-spec-library---plan"></a>

# Biblioteka specyfikacji w repozytorium — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Osoby utrzymujące projekt mogą wybrać zadanie produktowe o określonym zakresie, znaleźć lokalnie komplet jego reguł biznesowych i rzeczywistych warunków wstępnych oraz ustalić, jakie dowody potwierdzą ukończenie, bez odtwarzania historii GitHuba.
- **Środki:** Specyfikacje uporządkowane według funkcji oraz ewidencja realizacji prowadzona wyłącznie w repozytorium, powiązane tak, by można było prześledzić migrację każdego postanowienia (KTD1–KTD5).
- **Źródła wiążących ustaleń:** Zmianą rządzi zatwierdzony zakres migracji. Zachowaj zaakceptowane zachowanie opisane w źródłach z wyjątkiem wyraźnych korekt dotyczących wydań i przeglądu w R7–R10. Po migracji zachowanie określają kanoniczne specyfikacje, stan realizacji — zapisy projektowe, a zgłoszenia na GitHubie są źródłami historycznymi.
- **Charakter prac:** Wyłącznie dokumentacja i planowanie w repozytorium. Bez zmian zachowania aplikacji, zależności, skryptów, wdrożonych zabezpieczeń ani CI. Plan ma oznaczenie `execution: code`, ponieważ jego wyniki zmieniają kontrakty i instrukcje dla agentów utrzymywane w repozytorium.
- **Odpowiedzialność za zakończenie:** Upoważniony wykonawca w kolejnym etapie opracowuje i weryfikuje U1–U8 oraz może dostarczyć PR w granicach uprawnień zlecającego. Zlecający odpowiada za zgodę na scalenie i za wycofanie zgłoszeń po scaleniu, na warunkach R12. Ani przygotowanie dokumentów, ani dostarczenie PR nie wymaga czekania na zgodę na scalenie.
- **Warunki wstrzymania prac:** Wstrzymaj dany pakiet prac, jeśli pominięto obowiązek ze źródła, sprzecznie przypisano odpowiedzialność za wspólną regułę lub zaproponowano zmianę podjętej już decyzji. Rzeczywiste niewiadome dotyczące produktu odnotuj przy przyszłych zadaniach, których dotyczą; nie wymyślaj odpowiedzi ani nie blokuj niezwiązanej dokumentacji.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Zastąp wymagania i ewidencję realizacji oparte na zgłoszeniach spójną biblioteką polskich specyfikacji biznesowych i lokalnych zadań o określonym zakresie. Zachowaj cały zaakceptowany zakres funkcji, w tym późniejsze prace operacyjne i rozwojowe. Uzgodnij dostarczony projekt planu produktu z kolejnością wydań, która daje pierwszeństwo ocenie inwestycji, i wskaż weryfikowalne miejsca docelowe migracji dla wszystkich 50 zgłoszeń źródłowych.

<a id="problem-frame"></a>

### Opis problemu

Obecna ścieżka lektury nadaje treści zgłoszeń moc wiążącą, a lokalne materiały jedynie streszczają wybrane kontrakty. Dostarczony projekt planu produktu nadal opisuje 43 zgłoszenia i obowiązkową kolejność rozpoczynającą się od pomiarów, choć utrwalony wykaz obejmuje 50 zgłoszeń, a zatwierdzony kierunek się zmienił. Obszerne epiki, ich podrzędne zadania wdrożeniowe, reguły wspólne i historyczne komentarze różnią się szczegółowością. Tytuły zgłoszeń, pola wyboru i etykiety wydań nie pozwalają wykonawcy wiarygodnie ocenić kompletności, rozpoznać faktycznych przeszkód ani ustalić, jakie zachowanie już wdrożono.

<a id="requirements"></a>

### Wymagania

**Wiążące źródła i zachowanie treści**

- R1. Specyfikacje funkcji w repozytorium muszą stanowić wiążące źródło wymagań biznesowych i wymagań interfejsu, a pliki projektów i zadań w repozytorium — jedyną ewidencję realizacji.
- R2. Każde zgłoszenie źródłowe, każdy normatywny fragment źródła, każde wymaganie, kryterium akceptacji (AC) i istotny mechanizm kontrolny muszą mieć kanoniczne miejsce docelowe lub jawnie uzasadnione rozstrzygnięcie. Dotyczy to także obowiązków spoza numerowanych list REQ/AC.
- R3. Specyfikacje należy opracować według funkcji i wspólnych kontraktów biznesowych, a nie granic zgłoszeń. Każda wspólna reguła musi mieć jedno wiążące źródło.
- R4. Wymagania biznesowe, przykłady i teksty interfejsu muszą być po polsku, wytyczne techniczne — po angielsku, a identyfikatory muszą pozostać stabilne. Nie wolno tworzyć równoległych tłumaczeń wymagań.

**Jakość specyfikacji i zadań**

- R5. Wszystkie specyfikacje funkcji muszą spełniać ten sam standard kompletności i sprawdzalności analizy biznesowej: określać aktorów, zakres, wejścia i wyjścia wraz z jednostkami, wiążące źródła, cykl życia, niepodzielne warunki i wyniki, niezmienniki, istotne uprawnienia, błędy i ograniczenia, konkretne przykłady, typy zależności oraz jawne decyzje.
- R6. Pliki projektowe muszą zawierać zadania obejmujące pełny przebieg w określonych granicach, ze stabilnymi ID, identyfikatorami objętych zadaniem kanonicznych REQ/AC, typami zależności, stanem decyzji, oceną gotowości i dowodami ukończenia. Należy odróżniać gotowość specyfikacji od ukończenia wdrożenia.

**Korekty wydań i scenariuszy**

- R7. Realizacja musi zacząć się od receptur w MVP-0. Następnie MVP-1 obejmie mały, spójny scenariusz inwestycyjny z ręcznie wprowadzonymi pomiarami o podanym źródle, podstawowymi ograniczeniami zasobów i rachunkiem ekonomicznym. MVP-2 umożliwi realistyczne porównanie produkcji mieszanego asortymentu z uwzględnieniem powtarzalności i okien przydatności. Rejestrator, działalność operacyjna oraz optymalizacja i rozwój stanowią niezależne projekty, a nie obowiązkowe etapy wydań.
- R8. Wymagania scenariusza muszą zachować role właściciela-piekarza i osobnego sprzedawcy, miesięczny cel właściciela wynoszący 6 000 PLN netto przy jawnych założeniach podatkowych i składkowych, konfigurowalną dostępność 5–7 dni w tygodniu i 8–12 godzin dziennie oraz rozróżnienie danych zmierzonych, oszacowanych i brakujących. Nie wolno wymyślać popytu, cen, czynszu ani innych danych wejściowych.
- R9. Wnioski o powtarzalności wyniku miesięcznego, nadwyżce i okresie zwrotu muszą uwzględniać zużycie początkowej produkcji w toku (WIP) i zapasów, ich odtworzenie i przypadającą na nie pracę poza badanym tygodniem. W przeciwnym razie należy wyraźnie oznaczyć te wnioski jako niezweryfikowane. Nie wymaga się identycznego stanu początkowego i końcowego ani szczegółowej symulacji miesiąc po miesiącu.
- R10. Tam, gdzie mają zastosowanie okna przydatności półproduktów lub maksymalny czas oczekiwania, trzeba je wprowadzić ręcznie wraz ze źródłem i egzekwować przy przejściach między operacjami z kolejką. W przeciwnym razie należy wyraźnie wskazać, że wykonalność technologiczna pozostaje niezweryfikowana. Prognozowanie fermentacji nie jest warunkiem wstępnym.
- R11. Precyzja trwałego zapisu masy oraz zasady podziału i porządkowania strumieni zdarzeń muszą pozostać jawnie nazwanymi, rzeczywiście otwartymi decyzjami. Przyszłe zadania, których dotyczą, pozostają zablokowane w punkcie wymagającym rozstrzygnięcia. Przykładów liczbowych nie należy zamieniać w obowiązujące reguły.

**Granice realizacji**

- R12. Historyczne zgłoszenia na GitHubie należy wycofać dopiero po scaleniu dokumentów zastępczych z gałęzią domyślną, podając sprawdzone odnośniki do tych dokumentów i noty migracyjne. Zamknięcie zgłoszenia nie może sugerować ukończenia funkcji.
- R13. Kod aplikacji, skrypty, zależności, narzędzia budowania i CI pozostają poza zakresem zmiany. Należy zachować dotychczasowe obowiązki dotyczące projektowania, jakości i bezpieczeństwa oraz śledzone w repozytorium artefakty CE.
- R14. Można uzgodnić treść dostarczonych plików `docs/index.md` i `docs/product-plan.md`. Wyłączony z zakresu plik HTML z pomysłami oraz celowo nieobecny plan o węższym zakresie muszą pozostać nietknięte. Niezwiązany commit `d169fe4` nie może wejść w skład zmian dostarczanych z tej gałęzi.

<a id="key-decisions"></a>

### Kluczowe decyzje

- **Lokalne źródła wymagań i stanu realizacji.** Dotyczy R1, R6. (Ustalone w sesji na polecenie użytkownika — zamiast nadawać zgłoszeniom moc wiążącą lub synchronizować rejestry: samo repozytorium musi wystarczyć do pracy z wymaganiami i śledzenia realizacji.)
- **Specyfikacje opracowane redakcyjnie.** Dotyczy R2, R3, R5. (Ustalone w sesji za zgodą użytkownika — zamiast mechanicznego odwzorowania jednego zgłoszenia w jednym pliku: granice funkcji i jednolita jakość są ważniejsze niż układ źródeł.)
- **Jeden język dla każdego zastosowania.** Dotyczy R4. (Ustalone w sesji za zgodą użytkownika — zamiast niezależnych równoległych tłumaczeń: wymagania nie mogą się rozchodzić.)
- **Pierwszeństwo oceny inwestycji w wydaniach.** Dotyczy R7, R8. (Ustalone w sesji za zgodą użytkownika — zamiast pięciu sztywno uporządkowanych etapów: scenariusz z danymi wprowadzonymi ręcznie i wskazaniem źródeł może odpowiedzieć na pytanie inwestycyjne, zanim powstanie pełny rejestrator.)
- **Jawne ograniczenia wniosków zamiast pozornej pewności.** Dotyczy R9–R11. (Ustalone w sesji za zgodą użytkownika — zamiast zakładać powtarzalność tygodni lub automatycznie uznawać czasy oczekiwania za dopuszczalne: wnioski muszą pokazywać, na co pozwalają dostarczone dowody.)
- **Wycofanie zgłoszeń po scaleniu.** Dotyczy R12. (Ustalone w sesji na polecenie użytkownika — zamiast zamykać zgłoszenia na podstawie niescalonego commitu lub nadal planować w historycznych zgłoszeniach: nowe wiążące źródło musi być najpierw dostępne na gałęzi domyślnej.)

<a id="scope-boundaries"></a>

### Granice zakresu

Zakres obejmuje wszystkie 50 utrwalonych źródeł, #1–#43 i #45–#51, w tym zaakceptowane późniejsze funkcje. #44 to PR, a nie brakujące zgłoszenie. Dawne etykiety etapów, powtarzalne formuły i zastąpione opisy historyczne można scalić tylko pod warunkiem jawnego rozstrzygnięcia ich losu i zachowania istotnych obowiązków.

Początkowy scenariusz nie symuluje fizycznych odległości, zatorów ani dopasowania do lokalu. Nie wymaga szczegółowego finansowania miesiąca otwarcia, pełnego modelu rozruchu w kolejnych miesiącach, czujników, AI, automatycznego optymalizatora, POS ani kompletnego rejestratora operacyjnego. Te ograniczenia nie usuwają z biblioteki zaakceptowanych późniejszych funkcji dotyczących fermentacji, jakości, B2B, prognozowania, optymalizacji ani asystenta.

Zmiana nie obejmuje nowych ram zarządzania projektami, kompilatora wymagań, mechanizmu działającego w aplikacji ani dodawanej do repozytorium infrastruktury walidacyjnej czy testowej. Wystarczą tymczasowe walidatory dokumentów. Zachowaj istniejące zasady prawne i zasady bezpieczeństwa oraz odwołania do nich; nie przedstawiaj ich jako wdrożonych zabezpieczeń ani certyfikacji.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

Implementacja aplikacji, rozpoznanie architektury, migracja stosu technologicznego oraz wdrożenie mechanizmów zapewnienia jakości i bezpieczeństwa to przyszłe zadania w repozytorium, a nie wyniki tej migracji dokumentacji. R12 jest końcowym krokiem należącym do zlecającego, dopuszczalnym po scaleniu, a nie warunkiem lokalnego opracowania dokumentów czy dostarczenia PR. Bieżące planowanie upoważnia wyłącznie do przygotowania planu i jego przeglądu.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Obejmuje R2, R3.** Fragment źródła opisujący zarówno bilans fizycznego zwrotu towaru, jak i zwrot pieniędzy prowadzi do osobnych wymagań dotyczących zapasów i sprzedaży. Wiersz ewidencji pokrycia wskazuje oba miejsca docelowe i mechanizmy kontrolne, a nie tylko zgłoszenie #4 lub nazwę pliku specyfikacji.
- AE2. **Obejmuje R6, R7, R11.** Zadanie dotyczące małego scenariusza może korzystać ze zmierzonych czasów operacji wprowadzonych ręcznie, bez aplikacji rejestratora. Przyszłe zadanie trwałego zapisu publikowanej receptury nadal blokuje decyzja o precyzji masy; demonstracja katalogu na danych syntetycznych nie może pozornie rozstrzygać tej kwestii.
- AE3. **Obejmuje R9.** W ciągu tygodnia zużyto 10 kg początkowej produkcji w toku, której zaplanowana praca nie odtwarza. Przeliczenie sprzedaży i pozornej nadwyżki na miesiąc według kalendarza nie dowodzi powtarzalnej wykonalności ani zwrotu inwestycji. Należy uwzględnić odtworzenie zapasu i przypisaną mu pracę oraz koszty albo oznaczyć wnioski o powtarzalności jako niezweryfikowane.
- AE4. **Obejmuje R10.** Przykładowy półprodukt nadaje się do użycia przez najwyżej 30 minut od osiągnięcia gotowości; podano źródło tego okna. Jeśli z powodu kolejki do zasobu następna operacja zaczyna się po 45 minutach, ograniczenie nie jest spełnione. Gdy okna nie podano, wynik wskazuje niezweryfikowaną wykonalność technologiczną zamiast zakładać nieograniczone oczekiwanie.
- AE5. **Obejmuje R12.** Dostarczony, lecz niescalony PR z dokumentacją zawiera komplet odnośników do materiałów zastępczych, ale nie zamyka żadnego zgłoszenia. Po autoryzowanym scaleniu i sprawdzeniu odnośników na gałęzi domyślnej zlecający może zamknąć historyczne zgłoszenia z notą dotyczącą wyłącznie migracji. Zadania produktowe pozostają niewdrożone, o ile nie ma osobnych dowodów wdrożenia.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Szesnaście specyfikacji odpowiedzialnych za funkcje i zachowanie dotychczasowych zasad.** Stosuj dokładnie poniższy rejestr. Prace nad architekturą i kontrolą wydań należą do technicznych zadań projektowych; nie twórz dla nich sztucznej siedemnastej dziedziny biznesowej. To konkretyzuje R1–R5. (Ustalone w sesji za zgodą użytkownika — zamiast powielać układ zgłoszeń źródłowych: niewielka biblioteka funkcji jasno wskazuje odpowiedzialność za wspólne reguły.)
- KTD2. **Najpierw konwencje, następnie pięć grup autorów o rozłącznych zakresach i jeden odpowiedzialny za integrację.** U1 ustala ID i granice współdzielonych kontraktów; U2–U6 opracowują osobne specyfikacje i robocze pakiety zadań oraz powiązań ze źródłami; U7 integruje pliki projektowe i dowody migracji; U8 zmienia ścieżki prowadzące do wiążących źródeł. Pozwala to zrealizować R2, R3, R6 bez równoczesnej edycji wspólnych plików.
- KTD3. **Jeden portfel, sekcje zadań w projektach.** Zachowaj `docs/product-plan.md` jako jedyny przegląd portfela. Stan zadań zapisuj w plikach projektowych, nie w przeglądzie, specyfikacjach, tym planie czy na GitHubie. Nie jest potrzebny mechanizm osobnych plików dla każdego zadania.
- KTD4. **Niezmienne dowody migracji i jednolity sposób przypisywania postanowień.** Zachowaj utrwalony JSON jako `docs/migrations/spec-library/source-baseline.json`, a następnie zapisz przypisania fragmentów źródłowych w `coverage.md`. Surowy materiał dowodowy jest zapisem historycznym, nigdy drugą specyfikacją. Archiwum umożliwia kontrolę pełnej treści długich komentarzy i skrótów źródeł bez dostępu do plików tymczasowych na tym komputerze.
- KTD5. **Osobno ukończenie dokumentacji, stan produktu i wycofanie zgłoszeń.** Wyniki weryfikacji dokumentów zapisz w `verification.md`, a oczekujące przekazanie prac po scaleniu w `retirement.md`. Dowody realizacji zadań produktowych prowadź niezależnie. W ten sposób spełnisz R6, R12, R13 bez deklarowania nieprzeprowadzonych testów ani niewykonanych operacji zdalnych.

Nie potrzeba porównania konkurencyjnych rozwiązań: sposób opracowania specyfikacji, ich lokalna moc wiążąca i ewidencja w repozytorium są już ustalone. Pozostały wybór lokalizacji plików i sposobu łączenia prac autorów; obie kwestie można niewielkim kosztem ocenić przed implementacją aplikacji.

<a id="assumptions"></a>

### Założenia

Poniższy rejestr szesnastu plików i układ projektów oraz zadań to wybory planistyczne, a nie nowo potwierdzone granice biznesowe. Są wystarczającym punktem wyjścia do realizacji. Granicę zmieniaj tylko wraz z jawną aktualizacją pokrycia źródeł i odnośników; nie rozszerzaj zaakceptowanego zachowania. Pełne wydzielenie fragmentów źródłowych jest pracą do wykonania w U1–U7, a nie osiągniętym już wynikiem tego planu. Podstawą planu są treści wybranych źródeł i dokumenty odpowiedzialne za dane obszary w repozytorium, ale podczas planowania nie sprawdzono każdego postanowienia w komentarzach ani nie oceniono ukończenia funkcji na podstawie implementacji produktu.

Dotychczasowe zasady zawierają fragmenty po polsku. Zachowaj ich znaczenie i dokumenty, które je określają. Nowe instrukcje techniczne i zmienioną ścieżkę lektury dla agentów opracuj po angielsku. Tłumaczenie całej treści zasad nie jest konieczne.

<a id="file-ownership-and-canonical-registry"></a>

### Odpowiedzialność za pliki i rejestr kanoniczny

Wszystkie pliki funkcji znajdują się w `docs/specs/`. Poniższe nazwy plików i prefiksy specyfikacji są stałymi punktami odniesienia przy integracji. Nie przypisują funkcji do wydań.

| Prefiks | Plik | Zakres wiążących reguł | Główne zgłoszenia źródłowe | Pakiet prac |
|---|---|---|---|---|
| REC | `recipes.md` | Składniki, kompletne warianty receptur, szkice, publikacja i historia, katalog, skalowanie i procenty piekarskie | #3, #14, #15, #17 | U2 |
| EVT | `production-records.md` | Zaobserwowane partie i zdarzenia, koperta zdarzenia i pochodzenie danych, interfejs rejestratora, faktyczne użycie zasobów, korekty i odtwarzanie projekcji | #3, #18, #19, #34–#37 | U2 |
| PRC | `process-execution.md` | Wspólne zasady przejść i ograniczeń procesu, czas aktywny, pasywny i pomocniczy, kolejki, konflikty o obsadę ról i zasoby, podane okna przydatności półproduktów | #7, #18, #30, #47; zatwierdzone korekty | U3 |
| PLN | `production-plans.md` | Zapisane wersje robocze i zatwierdzone planu, przyjmowanie propozycji, tożsamość wersji wykorzystywanej dalej | #33; dane wejściowe z #6, #7, #9, #11, #29 | U3 |
| WRK | `workforce.md` | Dostępność 1–N osób, opublikowane zmiany, indywidualna ewidencja obecności, zmiany czasu i przerwy, propozycje wyliczane wstecz oraz integracje kadrowe | #26–#29, #38–#40 | U3 |
| STK | `stock-inventory.md` | Wspólny bilans ilości i jednostki, zapas fizyczny a zdatny do sprzedaży, WIP, przeniesienie zapasów na kolejny okres i przydatność, FEFO, MRP i zatwierdzanie zakupów | #4, #9, #35, #48 | U4 |
| SAL | `sales-returns.md` | Stabilne SKU i importy, kanały sprzedaży, zwroty pieniędzy a potwierdzone zwroty towaru, braki towaru i raporty sprzedaży | #4; #11, #48 | U4 |
| ECO | `economics-investment.md` | Wspólne zasady kalkulacji i alokacji kosztów, ceny historyczne, dochód właściciela, wymagana sprzedaż, warunki wnioskowania z kalendarza i oceny powtarzalności, CAPEX i okres zwrotu | #5, #12, #49, #50; kontrakt inwestycyjny z #1 | U4 |
| SCN | `scenarios-comparison.md` | Zapisane dane hipotetyczne i ich pochodzenie, izolowane przebiegi, porównania i raporty z zastrzeżeniami, warianty rozwoju | #1, #12, #45–#51 | U5 |
| MAP | `flow-map-demo.md` | Sterowanie deterministyczną demonstracją, jeden mechanizm renderowania i jedna lista, układ prezentacji, aktualność danych demonstracyjnych i bieżących, agregaty o określonym zakresie | #30–#32, #41–#43 | U5 |
| DEM | `demand.md` | Sprzedaż jako dane cenzurowane, prognoza bazowa, walidacja w przesuwającym się oknie czasowym, niepewność i korekty wprowadzane przez człowieka | #6 | U6 |
| OPT | `optimization.md` | Cel CAPP, wyszukiwanie rozwiązań za pomocą solvera, raportowanie konfliktów, ręczna zmiana planu i porównanie planu z wykonaniem | #7 | U6 |
| FER | `fermentation.md` | Obserwacje fermentacji, model bazowy i kalibracja, prognoza gotowości i jej niepewność, weryfikacja przez piekarza | #8 | U6 |
| QLT | `quality-monitoring.md` | Ewidencja urządzeń i jakości, alarmy, konserwacja, działania korygujące i zatwierdzanie przez człowieka zgodnie z procedurą | #10 | U6 |
| B2B | `b2b-orders.md` | Szkic, weryfikacja, potwierdzenie, produkcja i wysyłka, historia duplikatów i anulowań, ocena zdolności produkcyjnej i dokumenty | #11 | U6 |
| AST | `owner-assistant.md` | Pulpit tylko do odczytu, odpowiedzi w języku naturalnym ze źródłami, sprawdzone obliczenia, maskowanie danych wrażliwych i granice zatwierdzania przez człowieka | #12 | U6 |

`docs/engineering-assurance.md` nadal określa zasady bezpieczeństwa, integralności i odtwarzania, prywatności, zgodności prawnej i wydań (#20–#24). `docs/design-system.md` pozostaje źródłem zasad interfejsu, projektowania i dostępności (#25). Przenoszonym mechanizmom kontrolnym przypisz stabilne lokalne kotwice, jeśli ich nie mają. Nie twórz powielających te zasady specyfikacji zapewnienia jakości i bezpieczeństwa ani interfejsu.

<a id="ids-authoring-bar-and-integration-boundaries"></a>

### Identyfikatory, standard opracowania i granice integracji

Przed rozpoczęciem równoległych prac autorów U1 publikuje poniższe konwencje w `docs/specs/README.md` i w poradniku redakcyjnym:

1. Specyfikację identyfikuje zarejestrowany prefiks. Postanowienia normatywne oznaczaj `PREFIX-REQ-NNN`, kryteria akceptacji — `PREFIX-AC-NNN`, przykłady — `PREFIX-EX-NNN`, a decyzje — `DEC-NNN` w `docs/decisions.md`. Stosuj jawne nagłówki ASCII, np. `### REC-REQ-001`, aby odnośniki pozostały stabilne. W obrębie prefiksu nadawaj coraz wyższe numery, nigdy ich nie wykorzystuj ponownie ani nie zmieniaj numeracji. W odwołaniach podawaj pełne ID. Przy wycofanych lub podzielonych ID pozostaw informację o miejscu docelowym.
2. Każde AC wskazuje dokładne wymagania, które sprawdza, konkretne dane wejściowe lub stan, działanie i obserwowalny wynik. Każdy przykład odsyła do właściwych REQ/AC. Liczby są ilustracyjne, o ile nie zatwierdzono ich wyraźnie jako parametrów. Nie stosuj ogólników typu „działa poprawnie” ("works correctly") ani tabel wymagań, które jedynie zmieniają nazwy źródłowych nagłówków.
3. Przed podaniem reguł szczegółowych każda specyfikacja określa aktorów, wyniki i jednostki, przejścia w cyklu życia, niezmienniki i wiążące źródła. Opisz właściwe uprawnienia, nieprawidłowe wejścia, brakujące lub nieaktualne dane, ponowienia, konflikty i istotne skutki błędów. Jeżeli pole rzeczywiście nie ma zastosowania, krótko wyjaśnij dlaczego, zamiast wypełniać je pustą formułą. Późniejsze projekty obowiązuje ten sam standard co najbliższe wydanie.
4. Powtarzalne zapisy zastąp odnośnikami do wspólnych zasad dopiero po uwzględnieniu każdego istotnego mechanizmu kontrolnego. Oddziel propozycje techniczne od obowiązkowych wyników biznesowych. Opcjonalne sugestie źródłowe pozostają opcjonalne; wybór bazy danych oraz algorytmów zaokrąglania czy obsługi strumieni pozostaw do rozstrzygnięcia, jeśli jeszcze go nie dokonano.
5. Zapis zależności określa typ, lokalny identyfikator celu, zakres, warunek i fazę (`start`, `demonstration` lub `release`). Zachowaj dotychczasowe znaczenia typów: `parent`, `contract-input`, `implementation-prerequisite`, `optional-adapter`, `release-gate`. Tylko rzeczywiste warunki wstępne implementacji tworzą skierowany acykliczny graf (DAG) zależności blokujących zadania. Decyzje są jawnymi dodatkowymi warunkami, nie fikcyjnymi zadaniami poprzedzającymi.
6. Przyszłym zadaniom nadawaj ID `TASK-PROJECT-NNN` i nagłówki ASCII. Klucze projektów podano w tabeli projektów poniżej. ID pozostaje stabilne po przeniesieniu zadania między wynikami wydań; zachowaj pierwotną tożsamość zadania i przekieruj odwołania z dawnego miejsca. Zadanie określa cel i aktora, przebieg o wyznaczonych granicach, pokrycie REQ/AC, dane wejściowe, wyłączenia, typy zależności, wymagane decyzje, stan implementacji, ocenę gotowości oraz odnośniki do dowodów.
7. Stan implementacji to `not-started`, `in-progress`, `blocked` albo `done`; osobno oceń gotowość, wskazując spełnione i niespełnione warunki rozpoczęcia, demonstracji i wydania. Początkowy stan to `not-started`, chyba że materiały w repozytorium uzasadniają inny. `done` wymaga wskazania artefaktu, PR lub commitu, wyników odpowiednich kontroli oraz daty; stan źródłowego zgłoszenia i akceptacja dokumentacji nie są dowodami. Przy `blocked` wskaż rzeczywiście niespełniony warunek lub brak decyzji. Brak przeglądu stanu implementacji nie oznacza, że stwierdzono brak wszystkich funkcji.
8. Ocena gotowości specyfikacji wskazuje, czy kontrakt jest kompletny i które decyzje pozostają otwarte. Dobrze opisane zadanie nadal może być zablokowane; demonstracja na danych syntetycznych nie oznacza zgody na wydanie dla danych rzeczywistych. Przegląd przedstawia planowane wyniki i odsyła do miejsc odpowiedzialnych za zadania, bez powielania ich zmiennego stanu.

Zarezerwuj w rejestrze U1 poniższe ID wspólnych wymagań. Pełną treść normatywną opracuje pakiet prac odpowiedzialny za daną specyfikację. Inne specyfikacje mogą odwoływać się do tych ID przed ostatecznym połączeniem tekstów, ale nie mogą powielać reguł ani zmieniać ich znaczenia.

| Zarezerwowane ID u źródła reguły | Ustalenie wiążące dla korzystających z reguły |
|---|---|
| REC-REQ-001 | Skład, klasyfikacja i ilości w opublikowanej recepturze są niezmiennymi danymi historycznymi |
| REC-REQ-002 | Podstawą skalowania są kompletne masy bazowe i dodatnia całkowita liczba sztuk uzysku, bez kumulowania zaokrągleń |
| PRC-REQ-001 | Rzeczywiste i hipotetyczne wykonanie podlegają tym samym regułom dopuszczalnej kolejności procesu oraz czasu aktywnego, pasywnego i pomocniczego |
| PRC-REQ-002 | Jednoczesne zapotrzebowanie na role, dostępność osób i znane zdolności zasobów ograniczają wskazaną kolejność wykonania |
| PRC-REQ-003 | Podane okna przydatności półproduktów i maksymalny czas oczekiwania ograniczają przejścia z kolejką; brak mającego zastosowanie okna ogranicza wnioski |
| EVT-REQ-001 | Wersjonowana koperta zdarzenia i pochodzenie obserwacji; zasady działania strumienia wymagają rozstrzygnięcia DEC-002 |
| EVT-REQ-002 | Autoryzowana korekta sprawdza wszystkie zależności i albo atomowo zmienia projekcje, albo zostaje odrzucona bez częściowych skutków |
| STK-REQ-001 | Zachowanie bilansu ilości i jawne przeliczenia jednostek przy ruchach, podziałach, połączeniach, produkcji w toku i ewidencji zapasów |
| STK-REQ-002 | Fizyczne przyjęcie nie oznacza zdatności do sprzedaży; sam zwrot pieniędzy nie jest ruchem magazynowym |
| ECO-REQ-001 | Wspólne reguły alokacji pracy i źródła kosztów nigdy nie uwzględniają tej samej pracy dwukrotnie |
| ECO-REQ-002 | Ocena powtarzalności wyniku miesięcznego, nadwyżki i okresu zwrotu uwzględnia ubytek zapasu między granicami okresu, jego odtworzenie i przypisaną pracę poza tygodniem |
| SCN-REQ-001 | Dane hipotetyczne pozostają odizolowane i odtwarzalne, z rozróżnieniem wartości zmierzonych, oszacowanych i brakujących |
| PLN-REQ-001 | Zatwierdzenie udostępnia niezmienną wersję planu; nie rejestruje wykonania ani nie publikuje zmian pracowniczych czy zakupów |
| WRK-REQ-001 | Dostępność i plany zmian, indywidualna WorkSession oraz anonimowy LaborSegment to odrębne fakty |

EVT odpowiada za przyjmowanie i korygowanie zarejestrowanych faktów; nie ustanawia drugiej reguły bilansu zapasów. PRC określa ograniczenia przejść, a nie transport zdarzeń ani trwały podział strumienia. STK określa rozliczanie ilości i przydatności, ECO — ekonomiczne warunki powtarzalności, a SCN przedstawia wynik tej oceny. MAP wraz z demonstracją oraz OPT korzystają z tych źródeł zamiast tworzyć kolejny model wykonania. Potwierdzone zdarzenie rzeczywiste pozostaje obserwacją nawet wtedy, gdy ujawnia odstępstwo od planowanego ograniczenia. Ocena poprawności hipotetycznego przebiegu nie upoważnia do usuwania zaobserwowanych faktów.

<a id="source-coverage-protocol"></a>

### Procedura sprawdzania pokrycia źródeł

Skopiuj `source-baseline.json` z dostarczonego zrzutu, zachowując pełną treść zgłoszeń i zapisy komentarzy. Sprawdź, czy zbiór obejmuje dokładnie #1–#43 i #45–#51. Zachowaj informacje o pochodzeniu zrzutu, URL i czas aktualizacji zgłoszenia, tożsamość komentarza oraz skróty treści. Dostarczone pliki `issues/NN.md` ułatwiają czytanie treści zgłoszeń; komentarze trzeba odczytać z JSON. Nie twierdź, że wyciąg z samej treści zgłoszeń obejmuje komentarze.

W rejestrze przeznacz jeden wiersz na każdy znaczący fragment źródła; podziel fragment, jeśli zawiera niezależne obowiązki. Klucz źródłowy obejmuje numer zgłoszenia, `body` lub identyfikator komentarza, ścieżkę nagłówków, numer wystąpienia, akapitu lub pozycji listy, dawne REQ/AC, jeśli istnieje, krótki cytat identyfikujący oraz skrót treści. Pozwala to odróżnić powtarzające się lokalne ID i nienumerowane mechanizmy kontrolne. Przypisz miejsca docelowe wszystkim pierwotnym numerowanym ID, nawet jeśli powielają różne ujęcia tego samego nadrzędnego kontraktu.

Każdy wiersz określa rolę źródła (`current`, `historical`, `proposal`), rozstrzygnięcie (`preserved`, `split`, `consolidated`, `superseded` lub `non-normative`), dokładne kanoniczne źródło reguły i REQ/AC albo ID zadania lub mechanizmu kontrolnego, uzasadnienie i wynik przeglądu. Przy podziale podaj wszystkie miejsca docelowe. Przy scaleniu wskaż wiążące źródło wspólnej reguły. Archiwalne opisy porównaj pod kątem istotnych, nadal aktualnych obowiązków, lecz nie przywracaj im rangi bieżących instrukcji. Rozstrzygnięcie dotyczące zapisu historycznego musi wyjaśniać, dlaczego różnica została zastąpiona lub gdzie już zachowano jej treść.

Utwórz niezależne wiersze pokrycia dla zatwierdzonych zmian: nadrzędności repozytorium, pierwszeństwa oceny inwestycji w wydaniach, ręcznych pomiarów niezależnych od rejestratora, oceny bilansu na granicach tygodnia i podanych okien przydatności półproduktów. Są to zatwierdzone poprawki; nie oznaczają, że dawne zgłoszenia już wprost ich wymagały. Przypisz R1–R32, A1–A2, F1–F4 i AE1–AE11 z planu produktu do kanonicznych miejsc docelowych, zachowując zastrzeżenia wynikające z kontekstu. Identyczne postanowienia z #1 można scalić, zamiast tworzyć zdublowane reguły.

Przed przyjęciem każdego pakietu od autorów porównaj pełne przydzielone mu fragmenty źródeł z treścią docelową. Nie wystarczy policzyć ID ani utworzyć po jednym wierszu na zgłoszenie. Końcowe uzgodnienie obejmuje każdy fragment źródła, w tym cele, listy zadań, zależności, nienumerowane reguły, mechanizmy kontrolne, obowiązki MVP/KPI/DoD i komentarze. Nieszkodliwe powtórzenia dotyczące nawigacji lub historii można jawnie uznać za nienormatywne. Obowiązek oceny wartości ekonomicznej i kosztu wdrożenia zachowaj raz w wytycznych wyboru projektów, zamiast kopiować go do szesnastu specyfikacji.

Za klucze wyodrębnionych fragmentów i pełne rozliczenie treści oraz komentarzy każdego źródła odpowiada jeden pakiet prac. Pozostałe zespoły w razie potrzeby czytają to samo źródło i przekazują przypisania miejsc docelowych do istniejących kluczy, bez nadawania konkurencyjnych kluczy. U1 publikuje poniższy przydział wraz z uzgodnionymi konwencjami:

| Pakiet odpowiedzialny za wydzielenie fragmentów | Pełne zapisy źródłowe | Liczba |
|---|---|---|
| U2 | #3, #14, #15, #17, #18, #19, #34–#37 | 10 |
| U3 | #26–#29, #33, #38–#40 | 8 |
| U4 | #4, #5, #9, #48–#50 | 6 |
| U5 | #30–#32, #41–#43, #45–#47, #51 | 10 |
| U6 | #6–#8, #10–#12 | 6 |
| U7 | #1, #2, #13, #16, #20–#25 | 10 |

W pakiecie wyodrębnionych fragmentów zachowaj również te przeznaczone dla innego zespołu, wyraźnie wskazując, komu je przekazujesz. U7 uzgadnia każde przekazanie z docelową specyfikacją lub zadaniem, również dla wszystkich źródeł, które samodzielnie opracowuje. Za przypisanie R/A/F/AE z dostarczonego planu produktu odpowiada U5; za poprawki wynikające z zatwierdzonego zakresu i końcowe uzgodnienie wszystkich źródeł — U7.

<a id="project-layout-and-minimum-task-partition"></a>

### Układ projektów i minimalny podział na zadania

Za każdy poniższy plik odpowiada wyłącznie U7. Utwórz zadania o określonych granicach dla wskazanych wycinków funkcjonalnych; podziel je dalej, jeśli opisanych w źródle zachowań nie da się zademonstrować łącznie. Nie przedstawiaj całego rozległego epiku jako jednego zadania rzekomo gotowego do implementacji.

| Klucz projektu | Plik w `docs/projects/` | Minimalne wycinki funkcjonalne i ich granice |
|---|---|---|
| REC | `recipes.md` | Rozpoznanie architektury i zapis decyzji (ADR) (#13), migracja stosu z zachowaniem zachowania i macierzą tras (#16), publikacja i historia receptur (#14), katalog (#15), skalowanie (#17), właściwe zadania wdrożeniowe dotyczące interfejsu, jakości i bezpieczeństwa |
| INV | `investment-scenarios.md` | MVP-1: spójny przebieg o ograniczonym zakresie i określonym zestawie produktów, z ręcznie wprowadzanymi danymi, zdolnością produkcyjną i rachunkiem ekonomicznym, bez narzuconego limitu jednego produktu; MVP-2: realistyczny asortyment, tygodniowy bilans zapasów i WIP oraz okna przydatności, kalendarz i powtarzalność, uruchomienie działalności i okres zwrotu, porównanie dwóch wariantów; #45–#51 określają zakres, nie narzucają podziału na sześć zadań |
| OBS | `production-recording.md` | Segmenty czynności i pracy osób z minimalnym interfejsem rejestratora, ilości, podziały i straty, rzeczywiste zajęcie zasobów, korekta i odtwarzanie; #18/#19/#34–#37 |
| PLN | `production-planning.md` | Zapisane wersje planów, zatwierdzanie i jawne przekazywanie propozycji; #33 |
| WRK | `workforce.md` | Ręczne planowanie zmian, szacowanie wstecz, konflikty przy równoczesnej pracy, indywidualna ewidencja obecności i eksport, podstawowe zalecenia, następnie opcjonalne integracje; #26–#29/#38–#40 |
| OPS | `operational-balances.md` | Sprzedaż, import, zwroty, braki towaru, kalkulacja rzeczywistych kosztów SKU z możliwością prześledzenia źródeł, zapasy i FEFO, MRP na podstawie zatwierdzonego planu i zatwierdzanie zakupów; #4/#5/#9 |
| MAP | `flow-map.md` | Deterministyczne dane testowe i sterowanie demonstracją, mechanizm renderowania i lista, układ prezentacji, aktualność danych demonstracyjnych i bieżących, agregaty bez podwójnego liczenia; #30–#32/#41–#43 |
| DEM | `demand.md` | Przygotowanie danych cenzurowanych, zatwierdzanie prognozy bazowej i rekomendacji, porównanie w kolejnych oknach czasowych, warunkowa ocena ML; #6 |
| OPT | `optimization.md` | Harmonogram generowany przez solver w określonym zakresie, konflikty i ręczna zmiana planu, wykorzystanie zasobów i porównanie planu z wykonaniem, opcjonalne adaptery; #7 |
| FER | `fermentation.md` | Obserwacje z kontekstem, historia temperatury i czasu, model bazowy i kalibracja, weryfikacja prognozy i niepewności; #8 |
| QLT | `quality-monitoring.md` | Rejestry, alarmy i działania korygujące dla jednego urządzenia, przegląd zgodnie z procedurą, późniejsza opcjonalna analiza obrazu z osobnymi warunkami dopuszczenia; #10 |
| B2B | `b2b-orders.md` | Formularz i ręczna weryfikacja, cykl życia, wysyłka i historia, adaptery zdolności produkcyjnej, eksporty handlowe; #11 |
| AST | `owner-assistant.md` | Pulpit tylko do odczytu i trzy pytania operacyjne z odpowiedziami wskazującymi źródła, ograniczony dostęp AI i maskowanie danych, działania zatwierdzane przez człowieka, scenariusze rozwoju korzystające z SCN/ECO; #12 |
| ASS | `engineering-assurance.md` | Zadania o określonym zakresie, dobrane do ryzyka, dotyczące dostępu, integralności i odtwarzania, prywatności, zgodności prawnej oraz dowodów wymaganych przy wydaniu, wynikające z #2/#20–#25; źródłem pozostają wspólne zasady, a nie kolejna deklaracja wdrożenia |

Projekt REC zachowuje zatwierdzony kierunek przyszłej architektury, bez wybierania teraz wersji czy bazy danych i bez migracji kodu. Obowiązki dotyczące modelu z #2 przypisz do określonych zadań technicznych i zadań dotyczących danych oraz do obszarów, które z nich korzystają. Uwzględnij rozróżnienie zasobu, receptury, planu i zdarzenia. Nie wymagaj globalnego schematu całej firmy przed powstaniem katalogu receptur. U2–U6 stosują w pakietach roboczych tymczasowe oznaczenia zadań lokalne dla danego pakietu i wskazują projekt docelowy. Tylko U7 nadaje stabilne numery zadań w każdym projekcie i zastępuje tymczasowe odwołania między pakietami, zapobiegając kolizjom ID zadań INV i zadań międzydziedzinowych. Żadne tymczasowe oznaczenie nie pozostaje w kanonicznych zależnościach zadań ani w wierszach pokrycia.

MVP-1 musi odpowiadać na pytanie inwestycyjne od początku do końca, a nie składać się z niepowiązanych formularzy i kalkulatora na końcu. Pakiet zadania musi określić wybrany przebieg o ograniczonym zakresie, czasy wraz ze źródłami, role właściciela i sprzedawcy, podstawowe konflikty o zasoby i ich zdolności, interpretację finansową oraz widoczne zastrzeżenia. W MVP-2 zróżnicowany asortyment, bilanse reprezentatywnego tygodnia, powtarzalność i właściwe okna przydatności rozszerzają zakres tych samych specyfikacji. Pełne wnioski o powtarzalności wyników tygodniowych i miesięcznych nadal wymagają spełnienia ECO-REQ-002. Żadna źródłowa etykieta wydania nie może po cichu przywrócić dawnego łańcucha zależności wymagającego najpierw rejestratora.

<a id="dependency-and-state-sketches"></a>

### Schematy zależności i stanów

Zależności prac redakcyjnych: `U1 -> {U2, U3, U4, U5, U6} -> U7 -> U8`. Po ustaleniu konwencji U2–U6 mogą pracować równolegle. Propozycje między grupami przekazuje się w pakietach roboczych; za wszystkie wspólne teksty i zapisy projektowe odpowiada integrator. Pakiet bez dowodu pokrycia wraca do autora, zamiast być po cichu poprawiany przez kogoś innego.

Schemat zależności produktowych: decyzja architektoniczna poprzedza migrację, a migracja — zależne od niej wdrożenie receptur. Receptury i skalowanie dostarczają kontraktu dla scenariusza. Ręcznie pozyskane pomiary dostarczają danych niezależnie od OBS. Podstawowe zadania procesu, zasobów, zapasów i ekonomiki łączą się przed odpowiednią demonstracją INV. Rejestrator, mapa, POS, prognozowanie i pełny CAPP to adaptery opcjonalne, chyba że konkretny wycinek operacyjny rzeczywiście korzysta z ich implementacji. Rozszerzona demonstracja mieszanego asortymentu zależy od spójnego scenariusza i właściwych dla niego wycinków dotyczących bilansów, okien i powtarzalności, nie od każdego późniejszego projektu.

Schemat stanów zadania: `not-started -> in-progress -> done`; niespełniony rzeczywisty warunek wstępny może przenieść zadanie do `blocked`. Po usunięciu przeszkody zadanie wraca do `not-started` lub `in-progress`. Ukończenie wymaga dowodów zgodnie z R6; żadne przejście stanu gotowości dokumentacji nie oznacza `done`. Zadanie może być gotowe do rozpoczęcia, mimo że warunki demonstracji lub wydania nie są spełnione.

Schemat wycofywania zgłoszeń: weryfikacja lokalnych dokumentów zastępczych -> dostarczenie PR -> autoryzowane scalenie z gałęzią domyślną -> ponowne sprawdzenie odnośników na gałęzi domyślnej i zmian w źródłach -> noty migracyjne i zamknięcie zgłoszeń przez zlecającego -> zapis potwierdzeń wycofania. Przed scaleniem trzy ostatnie kroki pozostają do wykonania. Kontrola zmian źródeł w trybie tylko do odczytu może wykazać konieczność poprawek przed zamknięciem; nie wprowadza się grafu synchronizacji stanów z GitHubem.

<a id="decisions-and-risks"></a>

### Decyzje i ryzyka

- **DEC-001 — precyzja i zaokrąglanie masy w trwałym zapisie.** Przenieś istniejącą otwartą kwestię, dawne ID, których dotyczy, i wiążące ograniczenia z `docs/decisions.md`. Nie można uznać prac nad spójnością publikacji w REC ani zależnymi obliczeniami z trwałym zapisem za gotowe do rozpoczęcia w zakresie wymagającym tej decyzji. Formatowanie w interfejsie i demonstracje na dokładnych liczbach nie rozstrzygają tej kwestii. Właściciel repozytorium musi jeszcze wskazać osobę uprawnioną do podjęcia decyzji dziedzinowej.
- **DEC-002 — tożsamość strumienia, kolejność i znaczenie odtwarzania.** Zachowaj istniejące otwarte pytanie i wskaż obszary zdarzeń, korekt i danych bieżących, których dotyczy. Nadal wymaga się tożsamości koperty i uporządkowania w obrębie strumienia, lecz nie narzuca się ani podziału globalnego, ani podziału według partii. Izolowane, wersjonowane dane testowe nie dowodzą gotowości do współbieżnej pracy na danych trwałych ani do pracy na żywo. Właściciel repozytorium musi jeszcze wskazać osobę uprawnioną do podjęcia decyzji dziedzinowej.
- **Braki danych scenariusza** ograniczają zastosowanie danych wejściowych; nie są decyzjami dotyczącymi całego produktu. Brak czynszu, popytu rynkowego, składek właściciela, źródła okna czasowego lub pomiarów maszyny docelowej ogranicza odpowiedni wniosek. Nie podstawiaj zera ani nie obiecuj dokładności empirycznej.
- **Utrata pokrycia źródeł** to główne ryzyko migracji. KTD4 i przegląd fragmentów źródłowych chronią mechanizmy kontrolne ukryte poza numerowanymi AC, w tym obowiązki dotyczące późniejszych funkcji. Sprzeczne aktualne komentarze odnotuj do rozstrzygnięcia przy właściwych zadaniach; same archiwalne formuły nie tworzą konfliktu.
- **Rozbieżność wskazań wiążącego źródła** dotyka agentów i opiekunów w całym repozytorium. U8 musi uzgodnić obowiązujące wskazania źródeł i nieaktualne twierdzenia o 43 zgłoszeniach i wydaniach, nie przerabiając chronionych historycznych artefaktów CE na nowe kontrakty.

<a id="sources-and-existing-patterns"></a>

### Źródła i dotychczasowe wzorce

Korzystaj z `docs/specification-style.md` przy opisie pojedynczych reguł zachowania po polsku i typów relacji, z `docs/domain/glossary.md` przy rozróżnianiu pojęć, z `docs/reference-examples.md` jako źródła wzorcowych wyników liczbowych, a z `docs/workforce-planning.md` przy ustalaniu dotychczasowych obowiązków dotyczących personelu. `docs/design-system.md` i `docs/engineering-assurance.md` nadal określają właściwe im zasady. `AGENTS.md`, `docs/index.md` i dostarczony `docs/product-plan.md` to pliki docelowe integracji.

Dostarczony pakiet dowodów migracji nosi nazwę `spec-library-migration-20261121` i zawiera `approved-scope.md`, `baseline.json` oraz `issues/NN.md`. Jego zewnętrzna tymczasowa lokalizacja jest informacją wejściową przekazaną przez zlecającego, a nie przenośnym odnośnikiem w repozytorium. U1 tworzy trwałe lokalne archiwum źródeł przed rozpoczęciem równoległych prac zależnych od tych materiałów. Historyczne adresy URL GitHuba nadal dokumentują pochodzenie ustaleń, ale nie są bieżącym źródłem wymagań ani stanu zadań. Wcześniejsze plany o węższym zakresie nie są źródłami dla tej szerszej migracji.

---

<a id="implementation-units"></a>

## Pakiety prac

<a id="u1-establish-conventions-and-durable-source-baseline"></a>

### U1. Ustalenie konwencji i trwałe utrwalenie stanu źródeł

**Cel:** Przed rozpoczęciem równoległych prac zapewnij każdemu autorowi stabilne granice odpowiedzialności i ten sam kompletny materiał historyczny.

**Wymagania:** R2–R6, R11, R13, R14; KTD1, KTD2, KTD4.

**Zależności:** Brak. Potwierdź, że gałąź `docs/repository-spec-library` opiera się na `5577440`, i zachowaj zarówno dostarczone prace, jak i te wyłączone z zakresu.

**Pliki na wyłączność:** `docs/specs/README.md`, `docs/specification-style.md`, `docs/migrations/spec-library/source-baseline.json`.

**Sposób realizacji:**
1. Zachowaj pełny dostarczony stan źródłowy i sprawdź integralność wykazu, treści zgłoszeń i komentarzy. Ustal również, czy metadane zrzutu wymagają noty o pochodzeniu w rejestrze.
2. Opublikuj rejestr, zarezerwowane ID, standard jakości opracowania, konwencje zadań i zależności oraz podział odpowiedzialności za wiążące ustalenia zgodnie z KTD1–KTD4.
3. Opublikuj przydział odpowiedzialności za wydzielenie fragmentów zgodny z procedurą sprawdzania pokrycia źródeł oraz konwencję przekazywania zadań z tymczasowymi oznaczeniami. Dla zgłoszeń dotyczących kilku obszarów zachowaj wyznaczonego odpowiedzialnego za wydzielenie fragmentów i jawnie wskaż ich odbiorców.

**Uwaga dotycząca realizacji:** Zakończ uzgadnianie wspólnych konwencji przed rozpoczęciem prac grup o rozłącznych zakresach. Zlecający może później zapisać ten etap w commicie, jeśli ma upoważnienie; bieżące planowanie nie wykonuje operacji zapisu w Git.

**Scenariusze do opisania:**
- Wykaz zawiera dokładnie 50 oczekiwanych ID zgłoszeń i pełne oryginalne treści komentarzy. Każdy brakujący lub ucięty zapis uniemożliwia przyjęcie stanu źródłowego.
- Powtarzające się lokalne `REQ-01` prowadzi za pomocą klucza źródłowego do jednoznacznego miejsca docelowego; nienumerowana reguła koperty zdarzenia również otrzymuje klucz źródłowy.
- Współautor potrafi wskazać jedyne wiążące źródło każdej ze wspólnych reguł procesu, zapasów i kosztów oraz odróżnić warunek wstępny zadania od danych wejściowych kontraktu.

**Weryfikacja:** Treść i skróty w archiwum źródeł zgadzają się ze zrzutem, konwencje pozwalają rozpoznać wszystkie nadane identyfikatory, a różnice dotyczą wyłącznie przydzielonych plików.

<a id="u2-author-recipes-and-observed-production-contracts"></a>

### U2. Opracowanie kontraktów receptur i ewidencji rzeczywistej produkcji

**Cel:** Zachowaj zachowanie receptur, katalogu i skalowania oraz pełny cykl życia zapisów rzeczywistej produkcji, nie utożsamiając obserwacji z planami ani hipotetycznymi przebiegami.

**Wymagania:** R2–R5, R8, R11, R13; KTD1, KTD2.

**Zależności:** U1.

**Pliki na wyłączność:** `docs/specs/recipes.md`, `docs/specs/production-records.md`. Pakiety robocze na wyłączność: `u2-coverage.md`, `u2-tasks.md` w tymczasowym obszarze pracy wykonawcy; nie dodawaj materiałów roboczych do commitu.

**Sposób realizacji:**
1. Przeczytaj w całości przydzielone treści i komentarze #3/#14/#15/#17/#18/#19/#34–#37 oraz materiały obszarów, które z nich korzystają. Przed przeredagowaniem wydziel fragmenty źródłowe.
2. Opracuj REC i EVT, odsyłając w kwestiach wspólnych reguł do zarezerwowanych wymagań PRC/STK/ECO. Zachowaj kompletne warianty, niezmienny skład, widoczność mas używanych do obliczania procentów piekarskich, tożsamość aktora i źródła, atomowe przejścia, historię korekt, faktyczne przekazania i zajęcie zasobów oraz błędy rejestratora.
3. Przekaż propozycje zadań projektowych, powiązania wskazujące wpływ DEC-001/DEC-002 i dowody pokrycia fragmentów źródłowych. Jawne wymagania co do docelowego stosu zachowaj jako ograniczenia przyszłych zadań, zamiast zmieniać obecny stos.

**Scenariusze do opisania:**
- 4 000 g / 5 sztuk daje 800 g; ustawienia wstępne dają 8/12/16/24 kg; przejście 10 -> 30 -> 10 jest stabilne, a sprzeczna wartość 750 g nie zmienia po cichu receptury.
- 1 kg zakwasu o hydracji 100% wnosi 0,5 kg mąki, liczone tylko raz; przy nieznanym składzie nie da się podać dokładnych procentów. Późniejsze zmiany składnika nie mogą zmienić opublikowanej v1.
- Dziesięć minut pracy jednej osoby i dwadzieścia minut pracy dwóch osób daje 50 osobominut; składanie ciasta podczas pasywnej fermentacji nie kończy tej fazy.
- Ponowione polecenia nie powielają faktów, niedozwolone zapisy są odrzucane, a korekta unieważniająca późniejsze dane o ilościach lub zasobach jest atomowo odrzucana albo powoduje przeliczenie wszystkich prawidłowych zależności.
- Samo rozpoczęcie czynności nie dowodzi ani przekazania, ani zajęcia maszyny; hipotetyczne ograniczenie nie usuwa zaobserwowanego odstępstwa.

**Weryfikacja:** Rozliczono każdy przydzielony fragment źródłowy, odnośniki do źródeł wspólnych reguł działają po integracji, a proponowane zadania prawidłowo wskazują punkty wymagające otwartych decyzji.

<a id="u3-author-shared-execution-plans-and-workforce"></a>

### U3. Opracowanie wspólnych reguł wykonania, planów i organizacji pracy personelu

**Cel:** Ustal ograniczenia procesu do wielokrotnego wykorzystania i zachowaj rozróżnienie między zatwierdzeniem planu produkcji, dostępnością pracowników i indywidualną obecnością.

**Wymagania:** R2–R5, R7–R11; KTD1, KTD2.

**Zależności:** U1.

**Pliki na wyłączność:** `docs/specs/process-execution.md`, `docs/specs/production-plans.md`, `docs/specs/workforce.md`. Pliki robocze: `u3-coverage.md`, `u3-tasks.md`.

**Sposób realizacji:**
1. Wydziel wspólne ograniczenia z #7/#18/#30/#47, pełny zakres planowania z #33 i obowiązki dotyczące personelu z #26–#29/#38–#40, uwzględniając `docs/workforce-planning.md`.
2. Opracuj PRC/PLN/WRK, wyraźnie określając cykle życia i znaczenie granic między obszarami. Zachowaj wymogi równoczesnej obsady, wymaganych kwalifikacji, jednostek zdolności produkcyjnej, pracy pomocniczej, pracy przez północ i zatwierdzania przez człowieka.
3. Nadaj R10 moc wiążącą w PRC i określ, jak brak okien ogranicza wnioski, bez wymagania FER. Zachowaj obsługę 1–N osób, zastosowanie przepisów zależne od roli, przerwy, zmianę czasu (DST) i etapową integrację adapterów.

**Scenariusze do opisania:**
- Dwie równoczesne prace wymagające tego samego piekarza kolidują mimo późniejszych wolnych godzin; pasywna fermentacja nie zajmuje piekarza przez cały czas.
- Dwie jednoczesne partie po 12 sztuk (12 + 12) przekraczają pojemność pieca na 20 sztuk; nieznana pojemność jest niezweryfikowana, a nie nieograniczona.
- Obejmuje AE4. Oczekiwanie 45 minut narusza podane okno 30 minut; przy braku mającego zastosowanie okna wykonalność technologiczna pozostaje niezweryfikowana.
- Zatwierdzony plan v1 na 20 sztuk pozostaje źródłem dla odbiorców, dopóki v2 na 30 sztuk jest szkicem. Zatwierdzenie nie publikuje zmian pracowniczych ani nie wysyła zamówień zakupowych.
- Dla 1, 2 i 5 osób stosuje się jeden model. W nocnych przykładach zmiany czasu dla Europe/Warsaw rzeczywiście upływa 7 lub 9 godzin, a w zwykłe noce 8 godzin, przed odliczeniem przerw.
- Aby osiągnąć gotowość o 06:00 przy 30 minutach aktywnych, 60 pasywnych i kolejnych 15 aktywnych, trzeba zacząć o 04:15. Dla jednej osoby oznacza to 45 aktywnych osobominut; brak czasu pasywnego nie oznacza zera.

**Weryfikacja:** Fragmenty źródeł i obowiązki z dotychczasowego poradnika planowania personelu mają miejsca docelowe; przypisanie reguł do PRC zapobiega ich powielaniu w solverze, demonstracji i scenariuszu; propozycje zadań WRK odróżniają warunki rozpoczęcia, demonstracji i wydania.

<a id="u4-author-stock-sales-and-economics"></a>

### U4. Opracowanie zasad dotyczących zapasów, sprzedaży i ekonomiki

**Cel:** Określ wspólne reguły rozliczania ilości i pieniędzy dla rzeczywistych operacji i hipotetycznych scenariuszy, bez podwójnego liczenia ani nieuzasadnionych twierdzeń o powtarzalności.

**Wymagania:** R2–R5, R8, R9, R11; KTD1, KTD2.

**Zależności:** U1.

**Pliki na wyłączność:** `docs/specs/stock-inventory.md`, `docs/specs/sales-returns.md`, `docs/specs/economics-investment.md`. Pliki robocze: `u4-coverage.md`, `u4-tasks.md`.

**Sposób realizacji:**
1. Wydziel fragmenty #4/#5/#9/#35/#48–#50 oraz części #1/#12 dotyczące ekonomiki i zapasów. Zachowaj ceny historyczne, metodykę rozliczania energii, analizę kanałów, rabatów i strat, zmiany wersji MRP, FEFO i zatwierdzanie zakupów przez człowieka.
2. Umieść w STK bilans zapasów i rozróżnienie stanów fizycznego oraz zdatnego do sprzedaży. SAL określa ewidencję handlową i zwroty pieniędzy, odwołując się do STK. ECO odpowiada za alokację pracy i wszystkie wspólne rozróżnienia ekonomiczne.
3. Nadaj R9 moc wiążącą w ECO, przyjmując z STK kontrakt wejściowy dla stanów na granicach okresu. Określ, jak oceniać odtworzenie zapasów, zmiany zapasów i gotówki oraz przypisaną pracę poza tygodniem, nie narzucając identycznego stanu końcowego i początkowego ani pełnej symulacji miesięcznej.

**Scenariusze do opisania:**
- 10 sztuk na początku + 20 wyprodukowanych - 15 sprzedanych brutto = 15 sztuk. Fizyczne przyjęcie dwóch zwrotów niezdatnych do sprzedaży daje stan fizyczny 17 i stan zdatny do sprzedaży 15. Ich spisanie na straty jednokrotnie przywraca stan fizyczny do 15. Sam zwrot pieniędzy nie powoduje ruchu zapasów.
- 20 kg - 19,5 kg zużycia - 0,5 kg straty = 0; późniejszego dodatkowego pobrania nie uzasadnia żaden znany zapas. Nie wymyśla się nieznanego przelicznika kilogramów na sztuki.
- Wspólne 30 minut podzielone w proporcji 50/50 daje 15 + 15 osobominut i nie dolicza drugiego kosztu obecności. Bez podziału nie ma dokładnej kalkulacji kosztu.
- Cena 20, koszt zmienny 10 i budżet kosztów stałych oraz właściciela 24 000 PLN wymagają sprzedaży 2 400 sztuk i przychodu 48 000 PLN. Zdolność wytworzenia 2 200 gotowych sztuk nie wystarcza do realizacji planu i nie dowodzi istnienia popytu.
- 40 000 - 30 000 - 2 000 założonych obciążeń właściciela - 6 000 dochodu właściciela = 2 000 nadwyżki; 120 000 / 2 000 = 60 miesięcy. Przy wpływach 35 000 nadwyżka wynosi -3 000 i nie można potwierdzić skończonego okresu zwrotu.
- Obejmuje AE3. Zużycie netto początkowej produkcji w toku bez jej odtworzenia wyklucza potwierdzenie powtarzalności. Różne, udokumentowane stany na granicach okresu mogą ją uzasadniać, jeśli rozliczono odtworzenie i pracę. Kalendarza z 22 dniami sprzedaży nie można po cichu przeliczyć na 20 dni.

**Weryfikacja:** W przykładach liczbowych zgadzają się jednostki i podstawy kosztów, żadnej nieznanej ceny nie zastąpiono zerem, a przypisania fragmentów źródłowych obejmują zarówno zakres operacyjny, jak i inwestycyjny.

<a id="u5-author-hypothetical-scenarios-and-mapdemo"></a>

### U5. Opracowanie scenariuszy hipotetycznych, mapy i demonstracji

**Cel:** Opisz izolowane przebiegi inwestycyjne i porównawcze oraz sposób wykorzystania ich wyników w prezentacji i demonstracji, bez wprowadzania kolejnego modelu produkcji.

**Wymagania:** R2–R5, R7–R10; KTD1, KTD2.

**Zależności:** U1.

**Pliki na wyłączność:** `docs/specs/scenarios-comparison.md`, `docs/specs/flow-map-demo.md`. Pliki robocze: `u5-coverage.md`, `u5-tasks.md`.

**Sposób realizacji:**
1. Wydziel fragmenty #1/#45–#51, części scenariuszowe #12, #30–#32/#41–#43 oraz kontrakt R/A/F/AE z dostarczonego planu produktu. Korzystaj z PRC/STK/ECO/EVT zamiast ponownie formułować ich reguły.
2. Zachowaj informacje o źródle, skali i maszynie, zapisywanie i ponowne otwieranie wariantów, powtarzalność i izolację, ograniczenia wniosków oraz różnicę między badaną kolejnością a optimum globalnym.
3. Zachowaj sterowanie danymi testowymi i demonstracją, równoważność projekcji, jeden mechanizm renderowania i jedną listę, rozgałęziony przykład z ośmioma etapami i dwiema partiami, odrębny układ prezentacji, obsługę urządzeń mobilnych, klawiatury i ograniczonego ruchu, obsługę nieaktualnych źródeł oraz agregaty bez duplikatów.
4. Zaproponuj osobne wyniki zadań dla spójnego MVP-1 i rozszerzonego MVP-2 zgodnie z R7, obok opcjonalnej realizacji mapy i demonstracji.

**Scenariusze do opisania:**
- Godziny właściciela i sprzedawcy pozostają widoczne oddzielnie. 5 x 8 = 40 godzin i 7 x 12 = 84 godziny to dane o dostępności, a nie równoważne nakazy pracy.
- Pomiar wykonany przez dwie osoby na innym sprzęcie pozostaje dowodem w określonym kontekście. Nie można go automatycznie podzielić przez dwa i uznać za czas pracy jednej osoby na maszynie docelowej.
- Identyczne dane wejściowe dają powtarzalne wyniki i nie zmieniają rzeczywistych receptur, partii, zapasów ani zmian pracowniczych. Przesunięcie węzła mapy nie zmienia czasu ani ilości.
- Po czterech godzinach fermentacji dane pozostają aktualne mimo braku zdarzeń, jeśli kontrole źródła kończą się pomyślnie. Awaria źródła jest widoczna, a ponowne połączenie nie powiela przekazań. Wstrzymany czas wirtualny nie oznacza awarii źródła danych bieżących.
- Brak czynszu, okna przydatności lub oceny powtarzalności ogranicza odpowiedni wniosek finansowy lub technologiczny; nie ukrywa prawidłowych wyników częściowych ani nie dowodzi popytu.
- Dane testowe potwierdzają zachowanie mechanizmu renderowania i demonstracji, a nie rzeczywiste ilości czy zajęcie zasobów, rozwiązanie kwestii kolejności w strumieniu ani dokładność modelu biznesowego.

**Weryfikacja:** Wszystkie inwestycyjne R1–R32/F1–F4/AE1–AE11 mają miejsca docelowe uwzględniające ich kontekst, mapa i demonstracja nie przejmują mechanizmu obliczeń ekonomicznych, a rejestrator nie jest obowiązkowym warunkiem wstępnym scenariusza.

<a id="u6-author-independent-follow-on-capabilities"></a>

### U6. Opracowanie niezależnych funkcji przewidzianych na później

**Cel:** Opisz każdą zaakceptowaną późniejszą funkcję równie szczegółowo i sprawdzalnie pod względem biznesowym jak najbliższe wydanie, nie łącząc ich w jeden wielki warunek dalszych prac.

**Wymagania:** R2–R5, R7, R13; KTD1, KTD2.

**Zależności:** U1.

**Pliki na wyłączność:** `docs/specs/demand.md`, `docs/specs/optimization.md`, `docs/specs/fermentation.md`, `docs/specs/quality-monitoring.md`, `docs/specs/b2b-orders.md`, `docs/specs/owner-assistant.md`. Pliki robocze: `u6-coverage.md`, `u6-tasks.md`.

**Sposób realizacji:**
1. Przeczytaj pełną treść i komentarze #6–#8/#10–#12 oraz wskazane tam reguły integracji. Rozpisz ogólnie zdefiniowane, zaakceptowane wyniki na pojedyncze warunki i kryteria akceptacji, bez wymyślania zasad produktu.
2. Opracuj niezależne specyfikacje DEM/OPT/FER/QLT/B2B/AST według tej samej listy kontrolnej R5. Jeśli brak informacji zmienia zachowanie, nazwij decyzję potrzebną w zadaniu, którego dotyczy. Samo dodanie szablonu nie czyni niejasnego epiku gotowym do realizacji.
3. Zachowaj mechanizmy kontrolne właściwe poszczególnym źródłom: ocenę bez przecieku danych, powrót do modelu bazowego, harmonogramowanie za pomocą solvera zamiast LLM, niepewność prognozy fermentacji i weryfikację przez piekarza, obsługę awarii czujników, sieci i kalibracji, decyzje człowieka o bezpieczeństwie żywności, ochronę potwierdzonych zamówień, maskowanie danych dla AI i zatwierdzanie przez człowieka.
4. Oddziel warianty rozwoju od koordynacji działań asystenta. SCN/ECO określają wspólne reguły scenariuszy i obliczeń finansowych, natomiast AST odpowiada za pytania, źródła i uprawnienia. Szerszy zakres przepływów pieniężnych i niepewności związanej z rozwojem zachowaj jako późniejsze zadania, a nie nowy warunek wstępny dla miesiąca otwarcia.

**Scenariusze do opisania:**
- Sprzedaży ograniczonej brakiem towaru nie uznaje się za pełny popyt. Walidacja w kolejnych oknach czasowych wyklucza dane z przyszłości, a jeśli nie wykazano przewagi proponowanego rozwiązania, zachowuje się zachowanie modelu bazowego.
- Ręcznie przygotowany, zatwierdzony plan i dane o dostępności mogą zasilać CAPP w ograniczonym zakresie bez B2B/#29. Proponowane zmiany nie publikują po cichu zmian pracowniczych ani nie zmniejszają potwierdzonych zamówień.
- Prognoza fermentacji przy niedostatecznym kontekście ujawnia niepewność. Temperatura w komorze opóźnionego rozrostu wyższa od planowanej powoduje alarm, a nie automatyczne potwierdzenie bezpieczeństwa żywności.
- Utratę sygnału czujnika lub połączenia sieciowego oraz nieprawidłowy pomiar można odróżnić od dopuszczalnej temperatury. Działania korygujące wskazują odpowiedzialną osobę, obowiązującą procedurę i wymagane dowody.
- Szkic zamówienia B2B umożliwia ręczną weryfikację bez adapterów optymalizacji, wskazuje brak weryfikacji zdolności produkcyjnej i zachowuje historię anulowań i duplikatów aż do wysyłki.
- W odpowiedziach na trzy pytania operacyjne asystent podaje dane, datę i założenia. Odmowa dostępu do danych wrażliwych pozostaje w mocy, a tekst wygenerowany przez LLM nie stanowi obliczenia finansowego ani upoważnienia do zmiany cen, zamówień czy harmonogramów.

**Weryfikacja:** Każda źródłowa pozycja TODO, każdy obowiązek KPI/DoD i każdy istotny mechanizm kontrolny mają miejsce docelowe lub uzasadnione scalenie. Specyfikacje późniejszych funkcji nie są pustymi zapowiedziami, a dokładności empirycznej nie deklaruje się bez dowodów, których mają dostarczyć przyszłe prace.

<a id="u7-integrate-portfolio-task-dag-and-migration-proof"></a>

### U7. Integracja portfela, grafu zależności zadań i dowodów migracji

**Cel:** Umożliw korzystanie z biblioteki przy realizacji prac dzięki jednemu przeglądowi wydań, lokalnym zadaniom i pełnemu pokryciu wszystkich źródeł.

**Wymagania:** R1–R12; KTD3–KTD5.

**Zależności:** U2–U6, w tym przyjęte pakiety fragmentów źródłowych i zadań.

**Pliki na wyłączność:** `docs/product-plan.md`; wszystkie czternaście plików projektowych wymienionych w sekcji o układzie projektów; `docs/projects/README.md`; `docs/decisions.md`; `docs/migrations/spec-library/coverage.md`, `docs/migrations/spec-library/retirement.md`, `docs/migrations/spec-library/verification.md`.

**Sposób realizacji:**
1. Wydziel fragmenty #1/#2/#13/#16/#20–#25 oraz wszystkie nieprzydzielone komentarze wspólne i źródłowe. Uzgodnij projekt z aktualnymi ustaleniami zamiast zachowywać nieaktualne twierdzenia o 43 zgłoszeniach, braku zgłoszeń MVP-2 ("no MVP-2 issues") lub obowiązku wdrożenia w pierwszej kolejności rejestratora.
2. Włącz pakiety do lokalnych zadań o określonym zakresie i do portfela zgodnie z KTD3. Prace architektoniczne i migracyjne z #13/#16, obowiązki dotyczące modelu danych z #2 i wszystkie mechanizmy kontrolne realizacji dobrane do ryzyka zachowaj jako przyszłe zadania z odpowiednimi wymaganiami dowodowymi.
3. Przenieś DEC-001/DEC-002, wymieniając dokładne kanoniczne ID i zadania, których dotyczą. Wskaż jawnie, że wyznaczenie osób odpowiedzialnych za te decyzje nadal należy do właściciela repozytorium.
4. Scal rejestr i porównaj każdy fragment źródłowy z kanoniczną treścią lub zadaniami. Zapisz zatwierdzone zastąpienia etykiet wydań i powtarzalnych formuł wraz z uzasadnieniem. Źródła dotyczące kilku obszarów rozlicz dokładnie raz.
5. Udokumentuj należącą do zlecającego procedurę wycofania zgłoszeń z R12 i odnośniki do materiałów zastępczych dla każdego zgłoszenia, pozostawiając operacje zdalne do wykonania. W pakiecie integracyjnym zarezerwuj dokładne kotwice mechanizmów kontrolnych, które ma utworzyć U8. W zapisie weryfikacji dokumentacji podaj tylko faktycznie przeprowadzone kontrole.

**Scenariusze do opisania:**
- Obejmuje AE1, AE2. Każde dawne ID prowadzi do celu, przy podziale źródła wskazano wszystkich odpowiedzialnych, a rzeczywiste zależności blokujące tworzą graf acykliczny. Opcjonalne adaptery i odwołania do kontraktów mogą wskazywać na siebie nawzajem bez blokowania zadań.
- MVP-1 obejmuje spójny przebieg z danymi pozyskanymi ręcznie, a MVP-2 rozszerza go o realistyczną produkcję mieszanego asortymentu. OBS, pełny CAPP, POS, prognozowanie popytu i FER nie są automatycznie warunkami dopuszczenia.
- Każdy zapis #1–#43/#45–#51 i każde inwestycyjne R/A/F/AE mają miejsce docelowe lub uzasadnione rozstrzygnięcie. Brak nienumerowanego mechanizmu kontrolnego podważa dowód kompletności nawet wtedy, gdy wykaz zawiera wszystkie 50 ID zgłoszeń.
- Przyszłe zadania bez dowodów implementacji pozostają w stanie `not-started` lub wskazują konkretną blokadę. Gotowa dokumentacja nigdy nie oznacza ukończenia funkcji.
- Obejmuje AE5. Przed scaleniem wycofanie zgłoszeń pozostaje do wykonania, a treść noty zamykającej mówi o przeniesieniu wymagań i ewidencji realizacji, nie o wdrożeniu funkcji.

**Weryfikacja:** Istniejące odwołania do projektów, specyfikacji i decyzji działają, graf zależności blokujących nie ma cykli, rozstrzygnięcia we wszystkich wierszach pokrycia przeszły przegląd, a stan projektów i dowody są zgodne z faktami. Odnośniki do mechanizmów kontrolnych czekających na U8 figurują jako zarezerwowane cele, nie jako działające odnośniki. Pełne potwierdzenie poprawności odwołań i końcowa akceptacja zapisu weryfikacji następują po przekazaniu przez U8 wyników zmiany ścieżek do wiążących źródeł.

<a id="u8-switch-authority-routes-and-verify-the-assembled-repository"></a>

### U8. Zmiana ścieżek do wiążących źródeł i weryfikacja repozytorium po integracji

**Cel:** Uczyń lokalną bibliotekę punktem wyjścia do bieżącej pracy, zachowując zasady techniczne, historyczne artefakty i prace wyłączone z zakresu.

**Wymagania:** R1–R6, R11–R14; KTD5.

**Zależności:** U7.

**Pliki na wyłączność:** `AGENTS.md`, `docs/index.md`, `docs/domain/glossary.md`, `docs/reference-examples.md`, `docs/workforce-planning.md`, `docs/design-system.md`, `docs/engineering-assurance.md`, `.github/ISSUE_TEMPLATE/implementation.md`.

**Sposób realizacji:**
1. Zmień bieżącą ścieżkę lektury na: portfel -> lokalne zadanie o określonym zakresie -> kanoniczna specyfikacja, decyzja lub zasady. Szablon GitHuba ma kierować nowe prace do zadań w repozytorium, a nie ustanawiać drugą aktywną ewidencję.
2. Skieruj odwołania ze słownika i przykładów do kanonicznych ID. Zachowaj pomocniczą rolę tych materiałów. Po przypisaniu każdego zachowanego obowiązku do WRK lub do odpowiedniej wspólnej specyfikacji zastąp powielone reguły w dawnym poradniku planowania pracy krótkim odnośnikiem, dzięki któremu dotychczasowa ścieżka dostępu nadal będzie działać.
3. Zachowaj odpowiedzialność za zasady oraz istotne mechanizmy kontrolne z #20–#25. Utwórz dokładnie te stabilne kotwice mechanizmów kontrolnych, które zarezerwowano w pakiecie integracyjnym U7. Uzgodnij dawne odwołania do etapów według ich zastosowania do danych i ryzyka, nie zakładając, że "M1" nadal oznacza MVP-1 rozpoczynające się od rejestratora.
4. Sprawdź rozróżnienie między bieżącym utrzymaniem a wytycznymi co do przyszłego stosu docelowego, nie zmieniając zależności ani nie wybierając wersji. Śledzone artefakty CE zachowaj jako zapis historii, zamiast przerabiać ich dawne wskazania wiążących źródeł.
5. Przeprowadź kontrole zintegrowanej dokumentacji i zaktualizuj zapis weryfikacji U7 przez jawne przekazanie wyników integracji. U8 zgłasza wyniki osobie odpowiedzialnej za U7 zamiast edytować ten sam plik równolegle.

**Scenariusze do opisania:**
- Z AGENTS lub indeksu można przejść do lokalnego zadania o określonym zakresie i jednego wiążącego źródła reguły bez pobierania historii zgłoszeń. Historyczne odnośniki do GitHuba wyraźnie wskazują pochodzenie ustaleń.
- Wszystkie odwołania do REQ/AC w przykładach i kotwice mechanizmów kontrolnych działają, w tym w przykładach zmiany czasu, skalowania, zwrotów, korekt i alokacji.
- Bieżące wytyczne nie wskazują już zgłoszeń jako wiążącego źródła ani nie uznają zestawu 43 zgłoszeń za kompletny. Historyczne artefakty CE pozostają nienaruszone i nie są traktowane jako obecnie wiążące.
- Celowo nieobecny plan o węższym zakresie nadal jest nieobecny, HTML z pomysłami pozostaje niezmieniony, a pliki aplikacji, narzędzi, zależności i CI nie zawierają zmian.

**Weryfikacja:** Spełniono cały kontrakt weryfikacyjny, a końcowy przegląd różnic potwierdza zgodność z listą dozwolonych zmian ograniczoną do dokumentacji. Nie przedstawia się testów ani kompilacji aplikacji jako wykonanych w ramach tej migracji.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

Poniższe kontrole dokumentów są przeznaczone do późniejszej realizacji planu; nie są to testy wykonane podczas planowania. Polecenia repozytorium `npm run test` i `npm run build` sprawdzają kod produktu, a ich wyniki nie są wymaganym dowodem dla zmiany ograniczonej do tekstu i danych. Plan nie ustanawia żadnego zainstalowanego walidatora dokumentacji ani polecenia `release:validate`.

| Kontrola | Wymagany dowód | Warunek niepowodzenia |
|---|---|---|
| Integralność źródeł | Dokładny zbiór 50 ID, kompletność treści zgłoszeń i komentarzy, zapisane skróty i metadane identyfikacyjne sprawdzone względem dostarczonego stanu źródłowego | Brakująca lub ucięta treść zgłoszenia albo komentarza, nieodnotowana poprawka lub błędna rola źródła |
| Pokrycie fragmentów | Porównanie każdego pełnego fragmentu źródła z dokładnym kanonicznym REQ/AC, zadaniem, mechanizmem kontrolnym albo uzasadnionym rozstrzygnięciem; uwzględnienie poprawek z zatwierdzonego zakresu i przypisań R/A/F/AE z projektu planu | Liczba ID się zgadza, ale utracono znaczenie, mechanizm kontrolny, przykład lub zależność |
| Jakość specyfikacji | Zastosowanie R5 do wszystkich szesnastu specyfikacji, również późniejszych funkcji, z porównaniem ze źródłami i konkretnymi wynikami | Epik wypełniony jedynie szablonem, wymyślona zasada, pominięty przypadek uprawnień, błędu lub cyklu życia albo niespójny poziom szczegółowości |
| Stabilne odwołania | Sprawdzenie wszystkich odnośników do lokalnych plików Markdown i ich fragmentów, pełnych ID, pokrycia zadań i skutków decyzji; zachowanie dotychczasowych punktów wejścia | Niedziałająca kotwica, powielone lub ponownie wykorzystane ID, przypisanie źródła bez celu albo sprzeczna odpowiedzialność |
| Walidacja zależności | Zbudowanie grafu warunków wstępnych zadań wyłącznie z krawędzi typu implementation-prerequisite; sprawdzenie istnienia celów, zakresu, fazy i acykliczności; przegląd klasyfikacji relacji nadrzędnych, wejść, adapterów i warunków dopuszczenia | Cykl, cały epik uznany bez rozróżnienia za przeszkodę, demonstracja syntetyczna uznana za dowód działania na żywo lub przywrócona zależność od rejestratora |
| Wzorcowe wyniki liczbowe | Niezależne przeliczenie przykładów U2–U5 z jawnymi jednostkami, danymi wejściowymi i założeniami; porównanie z kanonicznymi AC | Niezgodność rachunkowa, podwójne liczenie mąki, pracy lub zwrotów, ukryte założenie czterotygodniowego miesiąca, skończony okres zwrotu bez uzasadnienia |
| Warunki ważności wniosków scenariusza | Porównanie stanów początkowych i końcowych WIP i zapasów, odtworzenia zapasów, przypisanej pracy poza tygodniem i podanych okien przydatności półproduktów z zastrzeżeniami do wyników | Wniosek o powtarzalności oparty na zużywaniu zapasów lub wniosek o wykonalności technologicznej oparty na założeniu nieograniczonego, choć nieznanego, czasu oczekiwania |
| Wiążące źródła i stan realizacji | Przejście ścieżki AGENTS/indeks/zadanie/specyfikacja i sprawdzenie wszystkich zmiennych deklaracji o stanie produktu i zadań | GitHub pozostaje aktywną ewidencją, zasady uchodzą za dowód ich egzekwowania lub gotowość dokumentacji za dostarczenie funkcji |
| Chroniony zakres | Porównanie końcowych zmienionych ścieżek i początkowego stanu prac użytkownika z R13/R14 | Edycja aplikacji, narzędzi lub CI, utrata śledzonego artefaktu CE, modyfikacja wyłączonego HTML, przywrócenie usuniętego planu lub niezwiązany commit planistyczny |
| Warunek wycofania zgłoszeń | Lokalna weryfikacja oczekującego przekazania prac i odnośników do dokumentów zastępczych; po scaleniu zlecający sprawdza działanie odnośników na gałęzi domyślnej i ewentualne zmiany w źródłach | Jakikolwiek zapis na GitHubie przed scaleniem lub uznanie zamknięcia czy scalenia za wykonane bez potwierdzenia |

Tymczasowe walidatory mogą analizować ID, lokalne kotwice, krawędzie grafu i klucze pokrycia. Ich kod i wyniki przechowuj w roboczym obszarze wykonawcy. Opisz ich ograniczenia, a do commitu dodaj jedynie trwałe podsumowanie weryfikacji. Nadal konieczne jest ręczne porównanie znaczenia: analizator nie dowiedzie, że przeredagowana reguła biznesowa zachowała wszystkie zastrzeżenia. Nie trzeba dodawać do repozytorium nowej infrastruktury testowej.

Każdy zespół autorski przekazuje wykaz przydzielonych mu na wyłączność plików, przejrzane fragmenty źródeł, wiersze przypisań, proponowany podział zadań, nierozstrzygnięte decyzje oraz wyniki przykładów liczbowych i przypadków brzegowych. Osoba odpowiedzialna za integrację przyjmuje pakiet lub zwraca go do poprawy przed uznaniem zbiorczych kontroli za zakończone. Po zintegrowaniu odwołań wykonaj jedną końcową kontrolę odnośników i grafu zależności oraz sprawdź pozostałe luki znaczeniowe zamiast powtarzać zestawy testów produktu.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Wynikiem U1–U8 jest szesnaście zarejestrowanych, równie kompletnych specyfikacji funkcji, zachowanie odpowiedzialności dotychczasowych dokumentów za zasady, jeden przegląd portfela oraz ewidencja projektów i zadań o określonych granicach w repozytorium.
- Dla każdego zgłoszenia źródłowego, istotnego fragmentu, dawnego ID i mechanizmu kontrolnego sprawdzono powiązanie z wynikiem migracji. Zmiana etykiety wydania nie powoduje utraty żadnej zaakceptowanej funkcji operacyjnej ani rozwojowej.
- Spójny MVP-1 i rozszerzony MVP-2 uwzględniają R7–R10 jako wiążące wymagania, w tym jawnie wskazują wyniki częściowe lub niezweryfikowane w razie braku danych.
- Każda ze wspólnych reguł procesu, zapasów i kosztów ma jedno wiążące źródło. Rzeczywista obserwacja, zatwierdzony plan, hipotetyczne wykonanie, anonimowy nakład pracy i indywidualna obecność zachowują odrębne znaczenie jako źródła informacji oraz odrębne cykle życia.
- DEC-001/DEC-002 pozostają otwarte, a ich wpływ jest dokładnie określony. Można przyjąć lokalną dokumentację, choć przyszłe zadania wdrożeniowe, których te decyzje dotyczą, pozostają zablokowane.
- Wszystkie mające zastosowanie kontrole dokumentacji zakończyły się pomyślnie, a faktyczne dowody i ograniczenia zostały zapisane. Z tej migracji nie wywodzi się dokładności działania aplikacji, zgodności z przepisami, wdrożenia mechanizmów kontrolnych ani ukończenia produktu.
- Bieżące instrukcje dla agentów, indeks, szablon i materiały referencyjne prowadzą do lokalnych źródeł wiążących ustaleń. Zgodnie z R14 chronione artefakty CE i wyłączony HTML pozostają nienaruszone, a dawny plan nadal jest celowo nieobecny.
- Usuń z proponowanych zmian porzucone warianty robocze i tymczasowe artefakty walidacji. Zachowaj jedynie przewidziane wyniki prac w repozytorium i historyczne materiały źródłowe.
- Dostarczony PR, jeśli zostanie osobno autoryzowany, obejmuje wyłącznie prace przewidziane w tej migracji. Scalenie i wycofanie zgłoszeń zgodnie z R12 pozostają jawnymi, oczekującymi obowiązkami zlecającego do czasu wykonania autoryzowanych działań i uzyskania potwierdzeń. Nie przeszkadza to w przyjęciu lokalnie opracowanej migracji ani w dostarczeniu jej w PR.
