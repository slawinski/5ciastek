<a id="kopiec-os--engineering-assurance-policy"></a>

# KoPieC OS — zasady weryfikacji jakości i bezpieczeństwa

**Status:** wymagania projektowe do wdrożenia. Ten dokument nie potwierdza, że kontrole już działają.

**Język:** opisy i wytyczne inżynierskie piszemy po polsku. Kod, identyfikatory, adresy URL i inne literały techniczne zachowujemy w oryginale.

## Cel

KoPieC OS ma być odporny na błędne dane, pomyłki użytkownika, błędy oprogramowania i typowe zagrożenia bezpieczeństwa. Ma umożliwiać bezpieczne przywrócenie pracy po awarii. Ma wspierać dokumentację zakładu, ale nie może samodzielnie deklarować zgodności z prawem lub bezpieczeństwa żywności.

Każdy moduł musi mieć określony poziom ryzyka i dowody weryfikacji. **Wzmacnianie zabezpieczeń dotyczy wszystkich modułów. Nie jest osobnym modułem końcowym.**

### Wzorzec

Z repozytorium [the-sies-files](https://github.com/slawinski/the-sies-files) adaptujemy:
- testy regresji z ustaloną wersją kodu;
- izolację baz testowych i odmowę operacji na nieznanym celu;
- kontrolowane migracje i weryfikację przywracania danych;
- historię zdarzeń, jawne korekty i weryfikację niespójnych stanów;
- dowody wyników testów oraz kontrolę zależności i pochodzenia źródeł.

Nie kopiujemy skomplikowanych mechanizmów w całości. Koszt kontroli musi być proporcjonalny do ryzyka.

## Poziomy wdrożenia

| Poziom | Kiedy wymagany | Minimum |
|---|---|---|
| **P0** | Przed użyciem rzeczywistych kont i danych, także w MVP-0 | Kontrola dostępu, walidacja po stronie serwera, wersje receptur, kopia zapasowa i test odtworzenia danych, izolowane testy, CI, podstawowy model zagrożeń, ocena danych osobowych |
| **P1** | Przed użyciem rzeczywistych zdarzeń produkcyjnych, także rejestrowanych ręcznie | Idempotencja, spójność transakcji, współbieżność, audyt korekt, obsługa przekroczenia limitu czasu i ponownego uruchomienia, udokumentowana procedura na czas niedostępności systemu |
| **P2** | Przed właściwym zastosowaniem o wyższym ryzyku | Analiza regulacyjna i branżowa, testy urządzeń i alarmów, kontrola dostępu do danych wrażliwych, legalna podstawa monitoringu, ocena skutków dla ochrony danych gdy wymagana, świadoma akceptacja ryzyka |

**P0, P1, P2 nie są certyfikatami ani oceną prawną.** Są poziomami kontroli wewnątrz projektu.

O wymaganym poziomie decydują faktycznie używane dane i ryzyko, a nie nazwa wydania. Sama nazwa MVP-1 nie oznacza, że scenariusz inwestycyjny wymaga poziomu P1 przewidzianego dla zdarzeń produkcyjnych. Rzeczywiste konta i dane wymagają P0, wykorzystanie rzeczywistych zdarzeń produkcyjnych wymaga dodatkowo P1, a zastosowania objęte wymaganiami wysokiego ryzyka wymagają P2. Sprawdzenie koncepcji w izolacji na danych syntetycznych nie stanowi podstawy do żadnego z tych dopuszczeń.

## Nieprzekraczalne warunki

1. Nie wdrażaj funkcji, jeżeli można bez autoryzacji zmienić jej krytyczne dane.
2. Nie uruchamiaj skryptu czyszczącego bazę, jeżeli cel operacji nie jest jawnie ustalony i uprawniony.
3. Nie uznawaj kopii zapasowej za sprawdzoną bez próbnego odtworzenia danych w izolowanym środowisku.
4. Nie potwierdzaj użytkownikowi powodzenia, jeżeli serwer nie potwierdził zapisu.
5. Nie przechowuj sekretów, haseł i tokenów w repozytorium ani w publicznych raportach.
6. Nie uznawaj pominiętego testu za zaliczony.
7. Nie uznawaj decyzji AI ani odczytu czujnika za zatwierdzony zapis HACCP bez ustalonej procedury.
8. Nie uruchamiaj identyfikacji ani oceny pracowników na podstawie kamer bez osobnej oceny prawa i prywatności.
9. Nie utożsamiaj historii technicznej z obowiązkiem bezterminowego przechowywania danych osobowych. Retencja wymaga osobnej decyzji.

## Kontrole zależne od funkcji

| Funkcja | Zagrożenie | Kontrola | Dowód |
|---|---|---|---|
| Receptury i Payload | Nieautoryzowana edycja, ujawnienie szkicu, nadpisanie zatwierdzonej wersji | RBAC, walidacja serwera, wersjonowanie, test wszystkich dostępnych ścieżek API | Testy uprawnień i historii wersji; #21 |
| Next.js + Local API | Przypadkowe pominięcie kontroli dostępu przez `overrideAccess` | Jawna kontrola aktora; dla operacji użytkownika stosuj `overrideAccess: false` z kontekstem użytkownika **albo** równoważny, przetestowany mechanizm serwerowy | Test odmowy dostępu; #21 |
| Receptury i pliki | Utrata informacji po awarii lub migracji | Kopia zapasowa, migracje na kopii, próbne odtworzenie danych, plan wycofania zmian | Raport z testu odtworzenia; #22 |
| Rejestracja partii | Duplikaty, konflikty przy równoczesnym zapisie, niespójne znaczniki czasu | Idempotencja, atomowe przejścia, audyt korekt | Testy przekroczenia limitu czasu i pracy na dwóch urządzeniach; #22 |
| Praca ludzi | Nadmierne gromadzenie danych osobowych | Minimalizacja, role, retencja, ocena celu | Rejestr przetwarzania i decyzja; #23 |
| HACCP / identyfikowalność | Błędne poleganie na aplikacji jako dowodzie zgodności | Powiązanie z rzeczywistą procedurą zakładu, zatwierdzenie i identyfikowalność | Zatwierdzona procedura i test raportu; #23 |
| Monitoring wizyjny | Naruszenie praw pracowników i prywatności | Odrębny przegląd prawa, konieczności i proporcjonalności **przed** wdrożeniem | Decyzja prawna i ocena ryzyka; #23 |
| Wydanie | Regresja, wyciek sekretów, niezbadane zmiany | Automatyczne testy, raport z SHA, skan zależności, przegląd odstępstw | Raport z CI i wydania; #24 |

## Artefakty przed implementacją

Każde zadanie implementacyjne musi podać:
- klasę danych: publiczne, wewnętrzne, osobowe lub wrażliwe biznesowo;
- uprawnienia do odczytu, zapisu i zatwierdzenia;
- granicę zaufania i sposób walidacji;
- zachowanie przy błędzie, ponowieniu oraz częściowym sukcesie;
- sposób migracji lub odzyskania danych, jeżeli zadanie zmienia stan trwały;
- wymagane testy, dowody i ryzyka nieweryfikowane;
- odpowiedzialnego za decyzję oraz status oceny prawnej, jeżeli jest potrzebna.

Odwołuj się do niewielkich, sprawdzalnych wymagań i kryteriów akceptacji z właściwej specyfikacji źródłowej. Używaj pełnych identyfikatorów z prefiksem: `PREFIX-REQ-NNN` i `PREFIX-AC-NNN` (zob. [zasady redagowania specyfikacji](specification-style.md)). Historyczne identyfikatory z poszczególnych zgłoszeń zachowano w tabelach wyłącznie po to, by wskazać pochodzenie wymagań. Same zgłoszenia nie są już ich obowiązującym źródłem.

## Kryteria dopuszczenia zmiany do wydania

- [ ] Funkcja i jej zakres są opisane.
- [ ] Właściciel przejrzał zagrożenia i wymagania prawne dla funkcji.
- [ ] Testy funkcjonalne, uprawnień i istotnych błędów przeszły.
- [ ] Zmieniono dokumentację modelu danych i migracji, jeśli potrzeba.
- [ ] Sprawdzono tworzenie kopii zapasowych i odtwarzanie danych przed rozpoczęciem pracy na rzeczywistych danych, a następnie zgodnie z harmonogramem.
- [ ] CI zapisało identyfikator kodu, wyniki kontroli i pominięte testy.
- [ ] Każde odstępstwo ma właściciela, uzasadnienie i termin ponownego przeglądu.
- [ ] Przy zmianie regulowanej lub wysokiego ryzyka potwierdzono decyzję osoby odpowiedzialnej za tę dziedzinę.

## Rejestr decyzji prawnych

Nie oznaczaj przepisów jako spełnionych na podstawie samej implementacji. Dla każdej istotnej normy zapisuj: `źródło`, `zakres`, `zastosowanie`, `odpowiedzialny`, `środek`, `dowód`, `status (do zbadania / dotyczy / nie dotyczy / zweryfikowane)` i `data przeglądu`.

### Ramy odniesienia
- [RODO — rozporządzenie 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679).
- [UODO — monitoring pracowników](https://uodo.gov.pl/pl/701/4470).
- [Rozporządzenie 852/2004 — zasady HACCP](https://eur-lex.europa.eu/eli/reg/2004/852).
- [Rozporządzenie 178/2002, art. 18 — identyfikowalność](https://eur-lex.europa.eu/eli/reg/2002/178).
- [OWASP ASVS](https://asvs.owasp.org/) oraz [NIST SSDF SP 800-218](https://csrc.nist.gov/pubs/sp/800/218/final).
- [Payload Local API — kontrola dostępu](https://payloadcms.com/docs/local-api/access-control).

**Dokument nie zastępuje opinii prawnej, przeglądu bezpieczeństwa ani zatwierdzenia procedur HACCP.**

<a id="stable-control-interface"></a>

## Stałe punkty odniesienia dla kontroli

Poniższe sekcje doprecyzowują powyższe zasady i mają stałe identyfikatory. [Zestawienie wymagań źródłowych](migrations/spec-library/coverage.md#policy-handoff) wskazuje poszczególne obowiązki, a stan wdrożenia jest śledzony w [zadaniach ASS](projects/engineering-assurance.md). Ani tabela, ani poniższe sekcje nie potwierdzają wdrożenia kontroli, zaliczenia testów, egzekwowania reguł wydawania, zgodności z prawem ani bezpieczeństwa żywności.

<a id="ass-risk"></a>

### Ocena ryzyka

Dla każdego zadania o określonym zakresie wskaż klasy danych i ich właścicieli, uczestników oraz ich uprawnienia do odczytu, zapisu i zatwierdzania. Opisz granice zaufania i walidacji, zakres trwałego zapisu i odtwarzania danych oraz zachowanie systemu w razie błędu, ponowienia operacji lub częściowego powodzenia. Wskaż, które przepisy mają zastosowanie i kto odpowiada za decyzję. W modelu zagrożeń opisz użytkowników, chronione zasoby, potencjalnych napastników, przepływy danych i punkty wejścia. Podaj właściciela modelu, nierozstrzygnięte ryzyka i datę przeglądu. Dla każdego istotnego ryzyka wskaż zagrożenie, wymagane zabezpieczenie, test lub inny obserwowalny dowód oraz osobę odpowiedzialną. Uwzględnij granice API i procesów oraz informacje diagnostyczne potrzebne do zbadania awarii bez ujawniania sekretów ani zbędnych danych osobowych. Dostosuj koszt kontroli do ryzyka. Wzmacniaj zabezpieczenia we wszystkich modułach, zamiast odkładać tę pracę na koniec. Stosuj poziomy P0/P1/P2 zgodnie z opisanymi wyżej warunkami rzeczywistego użycia; nie są one certyfikatami.

<a id="ass-access"></a>

### Kontrola dostępu

Sprawdzaj uprawnienia na serwerze dla każdej dostępnej ścieżki API: REST, GraphQL (jeśli jest udostępniony), akcji serwerowych i Local API. Same ograniczenia w interfejsie nie wystarczą. Udokumentuj i przetestuj macierz uprawnień: kto, w jakiej roli, na jakim zasobie i jaką operację może wykonać. Uwzględnij żądania bezpośrednie, dostęp do innych zasobów, prywatne szkice i historię wersji. Osobno sprawdź edycję, publikację, wycofanie publikacji i odczyt wersji. Użytkownik nieuwierzytelniony nie może tworzyć, edytować ani publikować. Piekarz z prawem wyłącznie do odczytu widzi tylko dostępne dla niego publikacje; nie widzi prywatnych szkiców ani narzędzi edycji. Przy błędnym tokenie, braku sesji lub niewłaściwej roli odmów dostępu bez ujawniania danych. Samo uwierzytelnienie nie daje prawa do edycji ani zatwierdzania. W docelowej architekturze operacje użytkownika przez Payload Local API wymagają `overrideAccess: false` z kontekstem użytkownika albo równoważnego, przetestowanego mechanizmu autoryzacji na serwerze. Dla uprzywilejowanych wywołań wewnętrznych jawnie określ podmiot wywołujący i granicę zaufania. Wymóg ten dotyczy wdrożenia docelowej architektury; nie nakazuje migracji w ramach bieżącego utrzymania.

Chroń sesje i pliki cookie. Stosuj ochronę przed CSRF tam, gdzie ma zastosowanie. Na serwerze waliduj dane według schematu i ograniczaj rozmiar danych wejściowych. Dostosuj limity prób logowania i żądań do modelu zagrożeń. Nie umieszczaj sekretów, haseł ani tokenów w repozytorium kodu, dziennikach, danych przesyłanych do interfejsu ani publicznych raportach. Pomijaj wrażliwe dane osobowe w dziennikach błędów. Dobierz odpowiednie kontrole ASVS bez deklarowania certyfikacji. Udokumentuj zasady aktualizacji zabezpieczeń i reagowania na podatności. Niezwłocznie oceniaj podatności w zależnościach, usuwaj je stosownie do ryzyka, a przy każdym zaakceptowanym odstępstwie podaj osobę odpowiedzialną, uzasadnienie i datę przeglądu. Odmowa odczytu nie może ujawniać chronionych danych, a odmowa zapisu nie może zmieniać stanu. Osobno określ i uzasadnij zakres dostępu do danych identyfikujących pracowników i do ich prywatnej historii.

<a id="ass-integrity"></a>

### Spójność danych i korekt

Waliduj dane wejściowe na serwerze i potwierdzaj powodzenie dopiero po udanym zapisie w systemie źródłowym. Logiczne przejście między stanami jest atomowe: zastosuj wszystkie wymagane skutki albo odrzuć operację bez częściowej zmiany stanu. Zapewnij idempotencję ponowień. Przy ponowieniach i współbieżnych zapisach zachowuj tożsamość obiektów domenowych, zapobiegaj duplikatom i nie pozwalaj nadpisywać nowszych danych starszymi. Sygnalizuj błędy walidacji, uprawnień, źródła danych, sieci i trwałego zapisu. Nie zgłaszaj wówczas powodzenia ani nie podstawiaj po cichu zera.

Odróżniaj czas zdarzenia od czasu jego rejestracji. Opóźniony wpis ani rozbieżność zegarów nie mogą niejawnie zmienić czasu zdarzenia. Przy autoryzowanej korekcie zapisz autora, przyczynę, oczekiwaną wersję oraz stan przed zmianą i po niej, zgodnie z obowiązującymi zasadami retencji. Sprawdź całą skorygowaną sekwencję i wszystkie istniejące fakty zależne, w tym odcinki pracy pracowników, przejścia, transfery, straty oraz przydziały i zwolnienia zasobów. Atomowo przelicz zależne projekcje albo odrzuć korektę, wskazując konflikt. Nie przesuwaj ani nie poprawiaj niejawnie zależnych faktów czy opublikowanych zmian roboczych. Na etapie obejmującym wyłącznie czynności korekta nie musi czekać na przyszłe źródła danych o ilościach lub zasobach. Gdy jednak powstaną, musi sprawdzać także te zależności. Opisz i przetestuj zachowanie przy przekroczeniu limitu czasu, przerwaniu połączenia, ponownym uruchomieniu i równoczesnej pracy kilku urządzeń. Udokumentuj procedurę pracy ręcznej na czas niedostępności systemu. Przy podejmowaniu decyzji o trwałym zapisie masy i strumieni nadal obowiązują [DEC-001](decisions.md#dec-001) i [DEC-002](decisions.md#dec-002).

<a id="ass-recovery"></a>

### Odtwarzanie danych

Zachowuj pełne historyczne wartości w postaci, w jakiej je opublikowano, a nie tylko odsyłacze do danych, które mogą się zmienić. Dla danych trwałych ustal zakres kopii zapasowej (baza danych, pliki multimedialne i wymagana konfiguracja), osobę odpowiedzialną i częstotliwość wykonywania kopii. Ustal RPO/RTO dopiero po analizie dopuszczalnej utraty danych i dopuszczalnego czasu odtworzenia. Uznaj kopię za sprawdzoną dopiero po udanym odtworzeniu w izolowanym, niepublicznym środowisku i odczytaniu z niego odpowiednich wartości historycznych oraz ich powiązań.

Oddziel środowiska testowe od produkcyjnych. Testy destrukcyjne, skrypty zerujące lub czyszczące bazę oraz migracje próbne muszą odmówić działania przed wprowadzeniem zmian, jeśli cel jest produkcyjny, nieznany, niejednoznaczny lub niepotwierdzony. Wymagaj jawnego wskazania i potwierdzenia celu testowego; żadna baza nie może być domyślnie zerowana. Testuj migracje na kopii i sprawdź, czy celowo wywołana awaria nie może uszkodzić innej bazy. Przed zmianą schematu na produkcji uzyskaj odrębną zgodę na zmianę we wskazanym środowisku, wykonaj wymaganą kopię i określ sposób wycofania zmiany. Zgoda ta nie obejmuje kierowania poleceń testowych ani zerujących do środowiska produkcyjnego. Sprawdź odtwarzanie i odczyt odzyskanych danych przed rozpoczęciem pracy na danych rzeczywistych, a następnie zgodnie z uzgodnionym harmonogramem. Zapisuj osobę odpowiedzialną, wynik, datę i wersję źródła. Sam udany zrzut bazy nie dowodzi możliwości odtworzenia. Nie przedstawiaj niepotwierdzonego zapisu ani nieudanego odtworzenia jako sukcesu. Obowiązki dotyczące retencji i usuwania danych obejmują również kopie i zachowaną historię. Potrzeba odtwarzania danych osobowych nie uprawnia do ich bezterminowego przechowywania.

<a id="ass-privacy"></a>

### Ochrona danych osobowych

Przed rozpoczęciem przetwarzania danych osobowych sporządź wykaz kont, dzienników, historii audytu i zdarzeń, które można powiązać z osobą. Ustal minimalny niezbędny zestaw pól. Dla każdego pola zawierającego dane osobowe zapisz cel, podstawę prawną, role z dostępem, zabezpieczenia, zasady retencji oraz odpowiedzialnego administratora lub podmiot przetwarzający. Oceń umowy powierzenia przetwarzania, obowiązki informacyjne i sposób obsługi żądań osób, których dotyczą dane. Uwzględnij dostęp i eksport, sprostowanie oraz usunięcie lub anonimizację danych, a w razie ich zachowania udokumentuj zgodną z prawem przyczynę. Nie usuwaj bez sprawdzenia zapisów objętych prawnym obowiązkiem przechowywania ani nie przyjmuj jednego okresu retencji dla wszystkich danych. Techniczna historia audytu nie uzasadnia bezterminowego przechowywania danych.

Ogranicz dane personelu, klientów i kontaktów biznesowych do zakresu niezbędnego do faktycznego celu. Anonimowe zliczanie operacji i scenariusze inwestycyjne nie wymagają ustalania tożsamości pracowników. Możliwość wykorzystania uczenia maszynowego (ML) w przyszłości nie uzasadnia zbierania takich danych. Wskaż informacje, które mogą pozostać anonimowe. Ograniczaj dostęp do poszczególnych zapisów i eksportów zgodnie z uprawnieniami. Zestawienia zbiorcze nie mogą ujawniać tożsamości przez nieograniczony dostęp do danych źródłowych. Przy każdej nowej kategorii danych, urządzeniu lub odbiorcy ponów ocenę przed zebraniem lub ujawnieniem danych. Dotyczy to również kamer i przetwarzania danych przez zewnętrzne systemy AI.

<a id="ass-legal"></a>

### Ocena prawna

Prowadź opisany wyżej rejestr decyzji prawnych: podawaj źródło, zakres, zastosowanie, osobę odpowiedzialną, środek, dowód, status i datę przeglądu. Ani kod, ani przykład w dokumentacji nie dowodzi zgodności z prawem. Oceniając zasady pracy personelu, uwzględnij rzeczywistą podstawę współpracy, system czasu pracy i właściwe wyjątki. Sprawdź zasady publikacji harmonogramu i powiadamiania o nim, odpoczynku, przerw, limitów czasu pracy i pracy nocnej. Formalna ewidencja wymaga ponadto ustalenia, jak kwalifikować nadgodziny, dni wolne i nieobecności, jakie pola są wymagane i jak przechowywać dokumentację. Nie stosuj automatycznie norm pracowniczych do właściciela. Nie traktuj typowego miesięcznego harmonogramu ani tygodniowego wyprzedzenia jako reguły powszechnej bez sprawdzenia zakresu zastosowania i wyjątków.

Domyślnie system prowadzi zapisy operacyjne dotyczące personelu i umożliwia ich eksport do zewnętrznego systemu kadrowego. Oznaczenie eksportu jako formalnej dokumentacji pracowniczej wymaga uprzedniego zakończenia odrębnej weryfikacji prawnej i technicznej ([WRK-REQ-015](specs/workforce.md#wrk-req-015), [WRK-REQ-020](specs/workforce.md#wrk-req-020)). Identyfikacja lub ocena osób za pomocą kamer, przetwarzanie przez AI, przekazanie danych nowemu odbiorcy oraz zastosowania regulowane lub wysokiego ryzyka wymagają odrębnej oceny przed ich rozpoczęciem. Oceń niezbędność i proporcjonalność, a gdy jest to wymagane, przeprowadź ocenę skutków dla ochrony danych. Jeśli nie ustalono, czy przepis ma zastosowanie, odnotuj tę kwestię jako warunek do rozstrzygnięcia przed rzeczywistym użyciem. Wskaż osobę odpowiedzialną za zatwierdzenie decyzji w danej dziedzinie; nie przedstawiaj przypuszczeń jako normy prawnej.

<a id="ass-release-evidence"></a>

### Dowody wymagane przed wydaniem

Nie wydawaj zmienionej funkcji, jeśli brakuje wymaganych podstawowych testów, zabezpieczeń lub dowodów albo gdy wyniki nie potwierdzają spełnienia wymagań. Dobieraj zakres kontroli proporcjonalnie do ryzyka i zgodnie z opisanymi wyżej warunkami rzeczywistego użycia. Każde odstępstwo jawnie odnotuj i poddaj przeglądowi.

Podaj powtarzalne polecenia i jawnie wskaż izolowane środowiska testowe. W docelowym stosie technologicznym wydanie wymaga instalacji zależności zgodnie z plikiem blokady wersji, analizy statycznej kodu, sprawdzenia typów, testów jednostkowych, zbudowania aplikacji i testów podstawowego działania. Są to wymagania dotyczące przyszłych wydań; dokument nie potwierdza, że odpowiednie skrypty są już zainstalowane. W przypadku PR i głównej gałęzi CI musi zakończyć się niepowodzeniem przy krytycznych błędach testów, typów, budowania lub wymaganych podstawowych kontroli bezpieczeństwa. Przed migracją opisz obecne zachowanie. Zachowaj odpowiednie testy regresji dotyczące reguł domeny, odmowy dostępu, danych błędnych i granicznych, błędów źródła i zapisu oraz ponowień i współbieżności. Udokumentuj powiązania: źródłowe REQ/AC → test lub inna kontrola → dziennik → rzeczywisty wynik. Dołącz SHA artefaktu lub zatwierdzenia w repozytorium, datę, wersje składników środowiska, polecenia, wyniki, błędy i listę pominiętych kontroli. Zachowaj historię niepowodzeń, zamiast przedstawiać wyłącznie późniejszy pomyślny przebieg. Kontrola pominięta lub niezwracająca wyniku nie jest zaliczona. Sprawdzalne zachowanie produktu wymaga dowodu z wykonania sprawdzenia; sam opis w Markdown nie wystarcza. Przy zmianach wyłącznie redakcyjnych sprawdź dokumentację i nie deklaruj fikcyjnych wyników testów produktu.

Dobierz testy regresji do zmienionej funkcji. Uwzględnij odpowiednio: logowanie i odmowę dostępu; publikację, historię, skalowanie i walidację receptur; stan początkowy zapasów i fizyczne zwroty; utrwalony skład zaczynu; atomowość korekt; brak podwójnego naliczania pracy; zmianę czasu (DST); aktualność źródeł; deterministyczne dane testowe i izolację danych syntetycznych; zgodne z rzeczywistością oznaczenia LIVE/SYMULACJA i czytelność stanów bez animacji; odrębne przedstawienie wykonalności scenariusza, jego finansów i niezweryfikowanych danych wejściowych.

Dowody z CI i wydania muszą wskazywać pochodzenie zależności i pliku blokady wersji, wyniki skanowania pod kątem znanych podatności i sekretów oraz ograniczenie uprawnień tokenów CI do niezbędnego minimum. Dołącz oczyszczone dzienniki i artefakty bez danych uwierzytelniających ani rzeczywistych danych osobowych klientów lub pracowników. Po ustaleniu, czy zgłoszona podatność ma zastosowanie i jakie stwarza ryzyko, reaguj niezwłocznie. Nie każde ostrzeżenie automatycznie blokuje wydanie. Dla każdego odstępstwa zapisz osobę odpowiedzialną, uzasadnienie i datę przeglądu. Wskaż osobę podejmującą decyzję o wydaniu. Tam, gdzie ma to zastosowanie, sprawdź dowody wykonania kopii i odtworzenia danych, migracji, podstawowych testów po wdrożeniu oraz wycofania zmian lub naprawy. Przed wydaniem do zastosowania regulowanego lub wysokiego ryzyka uzyskaj decyzję osoby odpowiedzialnej za daną dziedzinę. Demonstracja na danych syntetycznych nie zastępuje rzeczywistych dowodów dotyczących kwestii prawnych, urządzeń, pracy operacyjnej ani odtwarzania danych.

<a id="ass-release-enforcement"></a>

### Egzekwowanie reguł wydawania

Egzekwowanie reguł wydawania wymaga aktywnej reguły dla `main`. Podaj dokładne nazwy wymaganych kontroli oraz identyfikator konfiguracji lub zestawu reguł i zweryfikuj te dane względem SHA bieżącego zatwierdzenia. Ustal, czy niepowodzenie wymaganej kontroli blokuje zwykłe scalenie zmian. Sprawdź, kto może ominąć regułę, jakie ma uprawnienia i jakie wyjątki zatwierdzono. Sam pomyślny wynik CI nie dowodzi, że obowiązują ograniczenia scalania. Jeśli uprawnienia do repozytorium lub możliwości usługi nie pozwalają aktywować reguły, zgłoś blokadę jej wdrożenia. Nie przedstawiaj nieaktywnej konfiguracji jako egzekwowanej. Weryfikacja nie wymaga scalenia próbnego PR. Zanim potwierdzisz egzekwowanie reguły, udokumentuj faktyczną konfigurację i dowód odmowy scalenia. Ten dokument nie aktywuje reguł repozytorium.

<a id="ass-food-safety"></a>

### Bezpieczeństwo żywności

Powiąż zapisy i raporty z rzeczywistą procedurą zakładu i jej wersją, identyfikowalną partią oraz osobą odpowiedzialną za zatwierdzenie. Na potrzeby identyfikowalności wskaż partie surowców i ich dostawców, partie ciasta oraz produkty. Udostępnij raport pozwalający odtworzyć powiązania między nimi. Jeśli wymaga tego audyt, wskaż wersję dokumentacji lub reguły obowiązującą w chwili dokonania zapisu. Uzgodnij obsługiwane punkty kontroli, działania korygujące i dokumenty z osobą odpowiedzialną w zakładzie za bezpieczeństwo żywności. Aplikacja wspiera procedurę, ale nie zastępuje procedury wymaganej prawem od podmiotu prowadzącego zakład. Identyfikowalność pomaga wyjaśniać zdarzenia, lecz sama nie potwierdza zgodności z wymogami bezpieczeństwa żywności. Decyzja AI, prognoza fermentacji ani odczyt czujnika nie stanowią zatwierdzonego zapisu HACCP bez ustalonej procedury i akceptacji człowieka. System automatyczny nie może samodzielnie rozstrzygać o bezpieczeństwie żywności ani oceniać pracowników.

Przed rzeczywistym użyciem urządzenia, alarmu lub procedury zachowaj dowody sprawdzenia zachowania przy przerwaniu połączenia sieciowego i błędnych odczytach, dowody kalibracji oraz wyniki próby pracy ręcznej. Powiąż raportowanie dotyczące partii i działania korygujące z procedurą zakładu. Oceń obowiązki prawne oraz wymagania HACCP i identyfikowalności dla konkretnego zakładu. Nie przypisuj zakładowi certyfikacji na podstawie używanego oprogramowania. Te zasady obowiązują w [QLT](specs/quality-monitoring.md) i [FER](specs/fermentation.md). Zmierzona jakość prognozy nie upoważnia systemu do samodzielnej decyzji o bezpieczeństwie.

<a id="ass-ai-disclosure"></a>

### Ujawnianie danych przez asystenta AI

Przed udzieleniem odpowiedzi lub ujawnieniem informacji ogranicz zapisy źródłowe, cytowania i zestawienia zbiorcze zgodnie z uprawnieniami odbiorcy. Usuń lub zamaskuj dane wrażliwe i osobowe przed przesłaniem informacji na zewnątrz. Jeśli się to nie uda, zablokuj wysyłkę; ostrzeżenie po ujawnieniu danych nie wystarczy. Przed faktycznym ujawnieniem zatwierdź warunki wybranego dostawcy dotyczące przetwarzania, odbiorców i retencji oraz właściwą podstawę prawną i podstawę udostępnienia danych z punktu widzenia ochrony prywatności. Sam wybór dostawcy nie spełnia tych warunków.

Asystent nie zmienia samodzielnie danych domenowych. Pokaż dokładnie, co proponuje zmienić, i wymagaj zgody uprawnionej osoby przed przekazaniem propozycji do procesu odpowiedzialnego za te dane. Nadal obowiązują zwykłe zasady zatwierdzania planów, zakupów, zamówień B2B i zmian roboczych. Zachowaj odwołania do źródeł i obliczenia możliwe do sprawdzenia. Interfejs w języku naturalnym nie daje szerszych uprawnień. Zob. [AST](specs/owner-assistant.md) oraz zasady dotyczące danych kontaktowych w [B2B-REQ-010](specs/b2b-orders.md#b2b-req-010).
