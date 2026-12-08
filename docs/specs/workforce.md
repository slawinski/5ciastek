<a id="workforce"></a>

# Zespół i czas pracy

<a id="purpose-and-actors"></a>

## Cel i uczestnicy

Właściciel, piekarz i kierownik ustalają, kto, kiedy i na ile godzin przychodzi do pracy. Następnie porównują grafik z rzeczywistą obecnością każdej osoby. Osoba z odpowiednim uprawnieniem publikuje grafik lub koryguje obecność. Osoba odpowiedzialna za sprawy kadrowe lub prawne ustala, które przepisy mają zastosowanie. Aplikacja nie poświadcza zgodności z przepisami.

Dla 1–N osób obowiązuje jeden model (Worker, ShiftPlan i WorkSession) oraz wspólny interfejs, API, zestaw komponentów i reguł obliczeń. Właściciel pracujący sam korzysta z obsady jednoosobowej. Podstawowy grafik i szacowanie wsteczne działają bez optymalizatora. Późniejsze obliczenia optymalizacyjne należą do OPT.

Poza zakresem są pełna obsługa kadr, płace, ZUS, PPK, automatyczne zatwierdzanie nadgodzin, pełna obsługa nieobecności, automatyczne RCP, biometria, ocena dyscypliny oraz identyfikowanie i ocenianie osób za pomocą kamer. AI może objaśniać wynik. Nie może samodzielnie podejmować decyzji kadrowych, odmawiać klientom ani dokonywać zakupów.

<a id="data-and-authority"></a>

## Dane i ich wiążące źródła

| Fakt / dane | Pola i jednostki biznesowe | Granica |
|---|---|---|
| Worker | Stabilny identyfikator, rola, dostępność, opcjonalne umiejętności, forma współpracy: właściciel/UoP/zlecenie/inne | Forma współpracy określa, które przepisy mają zastosowanie. Architektura pozostaje wspólna. |
| ShiftPlan | Osoba, jednoznaczny początek/koniec, strefa zakładu, planowane przerwy i ich rodzaj, autor, wersja, historia, status draft/published/changed/cancelled | Zapis dotyczy wyłącznie planowanej dostępności. |
| WorkSession | Osoba, początek/koniec i przerwy, czas zajścia i zapisu, źródło, autor; korekta z powodem i poprzednią wartością | Indywidualny zapis operacyjny. Użycie do formalnej ewidencji wymaga odrębnej weryfikacji. |
| Nieobecność do planowania | Osoba, przedział niedostępności, kategoria nieobecność/urlop | Zapis obejmuje tylko dane potrzebne do ustalenia dostępności. |
| LaborSegment | Operacja/partia, przedział, liczba osób, ewentualne jawne powiązania | Własność EVT; anonimowe osobominuty nie dowodzą tożsamości ani formalnych godzin |
| Wejście produkcyjne | Pozycja, identyfikator i wersja planu PLN, sztuki/SKU gdy dostępne, gotowość, receptura, kolejność/czasy, pomiar/estymacja/brak i źródło | Szkic może służyć oznaczonemu wariantowi; zatwierdzony plan jest odrębnym artefaktem |
| Ograniczenia | Role, umiejętności, przerwy/odpoczynek, zasoby i pojemności, bufory/rezerwy | Wspólne znaczenie przebiegu: PRC-REQ-001–PRC-REQ-005 |

System pokazuje grafik dnia i tygodnia, przegląd miesiąca, godziny każdej osoby oraz łączną dostępność w osobogodzinach. Podaje propozycję wyliczoną wstecz oraz przedział i przyczynę każdego konfliktu. Pokazuje też odchylenie obecności od planu dla każdej osoby i udostępnia oznaczony eksport. WRK korzysta wyłącznie z cen, stawek i reguł kosztowych ECO. Nakładu i obecności nie dodaje się jako dwóch kosztów tej samej pracy ([ECO-REQ-001](economics-investment.md#eco-req-001)).

Typy biznesowe: osoba/zmiana/sesja mają stabilne identyfikatory; rola i umiejętności są wskazanymi kwalifikacjami, forma współpracy jest jawną kategorią; start/koniec to jednoznaczne chwile, dostępność/przerwa to przedział, długość jest nieujemnym czasem z jednostką, obsada jest całkowitą liczbą osób. Status i rodzaj przerwy są jawnymi kategoriami, autor jest identyfikatorem aktora, powód korekty jest tekstem. Nieznana kwalifikacja, reguła przerwy lub koniec nie stają się wartością 0. Nie ustanawia to nowego schematu technicznego.

<a id="lifecycle-and-invariants"></a>

## Cykl życia i niezmienniki

Ręczny szkic grafiku jest publikowany przez uprawnionego człowieka. Późniejsza edycja zachowuje opublikowaną wersję i historię; zmiana/anulowanie pozostawia ślad zamiast wymazania planu. WorkSession powstaje oddzielnie, z korektami pod kontrolą dostępu i retencji. Plan i fakty nie nadpisują się wzajemnie.

Prace obejmują trzy odrębne części: zapis i publikację zmian, heurystyczne szacowanie wsteczne i wykrywanie konfliktów, a następnie rekomendacje powiązane z planem. Etap A rekomendacji używa zatwierdzonego planu, dostępności i jawnych estymacji. Etap B dodaje wykonanie i prognozę. Etap C dodaje adaptery maszyn, surowców i B2B. Obowiązują wyłącznie zależności wskazane dla danej części i fazy. Podstawowy grafik można zapisać i opublikować przed wdrożeniem szacowania i rekomendacji. Przy braku adaptera system oznacza jego zakres jako niezweryfikowany.

<a id="requirements"></a>

## Wymagania

### WRK-REQ-001

Gdy system zapisuje lub przedstawia planowaną dostępność, indywidualną obecność i nakład operacji, musi zachować je jako odrębne fakty ShiftPlan, WorkSession i LaborSegment. Nie może tworzyć indywidualnej ani formalnej ewidencji z samej anonimowej liczby osób ani automatycznie deduplikować anonimowych operacji za pomocą obecności.

### WRK-REQ-002

Gdy użytkownik tworzy obsadę lub dodaje/usuwa osobę z planu, system musi używać tej samej architektury, modeli, API i formularzy dla 1, 2, 5 i większej liczby osób, zachowując istniejący grafik bez migracji do innego trybu. Usunięcie z nowego planu nie usuwa historycznej publikacji.

### WRK-REQ-003

Gdy uprawniony użytkownik opisuje pracownika, system musi zachować identyfikator, rolę, dostępność, wskazane umiejętności i formę współpracy. Jeśli brakuje danych o wymaganej umiejętności lub nie ustalono, czy ograniczenie ma zastosowanie, system musi oznaczyć dany warunek jako niezweryfikowany. Potwierdzony brak wymaganej kwalifikacji oznacza konflikt obsady. Norm pracownika nie wolno automatycznie zastosować do właściciela.

### WRK-REQ-004

Gdy użytkownik ręcznie układa zmiany i planowane przerwy, system musi zapisać przedziały i pokazać je w kalendarzu dziennym/tygodniowym oraz przeglądzie miesiąca, także przez północ, bez wymogu posiadania planu produkcji. Jeżeli powiązano partie/pozycje, muszą być widoczne przy zmianie.

### WRK-REQ-005

Gdy uprawniona osoba publikuje, zmienia lub anuluje grafik, system musi zachować wersję, autora i historię poprzedniej publikacji. Edycja, propozycja ani prognoza nie mogą same publikować grafiku; odmowa uprawnienia lub konflikt wersji nie może zmieniać dotychczasowej publikacji.

### WRK-REQ-006

Gdy system sumuje planowane godziny, musi pokazać wynik dla każdej osoby i łączną dostępność zespołu po uwzględnieniu zadanych przerw; nakładające się zmiany tej samej osoby nie mogą tworzyć dodatkowej dostępności. Czas pasywny procesu nie zwiększa roboczogodzin zgodnie z PRC-REQ-001/PRC-REQ-004.

### WRK-REQ-007

Gdy system przyjmuje lub oblicza czas zmiany/obecności, musi używać jednoznacznych chwil i pokazywać lokalną datę/godzinę w strefie zakładu, domyślnie Europe/Warsaw. Nieistniejąca godzina lokalna musi być odrzucona; powtórzona wymaga wyboru offsetu/wystąpienia. Zmiana strefy prezentacji nie może zmienić upływu czasu ani historii chwil.

### WRK-REQ-008

Gdy system porównuje plan i wykonanie, musi rozdzielić czas obecności od płatnej pracy i zastosować jawnie wskazany rodzaj/regułę przerwy. Nieznana reguła płatności przerwy nie może dawać pewnego wyniku płatnych godzin; sama długość przerwy nie ustanawia reguły prawa.

### WRK-REQ-009

Gdy piekarz uruchamia szacunek wsteczny, system musi wyznaczyć propozycję początku/końca od gotowości, etapów aktywnych/pasywnych, zasobów, dostępności, przerw i jawnych buforów według PRC-REQ-001–PRC-REQ-005. Wynik musi wskazywać źródła czasów i niezweryfikowane ograniczenia; heurystyka nie jest gwarantowanym harmonogramem.

### WRK-REQ-010

Gdy do szacunku brakuje czasu lub kontekstu, system musi oznaczyć wynik jako niepełny. Nie może przyjąć 0 za brakującą wartość. Użytkownik może uzupełnić jawną estymację ze źródłem. System musi oznaczyć ją w wyniku jako estymację. Szkic planu musi pozostać oznaczonym wariantem zgodnie z PLN-REQ-005. Nie może zmieniać opublikowanego grafiku.

### WRK-REQ-011

Gdy system sprawdza obsadę, musi wykazać nakładanie zmian osoby oraz brak równoczesnej obsady/umiejętności lub czasu do terminu z podaniem przedziału, wymagania i dostępności według PRC-REQ-002. Przerwa i niedostępność przecinająca operację nie są wolnym czasem; suma roboczogodzin nie zastępuje sprawdzenia równoczesności. Propozycja nie może być przedstawiona jako spełniająca znane, mające zastosowanie reguły odpoczynku, jeżeli je narusza.

### WRK-REQ-012

Gdy uprawniony użytkownik zapisuje rzeczywistą obecność, system musi zapisać WorkSession niezależnie od planu. Zapis obejmuje początek, koniec, przerwy, czas zdarzenia i zapisu, źródło oraz autora. Jeśli sesja jest otwarta lub brakuje końca, system musi oznaczyć czas jako niepełny. Nie może wpisać 0 ani uzupełnić końca na podstawie grafiku. Ujemny przedział lub przerwa poza sesją jest błędem zapisu.

### WRK-REQ-013

Gdy uprawniony użytkownik koryguje WorkSession, system musi wymagać powodu i zachować poprzednią wartość oraz kto/kiedy/dlaczego zmienił zapis w granicach retencji. Korekta nie może po cichu zmieniać historycznego grafiku ani anonimowego nakładu operacji.

### WRK-REQ-014

Gdy użytkownik odczytuje indywidualny czas, absencję lub eksport, system musi ograniczyć dostęp do właściwej roli i celu przetwarzania po stronie serwera. Nieobecności/urlopy mają zawierać tylko dane potrzebne planowaniu; brak uprawnienia oznacza odmowę bez ujawnienia danych innej osoby.

### WRK-REQ-015

Gdy system eksportuje zestawienie godzin, musi oznaczyć je jako operacyjne albo jako formalną ewidencję po odrębnej zakończonej weryfikacji prawnej i technicznej. Domyślną drogą jest eksport/integracja z zewnętrznymi kadrami; bez tej weryfikacji nie może użyć oznaczenia „ewidencja zgodna z Kodeksem pracy”.

### WRK-REQ-016

Gdy kierownik uruchamia podstawowe rekomendacje etapu A, system musi zestawić zatwierdzoną wersję planu i dostępność z jawnymi estymacjami operacji. Musi pokazać propozycję zmian dla 1–N osób oraz przyczyny konfliktów. Musi zaproponować dodatkową obsadę, przesunięcie lub ograniczenie niepotwierdzonej produkcji. Nie może samodzielnie publikować grafiku. Etap A musi działać bez adapterów maszyn, materiałów i B2B. System musi oznaczyć zakres każdego brakującego adaptera jako niezweryfikowany.

### WRK-REQ-017

Gdy rekomendacja korzysta z zamówień i prognozy, system musi rozdzielić potwierdzone B2B od zamówień wstępnych i propozycji popytu. Nie może samodzielnie zmniejszać ani anulować potwierdzonych zamówień. W razie konfliktu system musi ostrzec użytkownika. Konflikt wymaga świadomego kontaktu lub decyzji człowieka. System może użyć prognozy wyłącznie w szkicu. Prognoza nie może zmienić zatwierdzonego planu ani grafiku.

### WRK-REQ-018

Gdy człowiek akceptuje wybrany wariant do dalszej realizacji, system musi przekazać odbiorcom kosztów, MRP i harmonogramu identyfikator i wersję zatwierdzonego planu PLN, właściwe planowane godziny oraz ich źródło. System nie może tworzyć niezależnych kopii bez wskazania źródła. Przekazanie danych nie może złożyć zamówienia do dostawcy. Grafik wymaga osobnej publikacji. Rozliczenie stawek, kosztu pracodawcy i pracy właściciela musi korzystać wyłącznie z reguł ECO-REQ-001.

### WRK-REQ-019

Gdy dostępne jest wykonanie, system musi pokazać godziny planowane, rzeczywiste i odchylenie na wspólnej podstawie przerw oraz umożliwić użycie obserwacji do jawnej poprawy estymacji. Nie może automatycznie nadpisać historycznego grafiku, zatwierdzonego planu ani zamienić estymacji w pomiar.

### WRK-REQ-020

Przed użyciem grafiku z pracownikami odpowiedzialna osoba musi ocenić, które reguły dotyczą danej formy współpracy i jak stosować je w systemie. Ocena obejmuje publikację i przekazanie grafiku, odpoczynek, przerwy, normy czasu pracy i ograniczenia pracy w nocy. Formalne użycie ewidencji wymaga dodatkowo oceny zakresu danych (noc, nadgodziny, wolne, absencje) i sposobu przechowywania dokumentacji. Dopóki ocena pozostaje nierozstrzygnięta, wskazane użycie jest wstrzymane, a system nie może deklarować zgodności. Sam zapis początku i końca pracy (start/stop) nie spełnia warunku wydania.

### WRK-REQ-021

Gdy zapis, źródło rekomendacji lub odczyt zawiedzie, system musi pokazać błąd bez potwierdzenia sukcesu i bez częściowej zmiany publikacji. Ponowienia zapisu nie mogą dublować faktu; konflikt współbieżności musi pozostawić dotychczasową spójną wersję. Odczyt/propozycja nie mogą mutować danych domenowych.

### WRK-REQ-022

Gdy kierownik ocenia rezultat pracy zespołu, system musi udostępniać czas przygotowania grafiku, odchylenie godzin, nadgodziny tam, gdzie obowiązuje ich norma, nakład na 100 sztuk, opóźnione wypieki, zlecenia odrzucone z braku zdolności i koszt pracy na SKU. Przy wskaźnikach musi podawać okres i źródło. Jeśli brakuje źródła lub uzgodnionej alokacji, system musi wskazać brak wskaźnika albo opisać ograniczenie wyniku. Nie może wstawić 0 w miejsce braku ani podawać kosztu jako pewnego. Definicję kosztu określa ECO-REQ-001.

### WRK-REQ-023

Gdy użytkownik zapisuje ręczną zmianę, system musi wymagać wskazania istniejącej osoby, jednoznacznego początku i końca późniejszego niż początek oraz planowanych przerw mieszczących się w zmianie. Błąd pola musi dać odmowę zapisu z nazwaniem przyczyny, bez częściowej zmiany grafiku; nieznanych osób ani ujemnego czasu nie wolno przedstawiać jako dostępnej obsady.

### WRK-REQ-024

Gdy użytkownik dołącza adapter etapu B lub C, system musi rozszerzyć wynik o pochodzące z niego wykonanie/prognozę albo ograniczenia maszyn, surowców lub zamówień, zachowując zakres i tożsamość wejść. Każdy niepodłączony lub niedostępny adapter pozostawia własny zakres niezweryfikowany; dostępność jednego nie potwierdza pozostałych. Rozszerzenie nie może samo zmieniać zatwierdzonego planu ani publikacji grafiku.

### WRK-REQ-025

Gdy uprawniony użytkownik rejestruje nieobecność lub urlop potrzebny planowaniu, system musi zachować osobę, kategorię i jednoznaczny przedział niedostępności oraz uwzględnić go w dostępności. Nie może tworzyć przepracowanego WorkSession z nieobecności ani wymagać nadmiarowych danych medycznych. Nieprawidłowy przedział lub brak uprawnienia musi dać odmowę bez częściowego zapisu.

<a id="acceptance-criteria"></a>

## Kryteria akceptacji

### WRK-AC-001

Sprawdza WRK-REQ-001. Zapis 2 osób formujących przez 30 min daje w produkcji 60 osobominut, lecz nie tworzy dwóch indywidualnych WorkSession. Dwie anonimowe równoległe deklaracje po 1 osobie nie są dowodem dwóch unikalnych osób. Obecność 8 h nie jest dodawana jako drugi koszt tych samych operacji.

### WRK-AC-002

Sprawdza WRK-REQ-002, WRK-REQ-003, WRK-REQ-004, WRK-REQ-006. Kierownik tworzy tydzień dla właściciela, dodaje drugą, potem piątą osobę i usuwa jedną z nowego szkicu: te same formularze/API i reguły dostępu zachowują poprzedni grafik. Dwie nienakładające się zmiany po 8 h dają 16 osobogodzin. Widać początek/koniec, przerwy i powiązane pozycje, jeśli podane. Ręczny zapis bez planu produkcji działa w widoku dnia/tygodnia/miesiąca.

### WRK-AC-003

Sprawdza WRK-REQ-005. Po publikacji G/v1 edycja tworzy zmieniony szkic z historią; v1 jest nadal odczytywalna. Anulowanie pozostawia autora i poprzednią treść. Nieuprawniona publikacja oraz publikacja z nieaktualnej wersji są odrzucone bez zmiany G/v1. Sama rekomendacja nie tworzy publikacji.

### WRK-AC-004

Sprawdza WRK-REQ-007. Zmiana 22:00–06:00 Europe/Warsaw przed przerwami trwa: 2026-03-28/29 — 7 h; 2026-10-24/25 — 9 h; 2026-11-17/18 — 8 h. Dotyczy planu i WorkSession. Przełączenie prezentacji tych samych chwil na inną strefę nie zmienia upływu godzin.

### WRK-AC-005

Sprawdza WRK-REQ-007. Wpis 2026-03-29 02:30 Europe/Warsaw jest odrzucony jako nieistniejący. Dla 2026-10-25 02:30 system wymaga wyboru +02:00 albo +01:00; bez niego nie zapisuje pozornie jednoznacznego początku.

### WRK-AC-006

Sprawdza WRK-REQ-008, WRK-REQ-019. Przy jawnej testowej regule jednej 30-minutowej niepłatnej przerwy w obu zapisach plan 06:00–14:00 daje 7,5 h, wykonanie 06:15–14:30 daje 7,75 h, różnica +0,25 h. Obecność wynosi odpowiednio 8 i 8,25 h. Po usunięciu informacji o płatności przerwy system oznacza płatne godziny jako niezweryfikowane. Nie przyjmuje automatycznie normy prawnej.

### WRK-AC-007

Sprawdza WRK-REQ-009. Gotowość 06:00, kolejno 30 min pracy 1 osoby, 60 min procesu pasywnego i 15 min pakowania tej osoby, bez innych ograniczeń: propozycja wskazuje 04:15 jako początek pierwszej czynności, 06:00 jako koniec i 45 osobominut aktywnych. System oznacza wynik jako szacunek i podaje źródła. Przedział 105 min obejmuje proces pasywny; wynik nie gwarantuje ciągłej pracy w tym przedziale.

### WRK-AC-008

Sprawdza WRK-REQ-010. Po usunięciu czasu fermentacji z poprzedniego wejścia wynik wskazuje brak i nie podaje kompletnego początku zakładającego 0. Wpisanie estymacji 60 min z podanym źródłem przywraca szacunek oznaczony estymacją. Zmiana gotowości w szkicu P/v2 nie zmienia opublikowanego G/v1 ani zatwierdzonego P/v1.

### WRK-AC-009

Sprawdza WRK-REQ-003, WRK-REQ-006, WRK-REQ-011. Formowanie 05:00–05:30 wymaga 2 osób. Jedna osoba wolna przez 60 min nie wystarcza. Druga dostępna 05:00–05:30 usuwa konflikt liczby, ale dostępna od 05:30 — nie. Przerwa 05:10–05:20 daje konflikt. Brak kwalifikacji pozostaje niezweryfikowany. Dwa nakładające się wpisy tej samej osoby nie dają dwóch osób ani podwójnej dostępności.

Przy potwierdzonym braku wymaganej umiejętności drugiej osoby konflikt kwalifikacji pozostaje. Gdy obowiązuje jawnie wskazana testowa reguła odpoczynku 10 h, system oznacza przerwę między zmianami 8 h jako naruszenie. Konflikt pozostaje otwarty. Obie liczby są danymi testowymi i nie ustanawiają normy prawnej.

### WRK-AC-010

Sprawdza WRK-REQ-012, WRK-REQ-013. Ręczny zapis startu 06:15, wpisany 06:20, zachowuje obie chwile i autora. Bez końca sesja jest niepełna. Koniec wcześniejszy od startu lub przerwa poza sesją jest odrzucony. Uprawniona korekta końca 14:00 na 14:30 z powodem pozostawia obie wartości i kto/kiedy/dlaczego; korekta bez powodu lub uprawnienia jest odrzucona, grafik historyczny nie zmienia się.

### WRK-AC-011

Sprawdza WRK-REQ-014. Pracownik bez uprawnienia do danych kolegi próbuje odczytu jego godzin/absencji i eksportu: serwer odmawia bez ujawnienia danych. Uprawniony kierownik widzi potrzebną planowaniu niedostępność; formularz planowania nie wymaga nadmiarowego opisu medycznego.

### WRK-AC-012

Sprawdza WRK-REQ-015, WRK-REQ-020. Bez zakończonej weryfikacji eksport ma oznaczenie operacyjne i nie twierdzi zgodności z Kodeksem pracy. Ocena formalna wymienia osobno zastosowanie do UoP i właściciela, harmonogram/przekazanie, odpoczynek/przerwy/noc/nadgodziny/absencje oraz przechowywanie. Wskazówka źródłowa o typowym miesiącu harmonogramu i tygodniu wyprzedzenia wymaga oceny wyjątków; system nie narzuca jej automatycznie każdej osobie.

### WRK-AC-013

Sprawdza WRK-REQ-016. Dla zatwierdzonego P/v1, dostępności jednej osoby i źródłowych estymacji etap A działa bez adapterów OPT/STK/B2B. Pokazuje proponowane godziny i brak weryfikacji maszyn, surowców i zamówień. Przy niedoborze godzin proponuje obsadę, przesunięcie lub ograniczenie niepotwierdzonej części; nie publikuje zmian. Dodanie drugiej osoby wykorzystuje te same reguły.

### WRK-AC-014

Sprawdza WRK-REQ-017. Potwierdzone B2B wynosi 20 szt., prognoza proponuje 10. Rekomendacja zmniejszenia nie zmienia zamówienia, zatwierdzonego P/v1 ani G/v1; pokazuje ostrzeżenie i potrzebę świadomej decyzji/kontaktu. Wybranie prognozy może utworzyć tylko szkic wariantu.

### WRK-AC-015

Sprawdza WRK-REQ-018. Po zatwierdzeniu wybranego P/v2 koszt, MRP i harmonogram otrzymują P/v2 z ilościami i planowanymi godzinami/źródłem; nie dostają nieoznaczonego szkicu v3. Nie powstaje zamówienie do dostawcy ani publikacja G/v2. Nieuzgodniona alokacja współdzielonych anonimowych 30 min nie daje dokładnego kosztu na SKU, a stawka pochodzi z ECO.

### WRK-AC-016

Sprawdza WRK-REQ-019. Obserwowane pakowanie 20 min wobec estymacji 15 min daje odchylenie +5 min i wejście do jawnej aktualizacji estymacji. Nie zmienia starego G/v1 ani P/v1 i nie przemianowuje innych szacunków na pomiary.

### WRK-AC-017

Sprawdza WRK-REQ-021. Gdy zapis grafiku lub korekta sesji zawiedzie, system pokazuje błąd i zachowuje poprzedni spójny zapis. Nie publikuje części zmian. Ponowienie tej samej czynności nie dubluje faktu. Gdy adapter zawiedzie, system pokazuje błąd. Nie przedstawia go jako pustej listy konfliktów ani potwierdzenia pełnej wykonalności. Odczyt i obliczenie propozycji nie zmieniają planu.

### WRK-AC-018

Sprawdza WRK-REQ-022. Dla oznaczonego tygodnia z 100 sztukami i uzgodnionymi 120 osobominutami wynik pokazuje 120 osobominut/100 sztuk. Jeśli brakuje czasu przygotowania, alokacji kosztu lub źródła odrzuconych zleceń, system wskazuje brak danych. Nie wpisuje 0. Bez mającej zastosowanie reguły system nie przedstawia nadgodzin właściciela jako formalnych nadgodzin pracowniczych.

### WRK-AC-019

Sprawdza WRK-REQ-023. Próby zapisu zmiany bez osoby, z nieistniejącym identyfikatorem osoby, 06:00–05:00 tego samego dnia albo z przerwą 14:15–14:30 poza zmianą 06:00–14:00 wskazują błędne pole i nie zmieniają grafiku. Poprawne 22:00–06:00 następnego dnia z przerwą wewnątrz przedziału zapisuje się jako zmiana nocna.

### WRK-AC-020

Sprawdza WRK-REQ-024. Etap A dla P/v1 rozszerzono o źródłowe wykonanie i prognozę: widać ich pochodzenie, propozycja ilości trafia co najwyżej do szkicu. Dołączenie adaptera maszyny ujawnia konflikt pieca; brak adaptera materiałów i awaria B2B pozostają oddzielnie niezweryfikowane. Wynik nie potwierdza pełnej wykonalności ani nie zmienia P/v1 i G/v1.

### WRK-AC-021

Sprawdza WRK-REQ-025, WRK-REQ-014. Kierownik z uprawnieniem wpisuje urlop osoby A na 2026-11-23 00:00–2026-11-24 00:00 Europe/Warsaw. Przedział jest niedostępny w planowaniu; nie powstaje WorkSession ani wymóg diagnozy/powodu medycznego. Odwrócony przedział i zapis przez osobę bez uprawnienia są odrzucone bez zmiany dostępności; nieuprawniony kolega nie odczytuje szczegółów.

<a id="dependencies-and-release-conditions"></a>

## Zależności i warunki wydania

| Typ | Cel lokalny | Zakres i warunek | Faza |
|---|---|---|---|
| contract-input | PRC-REQ-001–PRC-REQ-005 | Każdy szacunek korzysta ze wspólnego modelu kolejności operacji, obsady, okien, nakładu i brakujących danych | start |
| contract-input | PLN-REQ-001, PLN-REQ-004, PLN-REQ-005 | Ilości, gotowość, wersja i szkic są wejściami propozycji. Ręczny zapis zmian działa samodzielnie. | start |
| implementation-prerequisite | WRK-REQ-004, PLN-REQ-002 | Działające wejście grafiku i planu dla propozycji wstecznej | demonstration |
| implementation-prerequisite | WRK-REQ-004 | Dostępność dla konfliktów; propozycja wsteczna tylko jeżeli to ona jest analizowana | demonstration |
| implementation-prerequisite | PLN-REQ-001, WRK-REQ-004 | Zatwierdzony plan i dostępność dla etapu A, z jawnymi estymacjami | demonstration |
| optional-adapter | EVT-REQ-001 | Pomiary operacji poprawiają estymacje. Ręczny grafik działa również bez pomiarów. | demonstration |
| optional-adapter | WRK-REQ-012, WRK-REQ-019 | Rzeczywiste wykonanie zasila porównania dopiero w etapie B | demonstration |
| contract-input | ECO-REQ-001 | Stawki, jawna alokacja, osobno koszt pracodawcy i własnej pracy; bez podwójnego liczenia | start |
| release-gate | WRK-REQ-020, [Zapewnienie jakości technicznej](../engineering-assurance.md#rejestr-decyzji-prawnych) | Użycie z pracownikami: ocena formy współpracy; dane osobowe: cel, role, minimalizacja, retencja, eksport/żądania osoby; formalna ewidencja dodatkowo własna weryfikacja | release |
| release-gate | [Zapewnienie jakości technicznej](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania) | Dostęp serwera, historia, integralność/ponowienia, kopie zapasowe, odtwarzanie i migracje danych trwałych, dowody testów z SHA, izolacja syntetycznych danych; bez nowych okresów retencji | release |
| release-gate | [System projektowania interfejsu](../design-system.md#6-kryteria-akceptacji-dla-prac-nad-ui) | Jeden kalendarz/komponenty na telefonie i tablecie, obsługa klawiaturą i widoczność fokusu, stany ładowania, braku danych i błędu, tekst zamiast samego koloru/ruchu | release |

Adaptery popytu i sprzedaży (DEM/SAL), maszyn i harmonogramu (OPT), materiałów i MRP (STK) oraz zamówień (B2B) rozszerzają etapy B/C. Podstawowy grafik i etap A działają bez tych adapterów. Dokładne powiązania określa [zadanie integracji i porównań](../projects/workforce.md#task-wrk-006). Zakres danych i sposób oznaczania braków określają WRK-REQ-016–WRK-REQ-018. Dostępność można przekazać do CAPP przed ukończeniem rekomendacji WRK. Anonimowe ręczne pomiary scenariusza można prowadzić bez formalnego rejestru.

<a id="specification-readiness"></a>

## Gotowość specyfikacji

Osoba odpowiedzialna za dziedzinę musi jeszcze ustalić, które przepisy dotyczą poszczególnych form współpracy. Musi też rozstrzygnąć, czy zakres produktu kończy się na eksporcie, czy obejmuje oficjalną ewidencję. Te ustalenia są wymagane przed rzeczywistym lub formalnym użyciem. Demonstrację na danych syntetycznych można przeprowadzić wcześniej. Przykłady określają dane testowe i oczekiwane wyniki. Nie ustanawiają norm prawnych ani nie potwierdzają wdrożenia. [DEC-002](../decisions.md#dec-002) pozostaje otwarta dla zależnego trwałego strumienia obserwacji niezależnie od modelu WorkSession. Zasady retencji i uprawnień podlegają polityce zapewnienia jakości technicznej. Okresy retencji wymagają odrębnych ustaleń, a deklaracje certyfikacji wymagają potwierdzenia.

Źródła do odrębnej oceny zastosowania prawa: [PIP — czas pracy](https://www.pip.gov.pl/dla-pracodawcow/porady-prawne/czas-pracy), [PIP — ewidencja a lista obecności](https://www.pip.gov.pl/dla-pracodawcow/pytania-i-odpowiedzi/jaka-jest-roznica-miedzy-ewidencja-czasu-pracy-a-lista-obecnosci), [rozporządzenie o dokumentacji pracowniczej, tekst jednolity 2026](https://eli.gov.pl/api/acts/DU/2026/474/text/O/D20260474.pdf). Odnośniki nie dowodzą aktualności oceny prawnej ani zgodności produktu.
