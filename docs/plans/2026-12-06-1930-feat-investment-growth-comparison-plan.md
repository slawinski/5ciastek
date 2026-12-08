---
title: Porównanie inwestycji w rozwój piekarni — plan
type: feat
date: 2026-12-06
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="investment-growth-comparison---plan"></a>

# Porównanie inwestycji w rozwój piekarni — plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Właściciel działającej piekarni może porównać opcje rozwoju i ustalić, które są wykonalne na podanych warunkach, ile gotówki wymagają i jak zmienia się wynik przy innych założeniach.
- **Sposób realizacji:** Rozszerzyć istniejący mechanizm zapisywania scenariuszy i przypinania porównań o osobny tryb rozwoju (KTD1, KTD4).
- **Źródła wiążących ustaleń:** `docs/index.md` → `docs/product-plan.md` → [TASK-INV-006](../projects/investment-scenarios.md#task-inv-006) → [SCN](../specs/scenarios-comparison.md) i [ECO](../specs/economics-investment.md) → właściwe decyzje oraz zasady zapewnienia jakości i bezpieczeństwa. Stan realizacji określa zadanie, a zachowanie — SCN/ECO. AST tylko korzysta z wyników.
- **Warunki realizacji:** Punktem odniesienia jest `feat/investment-growth-comparison` w rewizji `e4da405`. Dokument jest wyłącznie planem. Za implementację i weryfikację na danych syntetycznych odpowiada późniejszy wykonawca; za przejście do kolejnej pozycji w kolejce i uprawnione scalenie po zaliczeniu wymaganych kontroli CI odpowiada zlecający. Plan nie stanowi zgody na rzeczywiste użycie.
- **Warunki zatrzymania:** Nie rozszerzać zakresu o zapis danych operacyjnych ani integrację z rzeczywistymi zdarzeniami. Jeśli nie da się zachować przypiętej historii lub test dotychczasowego zachowania nie potwierdzi wymaganego działania porównań MVP-2, przerwać zależną od niego demonstrację i dokładnie opisać niepowodzenie. Gotowość do rzeczywistego użycia i potwierdzenie empiryczne wymagają odrębnych dowodów.

---

<a id="product-contract"></a>

## Kontrakt produktowy

<a id="summary"></a>

### Podsumowanie

Tryb „Rozwój piekarni” pozwoli zapisać wariant, obliczyć jego wynik i porównać zapisane przebiegi. Raport pokaże, które dane i założenia odpowiadają za różnice oraz jakich wniosków nie można jeszcze potwierdzić.

<a id="problem-frame"></a>

### Opis problemu

Ocena rozwoju działającej piekarni wymaga osobnego sprawdzenia kosztów i ograniczeń. Dodatkowy piec może zwiększyć zdolność wypieku, lecz nadal trzeba uwzględnić oczekiwanie na pracownika i niepewność sprzedaży. Nawet przy dodatnim wyniku operacyjnym trzeba ustalić, ile gotówki pochłoną wydatki przed pierwszą płatnością od odbiorcy.

<a id="requirements"></a>

### Wymagania

**Warianty i kwalifikacja**

- R1. Właściciel może zdefiniować, zapisać, otworzyć i przeliczyć każdą z siedmiu rodzin: dodatkowa osoba, dodatkowa zmiana, miesiarka, retarder, piec, drugi sklep i wzrost B2B. Wersje wejść, źródła i kwalifikacje zostają przy wyniku. SCN-REQ-001/006/018/022, SCN-AC-001/005/020.
- R2. Porównanie zawiera co najmniej dwa różne technologicznie wykonalne warianty w demonstracji i zachowuje jawnie niezweryfikowany trzeci bez zaliczenia go do dwóch. Raport oddziela zdolność, wymagane i dostępne godziny, wynik finansowy i braki. Słabszy lub ujemny wynik nie dyskwalifikuje technologicznie; zdolność nie dowodzi popytu. SCN-REQ-018/019/022, SCN-AC-015/020, AST-REQ-008/AST-AC-007.

**Ekonomia**

- R3. Każdy wariant ma trzy jawne przypadki: „Pesymistyczny”, „Bazowy”, „Optymistyczny”. ECO liczy ze źródłowych wejść CAPEX, OPEX, terminowe wpływy i wydatki, saldo okresu, saldo skumulowane i próg rentowności dla wskazanego horyzontu. Różnice przychodów, wkładu, wyniku i gotówki muszą być czytelne. ECO-REQ-006/016, ECO-AC-003/012, SCN-REQ-022.
- R4. Zakres niepewności wynika z jawnych zmian założeń, nie jest przedziałem ufności, a bez podstawy jest niewyznaczony. Późniejsze wykonanie można zestawić z konkretną prognozą; bez pomiaru nie ma deklaracji empirycznej trafności. ECO-REQ-016, ECO-AC-012, SCN-REQ-022/SCN-AC-020.
- R5. Praca ma jedną podstawę kosztu i jawną alokację. Brak uzgodnienia zapasu/WIP, odtworzenia lub kosztów poza okresem ogranicza wnioski o powtarzalnej gotówce i zwrocie; brak istotnych kosztów, kosztu sprzedawcy lub obciążeń właściciela nie potwierdza celu 6 000 PLN netto. Zachowaj policzalne wyniki częściowe. ECO-REQ-001/002/006/009, ECO-AC-001/003/006/008, SCN-REQ-019.

**Dostęp i prezentacja**

- R6. Zapis, odczyt, obliczenie i porównanie są autoryzowane i walidowane po stronie serwera. Błąd, odmowa i konflikt nie dają sukcesu ani zmiany ostatniego potwierdzonego wyniku. Przeliczenie jest deterministyczne, a symulacja nie zmienia rzeczywistych receptur, partii, stanów, cen, obsady ani zamówień. SCN-REQ-001/020, SCN-AC-001/017, ECO-REQ-017/ECO-AC-013.
- R7. Polski interfejs rozróżnia pomiar, estymację, brak, błąd i poprawną liczbę, nie polegając na kolorze. Uprawniony odbiorca może prześledzić wynik do wersji wejść i źródeł bez własnego kalkulatora AST lub LLM. SCN-REQ-019/021/022, ECO-REQ-017, AST-REQ-008.

<a id="key-flows"></a>

### Główne ścieżki użytkownika

- F1. Właściciel wybiera „Nowy wariant rozwoju”, rodzinę i wejścia; zapisuje rewizję, otwiera ją ponownie i przelicza. Edycja tworzy szkic, nie nowy podpis starego wyniku. Obejmuje R1, R3, R6.
- F2. Właściciel wybiera zapisane warianty i uruchamia przebiegi, otwiera porównanie z różnicami wejść i kwalifikacji, zapisuje je i wraca do tej samej historii. Obejmuje R2, R6, R7.
- F3. Po upływie badanego okresu uprawniony właściciel porównuje źródłowy wynik wykonania z wybranym przypiętym przebiegiem. Obejmuje R4, R6.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Obejmuje R1, R2, R7. W demonstracji dodatkowa osoba i piec przechodzą udokumentowane sprawdzenie technologiczne; drugi sklep bez dowodu przepustowości sprzedaży pozostaje widoczny jako „Wykonalność technologiczna niezweryfikowana”. Osobna para osoba/miesiarka sprawdza kontrakt odbiorcy AST bez uruchamiania asystenta. SCN-AC-020, AST-AC-007.
- AE2. Obejmuje R3, R4, R5. CAPEX 12 000 PLN przed rozpoczęciem trzech miesięcy, miesięczne wpływy 9 000/10 000/11 000 PLN i OPEX 8 000 PLN dają miesięczne saldo +1 000/+2 000/+3 000 PLN, końcowe −9 000/−6 000/−3 000 PLN i próg 8 000 PLN/miesiąc. Zakres miesięcznego salda to 1 000–3 000 PLN dla tych założeń. Nieznana podstawa jednego skrajnego przypadku pozostawia niepewność niewyznaczoną. ECO-AC-012.
- AE3. Obejmuje R1, R5, R6. Ponowienie zapisu lub odczyt przypiętego porównania po zmianie ceny zachowuje dawne dane. Usunięcie najmu z nowego wariantu nie ukrywa jego znanej chronologii lub wkładu ani nie produkuje potwierdzonych netto i zwrotu. Obcy właściciel nie otrzymuje żadnej z wersji. SCN-AC-001/015/017, ECO-AC-006/013.

<a id="scope-boundaries"></a>

### Granice zakresu

- Nie jest to bramka finansowania otwarcia. Nie dodawać optymalizatora, rzeczywistej prognozy popytu, planowania inwestycji budowlanej, symulacji fermentacji, księgowości, automatyzacji finansowania ani obsługi płatności.
- Bez modyfikacji operacyjnej i bez zbierania danych imiennych pracowników/klientów. Ręczne źródła wystarczą. DEM/OPT/B2B/AST, rzeczywiste strumienie EVT, POS i import księgowości nie blokują demonstracji.
- Nie budować globalnego rankingu: daje fałszywy wspólny werdykt dla odmiennego zakresu i braków. Powrót do tej decyzji wymaga odrębnego kontraktu kryteriów i wag. Rzeczywiste użycie i empiryczna ocena są osobnymi bramkami, nie częścią dowodu syntetycznego.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="assumptions"></a>

### Założenia

- Na potrzeby planu przyjęto następujące założenia robocze, których użytkownik jeszcze nie zatwierdził: skutki przyrostowe porównuje się z jawnie nazwaną i wersjonowaną bazą operacyjną, a wyniki podaje w nominalnych PLN za miesiące kalendarzowe w przedziale dat wskazanym przez użytkownika. Nie zakłada się uniwersalnego horyzontu, opóźnienia płatności, obciążenia podatkowego, wolumenu ani powtarzalnego miesiąca.
- Każdy wariant ma początkowo jeden wspólny zestaw warunków produkcji. W jego granicach trzy przypadki ekonomiczne mogą różnić się cenami, kosztami, wielkością sprzedaży, terminami i innymi czynnikami ekonomicznymi. Zmiana grafiku, urządzenia, kalendarza lub warunków produkcji oznacza inny wariant, a nie korektę finansową. Istniejący tydzień można jawnie skopiować jako punkt wyjścia; nie wolno go zmieniać bez wiedzy użytkownika ani wywodzić z niego miesięcznej zdolności produkcyjnej.
- Późniejszy wynik można ręcznie wprowadzić jako wartość zbiorczą ze wskazaniem źródła, wyłącznie do porównania. Demonstracja korzysta z syntetycznych danych o wykonaniu i nigdy nie oznacza ich jako rzeczywistej obserwacji.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Dodać dane wejściowe i silnik v3 wyłącznie dla trybu rozwoju, w istniejących kolekcjach.** Zastosować ścisły schemat ze wspólnym polem `name`, rodziną, identyfikatorem i źródłem bazy odniesienia, zagnieżdżonymi danymi operacyjnymi v2 oraz sekcją rozwoju. Przebieg rozwoju zapisuje utrwalone dane wejściowe i publikacje oraz wynik v3 (dowody operacyjne v2, ekonomię rozwoju i kwalifikacje o określonym zakresie). W `versioned.ts`/`service.ts` wybierać obsługę według dokładnej wersji; ujednolicić wybór publikacji i skalowanie za pośrednictwem danych operacyjnych. Nie wyliczać przepływów pieniężnych rozwoju przez dopisywanie pozycji do wyniku otwarcia. Istniejące kolekcje mają pola liczbowe i tekstowe rozróżniające typy oraz treść w JSON, więc nie planuje się migracji bazy ani uzupełniania starych rekordów. Osobny rejestr lub kolekcja powielałyby informacje o właścicielu i historię bez uzasadnienia w obecnych wymaganiach; opcjonalne pole w v2 wprowadziłoby niejednoznaczność starych skrótów i znaczenia danych. Analiza ścieżki w kodzie rozstrzyga ten wybór bez budowania konkurencyjnych rozwiązań.
- KTD2. **Rozdzielić ujęcie memoriałowe, płatności i kwalifikację wyników.** Dane wariantu rozwoju określają jawny horyzont, wspólną podstawę porównania (odwołanie do bazy, PLN i sposób ujęcia kwot brutto/netto) oraz trzy nazwane przypadki. Dla każdego podać wartości czynników ekonomicznych wraz ze źródłami i uzasadnić odchylenia od przypadku bazowego. Osobno ująć sprzedaż należną (data, SKU/kanał, liczba sztuk, cena jednostkowa), poniesione koszty (data, koszt stały/zmienny, opcjonalne przypisanie do podzbioru kosztów uwzględnianych w marży brutto, kwota) oraz nakłady i inne przepływy pieniężne (data, kwota, kategoria przepływu). Przypisywać płatności do pozycji memoriałowych za pomocą stałych identyfikatorów zgodnie z kontraktem kalendarza i rozliczeń. Przy pomiarach, szacunkach i brakach zachować identyfikator źródła, datę aktualności lub okres, jednostkę i kontekst; zero jawnie potwierdzone źródłem nie oznacza braku. Notatki źródłowe to tekst, a nie odsyłacze do pobrania lub wykonania. Odrzucać sprzeczności i duplikaty, ale dopuszczać braki z uzasadnieniem. Walidować dane na serwerze i przy odczycie utrwalonej treści. Przed obliczeniami ograniczyć zakres dat, liczbę wierszy i długość opisów źródeł zgodnie z istniejącymi regułami walidacji scenariuszy i obsługi żądań.
- KTD3. **ECO odpowiada za obliczenia oraz wskazanie wyników niewyznaczalnych z powodu braków.** Używać funkcji do dokładnych obliczeń na liczbach dziesiętnych i wymiernych z `src/features/economics-investment/money.ts`. Kwoty zaokrąglać przy wyświetlaniu do grosza, a przychód wymagany do osiągnięcia progu rentowności — w górę do grosza, bez zaokrąglania wyników pośrednich. Przychód to cena uzyskana × sprzedana ilość, a nie wpływy ani produkcja. Pokazać marżę brutto dla wskazanego podzbioru kosztów, wkład po odjęciu kosztów zmiennych, koszty stałe i wynik operacyjny. Wskaźniki na sztukę, partię, roboczogodzinę i minutę pracy wąskiego gardła podawać tylko wtedy, gdy właściwy mianownik jest znany i dodatni. OPEX to poniesione koszty operacyjne; saldo gotówki w okresie uwzględnia otrzymane płatności pomniejszone o zapłacone OPEX i CAPEX oraz pozostałe przepływy zgodnie z ich znakiem. Kaucje i zapas początkowy klasyfikować odrębnie od nakładów CAPEX na sprzęt i kosztów OPEX z tytułu zużycia. Uzupełnienie zapasu na otwarcie i późniejsze odtworzenie zapasu to osobne pozycje; uzgodnienie kapitału obrotowego powiązać z produkcją w toku (WIP), odtworzeniem zapasu i pracą poza okresem w przypiętym tygodniu. Do odpowiedniej podstawy stosować istniejące zasady alokacji ECO i kwalifikacji miesięcznej; nie naliczać dwukrotnie tej samej pracy przez wycenę grafiku i alokację robocizny. Kategorię może zamknąć jawny wpis potwierdzający brak zmian lub brak pozycji, a nie puste pole. Nieuzgodnione rozliczenia na granicach okresu nie ukrywają znanej sumy częściowej pozycji z datami, ale blokują zależne od nich wnioski o nadwyżce, powtarzalności i zwrocie. Rozróżniać ekonomiczny koszt pracy właściciela, wypłaty i podatki; nie wywodzić kwoty netto właściciela z przepływów rozwoju. Nie liczyć dwukrotnie kosztów już poniesionych w bazie ani sum nadwyżki na otwarcie.
- KTD4. **Przypinać porównania w rozłącznych trybach za pomocą istniejącego protokołu.** Zachować zgodność manifestu v1 i silnika v2 co do bajtu. Manifest rozwoju v2 przypina w wybranej kolejności wyłącznie dokładne identyfikatory przebiegów silnika v3, klucze scenariuszy (jeden przebieg na odrębny wariant), identyfikatory i numery rewizji oraz odciski danych wejściowych. Nie wolno łączyć przebiegów rozwoju i otwarcia. Razem rozszerzyć `readPinnedRun`, procedurę wywoływaną przy tworzeniu rekordu w kolekcji i kontrole przy ponownym otwarciu. Sprawdzać zgodność treści, rewizji, silnika i odcisku oraz kolejność powiązań; ponownie sprawdzać uprawnienia przy każdym powiązaniu z przebiegiem, rewizją i publikacją. Raport odczytuje zapisane przebiegi, a nie najnowsze rewizje ani wynik dzisiejszego kalkulatora. Wykorzystać istniejący kontekst dopisywania danych właściciela, optymistyczną kontrolę rewizji, klucze idempotencji i transakcje. Ten sam klucz z tym samym poleceniem odtwarza wynik; inna treść wywołuje konflikt. Oddzielić przygotowanie od zapisu: po nieudanym porównaniu mogą pozostać poprawne, wcześniej przygotowane przebiegi, ale nigdy częściowy manifest. Edycja rozpoczyna nową operację; jeśli nie wiadomo, czy zapis się powiódł, zachować ten sam klucz. Nie tworzyć nowego publicznego API dla odbiorców: na potrzeby późniejszych prac nad AST zachować typowaną projekcję odczytu z identyfikatorami i wersją źródeł oraz kwalifikacją.
- KTD5. **Obliczać osobno dwa różne progi.** Dla każdego przypadku i miesiąca działalności przychód na progu rentowności przy podanej strukturze sprzedaży i zależności kosztów zmiennych to stały OPEX podzielony przez stopę marży pokrycia (`(revenue − variable OPEX) / revenue`). Jeśli jawnie wskazano, że wszystkie koszty są stałe, próg jest równy stałemu OPEX. Podać źródło struktury sprzedaży i założenia o stałości proporcji; jeśli podstawa jest nieznana lub sprzeczna, zwrócić „Nie wyznaczono”. Przy znanej niedodatniej stopie marży pokrycia i dodatnim budżecie kosztów stałych zwrócić „Brak skończonego progu”; przy znanym zerowym budżecie kosztów stałych i nieujemnym wkładzie próg wynosi zero. Nie porównywać tego progu ze zdolnością produkcyjną wyrażoną w PLN, chyba że przeliczenie uzasadniają ta sama udokumentowana struktura sprzedaży i cena oraz ilości spełniające kryteria. Osobno pokazać datę odzyskania CAPEX na podstawie skumulowanego salda zgodnie z kontraktem kalendarza i rozliczeń, zamiast wskaźnika prostego okresu zwrotu z MVP-2. Rozróżniać brak CAPEX, brak zwrotu w horyzoncie i brak możliwości wyznaczenia zwrotu. Zdarzenia z tego samego dnia bilansować na koniec dnia. Najpierw obliczyć wartości dla poszczególnych przypadków. Dla porównywalnych, zakwalifikowanych miar o udokumentowanych granicach założeń wybrać minimum i maksimum ze wszystkich trzech wyników, nawet gdy kolejność etykiet nie odpowiada kolejności liczb. Brak podstawy lub nieliczbowy koniec zakresu oznacza niedostępność zakresu tej miary, a nie zero ani przedział ufności.
- KTD6. **Potwierdzać wykonalność w udokumentowanym zakresie, zamiast przyjmować dowolnie ustawiony znacznik.** Dla przypiętych danych operacyjnych wykorzystać `evaluateWeek` i tygodniową ocenę gotowości zapasu. Dla każdego przypadku porównać planowane ilości i terminy według SKU i kanału z udokumentowanym przydziałem sztuk gotowych do sprzedaży i kalendarzem powtórzeń (z uwzględnieniem zmian, WIP i zapasu), nie przydzielając tych samych sztuk dwukrotnie. Wymagać udokumentowania ograniczeń właściwych dla rodziny, wymienionych poniżej, oraz przypisania pracy do ról. Naruszenie ograniczenia odróżniać od braku dowodów na podstawie typu przyczyny, a nie analizy tekstu ani założenia, że brak danych oznacza brak ograniczeń. Pozytywna ocena przypadku dotyczy tylko wskazanych kontroli harmonogramu, zdolności i pokrycia. W demonstracji wariant liczy się jako wykonalny, gdy wszystkie trzy przypadki przejdą kontrole. Wskazać zakres oceny i wymienić wyniki każdego przypadku niezależnie od finansów. Porównania pokazują poprawne wyniki częściowe i jawną liczbę wykonalnych wariantów; można wybrać przebiegi v3 z brakami dowodowymi. Różnice liczbowe podawać tylko dla dwóch zakwalifikowanych wartości o zgodnym okresie, mierze, jednostce, przypadku, ujęciu podatków i bazie odniesienia. Przy co najmniej trzech wariantach pokazać kolumny bez jednej zbiorczej różnicy.
- KTD7. **Porównywać późniejsze obserwacje bez zmieniania prognoz.** W przypiętej historii rozwoju udostępnić wyłącznie właścicielowi tymczasowy formularz porównania. Przesłać wartość zbiorczą wraz z wybranym przebiegiem, przypadkiem i miarą, jednostką, zgodnym okresem, bazą i podstawą obliczeń, źródłem, datą pomiaru oraz oznaczeniem danych jako rzeczywistych lub syntetycznych. Ponownie sprawdzić uprawnienia do przypiętego przebiegu; ECO zwraca różnicę „obserwacja minus prognoza” oraz informację, czy obserwacja mieści się w zapisanym zakresie scenariusza, jeśli taki zakres istnieje. Dane niezgodne, brakujące, sprzed okresu lub podane bez uprawnień nie pozwalają wnioskować o trafności. Na tym etapie nie utrwalać obserwacji ani nie dołączać jej do żadnego rzeczywistego rekordu domenowego. Porównanie oparte na zgodnych danych źródłowych stanowi pojedynczą obserwację, a nie walidację statystyczną.

<a id="family-evidence"></a>

### Dane źródłowe dla poszczególnych rodzin wariantów

Każda rodzina pozwala edytować typowane ograniczenia ze wskazaniem źródeł oraz zmiany względem wspólnych warunków operacyjnych. Zgodnie z KTD6 można zapisać wariant, dla którego brakuje dowodów. Przykłady nie są wartościami domyślnymi ani nie ograniczają tego, co może wprowadzić właściciel.

| Nazwa rodziny | Dane źródłowe do uwzględnienia w wariancie | Przykładowe dane ekonomiczne |
|---|---|---|
| Dodatkowa osoba | Role i liczba osób bez danych imiennych, umiejętności, dostępność i przydział do operacji; nowe dane o czasie, jeśli zmiana obsady wpływa na zadanie | Ewentualny wydatek na wdrożenie, wynagrodzenie i podstawa wyceny pracy w danej roli |
| Dodatkowa zmiana | Daty i przedziały czasowe zmian, obsada, przekazanie pracy między zmianami i dostępność sprzętu przez noc | Dodatkowe koszty pracy, mediów i sprzątania |
| Miesiarka | Model, pojemność z jednostką, przygotowanie i czyszczenie, charakterystyka partii i udokumentowany czas pracy | Sprzęt i instalacja, energia i serwis |
| Retarder | Pojemność z jednostką, przedziały zajętości, przekazanie do następnego etapu i udokumentowane okno technologiczne | Sprzęt i instalacja, prąd i serwis |
| Piec | Pojemność komory w danym przedziale, czas wypieku i przygotowania do następnego wsadu dla każdego rozpatrywanego załadunku, gotowość kolejnych etapów | Sprzęt i instalacja, energia i serwis |
| Drugi sklep | Przydział towaru do sklepu, udokumentowany czas i okno przewozu oraz zdolność sprzedaży przy danej obsadzie; bez ponownego przydzielania sztuk przeznaczonych dla pierwszego sklepu | Adaptacja lokalu, kaucja, czynsz, personel sprzedaży i przepływy pieniężne związane z przewozem |
| Wzrost B2B | Założenia co do wielkości zamówień i okien realizacji, ilości gotowe na czas, możliwości pakowania i wysyłki oraz udokumentowane warunki płatności; bez rzeczywistych zamówień | OPEX pakowania i dostaw, należności z datami oraz ewentualne nakłady |

<a id="calendar-and-settlement-contract"></a>

### Kontrakt kalendarza i rozliczeń

- KTD2 posługuje się trzema lokalnymi datami kalendarzowymi w określonej kolejności: początek oceny, początek działalności i koniec oceny. Daty przed rozpoczęciem działalności należą do okresu otwarcia; nie podaje się dla niego operacyjnego progu rentowności. Pozostałe daty przypisać do odpowiednich miesięcy kalendarzowych, zaznaczając, które miesiące objęto tylko częściowo. Przy przepływach pieniężnych porównywać same daty, bez przeliczania strefy czasowej przez przeglądarkę; dla tygodnia operacyjnego stosować istniejące kontrole znaczników czasu i dostępności. Płatność spodziewaną po zakończeniu oceny wymienić, lecz nie wliczać do przepływów w horyzoncie. Znanej niezapłaconej kwoty ani pozycji bez daty nie przedstawiać jako terminowego wpływu.
- Na potrzeby KTD6 każdy planowany dzień obsługi ma udokumentowane przyporządkowanie do zweryfikowanego dnia lub profilu z przypiętego tygodnia. Przedziały czasowe przypisywać według lokalnego dnia i godziny. Wyjątek, nieobjęty dzień, kolizja terminów w nocy lub nieuzgodnione zobowiązanie na początku bądź końcu okresu nie mogą przejąć pozytywnej oceny z innego dnia. Ilość z partii lub profilu wykorzystać tylko raz na przypisany dzień, na kolejny dzień przenosić wyłącznie jawnie uzgodnioną pozostałość, a terminy sprzedaży i wysyłki sprawdzać względem gotowości i dopuszczalnych okien. Przydział przeprowadzać niezależnie dla każdego przypadku. Brak przyporządkowania w kalendarzu pozostawia przypadek niezweryfikowany; pełne przyporządkowanie z wykazanym niedoborem ilości oznacza ocenę negatywną. Sprawdzamy pokrycie podanego harmonogramu, nie generujemy kalendarza ani nie szukamy rozwiązania harmonogramowego.
- Dla każdej pozycji memoriałowej zachować jeden źródłowy wiersz sprzedaży lub kosztu; pod nim może być dowolna liczba przypisanych płatności z datami, także zero. Rozłożenie na raty nie powiela liczby sprzedanych sztuk, przychodu należnego ani poniesionego kosztu. Wykazać znaną nierozliczoną resztę; niewyjaśniona różnica oznacza, że zależne od niej dane o gotówce są niepełne, ale znane wpływy pozostają widoczne. Odrębnie klasyfikować koszty, przesunięcia i płatności za sprzęt. Korekty lub uznania wykazywać jako oddzielnie oznaczone pozycje odwracające ze źródłem, a nie jako ujemną liczbę sprzedanych sztuk. Identyfikator bazy odniesienia stanowi niezmienne, wskazane w źródłach wejście (opis, wersja, okres i podstawa), a nie odwołanie do zmiennych danych bieżących ani domyślne pomniejszenie wyniku.
- W KTD5 moment odzyskania nakładów oznaczyć jako pierwsze przejście skumulowanego salda z wartości ujemnej do nieujemnej po ostatniej zaplanowanej płatności CAPEX w horyzoncie. Pokazać dalszy przebieg salda skumulowanego i każdy późniejszy spadek poniżej zera. To wynik dla określonej daty i horyzontu, a nie potwierdzenie trwałego zwrotu ani zapewnionego finansowania.

<a id="high-level-technical-design"></a>

### Ogólny projekt techniczny

```mermaid
flowchart TB
  UI[Chroniona przestrzeń pracy ze scenariuszami] --> SCN[Akcje SCN i wybór obsługi według wersji]
  SCN --> DB[Niezmienne rewizje, przebiegi i porównania właściciela]
  SCN --> OPS[Istniejąca ocena procesu i zapasów]
  SCN --> ECO[Ekonomia rozwoju]
  OPS --> SCN
  ECO --> SCN
  DB --> CMP[Odczyt przypiętych danych po sprawdzeniu uprawnień]
  CMP --> UI
```

```mermaid
sequenceDiagram
  actor Owner as Właściciel
  participant Action as Akcja
  participant History as Historia
  Owner->>Action: Zapisz zweryfikowany szkic z oczekiwaną rewizją
  Action->>History: Dopisz rewizję i utrwal źródła
  Owner->>Action: Przelicz dokładnie tę zapisaną rewizję
  Action->>History: Dopisz niezmienny wynik wraz z kwalifikacją
  Owner->>Action: Przypnij odrębne przebiegi
  Action->>History: Sprawdź wszystkie powiązania i zatwierdź manifest
  Owner->>Action: Otwórz ponownie według klucza porównania
  Action->>History: Ponownie sprawdź uprawnienia i odczytaj przypięte rekordy
  Action-->>Owner: To samo porównanie albo jawna informacja o niepowodzeniu
```

```mermaid
stateDiagram-v2
  state "Szkic" as Draft
  state "Zapisana rewizja" as Saved
  state "Przebieg" as Run
  state "Przypięte porównanie" as Pinned
  [*] --> Draft
  Draft --> Saved: potwierdzony zapis
  Saved --> Run: potwierdzone obliczenie
  Run --> Pinned: potwierdzone porównanie
  Run --> Draft: edycja bez zastępowania przebiegu
  Draft --> Draft: niepoprawny lub niepotwierdzony zapis
  Saved --> Saved: nieudany przebieg
  Run --> Run: nieudane porównanie
  Pinned --> Pinned: ponowne otwarcie po sprawdzeniu uprawnień
```

```mermaid
flowchart TB
  INPUT[Analiza źródeł i kalendarzy] --> OPS[Kontrola procesu i zapasów]
  INPUT --> MONEY[Przychody należne i koszty poniesione oraz rozliczenia z datami]
  OPS --> CHECK{Naruszenie ograniczenia czy brak dowodu?}
  CHECK --> QUAL[Wykonalność z uzasadnieniem dla każdego przypadku]
  MONEY --> TOTALS[Miary miesięczne i skumulowane]
  TOTALS --> BASIS{Czy granice są potwierdzone i podstawa jest wspólna?}
  BASIS --> RANGE[Zakres lub jawna przyczyna jego niedostępności]
  QUAL --> REPORT[Przypięty raport częściowy lub pełny]
  RANGE --> REPORT
```

- **Schemat trybów:** otwarcie v1 → istniejący silnik i raport otwarcia; otwarcie v2 → istniejący raport tygodnia, miesiąca i inwestycji oraz manifest v1; rozwój v3 → raport rozwoju i manifest v2. Niezgodność blokuje udostępnienie danych przed utworzeniem projekcji. F3 przyjmuje przypiętą miarę i zbiorcze dane źródłowe, a zwraca jedynie tymczasowe porównanie, bez zapisu.
- **Układ ekranów:** strona scenariusza pokazuje najpierw rodzinę wariantu i zapisaną rewizję, potem dane operacyjne i trzy podpisane panele przypadków, a na końcu wyniki przebiegu. Przypięte porównanie pokazuje najpierw dane identyfikujące warianty i ich kwalifikacje, następnie miary odpowiadających sobie przypadków, a na końcu rozwijane wiersze ze źródłami i formularz obserwacji.

<a id="sources-and-implementation-constraints"></a>

### Źródła i ograniczenia implementacyjne

- `package.json` i `docs/index.md` w docelowym drzewie roboczym opisują kod w rewizji bazowej: Next.js App Router, React 19, Payload z SQLite, Zod, TanStack Query, XState i Vitest. Starsza informacja o stosie technologicznym w `AGENTS.md` nie odpowiada manifestowi ani trasom scenariuszy. Rozszerzyć obecny kod bez migracji środowiska uruchomieniowego i bez dodawania bibliotek.
- `src/features/investment-scenarios/service.ts` waliduje dane, odczytuje publikacje, dopisuje rewizje i przebiegi oraz raportuje wynik po zatwierdzeniu transakcji. `comparison-service.ts` przyjmuje obecnie tylko silnik v2, a procedura kolekcji `scenario-comparisons` sprawdza również strukturę v1. `comparison.actions.ts` filtruje opcje v2; `components/ScenarioWorkspace.tsx` wybiera edytory v2 i identyfikatory zapisanych porównań. W każdym z tych miejsc trzeba jawnie obsłużyć rozwój; sama lista wyboru w interfejsie nie wystarczy.
- `src/features/investment-scenarios/evaluate-v2.ts` kolejno wywołuje ocenę procesu, zapasów i ECO; `comparison.ts` wykazuje różnice w danych wejściowych ze źródłami i pomija różnice liczbowe przy niezgodnych podstawach. Żaden z tych modułów nie oblicza przepływów pieniężnych rozwoju według dat. Zachować te zachowania i wykorzystać istniejące punkty integracji.
- [DEC-001](../decisions.md#dec-001) przyjęto dla mas zależnych; zachować opublikowaną precyzję. Otwarta decyzja DEC-002 nie ma zastosowania bez trwale zapisywanego strumienia zdarzeń operacyjnych. DEC-004/005 nie mają zastosowania bez uzgadniania przyjętych zamówień B2B lub zapisu ich realizacji. Interfejs i zabezpieczenia podlegają zasadom z `docs/design-system.md` i `docs/engineering-assurance.md`. Działające porównanie z TASK-INV-005 jest warunkiem wstępnym; w rewizji bazowej dostępny jest jego kod, a także [wcześniejsze dowody z testów syntetycznej bazy danych, żądań HTTP do zbudowanej aplikacji i testów w przeglądarce](../verification/mvp-two.md#pipeline-browser-result-pass). To wystarcza do zaplanowania i rozpoczęcia prac. Podczas implementacji ponownie sprawdzić dotychczasowe zachowanie przed oparciem na nim demonstracji rozwoju. Dotychczasowe dowody nie potwierdzają powodzenia zdalnego CI ani działania aktualnej kopii kodu.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-define-growth-input-and-operational-evidence"></a>

### U1. Zdefiniować dane wejściowe rozwoju i dowody operacyjne

**Cel:** Walidować dane wszystkich siedmiu rodzin wariantów i dla każdego z trzech przypadków udokumentować, w jakim zakresie spełnia warunki operacyjne.

**Wymagania:** R1, R2, R5, R6; F1; AE1.

**Zależności:** Istniejące dane wejściowe v2 dla procesu i zapasów oraz kontrakty publikacji receptur.

**Pliki:** Dodać `src/features/investment-scenarios/schema-growth.ts`, `src/features/investment-scenarios/growth-feasibility.ts`, `src/features/investment-scenarios/growth-schema.test.ts`, `src/features/investment-scenarios/growth-feasibility.test.ts`. Zapoznać się z `src/features/investment-scenarios/schema-v2.ts`, `src/features/process-execution/week.ts`, `src/features/stock-inventory/recipe-coverage.ts`.

**Sposób realizacji:** Odwzorować KTD1/2/6 oraz tabelę rodzin. Wykorzystać ograniczenia operacyjne v2 i dodać typowaną projekcję SCN dla pokrycia okresu i kalendarza oraz dowodów właściwych dla rodziny. Oddzielić niepowodzenia operacji od założeń dotyczących późniejszej wysyłki, sklepu i płatności. Jeśli kategorie wyników PRC/STK dla ponownie używanego ograniczenia nie pozwalają odróżnić naruszenia od braku danych, udostępnić w odpowiedzialnym module minimalny typowany zestaw danych pozwalający je rozróżnić. Nie wywodzić tego rozróżnienia z tłumaczonych komunikatów.

**Wzorce:** Jednostki ze wskazaniem źródła i ścisłe schematy w `schema-v2.ts`; kontrola okien czasowych w PRC i przydziały zapasów.

**Scenariusze testowe:**

- Zapisać i odczytać po jednym poprawnym szkicu każdej rodziny; zachować identyfikator, datę i kontekst źródła, trzy odrębne etykiety oraz jawnie podane zero.
- Odrzucać powielone identyfikatory przypadków lub wierszy, niemożliwe daty, nieobsługiwane jednostki, ujemne ilości i sprzeczne przydziały. Akceptować jawny brak danych o zdolności i zgłaszać go inaczej niż błąd struktury danych.
- Obejmuje AE1. Potwierdzić wykonalność wariantów dodatkowej osoby i pieca, gdy gotowe ilości pokrywają przypadek o najwyższym zapotrzebowaniu. Drugi sklep bez danych o limicie sprzedaży przy danej obsadzie pozostaje niezweryfikowany mimo dodatniego salda. Podwójny przydział gotowego zapasu daje negatywny wynik dla przypadku, którego dotyczy.
- Obejmuje SCN-AC-005. Przy kopiowaniu czasu 30 minut z warunków „20 kg, dwie osoby, miesiarka X” do warunków „jedna osoba, miesiarka Y” wymagać jawnego oszacowania ze źródłem lub oznaczyć brak; nigdy nie skalować czasu automatycznie.

**Weryfikacja:** Dla każdej rodziny dane przechodzą przez granicę modułu i wracają bez zmian, a brak dowodu nigdy nie staje się potwierdzeniem wykonalności.

<a id="u2-calculate-and-qualify-growth-economics"></a>

### U2. Obliczyć wyniki ekonomiczne rozwoju i określić ich miarodajność

**Cel:** Uzyskać odtwarzalne, powiązane ze źródłami wyniki finansowe, zakresy niepewności i porównania z późniejszymi obserwacjami.

**Wymagania:** R3–R5; F3; AE2.

**Zależności:** U1.

**Pliki:** Dodać `src/features/economics-investment/growth.ts`, `src/features/economics-investment/growth.test.ts`. Wykorzystać `src/features/economics-investment/money.ts`, `src/features/economics-investment/evaluate.ts`, `src/features/economics-investment/month.ts`.

**Sposób realizacji:** Wdrożyć KTD2/3/5/7 jako obliczenia bez efektów ubocznych w ECO. Z każdym wynikiem zwracać jego kwalifikację i identyfikatory odpowiednich danych wejściowych. Za alokacje i mianowniki dla danej podstawy wejściowej nadal odpowiada istniejąca ocena ECO. Jawnie dostosować koszty rozwoju, zamiast przenosić sumę z nieporównywalnego tygodnia. Włączać do raportu po jednym przypadku; zakres wynikający z założeń obliczać dopiero po uzgodnieniu podstaw przypadków.

**Wzorce:** Funkcje ECO do dokładnych obliczeń na liczbach wymiernych oraz wyniki z kwalifikacją; bez wyników generowanych przez LLM, powielania ekonomii w SCN i obliczeń po stronie klienta.

**Scenariusze testowe:**

- Obejmuje AE2. Sprawdzić wszystkie trzy wartości miesięczne, przypisanie CAPEX do okresu otwarcia, końcowe salda skumulowane, próg i zakresy wynikające wyłącznie z założeń. Usunąć źródło czynnika w przypadku optymistycznym; zachować pozostałe policzalne wyniki bez wyznaczania zakresu.
- Faktura na 1 000 PLN za sprzedaż w miesiącu 1, z płatnościami 400 PLN w miesiącu 1 i 600 PLN w miesiącu 3, daje jednokrotnie przychód 1 000 PLN i dwa odrębne wpływy. Przenieść drugą płatność poza horyzont; wykazać ją, ale nie wliczać do miesiąca 3. Usunąć jej datę; zachować znany wpływ 400 PLN, lecz pozostawić zależną od niej sumę niezweryfikowaną. Sprzęt i niezależne od niego odtworzenie zapasu policzyć po jednym razie; nie podawać progu operacyjnego dla okresu otwarcia. Sprawdzić bilansowanie zdarzeń tego samego dnia oraz zwrot po ostatniej płatności CAPEX w horyzoncie.
- Obejmuje ECO-AC-001/003/006/008. Trzydzieści minut pracy po 60 PLN/h w podziale 50/50 daje koszt naliczony raz: 15 + 15 PLN; brak przydziału pracy jest zgłaszany jako luka. Znane dane 200/60/40/50 dają na wskazanej podstawie marżę brutto 140, wkład 100 i wynik operacyjny 50. Zachować niezależnie ustalone saldo gotówki 50 PLN z różnicy 180−130. Brak czynszu, podatku lub obciążeń właściciela blokuje zależne wnioski o kwocie netto; 10 kg WIP i niepełne odtworzenie zapasu nie pozwalają potwierdzić powtarzalności. Udokumentować i uwzględnić jednokrotnie odtworzenie 4 kg z zewnątrz oraz koszt przygotowania 36 PLN; kwalifikację można zmienić dopiero po ustaleniu terminów i pozostałych kosztów.
- Sprawdzić koszty wyłącznie stałe i mieszane, marżę zerową i niedodatnią, brak podstawy oraz przypadki graniczne dokładnego zaokrąglania. Nie podawać wskaźników dla zerowego lub nieznanego mianownika. Jeśli wynik bazowy wypada poza parą przypadków oznaczonych jako skrajne, nadal uwzględniać go przy wyznaczaniu minimum i maksimum ze wszystkich trzech.
- Późniejszy syntetyczny wynik 1 500 PLN na tej samej podstawie w porównaniu z zapisanym wynikiem bazowym 2 000 PLN daje różnicę −500 PLN i mieści się w zakresie 1 000–3 000 PLN. Inny okres, inna podstawa lub data sprzed okresu wykluczają porównanie. Obserwacja syntetyczna zachowuje oznaczenie danych syntetycznych.

**Weryfikacja:** Dla wzorcowych przykładów liczbowych i przypadków granicznych sprawdzić zarówno wartości, jak i ich zakres oraz kwalifikację.

<a id="u3-save-run-and-pin-growth-history-without-changing-opening-history"></a>

### U3. Zapisywać i przeliczać warianty rozwoju oraz przypinać ich historię bez zmiany historii otwarcia

**Cel:** Zastosować do nowej wersji wyniku te same ograniczenia dostępu właściciela i ten sam protokół odtwarzania.

**Wymagania:** R1, R2, R4, R6, R7; F1–F3; AE3.

**Zależności:** U1, U2 oraz istniejąca ścieżka porównania z TASK-INV-005.

**Pliki:** Zmodyfikować `src/features/investment-scenarios/versioned.ts`, `src/features/investment-scenarios/service.ts`, `src/features/investment-scenarios/scenario.actions.ts`, `src/features/investment-scenarios/comparison.ts`, `src/features/investment-scenarios/comparison-service.ts`, `src/features/investment-scenarios/comparison.actions.ts`, `src/collections/scenario-comparisons.ts`; zachować reguły z `src/collections/investment-scenarios.ts`. Dodać `src/features/investment-scenarios/evaluate-growth.ts`; rozszerzyć `src/features/investment-scenarios/versioning.test.ts`, `src/features/investment-scenarios/comparison.test.ts`, `src/tests/investment-scenarios.integration.test.ts`, `src/tests/fixtures/scenario-restore-readback.ts`.

**Kolejność prac:** Najpierw udokumentować dotychczasowe zachowanie historii v1/v2 i manifestu v1; zachować niezmienione dowody obok dowodów dla v3.

**Sposób realizacji:** Zastosować KTD1/4 łącznie do schematów usługi, akcji i procedur kolekcji. W projekcji odczytu uwzględnić wersję i rozstrzygnięcia w ustalonej kolejności. Skład porównania v3 ustalać na serwerze; nie przyjmować z przeglądarki obliczonych raportów, tożsamości, informacji o spełnieniu kryteriów ani o własności. Dostęp do F3 uzależnić od chronionego odczytu przypiętych danych i zwracać tylko wynik porównania. Błędy dopisywania, nieobsługiwane wersje i niezgodne powiązania mają blokować operację z komunikatem po polsku, bez ujawniania chronionych szczegółów. Użyć bazy SQLite po istniejących migracjach; nie zakładać potrzeby nowej migracji.

**Wzorce:** Istniejące rozwiązania: jawnie wskazany wykonawca operacji w Local API, funkcja pomocnicza do transakcji, niezmienne kolekcje i standardowa obsługa odcisków danych.

**Scenariusze testowe:**

- Obejmuje AE3. Sprawdzić zapis, ponowne otwarcie i przeliczenie dla wszystkich źródłowych danych JSON i wyników. Otworzyć przypiętą historię rozwoju po zmianie danych wejściowych; stare rekordy v1/v2 i manifest v1 po ponownym otwarciu muszą pozostać identyczne co do bajtu. Po zmianie kolejności powiązań lub naruszeniu przypiętego powiązania, skrótu bądź oznaczenia silnika odmówić udostępnienia projekcji.
- Odrzucać wybór danych innego właściciela, wybór przez osobę z niewłaściwą rolą i bezpośredni zapis. Sprawdzać uprawnienia przy każdej akcji i na każdym powiązaniu odczytywanym przez system, także przy porównaniu obserwacji. Ponowienie identycznego polecenia zwraca jeden wiersz; ponowienie ze zmianą treści powoduje konflikt. Równoległe operacje oparte na nieaktualnych rewizjach nie mogą nadpisać historii.
- Błąd przy dopisywaniu lub zatwierdzaniu transakcji nie pozostawia częściowej rewizji, przebiegu ani manifestu z tej operacji. Po nieudanym zapisie manifestu nadal można wykorzystać jawnie przygotowane przebiegi. W izolacji wykonać kopię zapasową i ją odtworzyć; odczyt w osobnym procesie ma przywrócić dokładne powiązania przypiętej historii v2 i v3 oraz potwierdzić odtworzenie wyniku polecenia. Tabele rzeczywistej działalności z wcześniej wstawionymi wierszami pozostają bez zmian.
- Pokazać razem trzy odrębne przebiegi rozwoju, nawet jeśli brakuje danych o czynszu lub technologii. Odrzucać powtórzony klucz scenariusza i łączenie otwarcia z rozwojem. Przy różnicach podatkowych, horyzontu lub bazy nie wyświetlać różnicy liczbowej, ale zachować wartości i uzasadnienie. Zmiana samego źródła ma być widoczna jako odrębna różnica.

**Weryfikacja:** Dowód z izolowanej bazy danych potwierdza zgodność wersji przy zapisie wyłącznie przez dopisywanie, możliwość odtworzenia, filtrowanie według właściciela oraz izolację zmian.

<a id="u4-add-polish-growth-editing-and-comparison-views"></a>

### U4. Dodać polskie widoki edycji i porównania wariantów rozwoju

**Cel:** Umożliwić właścicielowi przejście ścieżek F1–F3 w tej samej przestrzeni pracy, bez przedstawiania nieaktualnego przebiegu jako bieżącego.

**Wymagania:** R1–R7; F1–F3; AE1–AE3.

**Zależności:** U1–U3.

**Pliki:** Dodać `src/features/investment-scenarios/components/ScenarioGrowthInputs.tsx`, `src/features/investment-scenarios/components/ScenarioGrowthReport.tsx`, `src/features/investment-scenarios/components/ScenarioGrowthInputs.test.tsx`. W miarę potrzeb rozszerzyć `src/features/investment-scenarios/components/ScenarioWorkspace.tsx`, `src/features/investment-scenarios/components/ScenarioComparison.tsx`, `src/features/investment-scenarios/components/ScenarioWorkspace.module.css`, `src/features/investment-scenarios/components/ScenarioWorkspace.test.tsx`, `src/features/investment-scenarios/components/ScenarioComparison.test.tsx`, `src/app/(app)/investment-scenarios/page.tsx`, `src/app/(app)/investment-scenarios/[scenarioKey]/page.tsx`, `src/app/(app)/investment-scenarios/comparisons/[comparisonKey]/page.tsx`.

**Sposób realizacji:** Udostępnić osobną akcję tworzenia wariantu rozwoju z możliwością skopiowania zapisanych danych operacyjnych v2 do scenariusza z nowym kluczem. W formularzu rozwoju wykorzystać elementy formularza tygodnia, ale nie obliczenia ekonomiczne otwarcia. Trzymać się opisanego układu ekranów i KTD6. Stosować polski format dat i kwot w PLN, tekstowe oznaczenia stanu źródeł, semantyczne nagłówki tabel lub podpisane karty ułożone jedna pod drugą, unikalne identyfikatory pól, podsumowanie błędów przejmujące fokus i komunikaty przy poszczególnych polach. Zachować cykl życia XState oraz istniejącą obsługę usuwania nieaktualnego stanu po spóźnionej odpowiedzi lub odmowie dostępu, także po wygaśnięciu sesji lub wylogowaniu. Używać CSS Modules, wspólnych komponentów i tokenów oraz progów responsywności custom-media. Poza tymczasowym formularzem F3 tryb przypięty służy wyłącznie do odczytu.

**Wzorce:** Istniejące `ScenarioWorkspace`, `ScenarioComparison`, `ScenarioWeekInputs` oraz `docs/design-system.md#ui-accessibility`.

**Scenariusze testowe:**

- Dla każdej rodziny wybrać wariant, zmienić istotne ograniczenie, zapisać i ponownie otworzyć ten sam formularz z trzema etykietami przypadków i notatkami źródłowymi. Tworzenie wariantów otwarcia i podnoszenie ich wersji nadal ma być dostępne.
- Obejmuje AE1–AE3. W zapisanym porównaniu odczytać dwa wykonalne warianty i wyjaśnienie, jakich danych brakuje dla trzeciego. Klawiaturą rozwinąć źródło z datą i poszczególne przypadki; po edycji nie mogą pozostać nieaktualne etykiety. Tekstowo wskazać konflikt zapisu nieaktualnej rewizji, brak kosztu i niewystarczające dowody. Spóźniona odpowiedź o sukcesie po odmowie lub wylogowaniu nie może przywrócić poufnych danych w interfejsie.
- Na telefonie, tablecie i komputerze, także przy powiększeniu, przejść przez pola i porównania klawiaturą lub dotykiem; fokus musi być widoczny. Kontrast i znaczenie informacji mają pozostać czytelne przy ograniczonym ruchu i bez koloru. Sprawdzić czytelność wierszy z czasami i nazw oraz upewnić się, że podsumowanie potrzebne do decyzji nie jest przycięte w poziomie.

**Weryfikacja:** W zbudowanej aplikacji właściciel przechodzi chronioną ścieżkę: utworzenie → przeliczenie → przypięcie → ponowne otwarcie. Za pomocą klawiatury może sprawdzić uzasadnienia i pochodzenie danych.

<a id="u5-establish-synthetic-acceptance-and-delivery-evidence"></a>

### U5. Udokumentować odbiór na danych syntetycznych i wyniki realizacji

**Cel:** Wykazać realizację zadania w ustalonym zakresie, bez deklarowania gotowości do rzeczywistego użycia ani traktowania tego dowodu jako potwierdzenia ukończenia TASK-INV-005.

**Wymagania:** R1–R7; AE1–AE3; zgodność z kontraktem odbiorcy według AST-AC-007.

**Zależności:** U2–U4.

**Pliki:** Dodać `src/tests/fixtures/investment-growth.ts` i `docs/verification/investment-growth.md`; po uzyskaniu wyników rozszerzyć `src/tests/investment-scenarios.integration.test.ts`, `scripts/investment-scenarios-smoke.ts`, `docs/architecture/investment-scenarios.md`, `docs/index.md` oraz sekcję dowodów w `docs/projects/investment-scenarios.md`.

**Sposób realizacji:** Przygotować opisane niżej dane testowe na podstawie istniejących wzorców syntetycznych receptur i publikacji, procesów, zapasów, właścicieli i odtwarzania. Prowadzić tabelę ryzyk i dowodów ASS dla kwot handlowych, własności scenariuszy i publikacji, ponawiania operacji i minimalizacji danych osobowych. Powiązać konkretne REQ/AC zadania z wynikami, SHA i środowiskiem. Udokumentować, że w razie niedostępności nie wolno już traktować ostatniego wyniku jako bieżącego; zachować dokładne dowody dostarczone wraz z rozwiązaniem i określić granicę wycofania zmian. Używać materiałów oczyszczonych z danych wrażliwych, bez rzeczywistych ofert cenowych, danych uwierzytelniających ani tożsamości.

**Scenariusze testowe:**

- Obejmuje AE1/AE2. W zbudowanej aplikacji z jednorazową bazą SQLite utworzyć i ponownie otworzyć trzy warianty rozwoju, przeliczyć każdy z nich, zapisać i przypiąć porównanie, a następnie otworzyć je po utworzeniu nowej rewizji danych wejściowych. Sprawdzić wykonalność A i B w warunkach testu, jawne oznaczenie C jako niezweryfikowanego, zgodność wartości liczbowych B ze wzorcem i widoczność wszystkich różnic między źródłami. Osobno sprawdzić parę A/miesiarka przez projekcję odczytu, bez implementacji AST.
- Obejmuje AE3. Sprawdzić dostęp dla uprawnionej roli oraz próby dostępu anonimowego, z niewłaściwą rolą i przez innego właściciela. Na niepustej syntetycznej bazie odniesienia potwierdzić zachowanie przypiętych porównań MVP-2 i izolację danych rzeczywistej działalności; przed uznaniem możliwości odtworzenia za udowodnioną sprawdzić odczyt odtworzonych danych.

**Weryfikacja:** Dołączyć faktycznie uzyskane dowody z testów integracyjnych, podstawowego testu zbudowanej aplikacji i testów w przeglądarce, oddzielając je od planowanych kontroli i zgód na rzeczywiste użycie.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacyjny

<a id="synthetic-evidence-design"></a>

### Projekt weryfikacji na danych syntetycznych

Jako przykład przyjąć I kwartał 2027 r. CAPEX z datą 2026-12-31 przypisać do jawnie wyodrębnionego okresu otwarcia, a przepływy pieniężne od stycznia do marca podać za miesiące kalendarzowe. W kalendarzu źródłowym wymienić po 20 wybranych dni obsługi na miesiąc zamiast stosować ogólny mnożnik czterotygodniowy. Wszystkie poniższe wartości to **syntetyczne założenia dotyczące danych wejściowych**, a nie zaobserwowane ceny, wydajność, zamówienia czy popyt. Udostępnić do wglądu źródła danych liczbowych i opisowych (np. `SYN-A-CREW-v1`, `SYN-B-OVEN-v1`, `SYN-B-QUOTE-v1`, `SYN-Q1-SALES-v1`, `SYN-Q1-WIP-v1`) z utrwalonymi datami, wersjami receptur, wielkością załadunku, obsadą i warunkami. Zgodnie z KTD2 podać źródła ilości i cen właściwych dla przypadku oraz jawnych, potwierdzonych wartości zerowych.

| Wariant | Oczekiwany wynik operacyjny | Dane finansowe i oczekiwany wynik |
|---|---|---|
| A · Dodatkowa osoba | W syntetycznym grafiku uwzględnić drugiego wykwalifikowanego piekarza. Każdego wybranego dnia można przygotować 25 sztuk: dwa wsady po 12 i 13 sztuk, sprawdzone terminy mieszania i gotowości, rozłączne przedziały korzystania ze wspólnego pieca, 40 min przygotowania rozdzielonego między role oraz udokumentowane okno sprzedaży. Przypadek szczytowy, 25 sztuk dziennie, mieści się w tych granicach. | Jawny CAPEX 0 PLN. Wpływy miesięczne: 20/22/25 sztuk dziennie × 20 dni × 20 PLN = 8 000/8 800/10 000 PLN. Stały OPEX 9 000 PLN uwzględnia koszt dodatkowej roli jeden raz. Miesięczne saldo gotówki −1 000/−200/+1 000 PLN; próg 9 000 PLN. Wariant A jest wykonalny mimo ujemnego salda w przypadku bazowym. |
| B · Piec | Dodatkowa komora w danych syntetycznych obsługuje odrębne gotowe partie po 15+15 sztuk dziennie. Zweryfikowano przedziały zajętości komory, dostępność załogi, okna technologiczne i dostępność na czas zapasu do sprzedaży. Średnią szczytową 27,5 sztuki dziennie rozłożyć na dni z całkowitą liczbą sztuk (dziesięć × 27 i dziesięć × 28), poniżej dziennego limitu. | CAPEX na sprzęt w okresie otwarcia: 12 000 PLN. Miesięcznie 450/500/550 sprzedanych sztuk × 20 PLN; przychód należny i płatność w tym samym miesiącu, stały OPEX 8 000 PLN płatny na koniec miesiąca. Odtworzyć wyniki AE2 i wykazać brak zwrotu nakładów w ujęciu skumulowanym do końca horyzontu. |
| C · Drugi sklep | Źródło określa planowane ilości do przewozu i ilości gotowe, lecz jawnie wskazuje brak danych o zdolności sprzedaży przy danej obsadzie i dopuszczalnym oknie przewozu. Przy tych brakach nie można potwierdzić wykonalności według KTD6. | Udokumentować wydatki na adaptację lokalu i przewóz, a czynsz pozostawić nieznany. Pokazać znane pozycje i wskazać wyniki, których nie można wyznaczyć z powodu braków. Zachować C w porównaniu A/B/C, ale jako wykonalne policzyć tylko A/B. |

W A i B przyjąć przykładowe daty rozliczeń wpływów i znanych kosztów na koniec miesiąca. Jawnie podać znany zerowy lub minimalny wpływ początkowej produkcji w toku, dokumentując odtworzenie zapasu i sposób ujęcia pracy poza tygodniem. Przyjąć tę samą bazę dla zmian przyrostowych i tę samą podstawę podatkową oraz udokumentować pokrycie każdego dnia. Do osobnego przykładu zgodności z AST przypiąć wariant testowy miesiarki, który przechodzi kontrole; podać jej pojemność, dane o instalacji i kosztach oraz uwarunkowania czasowe partii. W teście regresji przepływów według dat przesunąć jeden wpływ B poza miesiąc uzyskania przychodu, bez zmiany kwoty memoriałowej. W teście regresji porównania z późniejszą obserwacją użyć syntetycznej wartości zbiorczej z U2. Brak późniejszych rzeczywistych pomiarów ogranicza możliwość wydania i zakres dowodów, a nie oznacza niepowodzenia ścieżki syntetycznej.

<a id="future-checks"></a>

### Zaplanowane kontrole

- Wykonać kontrole z manifestu repozytorium: instalacja zależności zgodnie z plikiem blokady wersji, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build` i `npm run security`. `npm run test:scenarios` uruchamia testy scenariuszy w SQLite; `npm run test:scenarios:production` wykonuje po zbudowaniu aplikacji podstawowy test z uwierzytelnieniem. Korzystać z jawnie wskazanych jednorazowych środowisk testowych zgodnie z `docs/architecture/investment-scenarios.md`; upewnić się, że nie dochodzi do niejawnego wyboru środowiska domyślnego ani resetu. W ramach opracowania tego planu nie wykonano żadnego testu.
- Zebrać dowody z przeglądarki dla F1–F3 i scenariuszy interfejsu w U4. Podstawowy test zbudowanej aplikacji, testy SQLite i testy w przeglądarce dostarczają odrębnych dowodów. W `docs/verification/investment-growth.md` zapisać dokładny SHA, datę, środowisko oraz polecenie i wynik; uwzględnić pominięte kontrole i nieudane przebiegi. Jako warunek wstępny sprawdzić faktyczne działanie istniejącego porównania z TASK-INV-005, a nie historyczne metadane o ukończeniu zadania.
- Zapewnienie jakości i bezpieczeństwa: właściciel z rolą administratora może edytować, przeliczać, przypinać i odczytywać własne dane; inni użytkownicy nie mogą ich odczytywać ani niczego do nich dopisywać. Akcje z przeglądarki i żądania REST pozostają niezaufane. Wykonawca funkcji odpowiada za dowody z testów regresji dotyczące wykonawcy operacji i jego tożsamości, walidacji oraz integralności. Operator repozytorium odpowiada za kopie zapasowe i odtwarzanie oraz potwierdza środowiska docelowe. Osoba odpowiedzialna za stronę biznesową i wydanie ocenia dane z rzeczywistego użycia i zatwierdza wydanie. Ryzyko nieaktualnego stanu klienta lub niejednoznacznego zatwierdzenia transakcji sprawdzić przez ponowienie operacji w U3, niezgodność źródła i odcisku — przez odtworzenie i odczyt w U3, a ujawnienie danych — przez testy odmowy w U3/U4 i kontrolę logów oczyszczonych z danych wrażliwych. Przeanalizować te ryzyka podczas implementacji i ponownie przed każdym wydaniem do pracy na rzeczywistych danych. Nie ustalać RPO/RTO ani zasad przechowywania danych osobowych na podstawie danych testowych.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Wszystkie wyniki weryfikacji U1–U5 mają dowody; R1–R7 i obowiązujące kryteria akceptacji TASK-INV-006 mają odniesienia do faktycznie przeprowadzonych kontroli. Na pełnej ścieżce można zademonstrować formularz dla siedmiu rodzin, dwa warianty o potwierdzonej wykonalności, widoczny trzeci wariant, obliczenia dla trzech przypadków i ograniczenie dotyczące późniejszej obserwacji.
- Dotychczasowa historia otwarcia i porównania pozostały nienaruszone. W środowiskach syntetycznych zweryfikowano izolację, odmowy dostępu, idempotencję, dokładne odtworzenie obliczeń z danych źródłowych oraz niezależne odtworzenie z kopii. Usunąć pozostałości porzuconych prób i materiały tymczasowe. Nie dodawać pakietów ani nie migrować rekordów historycznych bez nowej, udokumentowanej potrzeby.
- Wymagane kontrole CI muszą zakończyć się powodzeniem przed scaleniem, za które odpowiada zlecający. Warunki P0 dla rzeczywistych kont i danych, właściwe warunki P1/P2 oraz późniejszy pomiar wykonania na tej samej podstawie pozostają odrębne od wyniku syntetycznego. Dopóki odpowiednie warunki nie zostaną spełnione, nie deklarować trafności empirycznej, rzeczywistej zdolności produkcyjnej, zgody organu regulacyjnego ani gotowości do pracy na rzeczywistych danych.
