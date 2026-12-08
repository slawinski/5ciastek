---
title: Ręczne przyjmowanie zamówień B2B — plan
type: feat
date: 2026-12-03
deepened: 2026-12-03
artifact_contract: ce-unified-plan/v1
product_contract_source: repository-task
execution: code
task: TASK-B2B-001
base_commit: 58c07df79744d9fb0c172f4eba1e24fc3e9af44d
---

<a id="manual-b2b-order-intake---plan"></a>

# Ręczne przyjmowanie zamówień B2B — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Operator przyjmuje ręczne zamówienie B2B, sprawdza jego warunki i ponownie odczytuje jednoznaczne zobowiązanie potwierdzone przez uprawnioną osobę.
- **Środki:** Formularze przyjęcia zamówienia i warunków umowy z określonymi typami pól, niezmienny zapis weryfikacji i jawne potwierdzenie utrwalane przez istniejącą usługę korzystającą z SQLite (KTD1–KTD6).
- **Źródła rozstrzygnięć:** `docs/product-plan.md` → `docs/projects/b2b-orders.md#task-b2b-001` → `docs/specs/b2b-orders.md` i właściwe kontrakty REC/STK → `docs/decisions.md` oraz zasady zapewnienia jakości, bezpieczeństwa i projektowania. Plan określa zakres implementacji; o regułach biznesowych nadal rozstrzygają właściwe dokumenty źródłowe, a stan realizacji odnotowuje się wyłącznie w sekcji zadania.
- **Tryb realizacji:** Implementacja na danych syntetycznych i lokalna weryfikacja, następnie niezależny przegląd. Sam dokument nie upoważnia do implementacji, utworzenia commitu, wysłania zmian ani wydania. Wykonawca potrzebuje odrębnego upoważnienia; o dostarczeniu i scaleniu zmian decyduje zlecający.
- **Warunki zatrzymania:** Wstrzymaj proponowane rozszerzenie, jeśli obejmuje automatyczne rozpoznawanie tożsamości zamówień między kanałami (DEC-004), cykl życia po realizacji (DEC-005), użycie rzeczywistych danych klientów lub danych handlowych bez dowodów wymaganych przez R9 albo jeśli nie można wykazać atomowości operacji w rzeczywistej bazie. Nie blokuje to odizolowanej implementacji na danych syntetycznych.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Opis

Administrator przyjmuje formularz lub ręcznie przepisuje wklejoną treść źródłową do szkicu, zapisuje weryfikację umowy i zdolności, a następnie jawnie potwierdza wskazaną wersję.
Historia pokazuje oddzielnie szkic, wynik weryfikacji i potwierdzenie, także po ponowieniu lub odtworzeniu bazy.

<a id="problem-frame"></a>

### Opis problemu

Ręczne zamówienia gastronomii i hurtu wymagają sprawdzenia klienta, pozycji i warunków umowy przed powstaniem zobowiązania.
Samo przepisanie wiadomości nie dowodzi poprawności ceny, ilości ani możliwości dostawy.
Brak zintegrowanych danych o ludziach, produkcji lub surowcach nie powinien uniemożliwiać obsługi ręcznej, ale nie może wyglądać jak potwierdzona zdolność.

<a id="requirements"></a>

### Wymagania

**Przyjęcie i warunki**

- R1. System musi umożliwić zapis szkicu z rzeczywistych pól formularza oraz z ręcznie przepisanej, wklejonej treści e-maila lub innego źródła, zachowując wskazane pochodzenie. Zapis szkicu nie potwierdza zamówienia. Źródło: B2B-REQ-001/003; B2B-AC-001.
- R2. Przed potwierdzeniem system musi sprawdzić kontrahenta i kontakt, termin ze strefą, SKU, jednostki, ilości, cenę z podstawą netto/brutto, MOQ i okres obowiązywania względem jawnych warunków właściwej umowy. Błędy pozostają przypisane do pól i pozycji; brak warunków nie daje wartości domyślnych. Źródło: B2B-REQ-002; B2B-AC-002; REC-REQ-001; STK-REQ-001.
- R3. System musi zachować niezmienne dane każdej zapisanej wersji szkicu oraz wynik, zakres, autora i czas jej weryfikacji. Zmiana istotnych danych szkicu wymaga weryfikacji nowej wersji. Źródło: B2B-REQ-003 i sekcja dotycząca cyklu życia i niezmienników (Lifecycle-and-invariants).

**Zdolność i zobowiązanie**

- R4. System musi pokazać odrębne wyniki ręcznego sprawdzenia WRK, OPT i STK ze źródłem, datą, wersją i zakresem. Brak, błąd, nieaktualność lub niezweryfikowane źródło pozostawia „wykonalność niezweryfikowana” i wymaga zapisanej decyzji uprawnionej osoby. Źródło: B2B-REQ-004; ręczna część B2B-AC-003.
- R5. System musi ostrzec o udokumentowanym ograniczeniu nowych ilości i zachować dotychczasowe potwierdzone zobowiązania. Nie może redukować ich automatycznie ani przedstawiać ręcznej decyzji jako wyniku solvera. Źródło: B2B-REQ-005; B2B-AC-004.
- R6. Potwierdzenie musi być osobnym, jawnym działaniem uprawnionej osoby odnoszącym się do zapisanej wersji i jej weryfikacji. Odmowa, przekroczenie czasu oczekiwania lub niepotwierdzony zapis nie oznaczają sukcesu. Źródło: B2B-REQ-003/010; B2B-AC-001/008.

**Dostęp, trwałość i dopuszczenie**

- R7. Wszystkie interfejsy objęte tym etapem muszą być dostępne wyłącznie administratorowi, z osobną kontrolą odczytu, zapisu, weryfikacji i potwierdzenia na serwerze. Pozostali użytkownicy nie odczytują kontaktów, warunków ani historii i nie wywołują przejść. Źródło: B2B-REQ-010; B2B-AC-008; `docs/engineering-assurance.md#ass-access`.
- R8. Ponowienie znanego żądania musi odczytać pierwotny zapis bez kolejnego zobowiązania, a współbieżność i awaria nie mogą pozostawić częściowego przejścia. Historia musi zachować wartości po migracji i odtworzeniu. Źródło: sekcja B2B dotycząca cyklu życia i niezmienników (Lifecycle-and-invariants); B2B-AC-008; zasady `ass-integrity`/`ass-recovery`.
- R9. Użycie rzeczywistych danych kontrahentów i umów wymaga oceny minimum pól, podstawy przetwarzania, uprawnień, retencji, kopii, żądań osób i zatwierdzenia przez osoby odpowiedzialne za wdrożenie. Syntetyczny przykład nie spełnia tego warunku. Źródło: B2B-REQ-010; TASK-ASS-005; zasady `ass-privacy`/`ass-legal`/`ass-release-evidence`.

<a id="scope-boundaries"></a>

### Granice zakresu

Ten etap kończy się na potwierdzeniu i ponownym odczycie. Zadanie obejmuje ręczną ścieżkę B2B-REQ-001–005/010, a nie realizację całej specyfikacji funkcji.

- Poza zakresem są ekstrakcja danych przez AI, połączenie z dostawcą poczty, solver, wysyłki, realizacja produkcji, generowanie faktur i eksportów, raporty dla klientów oraz automatyczne przekazywanie do PLN.
- Bez samoczynnego zmniejszania ilości, ruchów magazynowych, publikacji danych kadrowych ani zatwierdzania planów produkcji.
- Bez automatycznego rozpoznawania duplikatów po treści, dopasowania przybliżonego ani uzgadniania zamówień między kanałami. DEC-004 nadal ma status OPEN.
- Bez częściowej realizacji, zmian po produkcji lub wydaniu, anulowania ani zamykania niezrealizowanej części. DEC-005 nadal ma status OPEN.
- Rozważono, lecz nie przewidziano do realizacji: wspólnego CRM, katalogu umów, migracji kartoteki SKU, rejestru rezerwacji zdolności, kolejki ponowień w tle i uniwersalnego silnika obiegu zadań. Wystarczą dane ze wskazanych źródeł przypisane do zamówienia i istniejący interfejs jawnych poleceń. Warto wrócić do tych mechanizmów, gdy pojawi się wspólny dostawca danych lub automatyczny przydział zasobów wielu zamówieniom.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

TASK-B2B-002 obejmuje obsługę zmian i anulowania po potwierdzeniu, faktyczne przekazanie do PLN, realizację i uzgodnienie reguł identyfikacji duplikatów. TASK-B2B-003 obejmuje pełną automatyzację adapterów zdolności oraz wskaźniki klientów i kanałów. Tutaj realizujemy ręczne części B2B-AC-003; zapis o PLN wyraźnie pozostaje w TASK-B2B-002. Ukończenie tego etapu nie oznacza spełnienia B2B-AC-005–007 ani zapisów B2B-AC-008 o wydaniu i eksporcie.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Obejmuje R1, R3, R6 / B2B-AC-001:** Formularz K, 30 szt. A, termin 06:00, tworzy wyłącznie szkic. Wklejony e-mail z tym samym żądaniem pozwala ręcznie uzupełnić pola i zobaczyć źródło. Dopiero oddzielna weryfikacja i potwierdzenie zapisują autora i czas zobowiązania.
- AE2. **Obejmuje R2 / B2B-AC-002:** Warunki K określają A, 8 PLN netto/szt., MOQ 20 i jawny okres. Szkic z B, 10 szt. i 7 PLN pokazuje niezależne błędy SKU, MOQ i ceny. Poprawne 30 szt. A za 8 PLN w okresie pozwala zakończyć walidację; ilość ujemna lub nierozpoznawalny termin nie są poprawiane automatycznie.
- AE3. **Obejmuje R4, R6 / B2B-AC-003, część ręczna:** Przy braku OPT/STK/WRK administrator zapisuje weryfikację i decyzję z podstawą. Potwierdzone 30 szt. nadal ma „wykonalność niezweryfikowana”, bez zapisu PLN.
- AE4. **Obejmuje R4, R5 / B2B-AC-004:** Istnieje potwierdzone 50 szt. Nowe 30 ma źródłowo udokumentowaną pozostałą zdolność 20. System ostrzega i pokazuje najwyżej 20 nowych sztuk w tym zakresie, bez zmiany 50. Edycja nowego szkicu na 20 wymaga nowej weryfikacji; zmiana terminu unieważnia aktualność poprzedniego sprawdzenia.
- AE5. **Obejmuje R6–R8 / B2B-AC-008:** Użytkownik z rolą editor lub baker ani użytkownik anonimowy nie odczytuje ani nie potwierdza K/123. Po utracie odpowiedzi administrator ponawia ten sam klucz i odczytuje pierwotne potwierdzenie; inna treść pod tym kluczem daje konflikt, nie drugie zobowiązanie.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="assumptions"></a>

### Założenia

Poniższe założenia przyjęto jawnie na potrzeby planowania i jeszcze ich nie zweryfikowano. Nie są to decyzje B2B rozstrzygnięte podczas sesji ani nowe zasady handlowe. Opisane dalej mechanizmy techniczne realizują zadanie w granicach tych założeń.

- A1. Jedna osoba z rolą administratora może przyjąć, zweryfikować i potwierdzić zamówienie. Każde uprawnienie sprawdza się oddzielnie, bez nowego systemu ról ani wymogu udziału drugiej osoby. Nawet jeśli potwierdza osoba weryfikująca, potwierdzenie pozostaje osobną, świadomą czynnością.
- A2. W scenariuszu syntetycznym wystarczy ręcznie przepisana umowa ze wskazanym źródłem. Zawiera oznaczenie i wersję dokumentu oraz potwierdzoną w źródle interpretację ceny, jednostki, MOQ i okresu obowiązywania. Nie wymaga dostawcy danych o umowach ani wspólnego rejestru klientów.
- A3. Każde zamówienie ma jednego klienta, jeden termin odbioru lub dostawy i wiele pozycji. Dane umowy określają, czy MOQ liczy się dla danego SKU i jednostki w całym zamówieniu oraz czy obowiązywanie umowy sprawdza się na wskazany termin. Można zweryfikować tylko jawnie wskazane, obsługiwane reguły. Inne interpretacje umowy należy oznaczyć jako nieobsługiwane, zamiast wyprowadzać z nich domniemaną regułę.
- A4. Zakres obejmuje edycję kolejnych wersji szkicu przed potwierdzeniem. W tym etapie potwierdzone zamówienia są tylko do odczytu; ich późniejsze zmiany należą do TASK-B2B-002. Ponowienie znanego żądania nie oznacza automatycznego rozpoznawania duplikatów.
- A5. Ręczne oświadczenia o zdolności opisują możliwości pozostałe dla wskazanego zamówienia, SKU i okresu, po uwzględnieniu innych zobowiązań zgodnie z przywołanym źródłem. Aplikacja nie wylicza z tych oświadczeń zdolności zasobów ani nie rezerwuje wspólnych zapasów.

<a id="existing-evidence-and-conflicts"></a>

### Istniejące podstawy i rozbieżności

W bazowej rewizji `58c07df79744d9fb0c172f4eba1e24fc3e9af44d` plik `package.json` przewiduje instalację Next 16.4.6, React 19.3.1, Payload i adaptera SQLite w wersji 3.94.2, libSQL 0.14.0, Drizzle 0.45.2 oraz Zod 4. Gałąź `feat/manual-b2b-orders` bazuje na scalonych zmianach dotyczących kadr. W `src/payload.config.ts` nie zarejestrowano produkcyjnego modułu B2B ani kartoteki umów lub SKU.

`AGENTS.md` nadal opisuje dawne środowisko TanStack i przyszłą migrację. Jest to sprzeczne z zainstalowanymi zależnościami, `docs/index.md#current-stack-and-applicability` i architekturą działającej aplikacji. Zgodnie z zadaniem należy użyć zainstalowanego stosu; ten etap nie obejmuje migracji ani poprawiania niezwiązanych z nim wytycznych. `docs/specification-style.md` również zawiera nieaktualne zdanie o otwartym statusie DEC-001; obowiązuje przyjęta decyzja w `docs/decisions.md#dec-001`.

Badana ścieżka wywołań prowadzi od `workforce.actions.ts` przez `workforce/service.ts`, `workforce/access.ts` i `src/db/sqlite.ts` do procedur przechwytujących operacje na kolekcjach. Akcje uwierzytelniają użytkownika na podstawie bieżących plików cookie; żądanie utworzone przez usługę zawiera prywatny Symbol i aktywną sesję. Adapter otwiera osobne lokalne połączenie z `BEGIN IMMEDIATE`, przekazuje tę sesję do operacji Payload i zamyka połączenie po zatwierdzeniu lub wycofaniu transakcji. WRK rozpoznaje ponowienie przed odrzuceniem żądania z nieaktualną wersją bazową i oddziela wynik polecenia od bieżącego widoku. Testy integracyjne WRK wymuszają awarie dopisywania i rzeczywistego zatwierdzania transakcji, uruchamiają konkurencyjne zapisy i odtwarzają bazę w osobnym procesie. Opis wynika z przeglądu wzorców i istniejących definicji testów, a nie z ich ponownego wykonania.

W `src/features/production-plans/{service,snapshot,deadline}.ts` moduł PLN dostarcza wzorców utrwalania niezmiennych publikacji i obsługi terminów. Lepszym wzorcem listy historii jest WRK, ponieważ stronicuje metadane i wczytuje wybrane migawki. OPS pokazuje, jak dokładnie reprezentować kwoty i jawnie przypisywać SKU do publikacji w `src/features/operational-balances/{schema,analyze,admission.service}.ts`. Jego kontrakt sprzedaży wyłącznie na sztuki nie może stać się domyślnym kontraktem jednostek B2B. Pole receptury `code` jest opcjonalne i nie musi być unikatowe, a `portionGrams` oznacza masę ciasta, nie masę produktu w sprzedaży.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Jedna usługa modułu i trzy kolekcje umożliwiające wyłącznie dopisywanie.** Dodaj `b2b-order-revisions`, `b2b-order-verifications` i `b2b-order-confirmations` w `src/features/b2b-orders` i `src/collections/b2b-orders.ts` (R3, R6, R8). Wszystkie przechowują treść z oznaczeniem wersji schematu, wykonawcę, czas zapisu, klucz żądania i jego odcisk. Wersje szkicu określają tożsamość zamówienia i dane wejściowe; weryfikacja wiąże wersję z utrwalonymi wynikami walidacji i dowodami ze źródeł, a potwierdzenie wskazuje zarówno wersję, jak i weryfikację. Osobne zapisy weryfikacji zachowują wyniki nieudanych i ręcznych sprawdzeń, dzięki czemu sam zapis nie staje się zatwierdzeniem. Modyfikowalne zamówienie z luźno powiązanym dziennikiem audytu utrudniałoby odczyt historii i obsługę ponowień; wspólna magistrala zdarzeń jest zbędna. Nie potrzeba porównawczych implementacji: istniejący interfejs usługi oparty na dopisywaniu rozstrzyga wybór mechanizmu, a odrzucenie obu alternatyw nie wymaga ich dalszego rozwijania.
- KTD2. **Istniejący adapter rzeczywistych transakcji SQLite pozostaje bez zmian.** Każde polecenie i każdy spójny odczyt szczegółów korzystają z jednego żądania utworzonego przez usługę i jednej rzeczywistej transakcji adaptera. To samo żądanie trafia do wszystkich zagnieżdżonych odczytów i zapisów (R7, R8). Odrzuć operację, jeśli transakcja ma wartość null lub brakuje aktywnej sesji. Rywalizacja o blokadę przy rozpoczynaniu transakcji daje widoczny konflikt z możliwością ponowienia; błąd zatwierdzenia oznacza niepotwierdzony zapis, nigdy sukces. Wykorzystaj wzorzec WRK: upoważnienie w postaci prywatnego Symbol i sprawdzanie rzeczywistej sesji w procedurach przechwytujących, zamiast flagi kontekstu od klienta. Ani domyślne zachowanie Payload z SQLite, ani sama blokada w obrębie procesu nie spełniają kontraktu. Aktualne [wytyczne Payload dotyczące transakcji](https://payloadcms.com/docs/database/transactions) zalecają pozostawienie standardowych transakcji SQLite wyłączonych ze względu na blokady. Sprawdzony adapter niestandardowy jest rozwiązaniem swoistym dla repozytorium i wymaga prób na rzeczywistej bazie w U2/U5. Context7 dostarczył aktualną dokumentację Payload, nie zindeksowaną migawkę wersji 3.94.2.
- KTD3. **Ponowienie żądania i ręczna identyfikacja znanego zamówienia to odrębne mechanizmy.** Generuj nieprzenoszący informacji biznesowej klucz zamówienia i osobny klucz żądania dla każdego zamierzonego działania; dopóki wynik jest niepewny, zachowuj dokładną treść oczekującego polecenia (R8). Odcisk obejmuje wersjonowane, kanoniczne kodowanie znormalizowanej treści polecenia, jego rodzaju, oczekiwanego stanu wyjściowego i wykonawcy; pomija tylko klucz żądania. W każdej kolekcji poleceń zastosuj unikatowy indeks pary wykonawca–klucz żądania. Sprawdź ponowienie po kontroli aktualnych uprawnień i składni, ale przed sprawdzeniem najnowszej wersji i źródeł. Zwróć pierwotny zapisany wynik bez ponownej walidacji według zmienionych źródeł. Znana tożsamość przyjmowanego zamówienia to wpisana przez operatora trójka: przestrzeń nazw źródła, oznaczenie klienta i oznaczenie zamówienia w źródle. Zakoduj ją tak, aby separatory nie powodowały niejednoznaczności. Odpowiadające jej unikatowe pole dopuszcza null i jest wypełniane tylko w wersji 1. Późniejsze wersje zachowują tę tożsamość. Próba utworzenia zamówienia z nowym kluczem, lecz znaną już tożsamością, zwraca konflikt z odnośnikiem do istniejącego zamówienia; nie tworzy kolejnego. Przy braku zewnętrznego ID operator nadaje wewnętrzne oznaczenie przyjęcia i jawnie rozstrzyga, czy chodzi o nowe, niezależne zamówienie, czy o istniejący zapis. Skrót treści, interpretacja pola Message-ID e-maila ani dopasowanie kanałów nie wyznaczają tożsamości biznesowej (DEC-004).
- KTD4. **Utrwal dane umowy wprowadzone przez użytkownika i jawne przypisania publikacji.** Nie twórz na potrzeby zadania CRM, cennika ani źródła SKU (R1, R2). Stosuj poniższy kontrakt danych wejściowych. Dla każdego SKU umowy należy jawnie wybrać ID publikacji; serwer wraz z weryfikacją utrwala ID, klucz wersji i nazwę dostępnej publikacji. Opcjonalny kod receptury służy wyłącznie jako wskazówka na ekranie. Nieznane lub niejednoznaczne przypisanie SKU jest błędem pola; nieudany odczyt źródła to osobny błąd źródła. Historia korzysta z utrwalonych dowodów, a nie z ponownego odczytu aktualnych wartości receptury, kontaktu czy umowy.
- KTD5. **Szkice mają typy i limity dla danych surowych, a weryfikacja ściśle sprawdza ich znaczenie.** Schematy strukturalne ograniczają wszystkie przesyłane dane, ale pozwalają zachować niepełne lub biznesowo niepoprawne pola w edytowalnym szkicu (R1–R3). Weryfikacja interpretuje surowe ciągi znaków według ścisłych schematów, zapisuje wszystkie niezależne błędy pól i utrwala poprawnie znormalizowane wartości. Potwierdzenie jest niedopuszczalne przy negatywnej weryfikacji handlowej lub nieobsługiwanych warunkach. Nie wprowadzaj porównań kwot ani jednostek za pomocą binarnych liczb zmiennoprzecinkowych, niejawnego zaokrąglania, przeliczania VAT ani automatycznej interpretacji umowy. Szczegóły dotyczące liczb i czasu określa poniższy kontrakt danych wejściowych.
- KTD6. **Ocena zdolności to dowód o zakresie określonym przez źródło, a nie optymalizacja ani rezerwacja.** Zapisz trzy ręczne sprawdzenia, po jednym dla WRK, OPT i STK, i utrwal je dla konkretnej wersji szkicu (R4, R5). Stany sprawdzenia to `supported`, `limited`, `missing`, `unverified`, `failed` oraz wyznaczany stan `stale`. Stany `supported` i `limited` wymagają oznaczenia i wersji źródła, chwili sprawdzenia, końca ważności i jawnego wskazania, które pozycje i termin zamówienia obejmują. Pozostałą zdolność wyraża się w jednostkach pozycji umowy, z jawną adnotacją o już uwzględnionych zobowiązaniach. Brak wiedzy nigdy nie oznacza zera. Ważne ograniczenie o określonym zakresie pozwala pokazać maksimum dla danej pozycji. Najmniejszy z podanych zgodnych limitów wyznacza jedynie granicę w określonym zakresie, a nie wykonalność całego zamówienia. Przydział zasobów wielu pozycjom lub podział wspólnych zasobów pozostaje niezweryfikowany, chyba że osoba podająca dane wyraźnie uwzględniła cały proponowany zestaw pozycji i ilości. Gdy wszystkie wyniki mają podstawę źródłową, użyj określenia „Zweryfikowano ręcznie”, nigdy informacji o automatycznej weryfikacji. Potwierdzenie utrwala decyzję człowieka, jej uzasadnienie i przyjęte do wiadomości zastrzeżenia; zachowuje wszystkie informacje o brakach, ograniczeniach i utracie aktualności. Upływ ważności między weryfikacją a potwierdzeniem oceń na chwilę potwierdzenia i odnotuj w jego zapisie. Po upływie ważności wynik staje się niezweryfikowany; nie odnawiaj go niejawnie. Osoba potwierdzająca musi przyjąć do wiadomości zastrzeżenia dla każdego zakresu aktualnie niezweryfikowanego lub ograniczonego. Jeśli upływ ważności dodaje nieuwzględniony zakres, nie dopisuj potwierdzenia. Zwróć jednoznaczny konflikt walidacji z odświeżonym podglądem zastrzeżeń i wymagaj nowej, świadomej decyzji na tej podstawie.
- KTD7. **Zabezpiecz każdy punkt dostępu, korzystając z istniejących ról.** Odczyty wyłącznie dla administratora i osobne kontrole w usłudze dla zapisu, weryfikacji i potwierdzenia realizują A1 i R7. Blokuj bezpośrednie tworzenie, aktualizowanie i usuwanie przez REST i Payload Admin nawet administratorom. Procedury strzegące niezmienności mają odrzucać zapisy przez Local API z podrobionym upoważnieniem lub pominiętą kontrolą dostępu. GraphQL pozostaje wyłączony. Przy każdym wywołaniu akcje serwerowe uwierzytelniają bieżącą sesję, odrzucają nieznane właściwości i zwracają minimalne DTO o określonych typach oraz polskie komunikaty błędów bez danych wrażliwych. [Wytyczne Next dotyczące akcji serwerowych](https://nextjs.org/docs/app/guides/updating-data#security) traktują akcje jak publiczne punkty końcowe POST: kontrola dostępu do strony nie wystarcza. Dla zainstalowanej wersji 16.4.6 Context7 udostępnił wytyczne Next 16.4.5. Zachowaj istniejący limit przesyłu 8 MiB w `next.config.mjs`, dodaj niższe limity w schematach modułu i nie rozszerzaj listy dozwolonych źródeł żądań.
- KTD8. **Odczytuj historię bezpośrednio i utrwal stan w chwili potwierdzenia.** Wyświetlaj metadane ostatnich wersji i poświadczeń zapisu po 20 na stronę. Odczyt szczegółów zwraca bieżącą wersję, jej ostatnią weryfikację, potwierdzenie, wybraną wersję i wybraną weryfikację (R3, R6, R8). ID w zapytaniu muszą należeć do wskazanego zamówienia. Adresy URL wskazujące konkretną wersję służą tylko do odczytu i zachowują wybór przy zmianie strony. Nowa wersja szkicu powoduje, że wcześniejsza weryfikacja nie dotyczy już bieżącej wersji, ale pozostaje w historii. Jedyne dopuszczalne potwierdzenie zamówienia jest tu stanem końcowym. Nowy klucz wskazujący dokładnie tę samą potwierdzoną wersję i weryfikację zwraca istniejące potwierdzenie; inny cel powoduje konflikt. Odczyty nie dopisują rekordów biznesowych.

<a id="input-contract"></a>

### Kontrakt danych wejściowych

Poniżej określono techniczną postać formularzy wymaganych przez zadanie. Niezbędność poszczególnych pól i okres przechowywania rzeczywistych danych nadal podlegają R9. Kontrakt nie ustanawia powszechnych zasad dotyczących podatków, cen, MOQ ani anulowania zamówień.

| Obszar | Typy pól i zasady weryfikacji |
|---|---|
| Źródło | `kind` = form/email/manual-source; przestrzeń nazw źródła, oznaczenie klienta, oznaczenie zamówienia w źródle, oznaczenie i wersja dokumentu źródłowego oraz czas zdarzenia, jeśli go podano. Wklejana treść to świadomie wybrany fragment zwykłego tekstu, nie archiwum skrzynki ani załączników. Przed zapisem przypomnij o ograniczeniu danych do niezbędnych; wyświetlaj fragment z odpowiednim kodowaniem znaków specjalnych, nigdy jako HTML ani adres URL do pobrania. |
| Klient i kontakt | Oznaczenie klienta i nazwa firmy do wyświetlenia; imię i nazwisko osoby kontaktowej lub określenie jej roli oraz co najmniej jeden jawnie podany e-mail lub telefon. Usuń skrajne białe znaki w polach o ograniczonej długości, sprawdź składnię podanego e-maila lub telefonu bez zakładania kraju i odrzuć puste kanały kontaktu. NIP, adres prywatny ani profil rozliczeniowy nie są tu potrzebne. Wariant odbioru lub dostawy i niezbędne instrukcje dostawy podaje się jawnie; nie należy ich wywodzić z braku adresu. |
| Termin | Jedna lokalna data i godzina z sekundami, jawna strefa IANA i przesunięcie względem UTC. Wykorzystaj interpretację czasu z PLN uwzględniającą zmiany czasu, bez modyfikowania PLN. Odrzuć nieistniejącą datę, godzinę pominiętą przy zmianie czasu i przesunięcie niezgodne ze strefą; dla godziny występującej dwukrotnie wymagaj podania poprawnego przesunięcia. Zachowaj pierwotny czas lokalny, strefę i przesunięcie oraz odpowiadający im moment w UTC. Nie przesuwaj automatycznie dat z przeszłości ani nie odrzucaj ich z zasady; o dopuszczalności rozstrzygają warunki źródłowe. |
| Zamawiane pozycje | Stałe ID pozycji, jawnie wybrane ID wiersza umowy, żądany SKU, ilość jako tekst, jednostka handlowa (`piece`, `g`, `kg`), żądana cena jednostkowa w PLN jako tekst i podstawa `net`/`gross`. Oddziel wartości z zamówienia od wiążących wierszy umowy. Niezależnie porównuj SKU, MOQ i cenę z wybranym wierszem: B/10/7 względem A/20/8 daje trzy błędy, bez niejawnego przypisania B do A. Brak wyboru lub wskazanie nieistniejącego wiersza to odrębny błąd. |
| Umowa | Oznaczenie i wersja umowy, oznaczenie klienta, poświadczenie źródła, chwile rozpoczęcia i zakończenia obowiązywania, jawny wybór zasady włączania granic przedziału oraz zastosowania do `deadline`. Brak wyboru interpretacji uniemożliwia pozytywną weryfikację. W syntetycznej umowie K-v1 jawnie wybrano przedział obustronnie domknięty i ocenę na chwilę dostawy. To dane testowe, a nie domyślna reguła. Inne reguły pozostają nieobsługiwane, ze wskazaniem konkretnego problemu. |
| Wiersze umowy | Stałe ID wiersza, dokładny SKU, wybrane ID publikacji, jednostka umowna, cena jednostkowa, podstawa netto/brutto, ilość i jednostka MOQ oraz jawna reguła sumowania `per-sku-order`. Nie podstawiaj wartości zastępczych przy braku ceny lub MOQ. Odrzuć pokrywające się lub powielone wiążące wiersze dla tego samego SKU. Zgodnie z zadeklarowaną regułą sumuj dla MOQ ilości z pozycji przypisanych do tego samego wiersza umowy. Każda niezgodność SKU nadal blokuje weryfikację; cenę, jednostkę i SKU sprawdzaj osobno dla każdej pozycji. |
| Dokładność ilości i jednostek | Sztuki: dodatnie liczby całkowite. Masa: gramy z maksymalnie 3 miejscami po przecinku lub kilogramy z maksymalnie 6, co pozwala dokładnie wyrazić wielokrotności 0,001 g zgodnie z DEC-001. Odrzuć notację wykładniczą, separatory grup cyfr, wartości niebędące skończonymi liczbami dodatnimi oraz zapisy o nadmiernej precyzji. Przeliczaj g↔kg bez utraty dokładności. Przeliczenie sztuk na masę lub odwrotnie wymaga jawnej dodatniej wartości `gramsPerPiece` ze wskazanym źródłem dla danego SKU, a nie masy porcji ciasta z receptury. Wynik w sztukach musi być dokładną liczbą całkowitą; przeliczenie nieobsługiwane lub niedokładne to błąd pola. |
| Cena i MOQ | Nieujemna cena dziesiętna w PLN z najwyżej 2 miejscami po przecinku, normalizowana do tekstowej reprezentacji całkowitej liczby groszy. Jawne zero potwierdzone w źródle może być poprawne; brak ceny nie oznacza zera. Walutę PLN należy wskazać jawnie. Podstawa ceny i jednostka muszą odpowiadać wiążącemu wierszowi po dokładnym przeliczeniu według zadeklarowanej reguły. Do porównań ilości, cen i MOQ używaj arytmetyki całkowitej lub wymiernej. Nie wyliczaj sumy faktury do zapłaty ani nie wprowadzaj zaokrąglania wartości pozycji obejmujących ułamki grosza; pokaż znormalizowane ceny jednostkowe, ilość i podstawę wyniku walidacji. |
| Ręczne sprawdzenie zdolności | Trzy formularze sprawdzenia źródeł o określonych typach pól zgodnie z KTD6, z opisem podstawy oceny i opcjonalną pozostałą zdolnością dla poszczególnych pozycji. Brak danych to jawny wybór bez wymyślonego źródła, daty ani wersji. Oczyść komunikat błędu źródła z danych wrażliwych. Poprawny odczyt pustych metadanych publikacji różni się od nieudanego pobrania; „brak danych” w ręcznym sprawdzeniu nie oznacza jawnie podanej zerowej dostępnej zdolności. |
| Decyzja człowieka | Dokładne ID wersji i weryfikacji, oczekiwany bieżący stan wyjściowy, jawny zamiar potwierdzenia, uzasadnienie i przyjęcie do wiadomości zastrzeżeń dotyczących zakresów niezweryfikowanych lub ograniczonych. Wykonawcę i czas zapisu zawsze ustala serwer. Klient nie może przesłać zweryfikowanego wyniku, wykonawcy ani znacznika czasu potwierdzenia. |

Limity: do 100 pozycji zamówienia i 100 wierszy umowy; identyfikatory do 128 znaków, nazwy do 200, e-mail do 254, telefon do 64, notatki do 2000; wybrany fragment źródła do 16 KiB w UTF-8, całe znormalizowane polecenie do 256 KiB w UTF-8. Zapis liczby może zawierać do 24 cyfr, nie licząc kropki dziesiętnej i znaku. Używaj dokładnej arytmetyki opartej na BigInt i tekstowych reprezentacji liczb w DTO. Są to ograniczenia techniczne, nie handlowe. Sprawdzaj je po stronie klienta, aby przekazać użytkownikowi informację zwrotną, i na serwerze przed kosztowną normalizacją. Limit bajtów dotyczy całego polecenia, nie tylko fragmentu źródła.

<a id="high-level-technical-design"></a>

### Zarys projektu technicznego

**Schemat komponentów — odpowiedzialność i kierunek wywołań (KTD1/KTD2/KTD7).**

| Komponent | Co przyjmuje | Co wywołuje lub za co odpowiada |
|---|---|---|
| `/b2b-orders` i strona szczegółów | Nawigacja uwierzytelnionego użytkownika i wybór w parametrach zapytania | Akcje modułu; układ strony PageLayout |
| Panel roboczy modułu z określonymi typami danych | Surowe pola szkicu i jawnie wybrane działania | Akcje zapisu, weryfikacji i potwierdzenia; bez bezpośredniego zapisu do kolekcji |
| Akcje serwerowe | Niezaufane polecenia i faktyczne pliki cookie | Kontrola uprawnień sesji i usługa modułu |
| Usługa modułu | Autoryzowane polecenie | Jedna transakcja niestandardowego adaptera SQLite; odczyt źródeł; utrwalenie dowodów |
| Niezmienne kolekcje | Prywatne upoważnienie w żądaniu i aktywna transakcja | Zapisane wersje, weryfikacje, potwierdzenia i indeksy unikatowe |
| Widok odczytowy DTO | ID wskazanych zapisów i stronicowane metadane | Wyłącznie utrwalone wartości; bez zatwierdzania ani zapisu danych domenowych |

**Schemat cyklu życia — zmiany stanu (R3/R6; KTD8).**

| Bieżący stan w widoku | Działanie | Wynik |
|---|---|---|
| Niezapisane zamówienie | Zapis | Niezmienna wersja 1 szkicu |
| Szkic | Weryfikacja | Niezmienny negatywny lub pozytywny wynik weryfikacji handlowej tej wersji |
| Szkic lub zamówienie zweryfikowane, bez potwierdzenia | Edycja i zapis | Nowa wersja szkicu; starsza weryfikacja pozostaje w historii |
| Najnowsza weryfikacja z pozytywną oceną warunków handlowych | Potwierdzenie | Jedno niezmienne potwierdzenie z zastrzeżeniami ręcznej oceny zdolności |
| Zamówienie potwierdzone | Odczyt lub ponowienie | Pierwotne potwierdzenie; bez nowego zobowiązania |
| Zamówienie potwierdzone | Edycja, zastąpienie, anulowanie lub wydanie | Działanie poza zakresem; bez zmian danych |

**Schemat protokołu poleceń — kolejność operacji w transakcji (KTD2/KTD3).**

1. Uwierzytelnij wykonawcę i sprawdź jego uprawnienia do żądanej operacji; sprawdź strukturę polecenia i znormalizuj je.
2. Rozpocznij rzeczywistą transakcję i utwórz prywatne żądanie z aktywną sesją.
3. Rozpoznaj ponowienie po wykonawcy i kluczu oraz porównaj odcisk; przy dokładnym powtórzeniu zwróć pierwotny wynik.
4. W tej samej transakcji odczytaj bieżącą wersję, weryfikację i potwierdzenie. Sprawdź zgodność z oczekiwanym stanem wyjściowym oraz przynależność zapisów do zamówienia.
5. Oceń polecenie na podstawie wiążących zapisanych danych wejściowych, dopisz komplet dowodów i wymuś unikatowość w bazie danych.
6. Zatwierdź transakcję, zanim zgłosisz sukces. Późniejszy błąd tworzenia widoku nie cofa zatwierdzonego zapisu: zwróć odpowiedź o niepotwierdzonym wyniku, zachowaj klucz i ustal faktyczny stan przez ponowienie lub odczyt.

**Schemat przepływu danych — bez zastępowania historii aktualnymi danymi ze źródeł (KTD4/KTD5).**

| Etap | Wynik wykorzystywany w następnym etapie |
|---|---|
| Wklejony fragment lub dane wpisane w pola | Surowy szkic o ograniczonym rozmiarze, jawne oznaczenie źródła |
| Zapis szkicu | Niezmienna wersja, jeszcze nie przyjęte zamówienie |
| Odczyt źródła podczas weryfikacji | Metadane publikacji ustalone przez serwer, znormalizowana umowa i wyniki sprawdzenia pól |
| Zapis ręcznego sprawdzenia | Dowody zdolności ze wskazaniem źródła, powiązane ze skrótem wersji |
| Potwierdzenie | ID i skróty wersji oraz weryfikacji, decyzja i zastrzeżenia aktualne w chwili potwierdzenia |
| Odczyt historii lub odczyt po odtworzeniu | Pierwotne utrwalone dane i wyniki, bez ponownego wyliczania warunków handlowych |

**Schemat decyzji — dopuszczalność potwierdzenia (R2/R4/R6).**

| Stwierdzony warunek | Wynik |
|---|---|
| Niewłaściwa rola lub nieważna sesja | Odmowa przed odczytem chronionych danych lub dopisaniem rekordu |
| Nieaktualna oczekiwana wersja bieżąca, ostatnia weryfikacja lub potwierdzenie | Konflikt; zachowaj lokalnie wpisane dane i wymagaj jawnego ponownego wczytania |
| Niepoprawne lub nieobsługiwane dane handlowe albo nieudany odczyt publikacji | Bez potwierdzenia; błędy pól i źródła pozostają widoczne |
| Poprawne warunki handlowe; któregokolwiek ręcznego sprawdzenia brakuje, nie udało się ono lub utraciło aktualność | Zdolność niezweryfikowana; dopuszczalna jawna, świadoma decyzja człowieka |
| Poprawne warunki handlowe; udokumentowany limit poniżej żądanej ilości | Ostrzeżenie i decyzja człowieka uwzględniająca ograniczenie; bez automatycznej redukcji |
| Poprawne warunki handlowe; wszystkie sprawdzenia w danym zakresie mają potwierdzenie w źródłach | Zdolność zweryfikowana wyłącznie ręcznie; nadal wymagane jawne potwierdzenie |

**Schemat poleceń i API — zaufane dane wejściowe i wyniki (KTD7).**

| Operacja | Dane wejściowe | Trwały efekt lub odpowiedź |
|---|---|---|
| Wczytanie metadanych | Wybór strony lub wyszukiwania | Publikacje do wyboru albo odrębna informacja o braku wyników lub błędzie; bez zapisu |
| Zapis szkicu | Klucz zamówienia, klucz żądania, oczekiwana wersja bieżąca i stan wyjściowy weryfikacji oraz potwierdzenia, dane wejściowe objęte limitami | DTO wersji |
| Weryfikacja | Klucz zamówienia, ID wersji, oczekiwane ostatnia weryfikacja i potwierdzenie, klucz żądania, trzy ręczne sprawdzenia i uwaga osoby weryfikującej | DTO weryfikacji z wynikami sprawdzeń pól i źródeł ustalonymi przez serwer |
| Potwierdzenie | Klucz zamówienia, ID wersji i weryfikacji, oczekiwany stan wyjściowy, klucz żądania, decyzja i przyjęte zastrzeżenia | DTO potwierdzenia; operacja nigdy nie przyjmuje niezapisanych zmian |
| Odczyt lub lista | Klucz zamówienia, wybrane ID, strona | Spójny widok bieżący lub wskazany albo jawna informacja o odmowie, braku rekordu lub awarii źródła |

**Schemat powiązań w bazie — ograniczenia (KTD1/KTD3/KTD8).**

| Rekord | Unikatowość w bazie i zachowane powiązania |
|---|---|
| Wersja | `(orderKey, version)`, `(actor, requestKey)`, unikatowa znana tożsamość przyjęcia w v1 z dopuszczalną wartością null; poprzednia wersja i niezmienna krotka identyfikująca źródło |
| Weryfikacja | `(orderKey, sequence)`, `(actor, requestKey)`; powiązanie z wersją i jej skrót, poprzednia weryfikacja, surowe dane sprawdzeń i utrwalony wynik |
| Potwierdzenie | Unikatowy `orderKey` i unikatowa para `(actor, requestKey)`; dokładne powiązania z wersją i weryfikacją oraz ich skróty wraz z utrwaloną oceną aktualną w chwili potwierdzenia |
| Wykonawca | Istniejąca relacja z użytkownikiem; do czasu zatwierdzenia procedury retencji procedury przechwytujące operacje na użytkownikach odrzucają usunięcie wykonawcy powiązanego ze śladem audytowym |
| Migracja | Trzy nowe tabele kolekcji bez mechanizmu blokowania rekordów, z wymaganymi indeksami i relacjami; istniejące tabele biznesowe i dotychczasowe relacje blokad pozostają zachowane |

Przed użyciem każdego ID relacji sprawdź zgodność zamówienia i wersji. Nawet przy pominięciu kontroli dostępu Local API procedury strzegące niezmienności sprawdzają wersję schematu, zgodność wykonawcy i prywatne upoważnienie aktywnej sesji. Weryfikacja musi wyliczać wyniki z zapisanego szkicu; potwierdzenie musi odczytać i sprawdzić zapisaną weryfikację, zamiast przyjmować wynik od klienta. Dopuszczalną liczbę rekordów wymuszają indeksy bazy, a nie wyłączanie kontrolek w React.

<a id="system-wide-impact-and-risk-ownership"></a>

### Wpływ na cały system i odpowiedzialność za ryzyko

| Ryzyko lub granica zakresu | Minimalne wymagane zabezpieczenie i dowód | Odpowiedzialność |
|---|---|---|
| Ujawnienie kontaktów, fragmentów źródeł i warunków handlowych przez API | Macierz ról R7/KTD7; odmowa dostępu przez strony, akcje, REST, listy, szczegóły, rozwinięte relacje, panel administracyjny i interfejs lokalny; błędy i dzienniki bez danych wrażliwych; brak surowej treści źródła na listach | Opiekun implementacji; przed rzeczywistym użyciem osoba odpowiedzialna za bezpieczeństwo wdrożenia |
| Podwójne potwierdzenie lub nieaktualna weryfikacja | Ograniczenia unikatowości KTD3/KTD8, sprawdzenie oczekiwanego stanu wyjściowego oraz testy współbieżności i ponowień | Opiekun B2B |
| Błędne uznanie zachowania standardowego adaptera za gwarancję atomowości | Rzeczywiste BEGIN/COMMIT zgodnie z KTD2 i testy awarii procedur przechwytujących z dokładnym porównaniem danych przez SQL przed próbą i po niej | Opiekun warstwy trwałego zapisu |
| Przyjęcie domyślnej interpretacji niepoprawnej umowy | A3 i kontrakt danych wejściowych; nieobsługiwane reguły blokują weryfikację handlową, brakujących wartości nie wolno wymyślać | Osoba zatwierdzająca warunki w obszarze B2B dostarcza rzeczywistą umowę |
| Przypisanie ręcznej ocenie zdolności zbyt dużej pewności | Stan z zastrzeżeniami i limity oparte na źródłach według KTD6; bez automatycznego przydziału lub rezerwacji; decyzja pozostaje widoczna | Osoba potwierdzająca i osoba odpowiedzialna za źródło |
| Uszkodzenie istniejących danych innych modułów podczas migracji | Migracja wyłącznie rozszerzająca schemat i sprawdzone odtworzenie wypełnionej bazy przed migracją i po niej w U5 | Osoba odpowiedzialna za wdrożenie i odtwarzanie |
| Utożsamienie niezmiennej historii z bezterminowym przechowywaniem danych osobowych | Warunek R9 przed faktycznym użyciem; niezbędne minimum fragmentu źródła i pól; bez doraźnego usuwania ani deklaracji bezterminowej retencji | Administrator danych lub osoba odpowiedzialna za wdrożenie, przy udziale osoby oceniającej kwestie prywatności i prawne |

Nie potrzeba dodatkowej zależności wykonawczej, migracji frameworka ani przebudowy wspólnych usług domenowych. W głównej nawigacji pojawia się jedna pozycja B2B bez chronionych danych. Kontrola usuwania użytkowników uwzględni odwołania audytowe B2B; pozostałe zachowania związane z dostępem nadal podlegają istniejącym testom. Nie dodajemy interfejsu akcji dla agentów ani MCP, ponieważ AI i automatyzacja zostały jawnie wyłączone z zakresu.

<a id="sequencing-and-deferred-implementation-details"></a>

### Kolejność prac i szczegóły pozostawione do rozstrzygnięcia podczas implementacji

U1 określa schematy i walidację; U2 dodaje usługi trwałego zapisu i migrację; U3 udostępnia uwierzytelnione akcje i historię; U4 uzupełnia ekrany operatora o pola określonych typów; U5 sprawdza działanie zbudowanej aplikacji przez HTTP i odtwarzanie bazy z danymi; U6 dokumentuje dowody i warunki wydania. U3 i U4 zależą od wspólnego kontraktu U1/U2, nie od przyszłych integracji z dostawcami danych.

Znaczniki czasu generowanych migracji, dokładne nazwy generowanych indeksów i ostateczne nazwy funkcji pomocniczych komponentów ustala się podczas implementacji. Zachowaj powyższe ograniczenia. Jeśli generator wprowadzi niezwiązane zmiany w dotychczasowych kluczach obcych blokad, odrzuć te zmiany zamiast przepisywać stare migracje. Wynik migracji lub próby współbieżności sprzeczny z KTD2 nie pozwala uznać implementacji za ukończoną. Sam plan nie stanowi dowodu poprawnego działania.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-sourced-commercial-validation-and-frozen-evidence"></a>

### U1. Walidacja handlowa na podstawie źródeł i utrwalanie dowodów

**Cel:** Sprawdzić ręcznie wprowadzone zamówienie z typowanymi polami względem jego jawnej umowy, bez wymyślania cen, dopasowań SKU, jednostek ani zdolności.

**Wymagania:** R1–R5; AE1–AE4; KTD4–KTD6; A2/A3/A5.

**Zależności:** Wyłącznie zainstalowany stos technologiczny i niezmienne publikacje receptur.

**Pliki:** Utwórz `src/features/b2b-orders/schema.ts`, `commercial.ts`, `capacity.ts`, `snapshot.ts`, `validation.ts` oraz odpowiadające im `schema.test.ts`, `commercial.test.ts`, `capacity.test.ts`, `snapshot.test.ts`; utwórz `src/tests/fixtures/b2b-orders.ts`. Oprzyj się na `src/features/production-plans/deadline.ts` i wzorcach dokładnej reprezentacji kwot w OPS, bez poszerzania ich kontraktów.

**Sposób realizacji:**
1. Zgodnie z KTD5 oddziel schematy surowego szkicu z limitami od weryfikacji znaczenia danych i od schematów zapisywanych migawek.
2. Zaimplementuj określone w kontrakcie wejściowym dokładne porównania, jawny wybór interpretacji oraz zbieranie błędów dla poszczególnych pól.
3. Wyznacz i utrwal wyniki weryfikacji handlowej i ręcznej oceny zdolności, stosując wersjonowane kodowanie kanoniczne i zachowując surowe dane potrzebne do wyjaśnienia problemu.

**Scenariusze testowe:**
1. Obejmuje AE2. Dla K-v1/A z ceną 8 PLN netto za sztukę i MOQ 20 pozycja B/10/7 daje niezależne błędy SKU, MOQ i ceny; A/30/8 przy kompletnych danych K przechodzi weryfikację.
2. Brak ceny, MOQ, podstawy ceny, jednostki, okresu obowiązywania lub interpretacji blokuje weryfikację handlową; jawna cena zerowa ze źródła nie jest traktowana jak brak ceny.
3. Ilości w sztukach nie mogą być ułamkowe. Przeliczenie z gramów na kilogramy i z powrotem zachowuje dokładność 0,001 g. Nadmierna precyzja, notacja wykładnicza i przekroczenie limitów liczbowych powodują błąd bez automatycznej korekty.
4. 1 kg nie oznacza 1 sztuki. Jawna wartość gramów na sztukę produktu handlowego ze wskazanym źródłem pozwala na dokładne przeliczenie. Sama masa porcji z receptury nie wystarcza; wynik w ułamkowych sztukach jest niedopuszczalny.
5. Ilości z pozycji o powtarzającym się SKU sumują się przy MOQ jawnie określonym dla SKU; błędna cena choćby jednej pozycji nadal powoduje błąd. Powielone wiążące wiersze umowy oznaczają niejednoznaczność; nie wolno wybierać pierwszego dopasowania.
6. Chwile dokładnie na granicach domkniętego okresu obowiązywania są poprawne, poza nimi — nie. Brak zasady włączania granic lub nieobsługiwana interpretacja MOQ czy daty pozostają nieobsługiwane. Godziny pominięte i powtórzone przy zmianie czasu, nieistniejące daty i błędne przesunięcie podlegają kontraktowi terminu.
7. Obejmuje AE3/AE4. Brak danych, jawne zero, nieudane sprawdzenie i utrata ważności zdolności pozostają rozróżnialne. Przy zamówionych 30 i pozostałych 20 sztukach wynikiem jest tylko limit w danym zakresie, bez przydziału zasobów ani zmiany potwierdzonych 50 sztuk.
8. Zapis i odczyt migawki w JSON zachowują kodowanie i duże dokładne wartości w postaci tekstu. Zmiana surowego szkicu, umowy lub terminu zmienia powiązany skrót.

**Weryfikacja:** Dla wskazanych przykładów wzorcowych oraz danych błędnych i granicznych problemy są wskazywane jednoznacznie, zawsze w odpowiednim miejscu, a utrwalone wyniki dają się odtworzyć. Żaden test nie stanowi podstawy rzeczywistej umowy ani rzeczywistej wartości zdolności.

<a id="u2-persist-atomic-drafts-verification-and-confirmation"></a>

### U2. Atomowy zapis szkiców, weryfikacji i potwierdzenia

**Cel:** Zapewnić trwałość i niezmienność każdego przejścia zamówienia, kontrolę uprawnień i bezpieczne ponawianie poleceń.

**Wymagania:** R3, R6–R8; AE5; KTD1–KTD3/KTD7/KTD8.

**Zależności:** U1.

**Pliki:** Utwórz `src/features/b2b-orders/access.ts`, `service.ts`, `src/collections/b2b-orders.ts`, migrację `src/migrations/*_b2b_orders.ts` ze znacznikiem czasu i jej migawkę `.json` oraz `src/tests/b2b-orders.integration.test.ts`. Zmień `src/payload.config.ts`, `src/migrations/index.ts`, `src/collections/recipes.ts`, `payload-types.ts` i `src/tests/recipes.integration.test.ts`, uwzględniając kolejność wycofywania zmian w najnowszym schemacie.

**Wzorce:** Prywatne upoważnienie WRK, procedury sprawdzające sesję i funkcja pomocnicza obsługująca transakcje, migawki publikacji PLN oraz niezmienne dowody dopuszczenia w OPS. Zachowaj istniejący adapter `src/db/sqlite.ts`.

**Sposób realizacji:**
1. Dodaj trzy kolekcje z opisanymi ograniczeniami powiązań w bazie oraz procedurami pozwalającymi dopisywać rekordy wyłącznie usłudze.
2. Zaimplementuj zapis, weryfikację i potwierdzenie według protokołu poleceń; sprawdzaj przynależność relacji do tego samego zamówienia i zgodność oczekiwań z bieżącą wersją, ostatnią weryfikacją i potwierdzeniem.
3. Zapisuj negatywne weryfikacje handlowe jako dostępne do odczytu dowody; nie dopisuj weryfikacji, jeśli zawiedzie sam zapis lub transakcja. Zapisz błąd źródła jako wynik niepowodzenia tylko wtedy, gdy transakcja nadal nadaje się do użycia; w przeciwnym razie przerwij ją i zgłoś błąd.
4. Zabezpiecz przed usunięciem użytkowników powiązanych z historią audytu. Dodaj migrację rozszerzającą schemat i typy, bez niezwiązanych zmian wygenerowanego schematu.

**Uwaga wykonawcza:** Przygotuj testy awarii i współbieżności na rzeczywistej bazie, zanim oprzesz się na symulowanych wynikach transakcji.

**Scenariusze testowe:**
1. Zapis szkicu, nieudana weryfikacja, poprawiona kolejna wersja, poprawna weryfikacja i potwierdzenie zachowują wszystkie pierwotne rekordy, wykonawców, znaczniki czasu i utrwaloną treść.
2. Dokładne ponowienie z tym samym wykonawcą i kluczem zwraca ten sam wynik przed sprawdzaniem aktualności stanu bazowego i źródeł; zmiana treści przy tym samym kluczu daje konflikt. Próba utworzenia z nowym kluczem i tą samą znaną krotką przyjęcia wskazuje istniejące zamówienie. Zamówienia o odrębnych jawnych oznaczeniach i identycznej treści na 30 sztuk pozostają niezależne.
3. Uruchom współbieżnie dwa zapisy z tej samej wersji bazowej, zapis i weryfikację, weryfikację i potwierdzenie oraz dwa potwierdzenia. Spośród sprzecznych działań zatwierdzone zostaje najwyżej jedno; ponowienie tego samego potwierdzenia daje jedno zobowiązanie.
4. Zmień szkic, gdy karta osoby weryfikującej jest otwarta; odrzuć nieaktualne polecenie z tej karty. Nie można potwierdzić zamówienia na podstawie weryfikacji innego zamówienia lub innej wersji.
5. Próba potwierdzenia niepoprawnych lub nieobsługiwanych danych handlowych kończy się błędem. Brak wszystkich danych o zdolności pozwala na uzasadnioną decyzję człowieka z oznaczeniem niezweryfikowanych zakresów; bez uzasadnienia lub przyjęcia wymaganych zastrzeżeń operacja się nie udaje. Jeśli po otwarciu panelu sprawdzenie utraci ważność, odrzuć żądanie nieuwzględniające nowego nieaktualnego zakresu, bez dopisania potwierdzenia. Nowa, świadoma decyzja kończy się powodzeniem, a jej zapis zachowuje informację o nieaktualności i braku weryfikacji.
6. Wymuś wyjątek procedury dopisywania po INSERT, transakcję o wartości null, konflikt blokady przy BEGIN i rzeczywiste niepowodzenie COMMIT z powodu blokady. Porównaj wszystkie rekordy B2B przed próbą i po niej; nie może być częściowego sukcesu ani pozostawionej sesji, a późniejsze dokładne ponowienie może się powieść.
7. Odmowa odczytu i zapisu przez Local API użytkownikom z rolą editor lub baker oraz anonimowym nie ujawnia danych i nie zmienia rekordów. Podrobiony kontekst usługi, bezpośrednie tworzenie przez administratora jak w REST, aktualizacja, usuwanie i zapis przez Local API z pominięciem kontroli dostępu nie mogą ominąć procedur strzegących niezmienności.
8. Nie można doraźnie usunąć użytkownika powiązanego z jakimkolwiek dowodem B2B. Odczyt, stronicowanie i wybór konkretnej wersji nie dopisują rekordów. Potwierdzenie nowego zamówienia z ograniczoną zdolnością nie zmienia wcześniej potwierdzonych 50 sztuk ani żadnej tabeli PLN, WRK czy zapasów.

**Weryfikacja:** Cykl życia i dopuszczalną liczbę rekordów potwierdzają rzeczywiste ograniczenia SQLite i wycofanie transakcji, nie tylko symulacje. Wygenerowana migracja działa w procedurach tworzenia i usuwania całego schematu bez zmian w starszych migracjach.

<a id="u3-expose-authorized-actions-and-coherent-history-readback"></a>

### U3. Udostępnienie akcji z kontrolą uprawnień i spójnego odczytu historii

**Cel:** Zapewnić bezpieczny interfejs serwera i możliwość ponownego wczytania zarówno aktualnego stanu zamówienia, jak i wskazanych zapisów historycznych.

**Wymagania:** R3, R6–R8; AE5; KTD7/KTD8.

**Zależności:** U1, U2.

**Pliki:** Utwórz `src/features/b2b-orders/order.actions.ts`, `order.actions.test.ts`, `read.ts`, `read.test.ts`, `src/app/(app)/b2b-orders/page.tsx`, `src/app/(app)/b2b-orders/[orderKey]/page.tsx` i `src/app/(app)/b2b-orders/loading.tsx`; rozszerz `src/tests/b2b-orders.integration.test.ts` o sprawdzenie widoków odczytowych.

**Sposób realizacji:**
1. Uwierzytelniaj na podstawie bieżących plików cookie według wzorca `src/features/workforce/workforce.actions.ts`. Dla każdej operacji stosuj osobną kontrolę uprawnień i ściśle określone, minimalne DTO.
2. W `validation.ts` rozróżnij błąd pobierania metadanych publikacji, poprawną pustą listę opcji, brak rekordu, odmowę dostępu, błąd walidacji, konflikt i niepotwierdzony zapis.
3. Stronicuj metadane po 20 rekordów i wczytuj pełną niezmienną treść tylko tam, gdzie jest potrzebna. W szczegółach użyj parametrów `?revision=<id>&verification=<id>` i zachowuj wybór przy zmianie strony historii.

**Scenariusze testowe:**
1. Każda akcja odmawia dostępu użytkownikowi anonimowemu oraz rolom editor i baker przed operacją na chronionym źródle lub bazie. Pola wykonawcy, wyniku i kontekstu dodane przez klienta są odrzucane.
2. Wyjątek przy odczycie źródła metadanych daje komunikat „Nie udało się odczytać źródła”; poprawny odczyt bez publikacji — „Brak dostępnych publikacji”. W żadnym przypadku nie pojawiają się fikcyjne SKU do wyboru ani fikcyjna zdolność.
3. Wskazana starsza wersja i jej weryfikacja zachowują dokładne wartości po zapisaniu kolejnej wersji oraz po zmianach receptury lub formularza umowy. ID z innego zamówienia daje wynik „nie znaleziono” bez ujawniania treści rekordu.
4. Nawet przy ponad 20 wersjach lub sprawdzeniach wszystkie są dostępne przez stronicowanie bez wczytywania treści każdego dawnego fragmentu źródła. Wiersze listy nie zawierają kontaktów, korespondencji ani treści warunków handlowych.
5. Jeśli transakcja została zatwierdzona, ale nie udało się utworzyć widoku dla odpowiedzi, nie zgłaszaj fałszywego sukcesu. Zachowaj pierwotne dane identyfikujące żądanie do ponowienia i pokaż, że odzyskane poświadczenie dotyczy pierwotnego wyniku, a nie nowego przejścia.

**Weryfikacja:** Odczyt daje spójny wynik i nie zmienia danych; kontrola uprawnień bieżącej sesji obejmuje wszystkie eksportowane akcje i wczytywanie danych dla stron.

<a id="u4-build-the-actual-polish-operator-forms-and-confirmation-screen"></a>

### U4. Implementacja polskich formularzy operatora i ekranu potwierdzenia

**Cel:** Umożliwić operatorowi obsługę obu trybów przyjęcia zamówienia za pomocą klawiatury lub ekranu dotykowego, bez edycji JSON.

**Wymagania:** R1–R7; AE1–AE5; kontrakt danych wejściowych; `docs/design-system.md#ui-accessibility`.

**Zależności:** U1–U3.

**Pliki:** Utwórz `src/features/b2b-orders/components/OrderWorkspace.tsx`, `OrderWorkspace.module.css`, `CustomerSourceForm.tsx`, `OrderItemsForm.tsx`, `ContractForm.tsx`, `CapacityChecksForm.tsx`, `OrderEvidence.tsx` i `OrderWorkspace.test.tsx`. Zmień `src/components/Header/index.tsx`, komponent odpowiedzialny za nawigację importowany przez `src/app/(app)/layout.tsx`, bez przebudowy głównego układu aplikacji. Wykorzystaj `src/components/{Button,InputField,PageLayout}` i istniejące tokeny projektowe.

**Sposób realizacji:**
1. Użyj natywnych pól i list wyboru z etykietami. Zapewnij dodawanie i usuwanie pozycji o stałych ID, jawny wybór interpretacji umowy i wspólny dla obu trybów przyjęcia stan o określonym typie.
2. Obok ręcznie przepisywanych danych pokazuj ograniczony do niezbędnej treści fragment źródła; nie analizuj automatycznie e-maili ani nie wyświetlaj ich jako HTML.
3. Rozdziel działania „Zapisz szkic”, „Zapisz weryfikację” i „Potwierdź zamówienie”. Przed wysłaniem ostatni panel pokazuje zapisaną wersję, weryfikację, dokładne wartości z umowy, ograniczenia zdolności i zakresy bez danych oraz decyzję.
4. Niezapisane zmiany blokują weryfikację i potwierdzanie wyświetlanego zapisanego stanu, dopóki użytkownik ich nie zapisze lub świadomie nie odrzuci. Przy niepewnym wyniku zapisu zachowaj dokładną treść oczekującego polecenia i jego klucz; blokuj nowe zmiany do czasu ustalenia wyniku przez ponowienie lub odczyt. Nigdy nie generuj automatycznie nowego klucza do ponowienia. Jednoznaczny konflikt zastrzeżeń z KTD6 wymaga natomiast odświeżenia podglądu, ponownego przyjęcia zastrzeżeń i nowej jawnej decyzji z nowym kluczem, ponieważ serwer potwierdził, że poprzednie działanie nie dopisało poświadczenia.
5. Wybrane niezmienne zapisy historii i szczegóły potwierdzonego zamówienia pokazuj tylko do odczytu. Błędy źródeł, konieczność ponownego wczytania po konflikcie, oczekiwanie, brak danych i odmowę dostępu objaśniaj czytelnymi polskimi komunikatami, zachowując wpisane wartości.

**Scenariusze testowe:**
1. Obejmuje AE1/AE2. Wprowadź klienta, kontakt, termin, zamawiane pozycje i umowę przez rzeczywiste kontrolki. Sprawdź widoczność wszystkich trzech błędów niepoprawnej pozycji, popraw je i wykonaj trzy odrębne działania.
2. Wklej fragment e-maila jako zwykły tekst, ręcznie wypełnij pola i zapisz szkic. Historia pokazuje wybrane źródło. Tekst przypominający skrypt jest wyświetlany z zakodowanymi znakami specjalnymi i nie wykonuje się.
3. Niewypełnione pole ceny lub MOQ albo niewybrana interpretacja nadal oznaczają brak danych; formularz nie podstawia wartości z receptury ani przykładu. Zmiana żądanej jednostki lub podstawy ceny w umowie pokazuje błąd pola zamiast nadpisywać którąkolwiek wartość.
4. Obejmuje AE3/AE4. Jeśli w trzech formularzach wskazano brak danych, oznaczenie niezweryfikowanej zdolności pozostaje także po potwierdzeniu. Pozostałe 20 sztuk przy nowych 30 wywołuje ostrzeżenie. Zmiana ilości lub terminu wymaga zapisania nowej wersji i jej weryfikacji. Jeśli sprawdzenie utraci ważność przy otwartym panelu końcowym, serwer zwraca odświeżony podgląd i nie odnotowuje sukcesu. Przed podjęciem nowej decyzji o potwierdzeniu trzeba przyjąć do wiadomości nowy niezweryfikowany zakres.
5. Podwójne kliknięcie podczas oczekiwania lub po przekroczeniu czasu oczekiwania wysyła jedno zamierzone polecenie; ponowienie wykorzystuje ten sam klucz i tę samą treść. Konflikt i wygaśnięcie uprawnień nie dają komunikatu o sukcesie, a dane lokalne pozostają zachowane. Po udanym ponowieniu wcześniejszego żądania bieżący widok jest synchronizowany przed wznowieniem edycji.
6. Odnośniki do wybranej wersji lub sprawdzenia prowadzą do wskazanego dowodu, a nie do najnowszego szkicu. Stronicowanie zachowuje wybór; w szczegółach potwierdzonego zamówienia nie ma kontrolek zmiany, wydania ani anulowania.
7. W powtarzanych wierszach działają nawigacja klawiaturą, odnośniki do błędnych pól, ustawianie fokusu po nieudanym wysłaniu, ogłaszanie stanu i stałe nazwy dostępności. Wszystkie kontrolki i teksty zastrzeżeń pozostają dostępne na telefonie, tablecie używanym na produkcji i komputerze oraz przy dużym powiększeniu.

**Weryfikacja:** Testy interakcji komponentów obejmują rzeczywisty formularz i zachowanie w stanie oczekiwania; późniejsze sprawdzenia w przeglądarce obejmują ekrany zbudowanej aplikacji. CSS wykorzystuje tokeny repozytorium, wyraźne obramowania i ostre cienie oraz istniejące zapytania medialne, bez zbędnych animacji.

<a id="u5-prove-built-http-access-and-populated-recovery"></a>

### U5. Sprawdzenie dostępu przez HTTP w zbudowanej aplikacji i odtwarzania bazy z danymi

**Cel:** Wykazać działanie pełnej ścieżki na danych syntetycznych przez zbudowany serwer i na niezależnie odtworzonej bazie.

**Wymagania:** R6–R8; AE1–AE5; zasady `ass-integrity`/`ass-recovery`/`ass-release-evidence`.

**Zależności:** U2–U4.

**Pliki:** Utwórz `scripts/b2b-orders-smoke.ts` i `src/tests/fixtures/b2b-orders-smoke.ts`, rozszerz `src/tests/b2b-orders.integration.test.ts` i dodaj `test:b2b:production` w `package.json`. Wzoruj się na `scripts/workforce-smoke.ts` i jego niezależnym procesie sprawdzającym odtworzoną bazę. Nie rozszerzaj procedury usuwania danych testowych na bazy wskazane przez wywołującego.

**Sposób realizacji:**
1. Test tworzy własny jednorazowy katalog `5ciastek-b2b-smoke-*` z bazą, jawnie wskazuje cel migracji, generuje sekret i dane logowania oraz korzysta z portu 3194 na interfejsie pętli zwrotnej. Zapewnij opcjonalną pauzę na sprawdzenie w przeglądarce z lokalnym plikiem danych logowania o uprawnieniach 0600; za zatrzymanie i odtworzenie odpowiada proces prowadzący test.
2. Wywołuj akcje zbudowanej aplikacji przy użyciu rzeczywistych sesji z plikami cookie i faktycznych identyfikatorów akcji serwerowych. Sprawdź strony, odmowę dostępu przez REST oraz zmiany ról i sesji, nie tylko bezpośrednie wywołania usługi.
3. Przygotuj niezależnie wypełnioną kopię bazy sprzed B2B, zawierającą publikację i historię REC, zatwierdzony plan PLN, wersje, przebiegi i porównania INV, poświadczenia dopuszczenia OPS oraz wersje i publikacje WRK. Sprawdź odtworzenie osobnej kopii zapasowej sprzed migracji, zastosuj nową migrację za pomocą narzędzia kontrolującego jej cel i porównaj dokładnie wcześniejsze rekordy i relacje.
4. Wypełnij bazę wersjami, sprawdzeniami i potwierdzeniem B2B, zatrzymaj procesy zapisujące, wykonaj spójną kopię zapasową i uruchom nowy proces sprawdzający na innym, odtworzonym pliku. Porównaj utrwaloną historię i wyniki dokładnych ponowień; nie używaj pierwotnej instancji Payload ani nie ograniczaj porównania do liczby rekordów.

**Scenariusze testowe:**
1. Zapis, weryfikacja, potwierdzenie i ponowne otwarcie w sesji uwierzytelnionej plikiem cookie odtwarzają AE1–AE4 na syntetycznych danych K-v1. Nie następuje przekazanie do PLN ani zapis w WRK lub magazynie.
2. Użytkownik anonimowy, użytkownik z nieważnym lub wygasłym plikiem cookie, role editor i baker oraz administrator po odebraniu roli nie mają dostępu do listy, szczegółów, wybranych zapisów historycznych, akcji, REST ani rozwiniętych relacji. Bezpośrednie POST/PATCH/DELETE do niezmiennych kolekcji są blokowane nawet administratorowi; GraphQL pozostaje wyłączony.
3. Utrata odpowiedzi i dokładne ponowienie dają jedno potwierdzenie; inna treść z tym samym kluczem powoduje konflikt. Dwaj klienci HTTP z tym samym oczekiwanym stanem wyjściowym nie mogą zatwierdzić konkurencyjnych wyników.
4. Aktualizacja wypełnionej bazy sprzed B2B zachowuje wszystkie wcześniejsze rekordy biznesowe, klucze obce blokad i integralność referencyjną. Awaria migracji na jednorazowej kopii nie pozbawia możliwości odtworzenia. Narzędzie migracyjne odrzuca cel nieznany lub niepotwierdzony, a także istniejący plik bez odrębnego dowodu wykonania kopii zapasowej.
5. Niezależny odczyt po odtworzeniu pokazuje dokładne pola zamówienia i umowy, metadane publikacji, zastrzeżenia wynikające ze źródeł, historię nieudanych sprawdzeń, decyzję o potwierdzeniu i zapisane wyniki ponowień. Sprawdź ponowienie każdego rodzaju utrwalonego polecenia, w tym wcześniejszego udanego żądania po zapisaniu nowszego szkicu lub sprawdzenia.
6. Drugie odtworzenie przy zatrzymanym serwerze, po operacjach na zbudowanej aplikacji i w przeglądarce, odczytuje końcowy potwierdzony stan, a nie tylko początkowe dane testowe. Procedura porządkowa usuwa wyłącznie ścieżki utworzone przez ten test i do niego należące.

**Weryfikacja:** Sprawdzenia zbudowanej aplikacji przez HTTP i odtworzenia w odrębnym procesie przechodzą na jawnie wskazanych jednorazowych bazach, a wyniki nie ujawniają danych wrażliwych. Migrację wsteczną testuje się wyłącznie na jednorazowej kopii. Operacyjne wycofanie wdrożenia polega na odtworzeniu sprawdzonej kopii zapasowej z kompatybilnym kodem; nigdy nie usuwa dowodów dotyczących rzeczywistych zamówień.

<a id="u6-record-bounded-evidence-and-actual-data-release-conditions"></a>

### U6. Udokumentowanie dowodów w zakresie etapu i warunków dopuszczenia rzeczywistych danych

**Cel:** Pozostawić rzetelne wskazówki operacyjne i miarodajny zapis wykonania zadania dla zrealizowanego zakresu.

**Wymagania:** R9; wspólne dla zadań wymagania dotyczące dowodów; wszystkie zrealizowane powiązania R/AE.

**Zależności:** Dowody z U1–U5.

**Pliki:** Utwórz `docs/architecture/b2b-orders.md` i `docs/verification/b2b-orders.md`. Zaktualizuj `docs/index.md` oraz wyłącznie sekcję TASK-B2B-001 w `docs/projects/b2b-orders.md`, gdy uzasadnią to faktyczne dowody implementacji. Sam plan nie zmienia stanu zadania.

**Sposób realizacji:** Udokumentuj strukturę danych, obsługiwane typy danych wejściowych i nieobsługiwane interpretacje, ponawianie poleceń, wybór zapisów historii, błędy źródeł, postępowanie w razie awarii oraz tworzenie kopii i odtwarzanie. Wskaż osobę odpowiedzialną za wdrożenie lub administratora danych oraz osobę zatwierdzającą umowę B2B jako odpowiedzialnych za decyzje o rzeczywistych danych wejściowych i prywatności. Nie wskazano jeszcze konkretnych osób ani nie wydano zgody. W zapisie dowodów powiąż kanoniczne ID, SHA źródeł, datę, dokładny wykaz wykonanych sprawdzeń i wyników oraz sprawdzenia pominięte.

**Scenariusze weryfikacji:**
1. Każde kanoniczne kryterium akceptacji w zakresie etapu ma test lub zapis faktycznego sprawdzenia interfejsu bądź odtworzenia. Wyłączone zapisy dotyczące PLN, wydania i automatycznej oceny zdolności pozostają wyraźnie oznaczone jako poza zakresem, a nie jako wykonane.
2. Udokumentowana procedura awaryjna wskazuje, że bez poświadczenia zapisu nie można uznać operacji za udaną. Zanim człowiek ręcznie powtórzy pracę, należy ustalić wynik na podstawie tego samego klucza lub historii; nie wolno wymyślać zdolności ani bez sprawdzenia ponownie importować danych.
3. Warunki dopuszczenia rzeczywistych danych określają cele poszczególnych pól, podstawę prawną, odbiorców i podmioty przetwarzające, dostęp, przechowywanie i usuwanie (także w kopiach i historii), realizację praw osób, pochodzenie danych o zdolności operacyjnej oraz wymaganą zgodę osoby odpowiedzialnej. Nie wyznaczają arbitralnego wspólnego okresu retencji, RPO/RTO, reguły VAT ani granicznego terminu dostaw.

**Oczekiwania dotyczące testów:** Te pliki opisowe nie wymagają nowych testów produktu; sprawdź odnośniki, kotwice, odwołania do dowodów, język i zgodność deklarowanych wyników z faktami.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacji

Poniższe sprawdzenia dotyczą przyszłej implementacji; nie są wynikami prac nad planem. Użyj wersji z `.node-version`, instaluj zależności zgodnie z plikiem blokady i jawnie wskazuj jednorazowe środowiska docelowe zgodnie z obowiązującymi zasadami zapewnienia jakości i bezpieczeństwa. Przy tworzeniu dokumentu nie uruchamiano kodu produkcyjnego, testów produktu ani procesu budowania.

| Sprawdzenie | Polecenie lub dowód | Warunek ukończenia |
|---|---|---|
| Kontrole statyczne | `npm run lint`, `npm run typecheck` | Brak nowych błędów w src, scripts i wygenerowanych typach |
| Zachowanie logiki domenowej i komponentów | `npm run test` | Przechodzą przypadki U1/U3/U4 oraz właściwe testy regresji receptur, PLN, WRK i OPS |
| Rzeczywisty zapis do bazy i migracja | `npm run test:integration` | Przechodzą próby ograniczeń U2/U5, rzeczywistych awarii, współbieżności i aktualizacji bazy z danymi |
| Kompilacja produkcyjna | `npm run build` | Budowanie na docelowym stosie z nowymi trasami i akcjami kończy się powodzeniem |
| Podstawowy test zbudowanej aplikacji B2B | Proponowane polecenie `npm run test:b2b:production` | Przechodzą sprawdzenia akcji, stron i API z użyciem plików cookie oraz niezależna próba ponowienia po odtworzeniu |
| Dowody braku regresji przez HTTP | `npm run test:plans:production`, `npm run test:workforce:production`, `npm run test:sales:production` | Zmiany kolekcji i procedur przechwytujących operacje na użytkownikach nie naruszają istniejących uprawnień ani historii |
| Kontrola zależności i sekretów | `npm run security` i istniejące kontrole sekretów w CI | Oceniono faktyczne zastosowanie kontroli; przy odstępstwach wskazano odpowiedzialnego, przyczynę i datę przeglądu |
| Przegląd w przeglądarce | Pauza na przegląd w środowisku testowym uruchomionym przez podstawowy test zbudowanej aplikacji B2B | Istnieją zapisy faktycznych prób obu trybów przyjęcia, obsługi klawiatury i fokusu, błędów, historii, widoku na telefonie, tablecie i komputerze, powiększenia oraz czytelności bez animacji |
| Kontrola dokumentacji | Przegląd ścieżek względnych, kotwic w źródłach, powiązań REQ/AC i SHA właściwego dla dowodów | Materiały nie zawierają nieaktualnych zgód, nieuzasadnionych deklaracji pokrycia ani rzeczywistych danych |

Macierz uprawnień: administrator ma osobne uprawnienia do odczytu, zapisu, weryfikacji i potwierdzenia; role editor i baker, użytkownik anonimowy i nieważna sesja oznaczają odmowę wszystkich operacji B2B. Przy każdej odmowie wykaż, że nie zwrócono chronionej treści ani nie zmieniono danych. Sprawdź bezpośrednie wywołania kolekcji i rozwinięte relacje, a także dostęp do akcji i stron. Wymagane próby rzeczywistych niepowodzeń obejmują rozróżnienie awarii źródła i pustego wyniku, wycofanie dopisania rekordu, transakcję o wartości null, konflikt blokad, rzeczywiste niepowodzenie zatwierdzenia transakcji, ustalenie wyniku po przekroczeniu czasu oczekiwania, nieaktualny stan bazowy i współbieżne potwierdzenia.

Po testach syntetycznych R9 nadal jest warunkiem wydania: administrator danych lub osoba odpowiedzialna za wdrożenie oraz osoba odpowiedzialna za przegląd B2B i prywatności muszą zatwierdzić przetwarzanie rzeczywistych danych kontaktowych i handlowych oraz przekazanie do eksploatacji. P0 obowiązuje przed użyciem rzeczywistych kont lub danych; P1 obowiązuje dodatkowo przy obsłudze rzeczywistych zdarzeń produkcyjnych. Ten etap nie rejestruje żadnego zdarzenia produkcyjnego. Ani syntetyczne dane testowe, ani pomyślny wynik CI nie zastępują tych zgód.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- U1–U6 dostarczają ścieżkę w określonym zakresie: przyjęcie → weryfikacja → jawne potwierdzenie → historia, wraz z formularzami klienta, kontaktu, pozycji, umowy i sprawdzeń o określonych typach pól.
- Spełnienie R1–R8 i wybranych zapisów kanonicznych kryteriów akceptacji potwierdzają testy wykonywalne lub rzeczywiste próby w przeglądarce dla wskazanego SHA implementacji. Warunki z pól „Weryfikacja” poszczególnych etapów są spełnione; komunikaty rzetelnie przedstawiają błędy źródła i zapisu oraz odmowę dostępu.
- Migracja rozszerzająca schemat wypełnionej bazy i niezależne odtworzenie wykazują zachowanie dokładnych wartości historycznych i poprawność ponowień każdego rodzaju polecenia bez naruszenia relacji REC/PLN/INV/OPS/WRK.
- Potwierdzone ilości, oznaczenia ręcznej oceny lub braku weryfikacji zdolności oraz historia jawnych decyzji pozostają powiązane z konkretnymi zapisami. Różnice w kodzie nie wprowadzają automatycznej identyfikacji, cyklu życia realizacji, przekazywania do PLN/WRK ani mechanizmu faktur lub eksportu.
- Udokumentowano faktyczne wyniki wymaganych kontroli statycznych, testów integracyjnych, budowania, prób HTTP, kontroli bezpieczeństwa i sprawdzeń w przeglądarce, w tym niepowodzenia i pominięte sprawdzenia. Usunięto porzucone eksperymenty, nieużywany kod i flagi w kodzie produkcyjnym służące wyłącznie testom.
- Po niezależnym przeglądzie aktualizowany zapis realizacji trafia wyłącznie do TASK-B2B-001; właściwe dokumenty źródłowe nadal określają zachowanie w szerszym zakresie. R9 pozostaje wyraźnie oznaczone jako niezatwierdzone, dopóki nie zostanie odnotowana decyzja osoby odpowiedzialnej za użycie rzeczywistych danych.
