---
title: Plan zebrania dowodów weryfikacji PLN
type: test
date: 2026-11-29
deepened: 2026-11-30
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="pln-assurance-evidence---plan"></a>

# Plan zebrania dowodów weryfikacji PLN

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Osoba odpowiedzialna za wydanie ma sprawdzalne dowody, że ponowienie zatwierdzenia i utrata dostępu do źródła nie zmieniają ani nie ujawniają zatwierdzonego planu.
- **Sposób realizacji:** Rozszerzyć istniejące testy bazy po migracji i zbudowanego serwera o trzy przypadki, dla których stwierdzono brak dowodów, a następnie uzgodnić zapisy potwierdzające dostarczenie zmiany (KTD1–KTD4).
- **Dokumenty rozstrzygające:** `docs/product-plan.md` → `docs/projects/engineering-assurance.md#task-ass-006` → `docs/engineering-assurance.md#ass-release-evidence`, `#ass-access`, `#ass-integrity`; zachowanie PLN nadal określa `docs/specs/production-plans.md` wraz z wdrożoną architekturą PLN.
- **Zakres prac:** TASK-ASS-006, ograniczony do testów regresji PLN i dowodów na potrzeby wydania. Prace dostarczają dowodów dotyczących ryzyka tej funkcji zgodnie z zasadami ASS-001, ale nie zamykają zadań ASS dla całego systemu. TASK-ASS-002 dotyczy wprost operacji na recepturach; ten plan nie zmienia go w zadanie PLN.
- **Organizacja prac:** Jedna zmiana obejmuje testy i dowody: sprawdzenia U1–U3 oraz uzgodnienie zapisów w U4. Utworzyć osobną gałąź i drzewo robocze na podstawie pobranej wersji `origin/main`, sprawdzić punkt wyjścia i przenieść tam ten plan. Za implementację, przegląd kodu, PR, CI i późniejsze scalenie odpowiada osoba zlecająca.
- **Warunek zatrzymania:** Jeśli da się odtworzyć naruszenie kontraktu produktu, nie można kontynuować prac w zakresie ograniczonym do weryfikacji. Zachować dowód niepowodzenia, ustalić przyczynę i przed rozszerzeniem implementacji wyraźnie wskazać konieczną zmianę zachowania. Brak dowodu nigdy nie oznacza zaliczenia sprawdzenia.

---

<a id="product-contract"></a>

## Kontrakt produktu

<a id="summary"></a>

### Podsumowanie

Prace uzupełniają dowody dotyczące ponowienia zatwierdzenia, odmowy odczytu całej historii po utracie dostępu do źródła oraz odrzucenia próby dopisania danych na podstawie sfałszowanego upoważnienia przez uprzywilejowane Local API.
Wyniki mają wskazywać rzeczywisty kod, środowisko i zakres sprawdzeń.

<a id="problem-frame"></a>

### Opis problemu

PR [#56](https://github.com/slawinski/5ciastek/pull/56) dostarczył podstawową funkcjonalność PLN, ale pozostawił trzy jawne luki dowodowe w `docs/verification/production-plans.md#retained-pr-residuals--deliberately-unapplied`.
Dotychczasowe testy obejmują identyczne ponowienie, prywatną historię bez wcześniejszej publicznej wersji oraz odmowę dopisania przy włączonej kontroli dostępu.
Nie rozróżniają wszystkich wskazanych przypadków granicznych, na podstawie których osoba odpowiedzialna za wydanie ocenia integralność i poufność zatwierdzonego planu.

<a id="requirements"></a>

### Wymagania

Poniższe wymagania określają, co należy sprawdzić w ramach tego planu. Nie wprowadzają nowych decyzji produktowych; rozstrzygające pozostają wskazane dokumenty źródłowe.

**Zatwierdzenie i historia**

- R1. Ponowne użycie klucza zapisanego przy zatwierdzeniu z inną wersją lub podstawą musi dać konflikt bez zmiany zapisanej historii i aktualnego zatwierdzenia; identyczne ponowienie zwraca pierwotny wynik. Źródło: PLN-REQ-007/008, PLN-AC-006/007; `docs/engineering-assurance.md#ass-integrity`; istniejący kontrakt klucza w `docs/architecture/production-plans.md#history-and-transactions`.
- R2. Po utracie dostępu do publikacji w dowolnej wersji planu serwis, lista, REST i odczyt z rozwiniętymi relacjami nie ujawniają żadnej części planu, także wcześniejszej publicznej wersji i jej zatwierdzenia. Źródło: PLN-REQ-004/007/008, PLN-AC-002/006/007; `docs/engineering-assurance.md#ass-access`; istniejący kontrakt całego planu w `docs/architecture/production-plans.md#actor-and-trust-boundaries`.

**Granica zaufania i dowody**

- R3. W obu kolekcjach hook musi odrzucić upoważnienie do dopisania sfałszowane w JSON, także przy `overrideAccess: true`, bez zmiany danych. Źródło: PLN-REQ-007/008, PLN-AC-006/007; `docs/engineering-assurance.md#ass-access` i istniejąca w architekturze PLN granica zaufania oparta na symbolu.
- R4. Wyniki zawierają SHA, datę, środowisko, wykonane sprawdzenia i pominięcia oraz zweryfikowany wynik scalenia PR #56. Źródło: TASK-ASS-006, `docs/engineering-assurance.md#ass-release-evidence`, `docs/projects/README.md#common-evidence`.
- R5. Zachowanie produkcyjne pozostaje bez zmian; potwierdzony defekt wymaga jawnej diagnozy i decyzji o ewentualnym rozszerzeniu zakresu. Źródło: instrukcja użytkownika.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. **Sprawdza R1.** Po zatwierdzeniu P/v1 kluczem K próba zatwierdzenia v2 tym samym kluczem albo zmiana samej podstawy przy zachowaniu K kończy się konfliktem. Ponowienie pierwotnego polecenia zwraca to samo potwierdzenie, a później zatwierdzona v2 pozostaje aktualna.
- AE2. **Sprawdza R2.** Ten sam autor zatwierdza publiczną wersję P/v1, a następnie P/v2 z publikacjami publiczną i prywatną. Po zmianie roli administrator → baker nie może odczytać żadnej części P; v1 nie wraca jako aktualna. Jego własny plan kontrolny, zawierający wyłącznie publiczne źródła, nadal jest widoczny.
- AE3. **Sprawdza R3.** Administrator w rzeczywistej transakcji przekazuje zwykły JSON w `planAppend` oraz poprawne dane do dopisania przez Local API z pominięciem ACL. W obu kolekcjach hook odmawia zapisu, a niezależne połączenie widzi niezmieniony stan.

<a id="scope-boundaries"></a>

### Granice zakresu

Zakres obejmuje wykonywalne sprawdzenia dostarczające dowodów dla R1–R4 z zastrzeżeniem R5. Nie obejmuje implementacji kolejnej funkcji PLN ani ponownego planowania procesu zakończonego w PR #56.
Nie planuje się zmian w kodzie wykonywanym produkcyjnie, zależnościach, schemacie, migracjach, interfejsie użytkownika ani ACL. Plan nie stanowi potwierdzenia zgody prawnej, zgody na użycie rzeczywistych danych ani włączenia ochrony gałęzi.
Rozważono dodatkowy system kontroli dostępu, mechanizm ponowień, kolekcję produkcyjną służącą wyłącznie testom oraz uniwersalny rejestr dowodów. Nie powstaną, ponieważ przeanalizowane kontrakty już zapewniają potrzebne mechanizmy. Warunkiem ponownego rozważenia tej granicy jest wykazanie defektu.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

Pełne włączenie mechanizmów egzekwowania ASS-006 i wykazanie, że zwykłe scalenie zostaje zablokowane, wymagają odrębnej próby zabezpieczeń o wyznaczonym zakresie, z wykorzystaniem rzeczywistych możliwości repozytorium.
Decyzje dotyczące prywatności rzeczywistych danych, ich retencji i częstotliwości odtwarzania należą nadal do osób odpowiedzialnych za wdrożenie i domenę. Znaczenie zdarzeń w ASS-004, śledzenie pochodzenia danych w ASS-007 oraz adaptery PLN-002 to odrębne zadania.
Problem z walidacją szablonu scenariusza, opisany już jako zastrzeżenie w dowodach publikacji PLN, nadal należy do obszaru scenariuszy.

---

<a id="planning-contract"></a>

## Ustalenia planistyczne

<a id="baseline-and-priority"></a>

### Stan wyjściowy i priorytet

Uzasadnienie priorytetów w `docs/plans/2026-11-27-1647-feat-approved-production-plans-plan.md#portfolio-priority-and-selection` wskazuje ASS jako następny obszar po PLN. Użytkownik potwierdził ten priorytet i powierzył wybór prac o ograniczonym zakresie.
Trzy odnotowane luki w weryfikacji można już uzupełnić, ponieważ istnieją odpowiednie serwisy, kolekcje, dane testowe i zestaw testów korzystający z rzeczywistego HTTP. Pozwala to od razu i mniejszym kosztem zweryfikować plan, który właśnie stał się wiążący.

Odczyt danych z GitHuba z 2026-11-29 potwierdza, że PR #56 ma stan MERGED: został scalony z `main` o **2026-11-29T18:43:02Z**, a SHA scalenia to **0c26e7fc400d82f7e02fbe07b1d0d92d778683e0**.
Sprawdzenie `verify` zakończyło się powodzeniem: [zadanie CI](https://github.com/slawinski/5ciastek/actions/runs/46296526702/job/141451659882). Pole decyzji z przeglądu na GitHubie jest puste; nie należy przypisywać PR-owi akceptacji w przeglądzie na GitHubie ani wnioskować, że przegląd był wymuszany.
Ponowny odczyt **2026-11-30** potwierdził powyższe dane scalenia i pomyślny wynik sprawdzenia. W kopii roboczej użytej do analizy przy **67f75e6** drzewo śledzonych plików jest takie samo jak w pobranej wersji `origin/main` wskazanej przez SHA scalenia; różne identyfikatory commitów wynikają ze scalenia z użyciem squash.
Implementację należy rozpocząć w nowym, odizolowanym drzewie opartym na `origin/main`, zamiast dodawać zmiany do już scalonej gałęzi funkcji. Zachować pierwotną główną kopię roboczą i niezwiązane z zadaniem prace w `docs/ideation/`.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Rozszerzyć istniejące testy rzeczywistych granic systemu.** W `src/tests/production-plans.integration.test.ts` sprawdzić SQLite, serwis i Local API, a w `scripts/production-plans-smoke.ts` — akcje uwierzytelniane ciasteczkiem i REST. Izolacja danych syntetycznych i niezależny odczyt stanu w tych testach już odpowiadają potrzebom R1–R3. Test z atrapą ACL nie potwierdzi zachowania hooka ani HTTP.
- KTD2. **W każdym przypadku ustalić, które zabezpieczenie spowodowało odmowę.** W R1 zmieniać tylko jedno pole polecenia naraz. W R2 użyć mieszanej historii jednego właściciela oraz publicznego planu kontrolnego, którego ograniczenie nie dotyczy. W R3 użyć konta administratora, aktywnej transakcji i danych spełniających pozostałe wymagania, w tym warunki unikatowości. Sprawdzić kod 403 i błąd właściwy dla hooka, zamiast uznawać dowolną odmowę. Zapobiega to fałszywemu zaliczeniu testu z powodu innego właściciela, braku transakcji, błędu walidacji lub naruszenia unikatowości.
- KTD3. **Jawnie ustawiać kontrolę dostępu w używanej wersji oprogramowania.** We wszystkich zwykłych odczytach i poleceniach zachować `overrideAccess: false` i przekazywać uwierzytelnionego użytkownika; tylko próba ataku w R3 celowo używa `true`. Sprawdzić istniejące zabezpieczenie kolekcji w `beforeChange` przez Local API, przekazując użytkownika, kontekst JSON i aktywną transakcję w tym samym żądaniu. Aktualna [dokumentacja Local API systemu Payload](https://payloadcms.com/docs/local-api/access-control) opisuje jawne wymuszanie kontroli dostępu i przekazywanie tego samego żądania między wywołaniami. Context7 udostępnił aktualną dokumentację, ponieważ nie miał w indeksie wersji 3.94.2. Zalecenia dotyczące domyślnej kontroli dostępu i transakcji SQLite nie zastępują kontraktu własnego adaptera repozytorium, który szereguje operacje. Z dokumentacji nie wynika potrzeba zmiany adaptera ani zależności.
- KTD4. **Uzgodnić zapisy potwierdzające wyniki tam, gdzie są już prowadzone.** Dopisać dowody z nowych sprawdzeń w `docs/verification/production-plans.md` i umieścić odsyłacz w wybranej sekcji ASS-006. W sekcji zadania PLN zaktualizować informacje o dostarczeniu na podstawie zweryfikowanych danych PR #56. Zachować wcześniejsze niepowodzenia, historię nieuwzględnionych uwag i zastrzeżenia dotyczące zakresu; nie oznaczać wstecz jako zaliczonego sprawdzenia, które wcześniej się nie powiodło lub którego nie wykonano.

Porównywanie konkurencyjnych rozwiązań nie jest potrzebne: testy na rzeczywistej bazie i zbudowanym serwerze są już przyjętą praktyką i nie pozostał żaden istotny wybór dotyczący sposobu implementacji.

<a id="assumptions"></a>

### Założenia

Poniżej zapisano niepotwierdzone wybory agenta dokonane na podstawie upoważnienia użytkownika do samodzielnego ustalenia priorytetu. Nie są to decyzje produktowe uzgodnione podczas sesji.

- AS1. Właściwym następnym krokiem w ASS jest zebranie dowodów dotyczących PLN w ramach jednego zadania TASK-ASS-006. Jego szeroki zakres obejmuje testy regresji na potrzeby wydania; sprawdzenia te nie należą do ASS-002, które dotyczy receptur, ani do ASS-004, które dotyczy rejestratora.
- AS2. Istniejące implementacje spełniają R1–R3. Analiza statyczna przemawia za tym założeniem, ale nie potwierdza wyniku wykonania; w razie niepowodzenia testu istniejącego zachowania obowiązuje R5.
- AS3. Uprawnienia administratora w całej instalacji i uprawnienia roli baker do własnych planów pozostają dokładnie takie, jak opisano w architekturze PLN. Prace te nie zatwierdzają tego przypisania uprawnień dla żadnego nowego wdrożenia.
- AS4. Aktualizacja potwierdzeń dostarczenia PLN jest proporcjonalna do zmiany. Ostateczne nadanie stanu `done` wymaga przeglądu wszystkich istniejących dowodów wspólnych dla zadania; samo scalenie ani ten węższy zestaw testów nie wystarczą.

<a id="single-pass-behavior-trace-and-coverage-delta"></a>

### Przegląd przebiegu operacji i luk w testach

Poniższe zestawienie powstało w jednym przebiegu analizy statycznej i obejmuje wyzwalacze operacji, odpowiedzialność, zmiany stanu i ścieżki błędów. Podczas planowania nie uruchamiano sprawdzeń produktu.

| Badana granica | Obecne zachowanie i dowody | Czego nie rozróżniają obecne testy |
|---|---|---|
| Żądanie zatwierdzenia | `src/features/production-plans/service.ts` wyznacza odcisk polecenia po jego sparsowaniu, wyszukuje zapis według osoby zatwierdzającej i requestKey, zgłasza konflikt przed obsługą wskazanej wersji, a przy identycznym ponowieniu zwraca pierwotne potwierdzenie | Istniejące testy integracyjne zmieniają zapisywaną treść, ponawiają zatwierdzenia i odrzucają nieaktualne podstawy zatwierdzeń z nowymi kluczami; nie zmieniają wersji ani podstawy przy użyciu klucza już zapisanego zatwierdzenia |
| Odczyt całego planu | `src/features/production-plans/access.ts` wylicza wersje użytkownika, odmawia dostępu do wszystkich wersji planu, jeśli choć jedna publikacja jest niedostępna, a następnie ustala widoczność zatwierdzeń na podstawie dostępnych wersji | Istniejące testy obniżenia uprawnień obejmują wyłącznie prywatną historię, więc nie wykryją powrotu do wcześniejszego publicznego zatwierdzenia |
| Zaufanie przy dopisywaniu | `src/features/production-plans/access.ts` wymaga symbolu, transakcji i roli operacyjnej; `src/collections/production-plans.ts` niezależnie ponawia to sprawdzenie w `beforeChange` i pozwala zatwierdzać tylko administratorom | Istniejące próby ze sfałszowanym kontekstem używają `overrideAccess: false`, więc odmowa na poziomie ACL może ukryć brak zabezpieczenia w hooku |
| Widok zwracany przez serwis | `readPlan` odczytuje wersje i zatwierdzenia w jednej szeregowanej transakcji, zgłasza błąd, gdy żadna wersja nie jest widoczna, i ustala aktualne zatwierdzenie według najwyższego widocznego potwierdzenia; `listPlans` tworzy widok z przefiltrowanych wersji | Bez dowodu dla R2 osłabiona ACL mogłaby zwrócić starszą publiczną historię jako pozornie poprawny aktualny plan |
| HTTP | `plan.actions.ts` ustala tożsamość użytkownika na podstawie ciasteczka; funkcje pomocnicze testów dymnych wywołują akcje zbudowanego serwera i REST na głębokości 5 | Obecny test HTTP po obniżeniu uprawnień obejmuje plan wyłącznie prywatny, bez mieszanej historii zatwierdzeń i widocznego planu kontrolnego |

Za niezmienną treść planu i potwierdzenia odpowiada PLN; uprawnienia do publikacji receptur pozostają w gestii REC. Prace nie dotyczą semantyki trwałych strumieni ani nie wymagają nowej decyzji DEC-002. Obliczanie masy nie zmienia się, więc nie ma potrzeby ponownie rozpatrywać DEC-001.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

Zmiany w testach pozwalają obserwować istniejące granice systemu, zamiast wprowadzać nową ścieżkę wykonania.

**Przepływ danych:** akcja z ciasteczkiem / żądanie REST → uwierzytelniony użytkownik → serwis i ACL kolekcji → zapisana treść albo odmowa; atak przez Local API → pominięcie ACL → hook kolekcji → odmowa. Po każdej próbie zmiany niezależny odczyt z SQLite pokazuje wiersze zapisane w zatwierdzonych transakcjach.

**Cykl życia:** zatwierdzenie publicznej v1 → zatwierdzenie v2 ze źródłami publicznymi i prywatnymi → obniżenie uprawnień tego samego właściciela → brak P we wszystkich dostępnych mu widokach historii i stanu aktualnego. Osobny publiczny plan kontrolny pozostaje widoczny przez te same ścieżki odczytu.

**Rozstrzygnięcia:** zapisany klucz + identyczne polecenie → pierwotne potwierdzenie; zapisany klucz + zmieniona wersja lub podstawa → konflikt; brak dostępu do źródła planu → odmowa dostępu do całego planu; deklaracja uprawnienia do dopisania w JSON z pominięciem ACL → odmowa w hooku. To istniejące ścieżki wykonania, które rozróżniają R1–R3.

<a id="risk-data-and-owner-map"></a>

### Ryzyko, dane i odpowiedzialność

Wszystkie zestawy danych testowych wykorzystują syntetyczną treść planów odpowiadającą danym wewnętrznym lub wrażliwym biznesowo oraz tymczasowe odwołania do kont osobistych. Modelowane zagrożenia pochodzą od uwierzytelnionego użytkownika ponownie używającego klucza, właściciela próbującego po obniżeniu uprawnień odczytać zapisane prywatne migawki oraz użytkownika Local API fałszującego kontekst JSON. Testy nie wprowadzają rzeczywistych danych pracowników ani klientów i nie angażują zewnętrznych odbiorców.

| Zagrożenie / skutek praktyczny | Zabezpieczenie i powiązane wymagania | Obserwowalny dowód | Odpowiedzialność |
|---|---|---|---|
| Ponowne użycie klucza zatwierdza inną treść | R1; PLN-REQ-007/008 | U1: status konfliktu, niezmienione wiersze w niezależnym odczycie i ten sam identyfikator aktualnego zatwierdzenia | Osoba wdrażająca zmianę; osoba weryfikująca wydanie |
| Starsze zatwierdzenie pojawia się ponownie po ukryciu nowszej, prywatnej wersji | R2; ass-access; PLN-REQ-004 | U2: brak całego planu, pozytywna próba kontrolna i porównanie z utrwalonym stanem odczytanym bez ograniczeń dostępu | Osoba wdrażająca zmianę; osoba weryfikująca wydanie |
| Zapisana prywatna treść wycieka przez zagnieżdżone relacje | R2; ass-access | U2: odpowiedzi list, widoków szczegółowych i akcji na głębokości 0 i z rozwiniętymi relacjami nie zawierają żadnej z dwóch wersji ani ich potwierdzeń | Osoba wdrażająca zmianę |
| Pominięcie ACL wystarcza, aby upoważnienie zadeklarowane w JSON zadziałało | R3; ass-access | U3: w obu kolekcjach błąd 403 właściwy dla hooka pomimo aktywnej transakcji i poprawnych danych | Osoba wdrażająca zmianę |
| Zapisy sugerują większy stopień ukończenia prac lub szerszą zgodę prawną, niż wynika z dowodów | R4; ass-release-evidence | U4: dokładne identyfikatory scalenia i sprawdzenia, wyniki z zastrzeżeniami i aktualizacja stanu zadań w ograniczonym zakresie | Osoba zlecająca lub odpowiedzialna za wydanie; za rzeczywiste użycie odpowiada właściciel wdrożenia |

Zmiany zapisanych danych ograniczają się do własnych tymczasowych zestawów testowych; nie potrzeba nowej migracji ani operacyjnej procedury odtwarzania. Zachować istniejące asercje dotyczące migracji i odtwarzania oraz odczyt kontrolny po zatrzymaniu serwera.
Dowody kontroli dostępu uzyskane na danych syntetycznych nie rozstrzygają, jakie przepisy dotyczą rzeczywistego wdrożenia, jak długo przechowywać dane ani czy wydanie P0 zostało zatwierdzone. Nie przypisuje się nikomu przeglądu prawnego ani zgody operacyjnej bez dowodów.

---

<a id="implementation-units"></a>

## Etapy realizacji

<a id="u1-distinguish-conflicting-approval-key-reuse-from-identical-replay"></a>

### U1. Odróżnić konflikt przy ponownym użyciu klucza zatwierdzenia od identycznego ponowienia

**Cel:** Wykazać R1 niezależnie od zachowania przy nieaktualnej wersji bieżącej i przy nowym kluczu.
**Wymagania:** R1, R5; AE1. **Zależności:** zweryfikowany, odizolowany punkt wyjścia do implementacji.
**Pliki:** `src/tests/production-plans.integration.test.ts`; `scripts/production-plans-smoke.ts`.
**Sposób realizacji:** Zgodnie z KTD1–KTD3 rozszerzyć istniejący zestaw testowy obejmujący zatwierdzenie i kolejną wersję. Nie zmieniać pierwotnego polecenia. Przed każdą próbą ponownego użycia klucza za pomocą niezależnego klienta odczytać w ustalonej kolejności utrwalone wiersze potwierdzeń i wersji oraz identyfikator aktualnego zatwierdzenia.
**Wzorce do wykorzystania:** istniejące `approvalCommand`, `nextApproval`, klient `independent` i funkcja pomocnicza `action` do wywoływania akcji zbudowanego serwera.
**Uwaga wykonawcza:** Najpierw ustalić zachowanie zainstalowanej wersji; sam brak testu nie uzasadnia zmiany kodu produkcyjnego.
**Scenariusze testowe:**
1. Sprawdza AE1. Po zapisaniu K dla v1 zachować K i zmienić tylko `revisionId`, wskazując rzeczywistą następną wersję. Wymagać od API statusu konfliktu 409; odróżnić go od błędów braku wskazanej wersji i błędów walidacji.
2. Przy tym samym K zmienić tylko `expectedApprovalId` z pierwotnej wartości na inny poprawny identyfikator utrwalonego potwierdzenia i wymagać 409. Nie zmieniać planu, wskazanej wersji, użytkownika ani klucza.
3. Po obu konfliktach sprawdzić dokładną zgodność wierszy potwierdzeń i wersji oraz identyfikatora aktualnego zatwierdzenia ze stanem sprzed prób. Ponowić pierwotne polecenie i otrzymać pierwotne potwierdzenie bez dopisania wiersza.
4. Po zatwierdzeniu v2 osobnym, nowym poleceniem ponowić żądanie z K: wynikiem ma być stare potwierdzenie, a aktualną wersją nadal v2. Wywołać akcję zbudowanego serwera zarówno ze zmienioną treścią pod tym samym kluczem, jak i z identycznym poleceniem; sprawdzić istniejącą kategorię konfliktu w postaci serializowanej.
**Weryfikacja:** Oba zmienione warianty zawodzą właśnie z powodu konfliktu odcisków poleceń, uprawnione identyczne ponowienie nadal się udaje, a niezależny odczyt utrwalonego stanu zgadza się z widokami zwracanymi przez serwis i akcję.

<a id="u2-prove-mixed-history-whole-plan-denial-after-downgrade"></a>

### U2. Wykazać odmowę dostępu do całego planu z mieszaną historią po obniżeniu uprawnień

**Cel:** Wykazać R2, odróżniając brak uprawnień do źródła od odmowy wynikającej z własności planu.
**Wymagania:** R2, R5; AE2. **Zależności:** ewentualne wspólne dane testowe przygotowane w U1; bez zależności od nowych asercji U1.
**Pliki:** `src/tests/production-plans.integration.test.ts`; `scripts/production-plans-smoke.ts`.
**Sposób realizacji:** Dodać osobne syntetyczne konto administratora będącego właścicielem planu, a drugie konto administratora zachować do weryfikacji. Właściciel tworzy i zatwierdza publiczną v1 planu P i v2 tego planu z mieszanymi źródłami, a także osobny publiczny plan kontrolny. Obniżyć uprawnienia tylko właścicielowi i od nowa pobrać jego dane użytkownika oraz sesję. Stosować KTD2 do wszystkich asercji. Przygotować nowe dane po istniejących asercjach opartych na stałych liczbach rekordów albo ograniczyć te asercje do pierwotnego planu, aby dodatkowe dane nie zakłóciły niezależnych sprawdzeń współbieżności i odtwarzania.
**Wzorce do wykorzystania:** istniejące fragmenty tworzące prywatne publikacje i obniżające rolę; `listPlans`, `readPlan`, sprawdzenia REST na głębokości 5 i niezależny odczyt stanu.
**Scenariusze testowe:**
1. Sprawdza AE2. Przed obniżeniem uprawnień wykazać, że v2 jest aktualna oraz że widać oba zatwierdzenia i obie utrwalone treści. Sprawdzić, czy zatwierdzenie odczytane z rozwiniętymi relacjami rzeczywiście zawiera obiekt wersji, aby test obejmował rozwijanie relacji, a nie tylko identyfikatory.
2. Po obniżeniu uprawnień `readPlan(P)` odmawia dostępu, a `listPlans` pomija P, ale nadal zwraca publiczny plan kontrolny tego samego właściciela. Uprawniony administrator wciąż widzi oba zatwierdzenia P i aktualną v2.
3. Local API z jawnie wskazanym użytkownikiem i włączoną kontrolą dostępu nie zwraca żadnych wersji ani zatwierdzeń P ani na głębokości 0, ani przy rozwiniętych relacjach. Bezpośrednie próby odczytu po identyfikatorach wersji i potwierdzeń kończą się odmową zarówno dla publicznej v1, jak i dla mieszanej v2. Żadna odpowiedź nie przedstawia v1 jako aktualnej ani nie zwraca jej utrwalonej treści.
4. Na zbudowanym serwerze próba pobrania szczegółów ze świeżym ciasteczkiem użytkownika o obniżonych uprawnieniach kończy się niepowodzeniem. Lista pobrana bez wybrania planu pomija P, lecz zawiera plan kontrolny. Odczyty list i szczegółów przez REST dla obu kolekcji na głębokościach 0 i 5 dają taki sam wynik. Sprawdzić treść odpowiedzi pod kątem wyróżników danych testowych, nie tylko status HTTP.
5. Poprawne odpowiedzi REST dla planu kontrolnego i relacje między zatwierdzeniami a wersjami sprzed obniżenia uprawnień potwierdzają działanie punktów końcowych i rozwijania relacji. Nie dodawać danych zablokowanych dokumentów jako zastępczego testu rozwijania relacji; badaną granicą jest rzeczywista relacja `revision` zatwierdzenia. Zachować istniejące sprawdzenie odpowiedzi 404 dla niedostępnego GraphQL, zamiast zakładać, że system udostępnia interfejs GraphQL.
6. W niezależnym odczycie surowe wiersze, w tym relacje planu, nie zmieniają się ani po odmowie, ani po dozwolonym odczycie. Odmowa dostępu do całego planu nie usuwa zapisanego planu ani nie zmienia jego obowiązującego zatwierdzenia.
**Weryfikacja:** Żadna odpowiedź serwisu, akcji, listy, odczytu po identyfikatorze ani odczytu z zagnieżdżonymi relacjami nie ujawnia P ani nie przywraca v1. Ten sam użytkownik o obniżonych uprawnieniach nadal może odczytać dozwolony plan kontrolny.

<a id="u3-exercise-forged-append-authority-past-the-collection-acl"></a>

### U3. Sprawdzić sfałszowane upoważnienie do dopisania po pominięciu ACL kolekcji

**Cel:** Wykazać R3 na poziomie hooka, odróżniając jego odmowę od odmowy ACL lub błędu walidacji.
**Wymagania:** R3, R5; AE3. **Zależności:** istniejące prawidłowo zapisane wersje i publikacje; U2 nie jest warunkiem wstępnym.
**Pliki:** `src/tests/production-plans.integration.test.ts`.
**Sposób realizacji:** Zgodnie z KTD2/KTD3 przy każdej próbie użyć zwykłego kontekstu JSON, rzeczywistego konta administratora i rzeczywistej transakcji. Podać poprawne dane wersji pochodzące z prawidłowo zapisanej treści oraz poprawne dane zatwierdzenia wskazujące zapisaną, jeszcze niezatwierdzoną wersję. Użyć nowych kluczy żądań i niewykorzystanych kombinacji planu i wersji lub numeru zatwierdzenia. Nie importować `appendContext` ani nie tworzyć rzeczywistego symbolu. Bezpiecznie zakończyć każdą transakcję otwartą przez test zgodnie ze sposobem, w jaki adapter porządkuje stan po błędzie.
**Wzorce do wykorzystania:** istniejące użycie `createLocalReq`, jawna granica transakcji adaptera i niezależne sprawdzenia w SQLite.
**Scenariusze testowe:**
1. Sprawdza AE3. Dla każdej kolekcji podjąć próbę utworzenia rekordu przez Local API z `overrideAccess: true` i `planAppend: true` w kontekście JSON; sprawdzić, czy hook zwrócił właściwy dla niego kod 403 i błąd oznaczający niezmienność historii.
2. Powtórzyć próbę, podając tekstowy klucz symbolu `5ciastek.plan-service-append` jako wartość JSON. Zgodność ciągu znaków nie powinna nadawać uprawnienia.
3. Po każdej odmowie przez niezależne połączenie dokładnie porównać utrwalone wersje, potwierdzenia i wiersze relacji ze stanem sprzed próby; aktualne zatwierdzenie pozostaje bez zmian. Następnie prawidłowy zapis i zatwierdzenie przez serwis nadal się udają, co potwierdza poprawność danych testowych i uporządkowanie stanu transakcji.
**Weryfikacja:** Obie kolekcje odrzucają pozornie poprawne, lecz niezaufane próby dopisania nawet po pominięciu funkcji kontroli dostępu. Błąd schematu, unikatowości lub blokady nie stanowi takiego dowodu.

<a id="u4-reconcile-delivery-and-scoped-assurance-receipts"></a>

### U4. Uzgodnić potwierdzenia dostarczenia i dowody weryfikacji w przyjętym zakresie

**Cel:** Dostarczyć osobie weryfikującej wydanie rzetelne dowody dla R4 i skorygować nieaktualną informację o oczekiwaniu na scalenie w zakresie uzasadnionym dowodami.
**Wymagania:** R4, R5. **Zależności:** wyniki U1–U3 i wymagany ciąg sprawdzeń.
**Pliki:** `docs/verification/production-plans.md`; `docs/projects/engineering-assurance.md` wyłącznie w zakresie TASK-ASS-006; `docs/projects/production-planning.md` wyłącznie w zakresie TASK-PLN-001; w `docs/architecture/production-plans.md` tylko nieaktualne końcowe zastrzeżenie dotyczące dostarczenia, jeśli uzgodnienie zapisów tego wymaga.
**Sposób realizacji:**
1. Zastosować KTD4, korzystając z rzeczywistych dowodów dla bieżącej wersji źródeł. Przy pierwotnej uwadze #5 i odnotowanych mniej istotnych lukach zapisać, jakie działania podjęto w ramach tych prac, zachowując informację o tym, czego nie wykonano wcześniej.
2. Dołączyć zweryfikowane dane o scaleniu i sprawdzeniu PR #56. Odróżnić SHA commitu powstałego przez squash od identyfikatorów lokalnych źródeł i wcześniejszego przeglądu. Podczas implementacji ponownie sprawdzić zapis na GitHubie; pomyślny przebieg `verify` dowodzi jedynie wykonania sprawdzenia.
3. Zastąpić nieaktualną informację o oczekującej publikacji PLN zweryfikowanymi faktami o dostarczeniu. Przed nadaniem stanu końcowego ocenić komplet wspólnych dowodów zadania. Jeśli potwierdzenia nie wystarczają, zachować stan in-progress i nazwać pozostały warunek zakończenia. Nie twierdzić, że ten wąski zakres testów ponownie dowodzi spełnienia wszystkich kryteriów akceptacji PLN.
4. Zapisać TASK-ASS-006 w stanie in-progress wraz z dowodami dla tego zakresu i pozostałymi obowiązkami dotyczącymi egzekwowania zasad w całym systemie. Te prace nie wystarczają do nadania mu stanu done. Nie oznaczać ASS-001/002/003/005 jako ukończonych.
**Oczekiwane testy:** brak — uzgodnienie dokumentacji i dowodów nie wprowadza nowego zachowania produktu.
**Weryfikacja:** Odsyłacze prowadzą do celu, a identyfikatory SHA wskazują istniejące commity. Każdy wynik wskazuje wersję źródeł, na której uzyskano go podczas wykonania. Dotychczasowe pominięcia pozostają widoczne, a stan realizacji aktualizuje się wyłącznie w sekcjach zadań.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Wszystkie poniższe polecenia to sprawdzenia zaplanowane na etap implementacji, a nie wyniki bieżącej analizy. Użyć wersji Node wskazanej w `.node-version`, pliku blokady zależności, jawnie podanych syntetycznych sekretów i własnych tymczasowych baz SQLite. Zachować wcześniejsze asercje; nie ograniczać pełnego zestawu testów do nowych przypadków.

| Sprawdzenie | Istniejące polecenie lub metoda | Wymagany dowód |
|---|---|---|
| Odtwarzalna instalacja zależności | `npm ci` | Wymagane wersje Node i npm; manifest i plik blokady bez zmian |
| Analiza statyczna | `npm run lint`; `npm run typecheck` | Nowe sprawdzenia i funkcje pomocnicze przechodzą kontrolę typów i lintowanie |
| Regresja na poziomie jednostek i komponentów | `npm test` | Testy istniejącego zachowania nadal przechodzą; nie dopisywać fikcyjnego wyniku nowego testu jednostkowego |
| Baza danych, serwis i hooki | `npm run test:integration` | Przypadki U1–U3 wykonano na jednorazowych bazach po migracji, z niezależnym sprawdzeniem niezmienności stanu i zachowaniem dotychczasowych przypadków odtwarzania |
| Budowanie aplikacji | `npm run build` | Bieżące źródła dają się zbudować z jawnie wskazanym, odizolowanym celem kompilacji |
| HTTP dla PLN | `npm run test:plans:production` | Testy rzeczywistych akcji i REST w U1/U2 przechodzą, po czym następuje dotychczasowy niezależny odczyt po odtworzeniu |
| Regresja działania powiązanych funkcji | `npm run test:production`; `npm run test:scenarios:production` | Dotychczasowe testy dymne receptur i scenariuszy nadal przechodzą; zachować osobne zastrzeżenie o znanym niepowodzeniu testu przeglądarkowego scenariuszy |
| Bezpieczeństwo | `npm run security` | Wyniki skanowania i audytu oczyszczone z danych wrażliwych; istotne ustalenia ocenione zgodnie z obowiązującymi zasadami |
| Dokumentacja | Kontrola białych znaków w różnicach, odsyłaczy, kotwic i potwierdzeń | U4: dokładne identyfikatory, zmiany ograniczone do wskazanych zadań, brak zmian w kodzie produkcyjnym i migracjach |
| Przegląd i dostarczenie | Przegląd kodu w zakresie zmiany, za który odpowiada osoba zlecająca, oraz CI dla bieżącego SHA | Testy wykazują działanie badanego zabezpieczenia; potwierdzenia PR i scalenia zapisuje się dopiero po ich zweryfikowaniu |

Interfejs użytkownika się nie zmienia, więc ten zakres nie wymaga ponownego audytu wyglądu w przeglądarce przy różnych rozmiarach obszaru wyświetlania. Wymagany jest test dymny HTTP. Ocena zachowania umiejętności nie ma tu zastosowania, a sprawdzony manifest nie zawiera skryptu `release:validate`.
Jeśli test istniejącego zachowania się nie powiedzie, najpierw ustalić, czy przyczyną jest błąd danych lub narzędzi testowych, czy potwierdzony defekt produktu. R5 wyklucza wprowadzenie bez uzgodnienia poprawki kodu produkcyjnego lub osłabienie oczekiwanego wyniku. Zapisać dla osoby zlecającej niespełnioną asercję i diagnozę.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Dla R1–R3 istnieją dowody z testów bazy danych i, tam gdzie ma to zastosowanie, HTTP, wykonanych dla SHA implementacji i rozróżniających badane przypadki. Żadnego pominiętego przypadku nie zaliczono.
- Testy zachowują dotychczasowe działanie poprawnych ponowień, dostępu publicznego, odczytu stanu aktualnego i historii oraz migracji i odtwarzania. Obejmują pozytywne próby kontrolne wskazane w U1–U3.
- Sekcje właściwych zadań zawierają odsyłacze do potwierdzeń R4 z dokładnym zakresem, identyfikatorem źródeł, datą, niepowodzeniami i pominięciami.
- TASK-ASS-006 jako całość pozostaje nieukończone. Z wyników nie wywodzi się zgody na użycie rzeczywistych danych, zgody prawnej ani zatwierdzenia mechanizmów egzekwowania zasad w repozytorium.
- Różnice względem wersji wyjściowej obejmują tylko testy, narzędzia testowe i dowody w ustalonym zakresie oraz przeniesiony plan. Zachowanie produkcyjne pozostaje bez zmian, chyba że dla jawnie zdiagnozowanego defektu zapadnie odrębna decyzja o rozszerzeniu zakresu.
- Usunięto z zestawu zmian porzucone próby testowe i tymczasowe artefakty danych testowych; przy porządkowaniu usunięto wyłącznie własne tymczasowe zasoby z danymi syntetycznymi.
