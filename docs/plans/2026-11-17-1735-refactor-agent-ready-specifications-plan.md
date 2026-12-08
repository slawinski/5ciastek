---
title: "Repozytorium i specyfikacje zgłoszeń przygotowane do pracy agentów — plan"
type: refactor
date: 2026-11-17
created_at: "2026-11-17T17:35:22+01:00"
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-ideate-plus-user-approved-scope
execution: code
---

<a id="agent-ready-repository-and-issue-specifications---plan"></a>

# Repozytorium i specyfikacje zgłoszeń przygotowane do pracy agentów — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Agent rozpoczynający implementację potrafi wskazać obowiązujące zasady działania piekarni, wybrać zadanie o określonym zakresie i wyjaśnić, co potwierdzi jego ukończenie, bez odtwarzania historii poprawek ani wymyślania zasad.
- **Środki:** Scal istniejące specyfikacje tam, gdzie się znajdują, i zapewnij wspólną, krótką ścieżkę lektury, terminologię, przykłady oraz relacje z określonym typem (KTD1–KTD6).
- **Co jest wiążące:** O refaktoryzacji rozstrzyga zakres zatwierdzony w tym kontrakcie. Zachowanie nadal określają kontrakty w istniejących zgłoszeniach; dla każdego tematu KTD1 wskazuje źródło rozstrzygające. Nowe dokumenty zawierają zatwierdzone przez użytkownika wspólne materiały oparte na tych źródłach oraz zasady techniczne. Dopóki PR czeka na scalenie, materiały te są publikowane w postaci odsyłaczy do ustalonej wersji. Przykłady nie mogą zmieniać zachowania określonego w zgłoszeniach.
- **Tryb realizacji:** Refaktoryzacja dokumentacji repozytorium na gałęzi `docs/agent-ready-specifications`, od wersji `d88cadc8154cd6815fdc69853b80bc082392b7da`. Każdą publikację zdalną poprzedza weryfikacja dokumentacji. Plan nie upoważnia do implementacji produktu.
- **Odpowiedzialność za zakończenie:** Na etapie realizacji orkiestrator odpowiada za wysłanie commitu z dokumentacją, otwarcie PR, dozwolone zmiany treści zgłoszeń na GitHubie i sprawdzenie ich dokładnej treści przez ponowny odczyt zgodnie z KTD7. Wszystkie sześć kierunków prac, w tym synchronizację zgłoszeń, należy ukończyć w tym samym przebiegu, gdy PR wciąż jest otwarty. LFG upoważnia do wysłania zmian i otwarcia PR, ale nie do scalenia.
- **Warunki wstrzymania prac:** Wstrzymaj daną zmianę, jeśli pozostaje nierozstrzygnięta sprzeczność dotycząca zachowania, zniknął identyfikator lub zabezpieczenie, zmieniła się zdalna treść zgłoszenia, nie można udokumentować historii albo zweryfikować opublikowanej treści. Dowód podważający przyjętą decyzję zgłoś jako `settled-decision-invalidated`, wskazując decyzję i dowód.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Zrealizuj wszystkie sześć zatwierdzonych kierunków opisanych w tym kontrakcie, zarówno w wytycznych repozytorium, jak i w 43 istniejących specyfikacjach na GitHubie.
Zachowaj reguły domenowe w zgłoszeniach i dokumentach, które już je określają. Przedstaw aktualne zasady tak, by nie wymagały czytania aneksów, i zsynchronizuj zgłoszenia, korzystając ze sprawdzonych, niezmiennych odsyłaczy do wysłanego commitu, gdy PR z dokumentacją nadal czeka na scalenie.

<a id="problem-frame"></a>

### Opis problemu

Lista zadań zawiera przydatne identyfikatory REQ/AC i zgłoszenia podrzędne o określonym zakresie, ale obowiązujące reguły są rozproszone między pierwotnymi sekcjami a późniejszymi, datowanymi uściśleniami.
`docs/workforce-planning.md` przypisuje zapisywany ręczny plan produkcji do #17, choć określa go #33.
Początkowy README, instrukcje dla poszczególnych narzędzi i lista zadań migracji nie wskazują agentowi spójnej ścieżki lektury, która odróżniałaby stan obecny od docelowego.
W efekcie trzeba wielokrotnie interpretować te same zapisy, co grozi osłabieniem zabezpieczeń lub wdrożeniem niewłaściwej funkcji.

<a id="requirements"></a>

### Wymagania

**Źródła wiążące i zachowanie treści**

- R1. Sprawdź i zsynchronizuj wszystkie istniejące specyfikacje #1–#43 oraz powiązane dokumenty repozytorium. Zachowaj każdy identyfikator REQ/AC w jego zgłoszeniu wraz ze znaczeniem dla zachowania systemu.
- R2. Włącz przyjęte poprawki do obowiązujących sekcji każdego zgłoszenia, zachowując odsyłacze do historii i wyraźnie wskazując źródło rozstrzygające dla wspólnych reguł.
- R3. Zachowaj wszystkie zabezpieczenia techniczne i prawne, wyłączenia, warunki wydania, istniejące relacje nadrzędności i nieodhaczone obowiązki do wykonania. Zmiany dokumentacji nie dowodzą, że zabezpieczenia produktu działają.

**Język i nawigacja**

- R4. Zachowaj polski jako język wiążący dla specyfikacji biznesowych i interfejsu aplikacji, angielski dla wytycznych technicznych i identyfikatorów oraz jeden dwujęzyczny słownik pojęć.
- R5. Zapewnij agentom jeden krótki punkt wejścia, który wyjaśnia, co dotyczy stanu obecnego, a co docelowego, podaje poprawne polecenia i odsyła do istniejących zasad zamiast powielać całe zbiory wytycznych.

**Przykłady i granice implementacji**

- R6. Opublikuj osobne tabele referencyjne dla poszczególnych domen na podstawie przytoczonych kryteriów akceptacji. Tam, gdzie to istotne, podaj dosłowne polskie teksty interfejsu; nie dodawaj platformy testowej ani nie tłumacz kodu aplikacji.
- R7. Określaj typ relacji między zadaniami: funkcja nadrzędna, dane wejściowe wynikające z kontraktu, warunek wstępny implementacji, opcjonalny adapter lub warunek dopuszczenia do wydania. Podaj warunki osobno dla rozpoczęcia prac, demonstracji i wydania funkcji.
- R8. Definiuj zadanie jako jedną spójną funkcję o wyraźnych granicach, którą można niezależnie zademonstrować. Zachowaj niepodzielność poszczególnych wymagań, ale nie dziel zadań według liczby czasowników.
- R9. Odnotuj wprost nierozstrzygnięte kwestie domenowe dotyczące precyzji i kolejności w strumieniu. Odróżnij je od wyborów pozostawionych wykonawcom i ogranicz ich skutek blokujący do implementacji, których dotyczą.

**Weryfikacja i publikacja**

- R10. Sprawdź lokalne cele odsyłaczy Markdown i kotwice, zgodność przykładów i słownika ze źródłami, zachowanie identyfikatorów i znaczenia w obrębie zgłoszeń oraz brak sprzecznych aneksów przedstawianych jako obowiązujące.
- R11. Publikację zmian zgłoszeń powierz orkiestratorowi na etapie realizacji. Zgodnie z KTD7 ma on bezpośrednio przed zapisem sprawdzić, czy ktoś nie zmienił treści, zweryfikować dokładną treść po zapisie i podać działające odsyłacze do repozytorium.

<a id="success-criteria"></a>

### Kryteria sukcesu

Osoba nieznająca projektu, która zacznie od `AGENTS.md`, potrafi wyjaśnić, dlaczego w pracach utrzymaniowych używa się TanStack, dlaczego wyłącznie #13/#16 odpowiadają za wybór rozwiązania docelowego i migrację, dlaczego #17 nie jest zapisywanym planem oraz które zgłoszenia podrzędne należą do #18/#27/#31.
Ta sama osoba odróżnia demonstrację na danych syntetycznych od wydania dla danych rzeczywistych, anonimowe osobominuty od indywidualnej obecności oraz otwartą kwestię domenową od szczegółu implementacji.
Dla każdego pierwotnego zgłoszenia sprawdzono decyzję o sposobie jego potraktowania i zachowano identyfikatory wraz z numerem zgłoszenia. Zanim synchronizacja zostanie uznana za zakończoną, opublikowana treść każdego zmienionego zgłoszenia musi być zweryfikowana.

<a id="scope-boundaries"></a>

### Granice zakresu

W zakresie: wyłącznie sześć pomysłów uszeregowanych według priorytetu; treść istniejących zgłoszeń #1–#43; `README.md`, nowy `AGENTS.md`, skrócony `GEMINI.md`, nowy `docs/index.md`, `docs/specification-style.md`, `docs/workforce-planning.md`, `.github/ISSUE_TEMPLATE/implementation.md`, nowy `docs/domain/glossary.md`, nowy `docs/reference-examples.md` i nowy `docs/decisions.md`.
`docs/engineering-assurance.md` i `docs/design-system.md` pozostają wiążącymi zbiorami zasad; edytuj je wyłącznie wtedy, gdy realizacja R2/R3/R5 faktycznie wymaga poprawienia odsyłacza lub zakresu stosowania zasady.
W istniejących dokumentach podrzędnych o projektowaniu i responsywności można dodać krótki odsyłacz do źródła rozstrzygającego, jeśli obecny opis jest z nim sprzeczny. Nie przeredagowuj ich treści projektowej.

Poza zakresem: przenoszenie całej listy zadań, niezależne kopie anglojęzyczne, nowe systemy instrukcji, kompilatory, pliki blokad wersji, schematy, narzędzia do grafów odwrotnych zależności, obowiązkowe potwierdzenia lub karty zadań, nowe formalności dotyczące dzielenia zadań i przypisywania odpowiedzialności, odrębne zestawy kontrprzykładów lub inicjatywy tłumaczenia interfejsu, benchmarki językowe, nowy kod produktu lub API, migracje, aktywacja CI lub zestawów reguł, nowa infrastruktura testowa, rozstrzygnięcia prawne oraz wymyślanie zasad precyzji lub kolejności.
Nie twórz zgłoszeń, nie zmieniaj ich stanu, etykiet, kamieni milowych ani nadrzędnych zgłoszeń zapisanych w GitHubie, nie odhaczaj list kontrolnych i nie uznawaj porządków redakcyjnych za dowód ukończenia funkcji.
Pozostaw nieśledzony źródłowy plik HTML użytkownika bez zmian i nie dodawaj go do indeksu Git.
Ten kontrakt zawiera sześć przyjętych kierunków i ich granice. Ścieżka do HTML służy wyłącznie udokumentowaniu pochodzenia. Żaden dokument dodany do indeksu nie może wymagać dostarczenia tego pliku ani wskazywać go jako celu odsyłacza w repozytorium.

<a id="deferred-to-follow-up-work"></a>

#### Prace odłożone na później

Właściwe tłumaczenie interfejsu, wykonywalne zestawy danych testowych wraz z odpowiednimi fragmentami implementacji, migracja #13/#16 oraz wdrożenie zabezpieczeń z #20–#24 pozostają w dotychczasowych zadaniach.
Nie są warunkiem rozpoczęcia tej refaktoryzacji dokumentacji.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Dotyczy R1–R3. Po scaleniu treści #17 identyfikatory `REQ-09`–`REQ-12`, `AC-09`–`AC-11` i `AC-HIST-01` pozostają w tym samym zgłoszeniu, z niezmienionym znaczeniem i bez konkurencyjnego aneksu o trybie procentowym.
- AE2. Dotyczy R5/R7. Czytelnik może wybrać prace demonstracyjne #41/#42 na podstawie kontraktu #18 i zestawu danych z #30, bez deklarowania dostępności bieżących ilości przed #35 ani faktycznego zajęcia zasobów przed #36.
- AE3. Dotyczy R4/R6/R9. Przykład 30-minutowej bezpłatnej przerwy jest oznaczony jako założenie testowe, a nie norma prawa pracy. Ani słownik, ani tabele nie narzucają precyzji zapisu masy czy podziału strumienia.
- AE4. Dotyczy R10/R11. Jeśli po przygotowaniu zmian opiekun projektu zmieni #28, publikujący nie nadpisuje tej zmiany. Uzgadnia wersję zgłoszenia z jego aktualną treścią, zachowując zapis niezależnych, już zweryfikowanych aktualizacji.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Pozostaw reguły w dotychczasowych źródłach i scal treść każdego zgłoszenia na miejscu.** Obowiązują R1–R3 i poniższa tabela źródeł rozstrzygających. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast chronologicznych aneksów agent potrzebuje jednego aktualnego opisu, bez uzgadniania dawnych wersji.)
- KTD2. **Prowadź jeden dwujęzyczny słownik zamiast równoległych tłumaczeń wymagań.** Obowiązują R4/R6. Definicje podawaj po polsku, wraz z angielskimi nazwami pojęć i, w razie potrzeby, krótkim objaśnieniem różnic po angielsku. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast tłumaczyć całość na angielski lub utrzymywać dwie edytowalne kopie, zachowaj znaczenie możliwe do sprawdzenia przez właściciela, bez rozbieżności między tłumaczeniami.)
- KTD3. **Utrzymuj zwięzły `AGENTS.md`, a w `GEMINI.md` umieść odsyłacz.** Obowiązuje R5. Ścieżkę lektury i bieżące wytyczne techniczne określa `docs/index.md`; zasady domenowe, projektowe oraz zasady zapewnienia jakości i bezpieczeństwa pozostają we własnych dokumentach. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast powielać system instrukcji, unikaj rozbieżności między niezależnie zmienianymi nakazami.)
- KTD4. **Stosuj tabele referencyjne w Markdown z odwołaniami do AC i numerem zgłoszenia.** Obowiązują R6/R10. Każdy wiersz podaje dane wejściowe, obserwację, zastrzeżenie, źródło rozstrzygające i źródłowe AC. Przygotowanie wykonywalnych danych testowych należy do przyszłej implementacji. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast tworzyć platformę testową, wykorzystaj materiał dowodowy z istniejących zadań.)
- KTD5. **Wprowadź pięć typów relacji do istniejącego szablonu i sekcji zależności w zgłoszeniach.** Obowiązują R7/R8. Relacja nadrzędności określa zakres; wejście kontraktowe to uzgodniony interfejs; warunek wstępny to już zaimplementowane zachowanie potrzebne do wykonania danego zakresu; opcjonalny adapter rozszerza ten zakres; warunek dopuszczenia do wydania ogranicza użycie funkcji dla określonych danych lub na danym etapie. To samo zgłoszenie może pełnić kilka ról o jawnie określonych zakresach. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast płaskiej listy niejednoznacznych odsyłaczy umożliwiaj stopniowe podejmowanie prac, nie ukrywając warunków wydania.)
- KTD6. **Pozostaw precyzję i kolejność jako kwestie otwarte w `docs/decisions.md`.** Obowiązuje R9. Zapisz pytanie, identyfikatory wraz z numerami zgłoszeń, obowiązujące ograniczenia, osobę odpowiedzialną za decyzję, prace, których ona dotyczy, i zakres swobody wykonawcy. Nie przedstawiaj propozycji jako przyjętych. (Ustalone w sesji i zatwierdzone przez użytkownika: zamiast wymyślać zasady, uzyskaj wyraźną decyzję domenową tam, gdzie znaczenie musi być wspólne dla kilku odbiorców.)
- KTD7. **W zgłoszeniach publikuj sprawdzone, niezmienne odsyłacze do wysłanych commitów z dokumentacją, gdy PR nadal czeka na scalenie.** Obowiązuje R11. Używaj adresów plików i kotwic z pełnym SHA commitu jako trwałych odsyłaczy do konkretnej wersji. W sekcji wspólnych materiałów każdego objętego zmianą zgłoszenia podaj rzeczywisty URL PR. Zachowanie nadal określają kontrakty w istniejących zgłoszeniach; użytkownik zatwierdził nowe wspólne materiały i zasady, które czekają na scalenie w repozytorium. Nie ma wymogu scalenia ani przepisywania odsyłaczy po scaleniu. (Ustalone w sesji na polecenie użytkownika: zamiast publikować dopiero po scaleniu, uprawnienia do wysłania commitu i otwarcia PR muszą wystarczyć do ukończenia wszystkich sześciu kierunków, w tym synchronizacji zgłoszeń, w tym samym przebiegu.)
- KTD8. **Weryfikuj dokumenty i wyniki publikacji bez dodawania testów treści opisowej.** Obowiązuje R10. Połącz tymczasową kontrolę deterministyczną z przeglądem znaczenia. W zwykłej dokumentacji weryfikacyjnej PR zachowaj tylko wynik sprawdzenia, zamiast dodawać do repozytorium nową platformę kontrolną.

<a id="source-owners-and-reading-route"></a>

### Źródła rozstrzygające i ścieżka lektury

| Temat | Źródło rozstrzygające | Odbiorcy i granice |
|---|---|---|
| Obecna konfiguracja techniczna i polecenia | `package.json` definiuje rzeczywiste skrypty; `docs/index.md` zawiera wytyczne | Tutaj odsyłają `README.md` i `AGENTS.md`; #13 wybiera docelową architekturę, #16 przeprowadza migrację |
| Forma specyfikacji i zasady językowe | `docs/specification-style.md` | Istniejący szablon i zgłoszenia odsyłają do zasad zamiast kopiować je w całości |
| System projektowy i interfejs | `docs/design-system.md`, #25 | `docs/design_system/neo_brutalist_spec.md` podaje szczegóły pomocnicze; nie jest konkurencyjnym źródłem tokenów projektowych |
| Zasady zapewnienia jakości i bezpieczeństwa | `docs/engineering-assurance.md`, a w zakresie wymagań wdrożeniowych #20–#24 | Nie przedstawiaj planowanych kontroli jako zainstalowanych zabezpieczeń |
| Wersje receptur i utrwalony skład surowcowy | #14 | #15/#17/#22 i kalkulacja kosztów korzystają z opublikowanych wartości historycznych |
| Skalowanie | #17 | Przyjmuje ilości; nie zapisuje ani nie zatwierdza planu produkcji |
| Plan produkcji i zatwierdzone wersje | #33 | #27/#29/#7/#9 korzystają z tożsamości i wersji planu; zatwierdzenie nie oznacza realizacji ani wykonalności |
| Zdarzenia produkcyjne i kontrakt projekcji | #18; zgłoszenia implementacyjne podrzędne: #34–#37 | #19 zapisuje zdarzenia, #30 emituje ich odizolowane odpowiedniki, #31 odczytuje; faktyczne przekazanie lub zajęcie zasobu wymaga osobnego zarejestrowanego faktu |
| Planowanie obsady i indywidualny czas pracy | #26/#27/#28/#29; domenę objaśnia `docs/workforce-planning.md` | #38–#40 realizują wydzielone funkcje #27; `ShiftPlan`, `WorkSession` i `LaborSegment` pozostają odrębnymi pojęciami |
| Prezentacja i układ mapy | #31 i zgłoszenia podrzędne #41–#43; geometrię określa #32 | Układ nigdy nie zmienia wyników produkcji; #32 nie implementuje drugiego mechanizmu renderowania ani drugiej listy |
| Bilans sprzedaży i rozliczanie kosztów | Odpowiednio #4 i #5 | Odróżniaj fizyczny zwrot towaru od zwrotu pieniędzy; nie przypisuj anonimowej pracy do kosztów bez jawnego podziału |
| Objaśnienia pojęć, przykłady i otwarte decyzje | `docs/domain/glossary.md`, `docs/reference-examples.md`, `docs/decisions.md` | Materiały pochodne wskazują źródło reguły; żaden nie zastępuje po cichu AC zgłoszenia |

Do czasu scalenia PR w repozytorium czytelnicy zgłoszeń mają dostęp do zatwierdzonych przez użytkownika wspólnych materiałów i zasad technicznych poprzez odsyłacze do wersji ustalonej zgodnie z KTD7.
W sekcji wspólnych materiałów każdego objętego zmianą zgłoszenia napisz po polsku, że jego wymagania już obowiązują, wskaż konkretną wersję dokumentacji i podaj rzeczywisty URL oczekującego PR.
Oczekiwanie dotyczy integracji z repozytorium, a nie wejścia w życie scalonych instrukcji w zgłoszeniu. Nie przedstawiaj dawnych i zrewidowanych zasad jako dwóch równorzędnych możliwości.

Źródło rozstrzygające to konkretny dokument lub zgłoszenie, a nie nowo wyznaczona osoba czy komisja zatwierdzająca.
Zachowaj dotychczas wskazane osoby odpowiedzialne za decyzje. Gdy nikogo nie przypisano, odnotuj, że właściciel repozytorium musi wyznaczyć osobę podejmującą decyzję domenową.
Jeśli tekst źródłowy jest sprzeczny z przyjętym uściśleniem, włącz uściślenie do źródła tylko wtedy, gdy zatwierdzona treść lub historia potwierdza jego przyjęcie.
Rzeczywista sprzeczność reguł biznesowych wstrzymuje daną zmianę; nie upoważnia do wyboru wygodnej interpretacji.

Ścieżka lektury: punkt wejścia do projektu → `docs/index.md` → wybrane zgłoszenie podrzędne → wyłącznie źródła jego kontraktów, mające zastosowanie zasady i przywołane przykłady.
Zanim zastąpisz GEMINI odsyłaczem, zachowaj przydatne ograniczenia techniczne: każdą unikatową regułę przenieś do wspólnych wytycznych lub do dokumentu, który już ją określa.
Rozstrzygnij, gdzie umieszczać komponenty wspólne, a gdzie komponenty funkcji, zgodnie z istniejącym rozróżnieniem w `docs/design-system.md`. Uważaj, by nie usunąć wytycznych dotyczących walidacji, dostępności, typowania ani bezpieczeństwa.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

**Układ odsyłaczy**

| Punkt wejścia czytelnika | Dokąd prowadzi odsyłacz | Wynik |
|---|---|---|
| `README.md` / `AGENTS.md` | `docs/index.md` | Obecny zestaw technologii, ich zastosowanie do zadania i dostępne polecenia |
| `GEMINI.md` | `AGENTS.md` | Ten sam punkt wejścia do wytycznych technicznych, bez osobnego zestawu nakazów |
| Wybrane zgłoszenie implementacyjne | Zgłoszenie nadrzędne + źródło kontraktu + właściwe zasady | Można zrealizować lokalne wymagania bez czytania wszystkich 43 zgłoszeń |
| Wiersz słownika, tabeli przykładów lub rejestru decyzji | Numer zgłoszenia i stały identyfikator REQ/AC | Można prześledzić pochodzenie interpretacji |
| Obowiązująca treść zgłoszenia | Odsyłacz do historii sprzed edycji | Pochodzenie można sprawdzić, nie tworząc drugiego zbioru obowiązujących reguł |

**Procedura i etapy publikacji (KTD7)**

| Etap | Wymagany warunek | Działanie i warunek zakończenia |
|---|---|---|
| Przygotowanie | Prywatnie zapisano aktualną treść #1–#43, komentarze i historię, metadane oraz relacje nadrzędności z GitHuba | Przygotuj proponowane treści i rejestr zachowanych zapisów oraz decyzji dla zgłoszeń poza listą zadań w repozytorium; nie wprowadzaj zmian zdalnie |
| Przegląd | Projekty dokumentów i treści wszystkich zgłoszeń spełniają R1–R10 | Sprawdź różnice znaczeniowe, zabezpieczenia i lokalne odsyłacze; nierozstrzygnięta sprzeczność wstrzymuje partię, której dotyczy |
| Dostarczenie do repozytorium | Orkiestrator ma prawo wysyłać zmiany i otwierać PR | Wyślij sprawdzony commit z dokumentacją i otwórz PR bez scalania; zapisz pełny SHA commitu i rzeczywisty URL PR |
| Kontrola odsyłaczy do commitu przed publikacją | Wysłana wersja dokumentacji jest dostępna zdalnie | Przed jakąkolwiek edycją zgłoszeń sprawdź każdy nowy odsyłacz `blob/<full-commit-SHA>/...` do pliku lub kotwicy, wszystkie lokalne dokumenty osiągalne z niego przez kolejne odsyłacze w tej wersji oraz URL PR |
| Kontrola treści przed zapisem | Proponowana sekcja wspólnych materiałów wskazuje sprawdzoną wersję i oczekujący PR | Ponownie odczytaj treść każdego zgłoszenia bezpośrednio przed jego zapisem; zachowaj wiążącą moc wymagań zgłoszenia i trwałe odsyłacze do ustalonej wersji |
| Publikacja i weryfikacja | Świeżo odczytana treść jest identyczna bajt po bajcie z zapisaną wersją wyjściową | Zapisz tylko proponowaną treść tego zgłoszenia, odczytaj ją ponownie, porównaj dokładny tekst i odnotuj zweryfikowany wynik |
| Konflikt lub częściowe niepowodzenie | Zmieniona treść, niedostępny cel odsyłacza lub różnica po ponownym odczycie | Wstrzymaj edycję tego zgłoszenia i zależnych odsyłaczy, zachowaj tekst pierwotny, proponowany i faktyczny oraz zgłoś pozostałe prace; nie wymuszaj nadpisania ani nie wycofuj niezależnych, sprawdzonych zmian |
| Uzgodnienie wyników | Zweryfikowano wszystkie zamierzone aktualizacje | Sprawdź decyzje dla wszystkich 43 zgłoszeń, odsyłacze do źródeł rozstrzygających, zgłoszeń nadrzędnych, historii i konkretnych wersji oraz informacje o oczekującym PR; zakończ synchronizację bez scalania |

Porównanie treści bezpośrednio przed zapisem ogranicza ryzyko równoczesnej edycji, ale nie oznacza, że GitHub wykonuje atomową operację porównania i zamiany.
Nieoczekiwana wartość po zapisie oznacza konflikt wymagający uzgodnienia, nigdy udaną publikację.
Po błędzie nie przywracaj w ciemno starej kopii: możesz usunąć czyjąś późniejszą zmianę.
W nowych odsyłaczach do dokumentacji nie używaj adresów wskazujących zmienny stan gałęzi ani celów, które jeszcze nie istnieją na `main`.
Odsyłacze do ustalonej wersji pozostają świadectwem pochodzenia po scaleniu i nie wymagają przepisania. URL PR pozwala śledzić stan integracji, ale nie staje się konkurencyjną specyfikacją zachowania.
Jeśli dokumentacja zmieni się po zweryfikowanym wysłaniu, ale przed publikacją, wyślij poprawioną wersję i przed edycją zgłoszeń ponownie sprawdź odsyłacze do tej wersji oraz proponowane treści, których dotyczy zmiana.
Jeżeli późniejsza poprawka dotyczy już opublikowanych odsyłaczy, uzgodnij tylko te odsyłacze w zgłoszeniach, ponownie sprawdzając równoczesne zmiany. Nigdy nie podstawiaj innej wersji bez wyraźnej informacji.

**Przepływ danych przy zachowywaniu treści**

| Etap | Wejście | Wynik |
|---|---|---|
| Inwentaryzacja | Pierwotna treść + komentarze i historia + zgłoszenie nadrzędne w GitHubie | Lista wystąpień identyfikatorów z numerami zgłoszeń, zestawienie obowiązujących reguł, zabezpieczeń i wyłączeń oraz treść wyjściowa |
| Scalanie | Przyjęte zmiany + wyraźnie wskazane źródło rozstrzygające | Jedna obowiązująca treść ze stałymi identyfikatorami i odsyłaczami dokumentującymi jej pochodzenie |
| Sprawdzenie | Oryginał i proponowana wersja | Dokładne porównanie zbiorów identyfikatorów oraz decyzja, jak zachowano znaczenie każdego pierwotnego akapitu normatywnego, również reguł nienumerowanych |
| Publikacja | Sprawdzona propozycja + świeżo odczytana, niezmieniona treść | Pełna zgodność ponownego odczytu albo wskazany nierozstrzygnięty konflikt publikacji |

<a id="consolidation-rules"></a>

### Zasady scalania treści

Do identyfikacji stosuj parę `(issue number, identifier)`, a nie samo `AC-01` dla całej listy zadań.
Zachowaj pisownię, przyrostki i znaczenie wszystkich `REQ-*` i `AC-*`, w tym `AC-HIST-*`, `AC-DEP-*`, `AC-CONTRACT-*`, `AC-ENFORCE-*` oraz pozostałych nazwanych rodzin.
Tak samo sprawdź zachowanie `NFR-*`, `SEC-*`, `REL-*`, `LAW-*`, `GATE-*`, `UI-*`, wzorów, dosłownych komunikatów, uprawnień i wyłączeń.
Zachowaj stan pól wyboru AC i dotychczasowe odsyłacze do zadań, chyba że wyraźną zmianę merytoryczną zatwierdzono odrębnie.
Nie zmieniaj numeracji, nie przenoś identyfikatorów do innego zgłoszenia ani nie zastępuj ich treści samym odsyłaczem.

Przenieś poprawki do sekcji, które określają daną regułę, i scal rozdzielone listy, takie jak „dodatkowe wymagania/kryteria” w #16/#17, zachowując każdy pierwotny identyfikator.
Oddziel wiążące zachowanie receptur i ich historii od modelu zapisu proponowanego w #14.
Wyraźnie oznacz proponowane warianty implementacji jako wstępne, zamiast przekształcać je w wymagania.
Po uwzględnieniu ich treści usuń konkurencyjne warstwy instrukcji z datowanymi nagłówkami „Doprecyzowanie” lub „additional” (uzupełnienie).

Historia musi pozostać dostępna: gdy to możliwe, użyj stałego odsyłacza do wersji zgłoszenia na GitHubie sprzed edycji.
Jeśli stały URL wersji jest niedostępny, osoba publikująca może dodać jeden wyraźnie oznaczony komentarz historyczny z dokładną treścią sprzed edycji, a w obowiązującym opisie podać stały odsyłacz do komentarza.
Oprócz edycji treści wolno dodać wyłącznie taki komentarz dokumentujący pochodzenie. Nie dodawaj dyskusji o stanie prac ani o zasadach.
Jeżeli żadna z tych dróg nie jest dozwolona lub dostępna, wstrzymaj publikację zamiast wymyślać URL wersji albo dodawać do repozytorium kopie wszystkich zgłoszeń.
Treść historyczna musi wskazywać, że została zastąpiona i nie zawiera aktualnych instrukcji.
Podaj odsyłacze do istniejących komentarzy zawierających istotne decyzje i uwzględnij te decyzje tylko wtedy, gdy zostały przyjęte. Propozycje i nierozstrzygnięte dyskusje pozostają propozycjami lub kwestiami otwartymi.

<a id="assumptions"></a>

### Założenia

- Punktem wyjścia dla redakcji pozostaje treść 43 zgłoszeń odczytanych 2026-11-17. Ponieważ plan nie zamraża zdalnej treści, w U1 trzeba przed edycją ponownie pobrać komentarze, historię i metadane.
- Orkiestrator może wysłać sprawdzony commit z dokumentacją i otworzyć PR przed publikacją zmian zgłoszeń. KTD7 wymaga sprawdzenia tych zdalnych celów, a nie uprawnień do scalania.
- Tymczasowe wyniki kontroli i ewidencję zachowanych treści można przechowywać w prywatnym obszarze roboczym wykonawcy i w zwykłych materiałach weryfikacyjnych PR. Nie trzeba tworzyć w repozytorium nowego systemu.
- W repozytorium nie było dokumentu strategii lub koncepcji, konfiguracji CE, zapisanych rozwiązań ani skonfigurowanych pakietów, które stanowiłyby konkurencyjne źródło zasad.

<a id="research-and-conflict-findings"></a>

### Wyniki analizy źródeł i rozbieżności

Zarówno lokalna gałąź, jak i `origin/main` wskazywały `d88cadc8154cd6815fdc69853b80bc082392b7da`.
GitHub zwrócił dokładnie 43 zgłoszenia, #1–#43. Odczyt relacji podrzędności bezpośrednio z GitHuba potwierdził #18 → #34–#37, #27 → #38–#40 i #31 → #41–#43.
Obecne stwierdzenie w #1, że lista kontrolna planu rozwoju nie stanowi zbioru natywnych podzgłoszeń, wymaga wyjaśnienia: sama lista nie jest hierarchią GitHuba, ale relacje nadrzędności i podrzędności już w nim istnieją.
Należy poprawić nieaktualny opis, a nie przebudowywać hierarchię.

Sprawdzone źródła potwierdzają błędne przypisanie odpowiedzialności między #17 i #33, poprawki do historycznego składu w #14, wymóg egzekwowania zestawu reguł w #24, dokładne przykłady zmiany czasu w #28 oraz rozróżnienie dotyczące źródła bez nowych zdarzeń w #42.
Żaden dowód nie podważa sześciu przyjętych rozstrzygnięć.
Ta refaktoryzacja nie wymaga badania zachowania uruchomionej aplikacji. Odczyt manifestu pozwala ustalić listę poleceń, ale nie potwierdza ich pomyślnego wykonania.
Analiza bibliotek zewnętrznych nie dostarcza informacji istotnych dla decyzji dotyczących dokumentacji reguł biznesowych.
Porównywanie konkurencyjnych rozwiązań nie jest potrzebne: użytkownik wybrał już mechanizmy, a kolejność publikacji można ustalić na podstawie dostępności celów odsyłaczy, bez projektowania alternatywnych architektur.

---

<a id="implementation-units"></a>

## Etapy realizacji

<a id="u1-establish-complete-editorial-baselines-and-preservation-coverage"></a>

### U1. Ustal pełny stan wyjściowy i sposób zachowania treści

**Cel:** Przed przeredagowaniem dokumentów ustal, jak rozliczyć każdą regułę źródłową.

**Wymagania:** R1–R3, R10/R11; KTD1/KTD8.

**Zależności:** Brak.

**Pliki:** Istniejące zasady, dokumenty, szablon i `package.json`; tymczasowe kopie wyjściowych zgłoszeń i rejestr poza repozytorium, bez dodawania kopii listy zadań do historii Git. Jeśli źródło wskazane w dodatku jest dostępne lokalnie, można do niego zajrzeć, ale kontrakt zawarty w planie wystarcza bez dołączania tego materiału.

**Sposób realizacji:**
1. Pobierz aktualną treść #1–#43, komentarze i historię, `updatedAt`, adresy URL i relacje nadrzędności zapisane w GitHubie. Odróżnij przyjęte decyzje od sugestii.
2. Zapisz każdy identyfikator z numerem zgłoszenia, każdą nienumerowaną regułę, zabezpieczenie, wyłączenie, wzór, przykład i bieżący stan list kontrolnych wraz z proponowanym miejscem docelowym.
3. Dla każdego zgłoszenia odnotuj decyzję: wymaga synchronizacji treści, wymaga wyłącznie aktualizacji odsyłaczy lub zależności albo po sprawdzeniu nie wymaga zmian z podanego konkretnego powodu. Oceń każde zgłoszenie; nie przeredagowuj na siłę tekstu, który już spełnia wymagania.
4. Zanim zmienisz wspólne sekcje źródłowe, ustal sposoby dokumentowania pochodzenia i wskaż sprzeczne interpretacje.

**Wzorce:** Istniejące stałe identyfikatory i zgłoszenia podrzędne w GitHubie; zasada proporcjonalności z `docs/engineering-assurance.md`.

**Oczekiwane testy:** Brak — inwentaryzacja dokumentacji nie wprowadza zachowania produktu, które można by testować.

**Weryfikacja:** Każde z 43 zgłoszeń występuje w rejestrze decyzji dokładnie raz, cała pierwotna treść normatywna ma miejsce docelowe i żadnej sprzeczności nie rozstrzygnięto po cichu. Plik źródłowy pozostaje identyczny bajt po bajcie i nie jest śledzony.

<a id="u2-establish-the-shared-entry-route-and-task-writing-contract"></a>

### U2. Wyznacz wspólną ścieżkę lektury i zasady opisywania zadań

**Cel:** Umożliw agentom znalezienie właściwych aktualnych wytycznych i poprawną interpretację relacji między zadaniami.

**Wymagania:** R3–R5, R7/R8; KTD2/KTD3/KTD5.

**Zależności:** U1.

**Pliki:** Zmień `README.md`, `GEMINI.md`, `docs/specification-style.md`, `.github/ISSUE_TEMPLATE/implementation.md`; utwórz `AGENTS.md`, `docs/index.md`. Jeżeli U1 wykaże konkurencyjne źródło zasad, wprowadź poprawki ograniczone do odsyłaczy w `docs/engineering-assurance.md`, `docs/design-system.md`, `docs/design_system/neo_brutalist_spec.md`, `docs/RESPONSIVE_SYSTEM.md`.

**Sposób realizacji:**
1. Zastąp początkowy samouczek opisem celu projektu oraz poprawnymi odsyłaczami do instrukcji konfiguracji i poleceń. Przed skróceniem GEMINI przenieś przydatne, niepowtarzające się nakazy techniczne do `docs/index.md` lub do istniejącego dokumentu, który reguluje daną kwestię.
2. Napisz `AGENTS.md` tak zwięźle, by można go było szybko przejrzeć na początek: obecne technologie, droga do wiążących źródeł dla wybranego zadania, rozróżnienie bieżących prac i migracji oraz odsyłacze. W GEMINI pozostaw odsyłacz do tego pliku.
3. W `docs/specification-style.md` zapisz zasady używania polskiego w specyfikacjach biznesowych i interfejsie oraz angielskiego w wytycznych technicznych i identyfikatorach. Dodaj odsyłacze do słownika, przykładów i decyzji, które powstaną w U3 w ramach tej samej zmiany dokumentacji.
4. Zastąp wytyczną „jedno zgłoszenie = jedno zachowanie” zasadą R8, zachowując wymaganie niepodzielnych REQ i obserwowalnych AC. Dodaj do istniejącego szablonu pola typu relacji oraz jej zakresu lub warunku, zachowując obowiązki w zakresie zapewnienia jakości i bezpieczeństwa, interfejsu oraz wydania.

**Wzorce:** Istniejące rozróżnienie opisu epiku i specyfikacji implementacyjnych; podział komponentów na wspólne i właściwe poszczególnym funkcjom w `docs/design-system.md`.

**Oczekiwane testy:** Brak — zmiany tekstu i nawigacji nie uzasadniają automatycznych testów produktu.

**Weryfikacja:** Sprawdź AE2 i kryteria sukcesu z perspektywy nowego czytelnika. `GEMINI.md` nie narzuca konkurencyjnego zestawu technologii. Opis obecnych poleceń jest zgodny z `package.json`, w tym z koniecznością zbudowania aplikacji przed uruchomieniem produkcyjnym. Nie deklaruje zainstalowanych kontroli lintowania, typów ani bezpieczeństwa.

<a id="u3-publish-concept-distinctions-domain-examples-and-open-decisions"></a>

### U3. Opublikuj rozróżnienia pojęciowe, przykłady domenowe i kwestie otwarte

**Cel:** Umożliw wielokrotne wykorzystanie wspólnej terminologii i przykładów liczbowych bez zmieniania reguł domeny.

**Wymagania:** R2/R4/R6/R9/R10; KTD1/KTD2/KTD4/KTD6.

**Zależności:** U1 oraz konwencje odsyłaczy z U2.

**Pliki:** Utwórz `docs/domain/glossary.md`, `docs/reference-examples.md`, `docs/decisions.md`; zmień `docs/workforce-planning.md` i odsyłacze do niego w indeksie.

**Sposób realizacji:**
1. Zdefiniuj polskie pojęcia i ich angielskie odpowiedniki: `ProductionPlan` i jego zatwierdzona wersja, `ShiftPlan`, `WorkSession`, `ProductionBatch`, faza/zadanie, `LaborSegment`, wersja receptury, skład surowcowy, SKU, stan fizyczny i stan dostępny do sprzedaży, zdarzenie i projekcja, planowana a rzeczywista rezerwacja zasobu oraz aktualność źródła a wiek zdarzenia. Zaznacz, że są to nazwy pojęć, a nie wymagane nowe schematy.
2. Uwzględnij co najmniej przykłady wskazane w poniższej tabeli źródeł. Przygotuj osobne tabele domenowe zamiast jednego zestawu danych testowych dla całego procesu.
3. Zgodnie z KTD1 popraw w dokumentacji obsady wskazanie źródła ręcznego planu na #33 i opis stopniowej integracji z #27/#7/#29. Zachowaj architekturę 1–N oraz wszystkie zastrzeżenia prawne i dotyczące prywatności.
4. Odnotuj jako otwarte kwestie precyzję zapisu i obliczeń masy oraz gwarancje podziału i kolejności w strumieniu. Na podstawie aktualnych źródeł wskaż identyfikatory z #14/#17 i #18/#30/#34/#37/#42, których to dotyczy, stronę odpowiedzialną za rozstrzygnięcie i najwcześniejszą zależną implementację. Format wyświetlania i wewnętrzne działanie kolejki pozostaw wykonawcom tam, gdzie nie zmieniają tych kontraktów.

**Wzorce:** Dokładne przykłady AC w #17/#28/#34/#42 i istniejące rozróżnienia domenowe w `docs/workforce-planning.md`.

**Oczekiwane testy:** Brak — sprawdź obliczenia i odniesienia do źródeł, nie dodawaj testów tekstu.

**Weryfikacja:** Każde rozróżnienie w słowniku i każdy przykład ma wskazane istniejące źródło; AE3 jest spełniony. Brak danych o składzie zakwasu nie prowadzi do pozornie precyzyjnych udziałów procentowych, a kolejności w strumieniu nie uznaje się milcząco za globalną ani ustaloną dla każdej partii osobno.

<a id="u4-consolidate-roadmap-recipe-and-planning-integration-specifications"></a>

### U4. Scal specyfikacje planu rozwoju, receptur i integracji planowania

**Cel:** Przedstaw aktualne reguły dotyczące podstaw systemu i integracji w czytelnej formie w dotychczasowych zgłoszeniach.

**Wymagania:** R1–R3/R7/R8/R10; KTD1/KTD5.

**Zależności:** U1–U3.

**Pliki:** Proponowane treści zgłoszeń GitHuba #1–#17 i #33; nie dodawaj odpowiadających im plików zadań do repozytorium.

**Sposób realizacji:**
1. Włącz uzupełnienia dotyczące planu rozwoju, architektury, receptur i ilości do właściwych sekcji #1–#3/#13–#17/#33. Rozróżnij migrację do rozwiązania docelowego, zatwierdzone historyczne wartości receptur, skalowanie oraz zapisywane plany.
2. Scal reguły bilansu i zwrotów z #4 oraz jawnego rozliczania kosztów z #5. Zachowaj możliwość stopniowego dołączania adapterów z #6/#7/#9/#11 oraz granice zatwierdzania.
3. Sprawdź w #8/#10/#12 odsyłacze do źródeł i zależności oraz zachowanie wyłączeń, bez rozszerzania funkcjonalności na podstawie domysłów.
4. Zastosuj KTD5 tak, by opcjonalne integracje z prognozowaniem, CAPP, B2B i #29 nie stały się cyklicznymi warunkami rozpoczęcia prac. Tam, gdzie to właściwe, zachowaj opis na poziomie epiku.

**Wzorce:** Istniejące rozróżnienie planu i jego wersji w #33 oraz ścieżka migracji #13 → #16 → #14 → #15/#17.

**Oczekiwane testy:** Brak — zmiany dotyczą wyłącznie proponowanej treści zgłoszeń.

**Weryfikacja:** Sprawdź AE1 oraz zachowanie `AC-BAL-*` w #4, `AC-LAB-01` w #5, `AC-HIST-*` w #14/#15/#17, `AC-MIG-01` w #16 i wszystkich pozostałych identyfikatorów wyjściowych. Prognoza, plan, harmonogram i realizacja nadal mają różne źródła rozstrzygające; #33 nie gwarantuje wykonalności planu przy dostępnych zasobach.

<a id="u5-consolidate-production-workforce-and-map-specifications"></a>

### U5. Scal specyfikacje produkcji, obsady i mapy

**Cel:** Uzgodnij zgłoszenia nadrzędne opisujące funkcje, ich zgłoszenia podrzędne i wymagania odbiorców danych bez zmiany możliwości systemu.

**Wymagania:** R1–R3/R6–R10; KTD1/KTD4/KTD5/KTD6.

**Zależności:** U1–U3; uzgodnij wspólne odsyłacze z U4.

**Pliki:** Proponowane treści zgłoszeń GitHuba #18/#19, #26–#32 i #34–#43; pomocnicze poprawki w `docs/workforce-planning.md` wyłącznie wtedy, gdy wymagają tego odsyłacze z U3.

**Sposób realizacji:**
1. Włącz poprawki dotyczące zdarzeń, nakładu pracy, korekt i faktów z bieżącej produkcji do obowiązujących sekcji #18/#19. Zachowaj zakresy i identyfikatory zgłoszeń podrzędnych #34–#37.
2. Scal reguły dotyczące obsady, planu i źródeł w #26–#29 oraz odniesienia do #38–#40. Rozróżnij planowaną dostępność, faktyczną obecność w pracy i przypisane osobominuty.
3. Scal reguły projekcji, układu i renderowania, aktualności źródła oraz agregacji w #30–#32/#41–#43. Zachowaj możliwość stopniowego uruchamiania funkcji demonstracyjnych i funkcji na danych bieżących oraz jawne oznaczenia wartości nieznanych.
4. Zachowaj relacje nadrzędności zapisane w GitHubie oraz każde integracyjne AC w pierwotnym zgłoszeniu, nawet jeśli źródłem reguły jest inne zgłoszenie. AC zgłoszeń nadrzędnych pozostają obowiązkami integracyjnymi, nie oznaczają konieczności ponownej implementacji.

**Wzorce:** Istniejące zgłoszenia podrzędne w GitHubie; `AC-CONTRACT-*` w #18, `AC-DST-*`/`AC-BREAK-*` w #28, `AC-BOUNDARY-01` w #32 i znaczenie stanów źródła w #42.

**Oczekiwane testy:** Brak — sprawdzeniu podlegają znaczenie zapisów dokumentacji i odsyłacze.

**Weryfikacja:** Sprawdź AE2/AE3. Rozpoczęcie i zakończenie pracy nie oznaczają przekazania ani zajęcia zasobu, układ nigdy nie zmienia ilości ani czasu, a anonimowe liczebności nie pozwalają ustalić liczby różnych osób. Demonstrację #42 można przygotować bez działającego backendu; pełne dane bieżące o ilościach i zasobach zależą od #35/#36.

<a id="u6-preserve-assurance-and-design-controls-across-the-synchronized-backlog"></a>

### U6. Zachowaj zabezpieczenia i reguły projektowe we wszystkich synchronizowanych zadaniach

**Cel:** Zachowaj po scaleniu moc wszystkich obowiązków związanych z wydaniem, bezpieczeństwem, prawem i projektowaniem.

**Wymagania:** R1–R3/R5/R7/R10; KTD1/KTD5/KTD8.

**Zależności:** U2–U5.

**Pliki:** Proponowane treści zgłoszeń GitHuba #20–#25; sprawdź wszystkie zabezpieczenia w propozycjach U4/U5 względem `docs/engineering-assurance.md` i `docs/design-system.md`. Ewentualne poprawki ogranicz do odsyłaczy do źródeł.

**Sposób realizacji:**
1. Włącz poprawki dotyczące korekt i historii w #22 oraz egzekwowania zestawu reguł w #24 do właściwych istniejących sekcji.
2. We wszystkich grupach zgłoszeń zachowaj każdy identyfikator NFR/SEC/REL/LAW/GATE/UI, każde AC, każdy etap wydania, ograniczenie prawne, zastrzeżenie dotyczące retencji oraz zabezpieczenie izolacji danych.
3. Odróżnij P0 dla rzeczywistych kont i danych od próby koncepcji na danych syntetycznych. Zachowaj P1 dla integralności M1 oraz P2 i przegląd prac wysokiego ryzyka. Wymagaj faktycznego egzekwowania reguł, a nie tylko pomyślnego wyniku CI.
4. Zastępuj powielone ogólne zasady odsyłaczem tylko wtedy, gdy konkretne, dostępne źródło zachowuje obowiązek i jego zastosowanie w danym zgłoszeniu. Wyraźnie opisuj zabezpieczenia i wymagane dowody właściwe temu zgłoszeniu.

**Wzorce:** Zasada proporcjonalnego zapewnienia jakości i bezpieczeństwa, istniejące AC egzekwowania reguł w #24 oraz wyjątek dotyczący stylów Payload Admin w #25.

**Oczekiwane testy:** Brak — ten etap nie wdraża żadnych zabezpieczeń.

**Weryfikacja:** Sprawdzono miejsce docelowe każdego pierwotnego akapitu o bezpieczeństwie, prawie i wyłączeniach. Zachowane odsyłacze nie ograniczają stosowania reguł. Żadne zdanie nie przedstawia certyfikacji, zgodności z prawem ani aktywacji CI lub zestawu reguł jako skutku tej zmiany.

<a id="u7-verify-repository-documents-and-all-candidate-issue-bodies"></a>

### U7. Sprawdź dokumenty repozytorium i wszystkie proponowane treści zgłoszeń

**Cel:** Wykryj niedziałające odsyłacze i zmiany znaczenia przed publikacją.

**Wymagania:** R1–R10; KTD8.

**Zależności:** U2–U6.

**Pliki:** Wszystkie zmienione i nowe dokumenty Markdown oraz szablon; tymczasowe wyniki kontroli, pierwotne i proponowane treści zgłoszeń oraz rejestr zachowanych zapisów.

**Sposób realizacji:** Zastosuj kontrakt weryfikacyjny do pełnego zestawu proponowanych zmian. Poprawiaj błędy w sekcjach, które określają daną kwestię. Decyzje dla wszystkich 43 zgłoszeń, w tym uzasadnione przypadki pozostawienia treści bez zmian, zachowaj w zwykłych materiałach z przeglądu, zamiast tworzyć w repozytorium stałą kopię listy zadań.

**Oczekiwane testy:** Brak — wystarczą tymczasowe kontrole dokumentów i przegląd znaczenia przez człowieka lub agenta.

**Weryfikacja:** Nie pozostały brakujące lokalne cele ani kotwice, pominięte lub przemianowane identyfikatory wraz z numerami zgłoszeń, nierozliczone pierwotne reguły, sprzeczne obowiązujące aneksy, niewyjaśnione różnice w odsyłaczach ani decyzje bez podstawy. Lektura bez wcześniejszej znajomości projektu spełnia kryteria sukcesu.

<a id="u8-deliver-repository-docs-and-synchronize-github-through-the-orchestrator"></a>

### U8. Dostarcz dokumentację do repozytorium i zsynchronizuj zgłoszenia na GitHubie za pośrednictwem orkiestratora

**Cel:** Opublikuj sprawdzone, obowiązujące instrukcje z działającymi odsyłaczami i możliwością zweryfikowania zdalnej treści zgłoszeń.

**Wymagania:** R1–R3/R10/R11; KTD7.

**Zależności:** U7; uprawnienia orkiestratora do wysłania zmian, otwarcia PR i modyfikacji zgłoszeń, zdalnie dostępne cele odsyłaczy do konkretnej wersji dokumentacji oraz rzeczywisty URL PR. Nie są wymagane uprawnienia do scalania ani dostępność celów po scaleniu.

**Pliki:** Opublikowana dokumentacja repozytorium z U2/U3/U6; treść istniejących zgłoszeń GitHuba z U4–U6 oraz komentarze historyczne dopuszczone w ściśle określonym zakresie przez zasady scalania treści.

**Sposób realizacji:**
1. Wyślij sprawdzoną wersję dokumentacji i otwórz PR bez scalania. Następnie wykonaj określone w KTD7 kontrole odsyłaczy do commitu i treści zgłoszeń przed zapisem.
2. Najpierw publikuj zgłoszenia źródłowe, a potem partiami zgłoszenia, które z nich korzystają. Używaj odsyłaczy do konkretnego commitu i sekcji wspólnych materiałów z rzeczywistym URL oczekującego PR. Zachowaj metadane GitHuba, zapisane w nim relacje oraz stan list kontrolnych zgłoszeń.
3. Uzgadniaj zmienione źródła i ponawiaj odpowiednie kontrole zachowania treści, zamiast nadpisywać zmiany. Przechowuj wersje pierwotne, proponowane i ponownie odczytane jako dowód aż do sprawdzenia wszystkich zamierzonych aktualizacji.
4. Ukończ wszystkie sześć kierunków prac, w tym synchronizację zgłoszeń, w tym samym przebiegu. W raporcie podaj otwarty PR i zweryfikowane wyniki publikacji.

**Oczekiwane testy:** Brak — zamiast testów produktu sprawdź dokładną zgodność ponownego odczytu, równoczesne zmiany i odsyłacze.

**Weryfikacja:** Sprawdź AE4. Wyniki dla wszystkich 43 zgłoszeń są zgodne z rejestrem, wszystkie zamierzone zapisy odpowiadają dokładnie proponowanej treści i każdy odsyłacz do historii działa. Każdy nowy cel dokumentacyjny jest dostępny pod odnotowanym pełnym SHA wysłanego commitu, włącznie z dokumentami i kotwicami wskazywanymi przez dalsze odsyłacze. Każda objęta zmianą sekcja wspólnych materiałów zawiera rzeczywisty URL oczekującego PR i jednoznacznie wskazuje wiążącą rolę zgłoszenia. PR pozostaje otwarty, odsyłacze do ustalonej wersji działają i nie ma wymogu scalenia ani przepisywania ich po scaleniu. Podaj numer każdego zgłoszenia, w którym pozostał problem; częściowej publikacji nie uznawaj za ukończoną.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

<a id="current-repository-commands"></a>

### Obecne polecenia repozytorium

W manifeście zdefiniowano obecnie poniższe polecenia. Samo ich istnienie nie dowodzi, że zostały uruchomione ani że wykonały się pomyślnie.

| Skrypt | Obecne przeznaczenie | Zastosowanie w tej refaktoryzacji |
|---|---|---|
| `npm run dev` | Serwer deweloperski Vite, port 3000 | Opisz jako obecny sposób pracy lokalnej |
| `npm run build` | Budowanie wersji produkcyjnej przez Vite | Opisz jako warunek uruchomienia wersji produkcyjnej |
| `npm run start` | Uruchomienie przez Node pliku `.output/server/index.mjs` | Opisz jako uruchomienie produkcyjne, nie jako początkową konfigurację środowiska deweloperskiego |
| `npm run serve` | Podgląd w Vite | Odróżnij podgląd od uruchomienia deweloperskiego i produkcyjnego |
| `npm run test` | `vitest run` | Istniejące testy produktu; zmiana samej treści opisowej nie wymaga nowych testów |

Nie ma skryptów npm `lint`, `typecheck`, kontroli bezpieczeństwa ani `release:validate`.
Nie dodawaj ich ani nie deklaruj ich dostępności w tej refaktoryzacji. Ich przyszłe wdrożenie pozostaje zadaniem #24.
Niezmieniony kod produktu nie wymaga budowania aplikacji ani uruchamiania zestawów testów wykonawczych lub przeglądarkowych.

<a id="deterministic-document-checks"></a>

### Deterministyczne kontrole dokumentacji

Użyj dostępnego narzędzia rozumiejącego składnię Markdown albo jednorazowego narzędzia roboczego. Nie dodawaj do repozytorium zależności, skryptów pakietu ani systemu kontroli.
W wyniku prac wskaż narzędzie i jego wersję lub zastosowaną tymczasową procedurę, sprawdzoną wersję dokumentacji, przeskanowane pliki, wyniki i wszystkie celowo pominięte odsyłacze.

1. Przeskanuj zmienione pliki Markdown, szablon oraz lokalne dokumenty Markdown odsyłające do zmienionych ścieżek lub nagłówków. Poza wydzielonymi blokami kodu rozpoznaj odsyłacze i obrazy zapisane bezpośrednio lub przez odwołanie do definicji, w tym odsyłacze zawierające tylko fragment.
2. Rozwiązuj ścieżki względem dokumentu zawierającego odsyłacz, odkoduj zapis procentowy ścieżek i fragmentów URL, sprawdź istnienie plików i kotwic. Przy ustalaniu identyfikatorów nagłówków uwzględnij sposób, w jaki GitHub traktuje interpunkcję, Unicode i przyrostki przy powtórzeniach. Uwzględnij jawne kotwice, jeśli występują. Dla każdej usterki podaj plik źródłowy, cel i przyczynę; niepewny wynik pozostaje nierozstrzygnięty, nie jest zaliczeniem kontroli.
   Sprawdzaj zarówno lokalny system plików, jak i zestaw plików przewidzianych do dostarczenia. Plik nieśledzony lub celowo pominięty w indeksie nie może spełniać zależności dokumentu dodanego do indeksu. Ścieżka podana jako kod dla udokumentowania pochodzenia nie jest odsyłaczem wymaganym do nawigacji.
3. Klasyfikuj pola do uzupełnienia w niewypełnionym szablonie i dosłowne odniesienia do numerów zgłoszeń osobno od rzeczywistych odsyłaczy Markdown. Nie traktuj pola szablonu jako działającego adresu URL.
4. Porównaj dokładnie zbiory REQ/AC wraz z numerami zgłoszeń w treści pierwotnej i proponowanej. Porównaj także pozostałe nazwane rodziny zabezpieczeń i powtórzone wystąpienia identyfikatorów. Powtórzenie nagłówka lub odwołania w oryginale nie tworzy drugiego wymagania. Jeśli jeden identyfikator występuje w kilku zapisach normatywnych, zachowaj wszystkie odrębne znaczenia.
5. Za pomocą rejestru z U1 rozlicz każdy pierwotny akapit normatywny, w tym nienumerowane wskazania źródeł rozstrzygających, wzory, reguły dostępu, wyłączenia i warunki wydania. Sama zgodność identyfikatorów nie dowodzi równoważności znaczenia.
6. W proponowanych wersjach wyszukaj datowane nagłówki uściśleń i dodatkowych reguł. Porównaj znaczenie wszystkich pozostałych wystąpień. Nie może pozostać konkurencyjna warstwa sprzecznych obowiązujących instrukcji; dopuszczalny jest oznaczony zapis historyczny z odsyłaczem.
7. Sprawdź, czy każde odwołanie w słowniku i przykładach ma źródło we właściwym zgłoszeniu i jest zgodne z jego AC. Powtórz dokładne obliczenia przykładów na podstawie podanych danych, bez ustalania nowych zasad precyzji czy kolejności.
8. Przed zdalną edycją zgłoszeń sprawdź każdy nowy URL dokumentacji względem pełnego SHA wysłanego commitu. W tej wersji sprawdź treść plików, kotwice i wszystkie lokalne dokumenty osiągalne przez kolejne odsyłacze. Osobno sprawdź rzeczywisty URL otwartego PR oraz informację, że czeka on na scalenie. Nie podstawiaj odsyłaczy do zmiennej gałęzi ani nie wymagaj dostępności na `main`. Odsyłacze do ustalonej wersji trwale dokumentują pochodzenie i zachowują ważność po scaleniu bez przepisywania. Osobno sprawdź odsyłacze do zgłoszeń i historii. Zachowane zewnętrzne adresy materiałów prawnych dokumentują pochodzenie, nie stanowią nowej, poświadczonej porady prawnej.

<a id="minimum-reference-coverage"></a>

### Minimalny zakres przykładów referencyjnych

| Tabela domenowa | Wymagane źródło | Oczekiwana obserwacja i zastrzeżenie |
|---|---|---|
| Skalowanie i prezentacja procentowa | #17 `AC-01`–`AC-11`; #14/#17 `AC-HIST-01` | Wartość bazowa: 5 × 800 g = 4000 g; 10/15/20/30 → 8/12/16/24 kg; przejście 10 → 30 → 10 nie zmienia wyniku końcowego względem początkowego; mąka z zakwasu jest liczona raz; historyczny skład pozostaje bez zmian |
| Nakład pracy przy produkcji i jego rozliczanie | #18 `AC-04`/`AC-05`; #34 `AC-02`; #5 `AC-LAB-01`; #43 `AC-01`/`AC-02` | 30 × 2 = 60 osobominut; 10 × 1 + 20 × 2 = 50; 30 minut podzielonych 50/50 daje 15 + 15, a nie 30 + 30; anonimowe liczebności nie dowodzą, ile było różnych osób |
| Czas pracy i przerwy | #28 `AC-DST-01`–`AC-DST-03`, `AC-BREAK-01`; #27 `AC-04` | Noce w strefie czasowej Warszawy: 2026-03-28/29 = 7 h, 2026-10-24/25 = 9 h, 2026-11-17/18 = 8 h; przerwa przyjęta na potrzeby testu daje 7.5/7.75 h i +0.25 h, nie jest powszechnie obowiązującą normą prawną |
| Projekcja zdarzeń i aktualność źródła | #18/#30 `AC-CONTRACT-01`; #42 `AC-01`–`AC-03` | Równoważne znormalizowane zdarzenia ręczne i symulowane dają tę samą projekcję; cztery godziny bez zdarzeń przy udanych odczytach nie oznaczają utraty aktualności; utrata i wznowienie połączenia nigdy nie tworzą fikcyjnych przekazań ani nie powielają już odtworzonych |
| Rozróżnienie ilości, zasobów i korekt | #35 `AC-01`–`AC-04`; #36 `AC-01`–`AC-03`; #37 `AC-01`–`AC-03` | 20 − 0.5 − 19.5 = 0 kg; bez niejawnego przeliczania kg na sztuki lub odwrotnie; 12 + 12 przekracza pojemność 20; korekta do 20 min × 2 = 40 osobominut albo odrzucenie w razie konfliktu z zależnym zapisem |
| Plan a realizacja | #33 `AC-01`–`AC-04`; #29 `AC-DEP-01` | Zatwierdzona v1 pozostaje podstawą dalszych prac, gdy v2 jest szkicem; bez automatycznego tworzenia partii, potwierdzania wykonalności, wysyłania zamówień zakupu ani publikacji harmonogramu |
| Bilans zapasów i fizyczne zwroty | #4 `AC-BAL-01`–`AC-BAL-03` | 10 + 20 − 15 = 15; po fizycznym zwrocie dwóch sztuk nienadających się do sprzedaży stan fizyczny wynosi 17, a dostępny do sprzedaży 15; utylizacja przywraca stan fizyczny do 15; sam zwrot pieniędzy nie zmienia stanu fizycznego |

Dodaj krótką podsekcję z dosłownymi polskimi tekstami stanów interfejsu i odsyłaczami do odpowiednich AC w #15/#19/#25/#31/#42, na przykład `Autoliza trwa` (#19 `AC-01`), `SYMULACJA` (#31 `AC-07`) oraz `brak aktualnych danych` (#31 `AC-06`).
Jeśli źródło wymaga stanu ładowania, braku danych, błędu lub stanu związanego z dostępnością, ale nie określa brzmienia komunikatu, oznacz proponowany polski tekst jako przykład. Nie wprowadzaj milcząco nowego, wiążącego kryterium dotyczącego brzmienia.
To dokumentacja oczekiwań wobec interfejsu, nie tłumaczenie aplikacji.

<a id="semantic-review-and-failure-scenarios"></a>

### Przegląd znaczenia i scenariusze niepowodzeń

- Dotyczy AE1. Przenieś dodatkowe kryteria #17 do głównych list i sprawdź, czy w #17 nadal są wszystkie identyfikatory oraz wymóg jednoczesnego podania procentów, masy i łącznej ilości mąki.
- Dotyczy AE2. Prześledź demonstrację #41/#42 na danych testowych, częściową obsługę aktywności bieżącej i pełną obsługę ilości oraz zasobów. Dla każdego przypadku wyraźnie odróżnij kontrakt, warunki wstępne i warunki wydania.
- Dotyczy AE3. Sprawdź przykłady #28 i zapisy otwartych kwestii precyzji oraz kolejności. Żaden nie rozstrzyga nieustalonej zasady ani nie usuwa zastrzeżenia prawnego.
- Dotyczy AE4. Porównaj zmienioną zdalną treść z wersją wyjściową. Pomiń publikację tej propozycji do czasu uzgodnienia wersji; zachowaj zweryfikowane wyniki niezależnych zmian.
- Przeanalizuj symulowany przypadek nieudanego ponownego odczytu po publikacji: zgłoś faktyczną rozbieżność zamiast deklarować sukces lub przywracać w ciemno nieaktualną treść.
- Prześledź publikację, gdy PR wciąż czeka na scalenie. Sprawdzone odsyłacze do ustalonej wersji pozwalają zakończyć synchronizację zgłoszeń bez scalania, natomiast niedostępny cel w danym commicie wstrzymuje edycję odpowiedniego zgłoszenia przed wprowadzeniem zmiany.
- Sprawdź dostarczoną kopię repozytorium bez nieśledzonego źródłowego pliku HTML. Kontrakt obejmujący sześć kierunków, zawarty w planie, nadal wystarcza. Żaden dokument w indeksie nie zawiera odsyłacza do tego pliku ani nie wymaga go jako danych wejściowych.
- Przejdź ścieżkę lektury jako osoba nowa w projekcie, zaczynając kolejno od AGENTS i GEMINI. Sprawdź, czy w obu przypadkach agent może ustalić właściwe źródła rozstrzygające dla wybranego zgłoszenia podrzędnego bez czytania całej listy zadań.

---

<a id="definition-of-done"></a>

## Warunki ukończenia

- Każdy z sześciu zatwierdzonych pomysłów ma przypisane prace: pomysł 1 → U1/U4–U8; pomysł 2 → U2/U3; pomysł 3 → U2; pomysł 4 → U3/U7; pomysł 5 → U2/U4–U6; pomysł 6 → U3/U5.
- U1–U7 spełniają lokalne warunki weryfikacji i przechodzą wszystkie kontrole deterministyczne i znaczeniowe z kontraktu weryfikacyjnego.
- Dla każdego zgłoszenia #1–#43 sprawdzono decyzję o sposobie jego potraktowania. Zachowano identyfikatory z numerem zgłoszenia, zabezpieczenia i wyłączenia; nie pozostał żaden sprzeczny aneks przedstawiany jako obowiązujący.
- Nadal można wskazać źródła rozstrzygające oraz istniejące zgłoszenia nadrzędne i podrzędne dotyczące funkcji. Nie przeniesiono listy zadań ani nie wprowadzono sztucznego cyklu zależności.
- Otwarte kwestie domenowe są wyraźnie oznaczone jako nierozstrzygnięte i blokują tylko zależne od nich zachowanie.
- U8 spełnia KTD7 w tym samym przebiegu: wysłano sprawdzoną dokumentację i otwarto PR, dokładny ponowny odczyt potwierdza wszystkie zamierzone zapisy zgłoszeń, a cele odsyłaczy do ustalonej wersji i informacje o oczekującym PR zostały sprawdzone. Nie wymaga to scalenia ani usuwania czy przepisywania tych odsyłaczy. Jeśli warunki nie są spełnione, orkiestrator podaje numery konkretnych nierozliczonych zgłoszeń i stan publikacji.
- Źródłowy HTML pozostaje bez zmian i poza indeksem Git. Zestaw zmian w repozytorium nie obejmuje kodu produktu, nowych testów treści opisowej, zbędnych wygenerowanych narzędzi, tymczasowych kopii ani porzuconych eksperymentów weryfikacyjnych.
- Żaden dokument w indeksie nie wymaga dostarczenia źródłowego HTML. Ścieżka dokumentująca pochodzenie nie jest odsyłaczem, a sześć zatwierdzonych kierunków zawarto w tym planie.
- Zmiany dokumentacji nie stanowią deklaracji wdrożenia funkcji, aktywacji kontroli, zaliczenia testów produktu, certyfikacji prawnej ani automatycznego uprawnienia do zatwierdzania.

---

<a id="appendix"></a>

## Dodatek

<a id="sources"></a>

### Źródła

- Ścieżka wyłącznie dla udokumentowania pochodzenia: `docs/ideation/2026-11-17-agent-usable-documentation-ideation.html` to nieśledzony materiał wejściowy użytkownika, pozostawiony poza indeksem. Sześć przyjętych kierunków zapisano w R1–R9 i KTD1–KTD6: scalenie obowiązujących reguł, język dobrany do odbiorców i słownik, zwięzły punkt wejścia dla agentów, przykłady domenowe do wielokrotnego wykorzystania, określenie typów zależności i jawne wskazanie nierozstrzygniętych kwestii domenowych. Wyłączenia podano w sekcji „Granice zakresu”. Realizacja nie wymaga obecności tego pliku w dostarczonej kopii repozytorium.
- [Zasady redagowania specyfikacji](../specification-style.md), [szablon zgłoszenia implementacyjnego](../../.github/ISSUE_TEMPLATE/implementation.md), [domena planowania obsady](../workforce-planning.md), [zasady zapewnienia jakości i bezpieczeństwa](../engineering-assurance.md), [system projektowy](../design-system.md), [obecne polecenia](../../package.json), [obecne wytyczne dla narzędzia](../../GEMINI.md) i [punkt wejścia do projektu](../../README.md).
- [Plan rozwoju #1](https://github.com/slawinski/5ciastek/issues/1), [architektura #2](https://github.com/slawinski/5ciastek/issues/2) oraz treść istniejących zgłoszeń #3–#43 w tym samym repozytorium. U4/U5/U6 rozdzielają między siebie pełny zestaw 43 zgłoszeń bez potrzeby utrzymywania drugiej listy zadań.
- [Model receptury #14](https://github.com/slawinski/5ciastek/issues/14), [skalowanie #17](https://github.com/slawinski/5ciastek/issues/17), [źródło reguł zdarzeń #18](https://github.com/slawinski/5ciastek/issues/18), [egzekwowanie warunków wydania #24](https://github.com/slawinski/5ciastek/issues/24), [zmiana czasu i przerwy #28](https://github.com/slawinski/5ciastek/issues/28), [zapisywany plan #33](https://github.com/slawinski/5ciastek/issues/33), [aktualność źródła #42](https://github.com/slawinski/5ciastek/issues/42).

<a id="unresolved-implementation-dependencies"></a>

### Nierozstrzygnięte zależności realizacyjne

Żadna decyzja domenowa nie blokuje rozpoczęcia refaktoryzacji dokumentacji.
Precyzja zapisu masy oraz podział i kolejność w strumieniu pozostają otwartymi kwestiami kontraktu produktowego. W U3 należy je odnotować, a nie rozstrzygać.
Publikacja zdalna zależy od uprawnień orkiestratora do wysłania zmian, otwarcia PR i modyfikacji zgłoszeń, dostępności materiałów dokumentujących historię, niezmienionej lub na nowo uzgodnionej treści zgłoszeń, sprawdzonych i niezmiennych celów odsyłaczy do wysłanego commitu oraz rzeczywistego URL oczekującego PR. LFG nie upoważnia do scalenia, a scalenie nie jest warunkiem realizacji. Niespełnienie wskazanych warunków kontroli wstępnej blokuje daną publikację, ale nie wstrzymuje niezależnych lokalnych prac nad scalaniem treści.
