---
title: Receptury w MVP-0 — plan
type: feat
date: 2026-11-24
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="mvp-0-recipes---plan"></a>

# Receptury w MVP-0 — plan

<a id="goal-capsule"></a>

## Cel i warunki realizacji

- Cel: Uprawniony redaktor publikuje recepturę, a piekarz znajduje ją i odczytuje ilości dla wybranego uzysku na podstawie niezmiennych danych historycznych.
- Środki: wspólna aplikacja oparta na Next.js App Router i Payload, niezmienne opublikowane wersje receptur oraz dokładne skalowanie (KTD1–KTD4).
- Dokumenty rozstrzygające: MVP-0 w `docs/product-plan.md` → TASK-REC-001–005/007 w `docs/projects/recipes.md` → `docs/specs/recipes.md` → zatwierdzona decyzja DEC-001, `docs/design-system.md`, `docs/engineering-assurance.md`.
- Realizacja: po implementacji i lokalnej weryfikacji prace wracają do LFG. LFG odpowiada za uproszczenie kodu, przegląd, weryfikację w przeglądarce, commity, wysłanie zmian, otwarcie PR i decyzję na podstawie wyniku CI. Bez scalania zmian.
- Warunki przerwania prac: unieważnienie zatwierdzonych zasad precyzji, brak dostępu do wymaganego dokumentu opisującego przebieg prac, niespełnienie warunku wstępnego implementacji lub niepowodzenie weryfikacji, którego nie można usunąć.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

MVP-0 dostarcza publikację, historię, katalog i skalowanie receptur w docelowej aplikacji Next.js/Payload. Migracja zachowuje istniejące trasy i motyw.

<a id="problem-frame"></a>

### Opis problemu

Piekarz potrzebuje pełnego składu i procesu, których późniejsza edycja surowca nie zmieni. Obecna aplikacja zawiera kalkulatory domowe i demonstracyjne widoki, ale nie ma trwałej publikacji receptur ani autoryzowanego katalogu.

<a id="requirements"></a>

### Wymagania

**Precyzja i publikacja**

- R1. Zapisywane masy receptury i składników są wyrażone w g z precyzją 0,001 g; wejście dokładniejsze jest odrzucane, bez cichej konwersji. Na granicach stałej precyzji zaokrąglenie jest do najbliższej 0,001 g, dokładne połowy w górę.
- R2. Obliczenia skalowania i wkładu zakwasu nie zaokrąglają wyników pośrednich i zawsze korzystają z opublikowanej bazy. Pomocnicza masa porcji musi po tym samym zaokrągleniu równać się sumie składników / N, bez dodatkowej tolerancji; prezentacja nie zmienia zapisu.
- R3. Redaktor zapisuje szkic i jawnie publikuje pełną samodzielną recepturę według REC-REQ-001–006/014–015 i REC-AC-001–007. Historia zachowuje masy, kompozycję, klasyfikację, nazwy i stabilne relacje; błędna publikacja niczego nie zatwierdza.

**Katalog i skalowanie**

- R4. Zalogowany piekarz przegląda wyłącznie dostępne publikacje, filtruje nazwę i odczytuje wersję, proces oraz masy; błąd pobrania ma ponowienie odrębne od pustego wyniku (REC-REQ-007 / REC-AC-008–009).
- R5. Katalog umożliwia presety 10/15/20/30 szt. oraz g/kg/% z równoczesnymi masami, pełną podstawą mąki i jawnymi brakami kompozycji (REC-REQ-008–012 / REC-AC-010–014). Odczyt i przeliczenia niczego nie zapisują.

**Migracja oraz zapewnienie jakości i bezpieczeństwa**

- R6. Wszystkie istniejące trasy `/`, `/hydration`, `/bake-a-long`, `/bake-history`, `/profile`, ich kalkulacje i nawigacja pozostają dostępne zgodnie z macierzą przed/po TASK-REC-002. Tokeny i CSS Modules pozostają zgodne z TASK-REC-007.
- R7. Serwer odmawia nieuprawnionej edycji, publikacji i odczytu prywatnych danych przez każdy udostępniony interfejs; implementacja i dowody respektują granice P0 z `docs/engineering-assurance.md`.
- R8. Weryfikacja obejmuje instalację zależności zgodnie z plikiem blokady, analizę kodu linterem, sprawdzenie typów, testy jednostkowe i integracyjne, zbudowanie i uruchomienie wersji produkcyjnej, sprawdzenie działania w przeglądarce oraz skany bezpieczeństwa. Należy podać rzeczywiste wyniki i wskazać braki.

<a id="key-decisions"></a>

### Kluczowe decyzje

- **DEC-001: precyzja pozwalająca zachować masy składników poniżej grama** (rozstrzygnięcie z sesji zatwierdzone przez użytkownika — zamiast dokładności do pełnych gramów wybrano zachowanie mas poniżej grama). Decyzja obowiązuje w R1, R2, R3 i R5. Po zapoznaniu się z alternatywą użytkownik zatwierdził pełne zasady zaokrąglania, odrzucania danych, sprawdzania spójności i zachowania historii.

<a id="actors"></a>

### Role użytkowników

- A1. Administrator: zarządza syntetycznymi kontami i rolami, surowcami oraz recepturami.
- A2. Redaktor: edytuje surowce/szkice, publikuje i odczytuje historię oraz eksport.
- A3. Piekarz: odczytuje dostępne publikacje i skaluje, bez prawa zapisu szkiców.
- A4. Osoba niezalogowana: korzysta ze starych publicznych kalkulatorów, bez dostępu do prywatnych receptur.

<a id="scope-boundaries"></a>

### Granice zakresu

Pełny MVP-0 obejmuje TASK-REC-001–005/007. Nie obejmuje rejestratora produkcji, zapisu planu, AI, cen, symulacji, zaawansowanych wariantów ani zmiany charakteru wizualnego. DEC-002/003 pozostają poza zakresem.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Dotyczy R1–R3: 500 + 350 + 10 g daje 860 g; 4000/5 daje 800 g, więc podanie 750 g uniemożliwia publikację. System odrzuca 1,2345 g, a zachowuje 1,235 g. Przy końcowym zaokrągleniu wynik 0,0005 g daje 0,001 g.
- AE2. Dotyczy R2, R5: REC-AC-010 daje 8/12/16/24 kg; po zmianach 10→30→10 masy są identyczne z początkowymi. 3120 g = 3,12 kg.
- AE3. Dotyczy R2, R3, R5: 1 kg zakwasu o hydracji 100% wnosi 0,5 kg mąki i 0,5 kg wody. Ten wkład liczy się tylko raz. Zmiana bieżących danych surowca nie zmienia v1; nieznanego wkładu nie uznaje się za zerowy.
- AE4. Dotyczy R3, R7: jeśli użytkownik nie ma sesji albo jest zalogowany jako piekarz, system odmawia zapisu i nie zmienia danych; nowy szkic nie zastępuje v1. Eksport zachowuje jednostki i relacje.
- AE5. Dotyczy R4: przy trzech publikacjach i jednym szkicu katalog zawiera trzy pozycje. Zależnie od filtra wyświetla dopasowaną pozycję lub informację o braku wyników. Po awarii pokazuje błąd, a ponowienie pobierania kończy się powodzeniem.

---

<a id="planning-contract"></a>

## Ustalenia dotyczące realizacji

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Przypięcie stabilnych, wzajemnie zgodnych i wspieranych wersji Next i Payload.** Dane z rejestru na 2026-11-24: Payload i `@payloadcms/next` 3.94.2, Next 16.4.6, React 19.3.1. Payload wymaga Node ^22.23.5 / ^24.22.3 / >=26.13.1. Wszystkie sprawdzenia docelowego stosu należy wykonać we wspieranym środowisku uruchomieniowym. Dokumentacja gałęzi main w Context7 opisuje wymagania przedpremierowego wydania Payload 4, dlatego trzeba sprawdzić wymagania pakietów v3, zamiast bez sprawdzenia kopiować ustawienia z main.
- KTD2. **SQLite na jednym hoście z trwałym dyskiem.** Przy tym zakresie aplikacji oficjalny adapter SQLite pozwala uniknąć konieczności uruchamiania osobnej usługi. Bazę należy przechowywać poza kontrolą wersji, jawnie wskazać odizolowane środowiska z danymi syntetycznymi oraz zapewnić kontrolowaną migrację, tworzenie kopii zapasowych i odtwarzanie. Ten sposób wdrożenia nie obsługuje środowisk bezserwerowych z nietrwałym dyskiem. PostgreSQL pozostaje alternatywą dla wdrożeń z wieloma instancjami; na tym etapie nie dodajemy drugiego adaptera.
- KTD3. **Tekstowy zapis dziesiętnych mas w gramach i obliczenia na ułamkach zwykłych.** Ciągi znaków w zapisie dziesiętnym należy przeliczać na całkowitą liczbę tysięcznych części grama. Przy dzieleniu i obliczaniu wkładu zakwasu należy stosować arytmetykę liczb wymiernych, a zaokrąglać tylko w miejscach określonych przez R1/R2. Eksport JSON zachowuje masy w gramach jako tekst, co pozwala uniknąć niejednoznaczności binarnego zapisu zmiennoprzecinkowego. Tak realizujemy R1/R2 (rozstrzygnięcie z sesji zatwierdzone przez użytkownika — zamiast dokładności do pełnych gramów wybrano zachowanie mas składników poniżej grama).
- KTD4. **Oddzielenie edytowalnych szkiców od niezmiennych migawek publikacji.** Payload zarządza użytkownikami, składnikami i edycją receptur. Przy publikacji, w jednej transakcji, wszystkie dane wejściowe obliczeń oraz opis procesu są kopiowane do migawki tylko do odczytu, ze stałym identyfikatorem receptury i wersji. Unikatowość tego identyfikatora chroni historię przed nadpisaniem przy równoczesnych publikacjach. Przy odczycie nigdy nie uzupełnia się migawki bieżącymi danymi składników. Funkcje przechwytujące zapis w Payload muszą sprawdzać każdą dostępną ścieżkę zapisu, nie tylko formularz administracyjny.
- KTD5. **Zachowanie modułów funkcji podczas migracji tras.** Trasy aplikacji korzystają z istniejących komponentów poszczególnych funkcji; Query i XState pozostają. Funkcje serwerowe TanStack należy zastąpić funkcjami serwerowymi Next z walidacją danych, a funkcje opakowujące opcje zapytań pozostawić w modułach bezpiecznych do użycia po stronie klienta. Tam, gdzie ma to zastosowanie, należy zachować początkowe dane z SSR przez hydratację w Query. Usuwamy tylko te zależności routingu i środowiska uruchomieniowego, które po migracji przestały być używane.
- KTD6. **Jawne granice uprawnień poszczególnych ról.** Role w Payload to administrator/editor/baker; tylko administrator przypisuje role. Wywołania Local API w imieniu użytkownika przekazują jego tożsamość oraz `overrideAccess: false`. Jeśli GraphQL nie jest używany, należy go wyłączyć, a następnie sprawdzić kontrolę dostępu w REST, Local API oraz we wszystkich niestandardowych interfejsach i akcjach serwerowych. Katalog odczytuje dane po stronie serwera po uwierzytelnieniu użytkownika, a do edycji nadal służy wbudowany panel administracyjny.

<a id="high-level-technical-design"></a>

### Zarys projektu technicznego

Schemat komponentów: przeglądarka → trasa Next `(app)` → usługa katalogowa z uwierzytelnianiem → Payload Local API → SQLite. Przeglądarka z panelem administracyjnym → Next `(payload)` → kontrola dostępu, walidacja i funkcje przechwytujące operacje na kolekcjach Payload → ta sama baza SQLite. Czyste funkcje obliczeniowe receptury korzystają wyłącznie z niezmiennej migawki oraz wybranych wartości T i jednostki.

Przebieg publikacji: uwierzytelnienie użytkownika → sprawdzenie pełnego szkicu i wskazanych w nim składników → utworzenie kompletnej migawki → atomowe przypisanie niezmiennej wersji → zwrócenie potwierdzenia zapisu. Jeśli walidacja lub zapis się nie powiedzie, system zwraca błąd; ostatnia publikacja nadal jest dostępna do odczytu.

Cykl życia receptury: niekompletny szkic → poprawny szkic → publikacja v1; dalsza edycja tworzy stan roboczy szkicu → publikacja v2. Do v1 i v2 nadal można odwołać się osobno. Katalog wybiera najnowszą publikację dostępną dla danego użytkownika, nigdy bieżący szkic.

Przepływ danych w obliczeniach: niezmienne tekstowe wartości mas w gramach → podstawa i wkład zakwasu wyrażone dokładnymi ułamkami → mnożenie przez T/N → zaokrąglenie na ustalonej granicy / formatowanie do wyświetlenia. Wynik po sformatowaniu nigdy nie służy jako dane wejściowe do dalszych obliczeń.

<a id="assumptions"></a>

### Założenia

- Upoważnienie do samodzielnej implementacji obejmuje zatwierdzenie decyzji architektonicznej (ADR), gdy próba techniczna o ograniczonym zakresie potwierdzi zgodność, kontrolę dostępu i możliwość zbudowania aplikacji. Nie stanowi ono zgody na wdrożenie z rzeczywistymi danymi ani rozstrzygnięcia co do zastosowania przepisów prawa.
- Weryfikacja wykorzystuje syntetyczne konta użytkowników i receptury w jawnie odizolowanych bazach. Ustalenie rzeczywistego administratora danych oraz decyzje dotyczące hostingu, retencji, RPO/RTO i wydania produkcyjnego wymagają znajomości warunków wdrożenia u właściciela.
- Nowe teksty biznesowe i teksty interfejsu są po polsku. Podczas migracji zachowującej dotychczasowe działanie aplikacji angielskie teksty na istniejących trasach pozostają bez zmian.
- To środowisko nie udostępnia wbudowanego narzędzia do uruchamiania podagentów. Analizę źródeł i przeglądy specjalistyczne wykonuje się w tej samej sesji, korzystając z przeznaczonych do nich instrukcji. Nie znaleziono rozwiązań instytucjonalnych ani pakietów CE.

<a id="system-wide-impact-and-risks"></a>

### Wpływ na cały system i zagrożenia

Zmiany w obsłudze tras dotyczą każdego dotychczasowego ekranu i każdej funkcji serwerowej. Przed migracją należy udokumentować wyniki kalkulatorów i przejścia między krokami kreatora oraz zapisać wzorcowe widoki dla telefonu i komputera. Historia i profil pozostają widokami demonstracyjnymi. Kalkulator hydracji musi nadal pokazywać błąd, gdy dane wejściowe nie przejdą walidacji.

Dane receptur są wewnętrzne i wrażliwe biznesowo; adres e-mail konta i dane uwierzytelniające są danymi osobowymi. Zagrożenie stanowią zarówno anonimowi wywołujący, jak i uwierzytelnieni użytkownicy z prawem odczytu, którzy próbują zapisywać dane lub uzyskać dostęp do szkiców albo historii. Zabezpieczenia tych ścieżek obejmują schematy walidacji po stronie serwera, listy kontroli dostępu do kolekcji i do pola roli, granice transakcji, ochronę sesji i testy odmowy dostępu. Za decyzje o wdrożeniu odpowiada właściciel repozytorium; za dowody z weryfikacji na danych syntetycznych z datą 2026-11-24 — agent realizujący implementację. Warunkiem rzeczywistego użycia nadal jest przegląd prywatności i retencji danych w środowisku produkcyjnym.

Kopia zapasowa SQLite musi obejmować bazę, niezbędną konfigurację oraz multimedia, jeśli włączono ich obsługę. W MVP-0 należy pominąć przesyłanie multimediów, ponieważ obrazy są opcjonalne. Skoro nie przesyła się plików, nie trzeba deklarować możliwości ich odtworzenia. Kopię należy odtworzyć w osobnym, niepublicznym środowisku i odczytać z niego wartości oraz relacje z v1. Nigdy nie należy resetować ani migrować bazy o nieustalonym przeznaczeniu lub domyślnej bazy produkcyjnej. Równoczesne publikacje i nieudany zapis nie mogą zmienić wcześniejszych migawek.

<a id="sources-and-research"></a>

### Źródła i wyniki analizy

- Istniejące wzorce: `src/components/PageLayout/index.tsx`, `src/components/InputField/index.tsx`, `src/components/Button/index.tsx`, `src/styles.css`, `postcss.config.js`.
- Obecne działanie: `src/routes/index.tsx` pobiera z wyprzedzeniem wskazówki i domyślne wyniki; `src/features/fermentation/calculateFermentationTimes.ts` sprawdza dane za pomocą Zod i stosuje regułę stopniowego skracania czasów w harmonogramie; `src/features/hydration/calculateHydration.ts` po walidacji przekazuje obliczenia do osobnej funkcji. `src/features/bake-a-long/bakeAlongMachine.ts` obsługuje cztery stany i reset. Komponenty historii i profilu zawierają statyczne dane demonstracyjne.
- Oficjalna dokumentacja integracji: https://payloadcms.com/docs/getting-started/installation oraz https://payloadcms.com/docs/local-api/access-control (Context7 oraz dane z rejestru npm potwierdzające zgodność).
- Główne układy stron, granice komponentów klienckich i funkcje serwerowe w Next: https://nextjs.org/docs/app/guides/migrating/app-router-migration (Context7).
- Po analizie nie pozostały istotne nierozstrzygnięte kwestie dotyczące wyboru mechanizmów: osobne, niezmienne migawki najlepiej odpowiadają wymaganiu odczytu wskazanej wersji historycznej, a SQLite nadaje się do wdrożenia na jednym hoście z danymi syntetycznymi. Nie ma potrzeby budowania konkurencyjnych prototypów w celu ich porównania.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-record-precision-policy-and-architecture-baseline"></a>

### U1. Udokumentowanie zasad precyzji i architektury wyjściowej

**Cel:** Rozstrzygnąć DEC-001, udokumentować działanie aplikacji przed migracją i potwierdzić wykonalność projektu architektury.
**Wymagania:** R1, R2, R6–R8; TASK-REC-001/007.
**Zależności:** Brak.
**Pliki:** `docs/decisions.md`, `docs/specs/recipes.md`, odnośne wpisy w indeksie i portfelu projektów, `docs/architecture/mvp-zero.md`, `docs/verification/mvp-zero.md`, `src/features/recipes/precision.test.ts`, istniejące testy kalkulatorów i kreatora.
**Sposób realizacji:** Zaktualizować zasady i przykłady w dokumencie źródłowym, a spośród wpisów OPEN tylko te, które od nich zależą i straciły aktualność. Przed zmianą widoków sporządzić macierz tras i utrwalić ich wygląd. Wybrać i sprawdzić rozwiązania KTD1/KTD2 w ograniczonej próbie technicznej z wbudowanym panelem administracyjnym i API, zanim zostanie zatwierdzony ADR i rozpoczną się prace nad U2.
**Wzorce:** Terminologia istniejących specyfikacji i podział odpowiedzialności określony w źródłowych opisach zadań.
**Scenariusze testowe:**
1. Sprawdzić precyzję według AE1, w tym zaokrąglanie dokładnych połówek i odrzucanie wartości wejściowych o zbyt dużej precyzji.
2. Udokumentować obecne działanie kalkulatorów fermentacji i hydracji dla danych domyślnych i błędnych oraz przejścia dalej, wstecz i reset w Bake Along.
3. Administrator może dodać syntetyczną recepturę, a interfejs użytkownika i serwer mogą odczytać publikację, do której mają dostęp; anonimowa próba zapisu spotyka się z odmową.
**Weryfikacja:** Udokumentowane środowisko uruchomieniowe i sprawdzone wersje, zatwierdzony techniczny ADR, macierz tras i wzorcowe widoki sprzed migracji. Nie należy przypisywać tym wynikom znaczenia zgody na użycie rzeczywistych danych.

<a id="u2-migrate-existing-routes-and-server-boundaries"></a>

### U2. Migracja istniejących tras i interfejsów serwerowych

**Cel:** Zachować dotychczasowe ścieżki użytkownika po przejściu na Next App Router.
**Wymagania:** R6, R8; TASK-REC-002/007.
**Zależności:** Potwierdzenie wykonalności architektury w U1.
**Pliki:** `src/app/(app)/`, `src/app/(payload)/`, istniejące moduły serwerowe tras i poszczególnych funkcji, `src/components/Header/index.tsx`, `next.config.mjs`, `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `src/tests/migration.test.ts`.
**Sposób realizacji:** Zgodnie z KTD5 wykorzystać istniejące komponenty i CSS. Wprowadzić tylko wymagane przez Next granice między kodem klienta i serwera. Gdy wszystkie trasy będą działać, zidentyfikować i usunąć zbędne punkty wejścia środowiska uruchomieniowego TanStack.
**Scenariusze testowe:**
1. Każda trasa wymieniona w R6 się otwiera, a nawigacja prowadzi do tego samego miejsca co przed migracją.
2. Dla domyślnych i zmienionych danych kalkulatory zwracają wcześniej udokumentowane wyniki; po nieudanym obliczeniu użytkownik widzi błąd i może wrócić do pracy.
3. Przejścia między krokami kreatora, generowanie harmonogramu, cofanie i reset działają jak wcześniej.
**Weryfikacja:** Wersja produkcyjna daje się zbudować i uruchomić. Podstawowe testy wszystkich tras oraz porównania widoków telefonu i komputera sprzed migracji i po niej wypadają pomyślnie. Nie ma nieobsłużonych błędów hydratacji interfejsu.

<a id="u3-persist-authorized-recipes-and-frozen-publications"></a>

### U3. Trwały zapis receptur z kontrolą dostępu i niezmiennych publikacji

**Cel:** Umożliwić edycję szkiców, publikację, odczyt historii i eksport oraz zapewnić stałą tożsamość składników.
**Wymagania:** R1–R3, R7; REC-AC-001–007/014.
**Zależności:** U2.
**Pliki:** `src/payload.config.ts`, `src/collections/`, `src/features/recipes/schema.ts`, `src/features/recipes/publication.ts`, `src/features/recipes/publication.test.ts`, `src/tests/recipes.integration.test.ts`, `src/migrations/`.
**Sposób realizacji:** Zastosować KTD3/KTD4/KTD6. Wbudowany panel administracyjny służy do edycji ustrukturyzowanej listy składników, mas, uzysku, opisu i kolejnych kroków procesu. Wspólna walidacja po stronie serwera utrwala wartości odczytane ze źródeł i sprawdza ich spójność przed zatwierdzeniem transakcji. Oznaczenie kompletnego wariantu odróżnia samodzielne receptury od szkiców zawierających wyłącznie dodatki.
**Scenariusze testowe:**
1. Sprawdzić AE1/AE3/AE4, w tym przejście v1→szkic→v2: po zmianie nazwy lub klasyfikacji składnika wcześniejsza publikacja zachowuje jego dawne wartości i relacje.
2. Odrzucić publikację, jeśli masa jest zerowa, ujemna, nieliczbowa lub podana ze zbyt dużą precyzją, jeśli brakuje uzysku lub nie jest on całkowity, jeśli wariant zawiera wyłącznie dodatki lub podana masa porcji jest niespójna. Niekompletne szkice nadal można edytować.
3. Użytkownik z prawem odczytu nie może zapisywać, publikować ani odczytywać szkiców czy chronionej historii. REST i Local API odmawiają dostępu przy nieważnej sesji i przy żądaniach anonimowych.
4. Nieudane i równoczesne próby publikacji nie mogą zmienić v1 ani spowodować konfliktu identyfikatorów wersji.
5. Eksport zachowuje dokładną tekstową reprezentację mas w gramach, jednostki i identyfikatory składników; redaktor może wyszukiwać po nazwie i odczytać wersję historyczną.
**Weryfikacja:** Testy integracyjne na rzeczywistej, odizolowanej bazie potwierdzają trwałość zapisu, przestrzeganie uprawnień i zachowanie historycznych migawek. Symulowane wywołania repozytorium danych nie są takim dowodem.

<a id="u4-connect-catalog-and-deterministic-scaling"></a>

### U4. Połączenie katalogu z deterministycznym skalowaniem

**Cel:** Umożliwić piekarzowi przeglądanie i filtrowanie katalogu, odczyt szczegółów oraz skalowanie receptury w jednym przebiegu.
**Wymagania:** R1, R2, R4, R5, R7; REC-AC-008–014.
**Zależności:** U3.
**Pliki:** `src/app/(app)/recipes/`, `src/features/recipes/components/`, `src/features/recipes/scaling.ts`, `src/features/recipes/scaling.test.ts`, testy interakcji z katalogiem.
**Sposób realizacji:** Odczytywać tylko migawki dostępne dla danego użytkownika. Wykorzystać PageLayout/InputField/Button i istniejące tokeny projektowe. Tabele właściwe recepturom pozostawić w module receptur. W trybie procentowym zestawienie całkowitej masy mąki z podziałem na rodzaje jest oddzielone od listy składników do odważenia; braki w danych o składzie są widoczne.
**Scenariusze testowe:**
1. Sprawdzić gotowe ustawienia uzysku z AE2 i ich ponowny wybór, przeliczanie jednostek, dokładny wkład zakwasu i odczyt historyczny.
2. Sprawdzić filtr, listę i szczegóły z AE5, kolejność kroków procesu, widok przy braku wyników oraz obsługę błędu i ponowienia pobierania.
3. Sprawdzić podział mąki według REC-AC-012 i brak podwójnego odważania według REC-AC-013. Zgodnie z REC-AC-014 przy nieznanym składzie nie wyświetla się dokładnych wartości procentowych ani hydracji, ale znane masy pozostają widoczne.
4. Zmiana jednostki lub wartości T nie powoduje zapisu do bazy ani zmiany wersji.
**Weryfikacja:** Przejść całą ścieżkę w przeglądarce na syntetycznej publikacji. Sprawdzić obsługę klawiaturą i fokus, widoki na telefonie, tablecie i komputerze, powiększenie oraz ustawienie ograniczenia ruchu. Zachować dotychczasowy projekt interfejsu.

<a id="u5-recovery-reproducible-verification-and-delivery-evidence"></a>

### U5. Odtwarzanie danych, powtarzalna weryfikacja i dowody realizacji

**Cel:** Zapewnić powtarzalną weryfikację docelowego stosu i udokumentować rzeczywiste wyniki.
**Wymagania:** R7, R8; wymagania jakości i bezpieczeństwa P0 w zakresie tego planu.
**Zależności:** U3, U4.
**Pliki:** `scripts/`, `.github/workflows/`, `.env.example`, `.gitignore`, `docs/verification/mvp-zero.md`, `docs/architecture/mvp-zero.md`, `docs/index.md`, `docs/projects/recipes.md` oraz, w stosownych przypadkach, dowody wykonania zadań dotyczących jakości i bezpieczeństwa.
**Sposób realizacji:** Zainstalować wspierane środowisko uruchomieniowe i zależności, dodać miarodajne sprawdzenia kodu linterem, typów i bezpieczeństwa oraz skonfigurować CI z minimalnymi niezbędnymi uprawnieniami. Testy i migracje zabezpieczyć przez jawne sprawdzanie, czy wybrana baza jest przeznaczona na dane syntetyczne. Przećwiczyć tworzenie kopii zapasowej i jej odtworzenie oraz spisać instrukcje wdrożenia i wycofania zmian. Zachować pracę użytkownika w `docs/ideation/` i nie włączać jej do commitów.
**Scenariusze testowe:**
1. Na odnotowanej, wspieranej wersji Node pomyślnie przechodzą: instalacja od zera zgodnie z plikiem blokady, analiza kodu linterem, sprawdzenie typów, testy, zbudowanie i uruchomienie aplikacji.
2. Jeśli docelowa baza jest nieznana, produkcyjna lub wskazana niejednoznacznie, test destrukcyjny zostaje zatrzymany przed zmianą danych. Kontrolowane niepowodzenie migracji pozostawia inną bazę nienaruszoną.
3. Po późniejszych zmianach w danych źródłowych odtworzenie kopii w odizolowanym środowisku pozwala odczytać dokładne masy z v1, utrwalony skład zakwasu i relacje.
4. Skany zależności i sekretów podają rzeczywiste ustalenia i sposób postępowania z nimi. CI wskazuje SHA testowanej rewizji i rzetelnie oznacza pominięte sprawdzenia.
**Weryfikacja:** Przedstawić dowody oczyszczone z danych wrażliwych i potwierdzenia aktualnego stanu zadań. Następnie LFG odpowiada za uproszczenie kodu, przegląd, sprawdzenie w przeglądarce, PR i CI. Wydanie dla rzeczywistych kont nadal wymaga zgody właściciela w sprawie prywatności i wdrożenia.

---

<a id="verification-contract"></a>

## Zasady weryfikacji

Istniejące polecenie `npm run test` uruchamia podstawowy zestaw testów produktu. W ramach implementacji należy dodać `npm run lint`, `npm run typecheck`, `npm run test:integration` oraz polecenia sprawdzające bezpieczeństwo, dokładnie opisać ich działanie i uruchomić każde z nich we wspieranym środowisku. Polecenia `npm run build` i `npm run start` będą odpowiednio budować i uruchamiać wersję produkcyjną Next. Instalację zależności zgodnie z plikiem blokady należy sprawdzić poleceniem `npm ci`.

Potwierdzeniem R1/R2/R5 są wyniki testów jednostkowych precyzji i skalowania, a potwierdzeniem R3/R7 — wyniki testów integracyjnych uprawnień, publikacji, historii i eksportu z użyciem trwałej bazy. Potwierdzeniem R4/R6 są rzeczywiste interakcje z trasami i katalogiem w przeglądarce, w tym błąd pobierania danych i ponowienie próby. Zrzuty ekranu służą do porównania zachowanych widoków i sprawdzenia nowego katalogu przy wymaganych rozmiarach obszaru wyświetlania. Weryfikacja odtwarzania wymaga osobnego środowiska o potwierdzonym przeznaczeniu testowym oraz sprawdzenia odczytu danych historycznych.

Dowody weryfikacji bezpieczeństwa obejmują audyt zależności, skan pod kątem ujawnionych sekretów, odmowy dostępu przez API i próby uzyskania wyższych uprawnień przez zmianę roli. Należy odnotować niepowodzenia i późniejsze poprawki, zamiast usuwać wyniki nieudanych przebiegów. Egzekwowanie reguł produkcyjnych można potwierdzić dopiero po sprawdzeniu, że reguły są aktywne i rzeczywiście blokują operację, gdy sprawdzenie kończy się błędem. Sam pomyślny wynik CI nie wystarcza.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

Każdy etap implementacji ma wymagane potwierdzenie w postaci wyników uruchomionych sprawdzeń lub materiału wizualnego. DEC-001 i specyfikacje, których dotyczy, są spójne; ADR zatwierdzono przed migracją; wszystkie pierwotne trasy pozostają dostępne. Publikacja receptur, niezmienna historia, eksport, odmowa dostępu, katalog i każde gotowe ustawienie skalowania działają z rzeczywistą, odizolowaną bazą danych.

Analiza kodu linterem, sprawdzenie typów, testy, zbudowanie i uruchomienie wersji produkcyjnej, weryfikacja w przeglądarce oraz stosowne kontrole bezpieczeństwa kończą się pomyślnie albo wskazują konkretną, nadal nierozwiązaną przeszkodę. Porzucone eksperymenty i kod uruchomieniowy zbędny po migracji zostały usunięte. Przy stanach realizacji zadań znajdują się odnośniki do rzeczywistych dowodów. Praca użytkownika w `docs/ideation/` pozostaje poza commitami. LFG odpowiada za końcowe commity po przeglądzie, wysłanie zmian, otwarcie PR i ustalenie stanu na podstawie wyniku CI. Zmiany nie są scalane; ukończenie prac nie oznacza zatwierdzenia wydania z rzeczywistymi danymi.
