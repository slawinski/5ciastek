# Kontrakt kamieni milowych firmy

[KopiecOS — opis projektu](../README.md)

Utworzono: 2026-12-05

Rewizja 2 · 2026-12-08: dodano zasady decyzji przed najmem lub zakupem sprzętu.

## Zakres i autorytet

[Mapa rozwoju](company-roadmap.md) określa kierunek firmy. Ten dokument jest właścicielem warunków uznania jej kamieni milowych i pytań strategicznych, które pozostają otwarte. Nie jest nową specyfikacją zdolności aplikacji. Zachowanie oprogramowania nadal należy do właścicieli z [rejestru zdolności](specs/README.md#capability-registry); wdrożenie śledzi się wyłącznie w [projektach](projects/README.md).

Identyfikatory `MILESTONE-*`, `GATE-*`, `CHECK-*` i `ROADMAP-GAP-*` są lokalnymi odwołaniami strategicznymi. Nie tworzą nowych prefiksów REQ/AC ani projektów. Przykłady sprawdzają osiągnięcia firmy, nie zastępują testów produktu.

Uzgodniono znaczenie pięciu etapów. Nie ustalono wszystkich parametrów ich oceny. **Brak parametru lub dowodu oznacza brak podstaw do uznania danej bramki, nie domyślną zgodę.** Żaden kamień nie jest tu oznaczony jako osiągnięty.

## Wspólne znaczenia

- **Opłacalność wariantu:** wniosek warunkowy dla jawnych wejść; nie dowód przyszłego popytu.
- **Samodzielne utrzymanie piekarni:** powtarzalna zdolność pokrycia uzgodnionych kosztów i wynagrodzenia pracy właściciela z działalności piekarni. Szczegółową podstawę wyniku, płynności i okresu określa ROADMAP-GAP-002.
- **Cyfrowy bliźniak:** odtwarzalny model rzeczywistego stanu i przebiegu produkcji, z tożsamością partii i zasobów, pochodzeniem danych, ich aktualnością i jawnymi lukami. Sama animacja lub model hipotetyczny nie wystarcza.
- **Rutynowe ręczne zbieranie:** czynność potrzebna w zwykłym przebiegu pracy, aby model uzyskał wymagany fakt, np. wpis początku operacji albo regularne przepisywanie odczytu. Kliknięcie obowiązkowego potwierdzenia po każdej partii nadal jest rutynowym zbieraniem.
- **Wyjątkowa korekta:** naprawa rozpoznanego błędu lub incydentu z zachowaniem pochodzenia i historii. Powtarzające się korekty nie stają się wyjątkowe przez zmianę nazwy.
- **Niezależny klient:** zewnętrzny nabywca podejmujący własną decyzję zakupową. Własna piekarnia i wewnętrzne rozliczenie nie stanowią zewnętrznej sprzedaży. Wiele lokalizacji jednego nabywcy nie dowodzi wielu niezależnych decyzji zakupowych.
- **Powtarzalne wdrożenie:** następny klient może uzyskać uzgodnioną wartość przy odtwarzalnym sposobie instalacji, konfiguracji, szkolenia i obsługi, bez budowania od podstaw osobnego produktu.

## MILESTONE-KOPCZYK

**Teza:** umiemy ocenić warunki uruchomienia piekarni, zanim zainwestujemy w zakład.

**Aktorzy:** właściciel podejmujący decyzję inwestycyjną; osoba dostarczająca ręczne pomiary, ceny i założenia; osoba sprawdzająca obliczenia.

**Wejścia i wynik:** wersje receptur, proces, zasoby i obsada, ilości i terminy, ceny, koszty, straty, kalendarz i nakład inwestycyjny → zapisany, możliwy do ponownego odczytu i przeliczenia wariant z oceną wykonalności, wymaganej sprzedaży i kwalifikowanym wynikiem ekonomicznym.

[Źródła i próby decyzyjne Kopczyka](kopczyk-evidence.md) łączą praktykę piekarzy z pytaniami o czas właściciela, asortyment, sprzedaż i zakup sprzętu. Podcast uzasadnia zadanie pytania; odpowiedź zależy od danych wariantu i reguł właściwej specyfikacji. Wymagana sprzedaż, ilość dostępna na czas i zakładana sprzedaż to trzy różne wielkości. Żadna z nich sama nie potwierdza popytu.

### GATE-KOPCZYK-001

Aplikacja musi umożliwiać pełną ścieżkę od zadanych wejść do oceny wariantu i porównania alternatywy, z zapisem i ponownym odczytem. Demonstracja może używać jawnie oznaczonych danych przykładowych. Zastąpienie ich ręcznie zebranymi danymi rzeczywistymi musi odbywać się przez obsługiwaną ścieżkę wejściową, bez zmiany reguł obliczeń lub zakodowanych odpowiedzi.

Właściciele zachowania: [SCN](specs/scenarios-comparison.md), [PRC](specs/process-execution.md), [STK](specs/stock-inventory.md) i [ECO](specs/economics-investment.md). Zakres reprezentatywnego przypadku ustala ROADMAP-GAP-001.

### GATE-KOPCZYK-002

Ocena musi odróżniać wynik korzystny, niekorzystny i niezweryfikowany z powodu braków. Musi ujawniać źródła, estymacje, ograniczenia produkcji, koszt pracy właściciela oraz podstawę celu dochodowego, powtarzalności i zwrotu. Istniejące reguły należą do [SCN-REQ-001](specs/scenarios-comparison.md#scn-req-001), [ECO-REQ-005](specs/economics-investment.md#eco-req-005), [ECO-REQ-008](specs/economics-investment.md#eco-req-008), [ECO-REQ-009](specs/economics-investment.md#eco-req-009) i [ECO-REQ-013](specs/economics-investment.md#eco-req-013).

### CHECK-KOPCZYK-001

Dotyczy GATE-KOPCZYK-001/002. Osoba oceniająca odtwarza zapisany wariant przykładowy, sprawdza go niezależnie i zmienia koszt najmu przez zwykłą ścieżkę danych. Wynik zmienia się zgodnie z obliczeniami, a dawny wariant pozostaje rozpoznawalny. Usunięcie istotnego kosztu pozostawia odpowiedni wniosek niezweryfikowany zamiast przyjmować zero. Wariant o znanej niedodatniej nadwyżce nie pokazuje potwierdzonego skończonego zwrotu.

**Poza bramką:** otwarcie zakładu, potwierdzony popyt, automatyczny recorder, czujniki, pełny solver i ukończenie wszystkich przyszłych funkcji. Rzeczywista ocena inwestycji wymaga rzeczywistych wejść; osiągnięcie Kopczyka na danych przykładowych nie jest zgodą na inwestycję.

## Przed najmem lub zakupem sprzętu

Kopczyk odpowiada na pytanie, czy metoda oceny działa. Przed podpisaniem umowy lub wpłatą zaliczki właściciel podejmuje osobną decyzję o konkretnym wydatku. W [karcie wariantu otwarcia](business/investment-case.md) wskazuje zobowiązanie, termin, koszt wycofania się oraz limit pieniędzy i czasu na sprawdzenie założeń.

Osoba sprawdzająca zestawia dla tego samego lokalu, menu i kanału:

1. **Popyt:** ile sztuk trzeba sprzedać przy danej cenie i marży, a ile klienci faktycznie kupili po tej cenie w porównywalnych godzinach. Zapisuje powroty klientów, braki na półce i niesprzedane sztuki.
2. **Produkcję i obsadę:** czy potrzebne ilości będą gotowe na czas w próbnym tygodniu, z przygotowaniem, myciem, sprzedażą i administracją. Porównuje pełne godziny piekarza i sprzedawcy z ich dostępnością i kosztem.
3. **Lokal i sprzęt:** czy urządzenia można zamontować i obsłużyć w lokalu, jakie warunki musi spełnić zakład i ile według aktualnych ofert kosztują najem, adaptacja i wyposażenie. Przed próbą sprzedaży operator potwierdza warunki właściwe dla jej miejsca i zakresu.
4. **Gotówkę:** kiedy od przygotowania do końca pierwszych 12 miesięcy działalności saldo jest najniższe. Sprawdza też wariant słabszej sprzedaży, kwotę potrzebną do zachowania rezerwy i dostępność finansowania w tej dacie.

Właściciel zapisuje jeden z trzech wyników: **inwestować** w określonym zakresie i limicie, **zmniejszyć skalę** i przeliczyć zmieniony wariant albo **odroczyć wydatek**, wskazując brakujący dowód. Jeśli wynik zależy od nieznanej wartości, można zatwierdzić koszt jej sprawdzenia bez zgody na najem lub zakup. Odrzucenie nieopłacalnego wariantu nie podważa osiągnięcia Kopczyka ani nie zmienia pięciu kamieni firmy.

## MILESTONE-KOPIEC

**Teza:** umiemy prowadzić ekonomicznie samodzielną piekarnię, korzystając z KopiecOS w codziennej działalności.

**Aktorzy:** właściciel, piekarze, osoba odpowiedzialna za sprzedaż i rozliczenia. **Wejścia:** rzeczywista działalność, dane zbierane ręcznie, rozliczenia i źródła księgowe. **Wynik:** dowód działania połączonych przepływów i utrzymania piekarni w zatwierdzonym okresie.

### GATE-KOPIEC-001

Piekarnia musi faktycznie produkować i sprzedawać wyroby. Pracownicy muszą używać KopiecOS w wybranych, opisanych przepływach codziennej pracy, obejmujących planowanie produkcji i obsady, zapis wykonania oraz rozliczenie kosztów i sprzedaży. Dane przykładowe i jednorazowa demonstracja nie mogą zastępować tych zapisów. Ręczne wprowadzanie i uzgodnione importy są dopuszczone; nie wymaga się ukończenia całych projektów OBS, PLN, WRK lub OPS.

### GATE-KOPIEC-002

Ocena musi wykazać samodzielne utrzymanie piekarni w uzgodnionym okresie i na zatwierdzonej podstawie ekonomicznej, z uwzględnieniem wartości pracy właściciela, strat, zapasu i kosztów działalności. Musi uzgodnić różnice względem źródeł finansowych. Koszty technologicznego R&D i wspólne koszty firmy muszą być jawnie rozdzielone według zatwierdzonej metody, bez ukrywania w R&D zwykłej pracy piekarni. Parametry i metoda pozostają otwarte w ROADMAP-GAP-002/003.

Reguły kosztów zachowują właścicieli [ECO-REQ-001](specs/economics-investment.md#eco-req-001), [ECO-REQ-002](specs/economics-investment.md#eco-req-002), [ECO-REQ-005](specs/economics-investment.md#eco-req-005), [ECO-REQ-006](specs/economics-investment.md#eco-req-006) i [ECO-REQ-018](specs/economics-investment.md#eco-req-018). Cel 6 000 PLN netto z obecnego scenariusza nie staje się przez to automatycznie progiem osiągnięcia Kopca.

### CHECK-KOPIEC-001

Dotyczy GATE-KOPIEC-001/002. W uzgodnionym okresie istnieją powiązane dane planu, pracy, produkcji, sprzedaży i kosztów. Ocena zawiera uzgodnienie z rozliczeniami. Jeśli dodatni wynik wymaga pominięcia pracy właściciela albo dopłaty pokrywającej zwykłe straty operacyjne, GATE-KOPIEC-002 nie jest spełniona. Osobne finansowanie jawnie wydzielonego R&D nie dyskwalifikuje rentownej piekarni.

**Poza bramką:** automatyczna obserwacja produkcji, sprzedaż technologii i pełne zastąpienie księgowości. Aplikacja nie stanowi dowodu dopuszczenia zakładu do działalności; właściwe warunki operacyjne i [polityka zapewnienia](engineering-assurance.md) pozostają odrębne.

## MILESTONE-KURHAN

**Teza:** rzeczywista produkcja ma wiarygodny cyfrowy bliźniak bez rutynowego ręcznego dostarczania faktów produkcyjnych.

**Aktorzy:** piekarz podejmujący decyzje, osoba utrzymująca źródła automatyczne, niezależny od badanego modelu audytor danych. **Wejścia:** obserwacje urządzeń, czujników, obrazu i innych uzasadnionych źródeł. **Wynik:** aktualny i odtwarzalny model rzeczywistej produkcji oraz raport wiarygodności i interwencji.

### GATE-KURHAN-001

Przed próbą trzeba ustalić granicę produkcji, wymagane fakty i źródło każdego z nich. Zakres musi obejmować uzgodniony zwykły przebieg produkcji piekarni, a nie tylko wygodny do obserwacji fragment. Wyłączenia, fakty nieobserwowalne i estymacje muszą pozostać jawne. Wymagany fakt nie może znikać z zakresu po nieudanej próbie jego automatyzacji. Dokładną granicę ustala ROADMAP-GAP-004.

### GATE-KURHAN-002

W normalnej pracy każdy wymagany fakt w zatwierdzonym zakresie musi trafiać do modelu bez rutynowego ręcznego wpisu lub potwierdzenia. Model musi zachowywać tożsamości, pochodzenie, aktualność i historię. Niezależna obserwacja referencyjna musi umożliwiać ocenę braków i błędów, w tym błędnego przypisania partii, ilości, czasu i zasobu. Odtworzenie modelu nie może powielać faktów ani ich skutków.

Semantyka istniejących faktów pozostaje u [EVT](specs/production-records.md), [PRC](specs/process-execution.md) i [STK](specs/stock-inventory.md); prezentacja i aktualność u [MAP-REQ-011](specs/flow-map-demo.md#map-req-011), [MAP-REQ-012](specs/flow-map-demo.md#map-req-012) i [MAP-REQ-013](specs/flow-map-demo.md#map-req-013). Kontrakt przyjmowania automatycznych obserwacji wymaga dopiero zdefiniowania — ROADMAP-GAP-006.

### GATE-KURHAN-003

Ocena musi wykazać spełnienie zatwierdzonych limitów kompletności, błędu, opóźnienia i interwencji w reprezentatywnym okresie. Musi obejmować awarię źródła, utratę połączenia, ponowienie oraz powrót do pracy. Brak danych nie może wyglądać jak brak produkcji. Ręczny tryb awaryjny może chronić działalność, ale musi być liczony jako interwencja; nie dowodzi ciągłości automatycznej obserwacji. Progi i okres ustala ROADMAP-GAP-005.

### CHECK-KURHAN-001

Dotyczy GATE-KURHAN-001/002/003. W reprezentatywnym przebiegu produkcji bliźniak utrzymuje wymagane fakty bez wpisów operatora. Audyt porównuje je z niezależnym odniesieniem. Odłączenie źródła ujawnia lukę zamiast pozornie aktualnego stanu, a ponowienie nie dubluje transferu. Wpisy naprawcze pozostają w raporcie interwencji. Jeśli każdą partię trzeba ręcznie potwierdzić, GATE-KURHAN-002 nie jest spełniona, nawet przy wysokiej trafności sugestii modelu.

**Poza bramką:** robotyzacja wypieku, zakaz decyzji człowieka, automatyczne zatwierdzanie żywności i automatyzacja całej administracji firmy. Audyty, wyjątkowe korekty i konfiguracja są dopuszczone; ręczne założenie partii lub identyfikacja wsadu nie mogą jednak uchodzić za konfigurację, jeśli regularnie dostarczają wymagany fakt produkcyjny. ML musi wykazywać wartość w swoim zastosowaniu; nie staje się obowiązkowym zamiennikiem skutecznej metody prostszej. Istniejące warunki [DEM-REQ-005](specs/demand.md#dem-req-005) i [QLT-REQ-009](specs/quality-monitoring.md#qlt-req-009) zachowują zakres.

## MILESTONE-KOFUN

**Teza:** technologia sprawdzona we własnej piekarni jest podstawą skalowalnego biznesu dla innych piekarni.

**Aktorzy:** niezależny klient, jego operatorzy, sprzedaż, wdrożenie i wsparcie. **Wejścia:** oferta, umowy i płatności, rzeczywiste wdrożenia, koszty sprzętu i obsługi, wyniki klientów. **Wynik:** powtarzalna sprzedaż i dostarczanie wartości poza własnym zakładem.

### GATE-KOFUN-001

Niezależni klienci muszą płacić za rozwiązania i używać ich w rzeczywistej działalności. Kolejne wdrożenia muszą wykazywać uzgodniony efekt dla klienta, utrzymanie korzystania i powtarzalność oferty. Pierwszy płatny pilotaż jest dowodem pośrednim, nie osiągnięciem całego Kofuna. Liczbę klientów, okres utrzymania i kryterium wartości ustala ROADMAP-GAP-007.

### GATE-KOFUN-002

Ocena musi wykazać uzasadnioną ekonomikę pozyskania, instalacji, szkolenia, infrastruktury, wsparcia, utrzymania i wymiany sprzętu oraz rozwoju produktu. Musi rozdzielać jednorazowy przychód, przychód powtarzalny i koszty dla tej samej grupy klientów i okresu. Nie zakłada się wyłącznie abonamentu ani wyłącznie sprzedaży sprzętu. Model oferty i progi ustala ROADMAP-GAP-008.

### GATE-KOFUN-003

Firma musi umieć wdrożyć i obsługiwać kolejnego klienta bez osobistego wykonywania każdego wdrożenia przez założyciela. Zakres odpowiedzialności klienta i dostawcy, obsługa awarii i rozdzielenie danych klientów muszą być określone. Technologia musi być głównym kierunkiem alokacji wysiłku i rozwoju biznesu; sposób oceny pivotu ustala ROADMAP-GAP-009. Los pierwotnej piekarni pozostaje osobną decyzją.

### CHECK-KOFUN-001

Dotyczy GATE-KOFUN-001/002/003. Kolejny niezależny nabywca otrzymuje działające rozwiązanie według odtwarzalnego procesu. Inna odpowiedzialna osoba lub partner potrafi wykonać wdrożenie i obsłużyć zgłoszenie. Ocena obejmuje płatności, utrzymanie klienta, jego efekt i pełne koszty dostarczenia. Dodatnia marża na sprzęcie przy nieuwzględnionej stałej pracy założyciela nie spełnia bramki ekonomicznej. Wiele własnych lokali nie zastępuje zewnętrznych klientów.

**Poza bramką:** ekspansja do innych branż, obowiązkowa sprzedaż piekarni, własna fabryka elektroniki, model franczyzowy i otwarta platforma partnerów. Klient nie musi kupować każdej funkcji Kurhanu; zakres oferty wymaga osobnego sprawdzenia popytu. Obecne [zamówienia B2B](specs/b2b-orders.md) dotyczą wyrobów piekarni, nie sprzedaży technologii.

## MILESTONE-KALDERA

**Teza:** sprawdzony biznes technologiczny może wejść poza piekarnictwo bez rozpoczynania od zera osobnej firmy usługowej dla każdego klienta.

**Aktorzy:** nabywca i operatorzy w wybranej nowej branży, zespół produktu i wdrożeń. **Wejścia:** dowody potrzeby i gotowości do zapłaty, różnice procesów, płatne wdrożenia i koszt adaptacji. **Wynik:** powtarzalny biznes poza pierwotnym rynkiem z uzasadnionym wspólnym rdzeniem.

### GATE-KALDERA-001

Firma musi wybrać konkretny rynek poza piekarnictwem i problem klienta, a następnie wykazać powtarzalne płatne użycie w rzeczywistej produkcji. Musi oddzielić rzeczywiste wejście do nowej domeny od poszerzenia asortymentu piekarni. Rynek, granicę domeny i skalę dowodu ustala ROADMAP-GAP-012; nie narzuca się wejścia do wielu nowych branż jednocześnie.

### GATE-KALDERA-002

Ocena musi wskazać, które zdolności pozostają wspólne, co wymaga adaptacji oraz jaki jest pełny koszt dostarczenia i utrzymania rozwiązania w nowej domenie. Kolejne wdrożenie musi potwierdzić możliwość ponownego użycia produktu i uzasadnioną ekonomikę. Wymagania specyficzne dla nowej domeny muszą mieć własne, sprawdzalne kontrakty i warunki użycia. Kryterium przenoszalności ustala ROADMAP-GAP-013.

### CHECK-KALDERA-001

Dotyczy GATE-KALDERA-001/002. Płatne zastosowanie w nowej branży przechodzi do kolejnego niezależnego klienta z udokumentowanym ponownym użyciem rdzenia i kosztem adaptacji. Prezentacja dla nowej branży albo jeden projekt finansujący całkowicie osobny produkt nie wystarcza. Przeniesienie błędnej piekarskiej reguły procesu do nowej branży nie jest sukcesem ponownego użycia.

**Poza bramką:** z góry ustalona branża, uniwersalny model całej produkcji, własna sieć zakładów w nowych branżach, obowiązkowe finansowanie zewnętrzne, przejęcia i globalna ekspansja.

## Roadmap-gaps

Poniższe pozycje są lukami kontraktu lub decyzjami strategicznymi, nie stanami realizacji zadań. Role to proponowani odpowiedzialni za rozstrzygnięcie; konkretne osoby trzeba wskazać. Parametry oceny trzeba zatwierdzić przed okresem używanym do potwierdzenia sukcesu, aby uniknąć dobierania kryteriów do wyniku.

| ID | Luka / decyzja | Potrzebny rezultat | Przed czym rozstrzygnąć | Proponowana rola |
|---|---|---|---|---|
| ROADMAP-GAP-001 | Reprezentatywny przypadek Kopczyka | Zatwierdzony zestaw wariantów, źródłowych wejść i niezależnych wyników odniesienia; zakres kalendarza i ekonomiki oraz rozdział demonstracji od faktycznej decyzji inwestycyjnej. [Propozycje prób i pomiarów](kopczyk-evidence.md#próba-otwarcia) nie zamykają luki. | Oceną Kopczyka | Właściciel z osobą sprawdzającą obliczenia |
| ROADMAP-GAP-002 | Definicja samodzielnego utrzymania piekarni | Cel właściciela, podstawa wyniku i płynności, okres i reprezentatywność, sposób ujęcia sezonowości, finansowania, odtworzenia wyposażenia i zapasu; dopuszczalne odchylenia | Okresem potwierdzającym Kopiec | Właściciel z osobą odpowiedzialną za finanse |
| ROADMAP-GAP-003 | Oddzielenie piekarni od R&D | Jawna alokacja pracy i kosztów wspólnych, źródła finansowania i uzgodnienie wyniku piekarni, technologii oraz całej firmy bez podwójnego liczenia | Finansowym pomiarem Kopca | Osoba odpowiedzialna za finanse |
| ROADMAP-GAP-004 | Granica cyfrowego bliźniaka | Inwentarz procesów i wymaganych faktów: partie, czasy, ilości/straty, zasoby i potrzebny kontekst; źródła, wyłączenia, fakty obserwowane i estymowane | Projektowaniem próby Kurhanu | Właściciel procesu z osobą odpowiedzialną za dane |
| ROADMAP-GAP-005 | Wiarygodność automatycznej obserwacji | Progi kompletności, błędu ilości i czasu, poprawności przypisań, opóźnienia, dostępności i częstości/czasu interwencji; niezależne odniesienie, okres i warunki próby | Próbą potwierdzającą Kurhan | Osoba odpowiedzialna za walidację z właścicielem procesu |
| ROADMAP-GAP-006 | Automatyczne źródła nieobjęte kontraktem EVT | Kontrakt obserwacja → przyjęty fakt: pochodzenie, niepewność, odrzucenie, duplikaty między źródłami, konflikt, korekta, odtwarzanie i przypisanie do partii. Ustalenie właściciela w rejestrze zdolności | Implementacją zależnego przyrostu automatyzacji | Właściciel produktu z inżynierem domenowym |
| ROADMAP-GAP-007 | Zewnętrzny dowód Kofuna | Segment i nabywca, problem, mierzalny efekt, liczba niezależnych klientów i wdrożeń, okres utrzymania, zasady oceny pilotaży i rezygnacji | Próbą potwierdzającą skalę Kofuna | Właściciel biznesu technologicznego |
| ROADMAP-GAP-008 | Model oferty i ekonomika technologii | Co sprzedajemy, cena i płatności, własność sprzętu, koszty pozyskania/wdrożenia/wsparcia/wymian, marża i finansowanie rozwoju, progi i okres oceny | Skalowaniem sprzedaży technologii | Właściciel biznesu z finansami |
| ROADMAP-GAP-009 | Znaczenie pivotu i rola własnej piekarni | Kryterium głównego kierunku firmy; decyzja o utrzymaniu, delegowaniu lub innym losie piekarni oraz kosztach dalszego testowania | Oceną pivotu Kofun | Założyciel |
| ROADMAP-GAP-010 | Produkt dla wielu niezależnych klientów | Kontrakty instalacji, konfiguracji, rozdzielenia danych/uprawnień, aktualizacji, odtwarzania, eksportu i zakończenia usługi; model hostingu wybrany z potrzeb, bez domyślnego nakazu multi-tenancy | Odpowiednim zewnętrznym użyciem | Właściciel produktu i utrzymania |
| ROADMAP-GAP-011 | Cykl życia sprzętu i obsługi | Instalacja, kalibracja, czyszczenie, awarie, części i wymiany, odpowiedzialność, procedury zastępcze, szkolenie i koszt obsługi; właściwe warunki prawne wynikające z rzeczywistej oferty | Pilotażem sprzętu u klienta | Osoba odpowiedzialna za sprzęt i obsługę |
| ROADMAP-GAP-012 | Rynek Kaldery | Porównanie sąsiednich domen według wspólnego problemu, popytu, kosztu adaptacji i kanału dotarcia; wybór pierwszej domeny i skali dowodu komercyjnego | Zobowiązaniem do ekspansji | Właściciel biznesu z produktem |
| ROADMAP-GAP-013 | Granica wspólnego rdzenia | Zasady wspólne i domenowe, koszt adaptacji oraz warunki uznania kolejnego wdrożenia za powtarzalny produkt, nie nowy projekt od zera | Próbą potwierdzającą Kalderę | Właściciel produktu z ekspertem nowej domeny |
| ROADMAP-GAP-014 | Uprawnienie do uznania kamienia | Osoba podejmująca decyzję, osoba sprawdzająca dowody i stałe miejsce przechowywania ocen osiągnięć firmy | Pierwszą formalną oceną kamienia | Założyciel |

**Granica pokrycia:** obecny [EVT](specs/production-records.md#purpose-and-scope) wyłącza automatyczną detekcję maszyn, czujników i obrazu. [QLT](specs/quality-monitoring.md#purpose-and-scope) zaczyna od jednego krytycznego urządzenia, a CV jakości jest opcjonalne. [MAP](specs/flow-map-demo.md) przedstawia fakty, nie wytwarza ich. Dokumenty te nie zamykają ROADMAP-GAP-004/005/006. Nowy kontrakt nie może po cichu rozszerzyć ich obecnego znaczenia.

ROADMAP-GAP-010/011 to przyszły zakres wymagający kontraktów przed odpowiednim użyciem, nie deklaracja braków bezpieczeństwa obecnej aplikacji. Istniejące [decyzje techniczne](decisions.md) oraz [polityka zapewnienia](engineering-assurance.md) zachowują własność. Ta tabela nie ustala na nowo ich reguł ani stanu.

## Milestone-review

### Pakiet dowodowy

Dla ocenianego kamienia przygotuj:

1. Nazwę kamienia, datę, wersję kryteriów i zatwierdzone przed próbą parametry z luk.
2. Zakres działalności, zakładów, procesów lub klientów oraz okres obserwacji.
3. Źródła dowodów z datą i podstawą: dane przykładowe, pomiar, estymacja, rozliczenie lub umowa/płatność. Dane wrażliwe pozostają w uprawnionym repozytorium dowodów, nie muszą trafiać do publicznego dokumentu.
4. Wynik każdej bramki z odwołaniem do dowodu, brakami i odstępstwami. Średnia ocena nie zastępuje niespełnionej bramki obowiązkowej.
5. Wniosek osoby sprawdzającej oraz decyzję uprawnionego właściciela z uzasadnieniem.

### Procedura

| Krok | Wykonawca | Działanie i rezultat |
|---|---|---|
| 1 | Właściciel kamienia | Określa zakres oceny i uzupełnia parametry konieczne dla jego bramek. Bez nich próba może służyć uczeniu, nie potwierdzeniu osiągnięcia. |
| 2 | Osoba odpowiedzialna za pomiar | Gromadzi pakiet dowodowy, w tym przypadki niekorzystne, braki i interwencje. |
| 3 | Osoba sprawdzająca | Weryfikuje źródła i wynik każdej bramki; dla modelu automatycznego korzysta z niezależnego odniesienia. |
| 4 | Uprawniony właściciel | Uznaje osiągnięcie albo wskazuje niespełnione warunki i decyzję o dalszym eksperymencie, zmianie zakresu lub zatrzymaniu inwestycji. |
| 5 | Właściciel dokumentacji | Zachowuje datowaną ocenę. Zmiana kryteriów nie przepisuje historycznego wyniku; wymaga nowej oceny. |

Role i miejsce ocen wymagają ROADMAP-GAP-014. Do tego czasu dokumentacja opisuje kontrakt, nie formalne przyznanie kamienia. Każda ocena jest datowanym osiągnięciem; późniejsza utrata klienta lub awaria nie usuwa historii, ale ogranicza twierdzenie o bieżącej kondycji. Bieżące wskaźniki wymagają własnego aktualnego pomiaru.

## Pierwsze decyzje

Najpierw określ reprezentatywny przypadek Kopczyka i reguły finansowej oceny Kopca. Kolejno zdefiniuj granicę Kurhanu przed zakupami i budową źródeł automatycznych. Rozpoznanie klientów Kofuna można prowadzić równolegle; pełną ofertę i rynek Kaldery dobierz do uzyskanych dowodów. Kolejność i wyniki tych prac opisuje [plan przyjęcia mapy](plans/2026-12-05-1809-company-roadmap-adoption-plan.md).
