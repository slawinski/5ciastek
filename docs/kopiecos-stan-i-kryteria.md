# KopiecOS — stan projektu i kryteria oceny

[KopiecOS — opis projektu](../README.md)

Materiał do przeglądu z właścicielem piekarni, osobą odpowiedzialną za finanse i osobami oceniającymi inwestycję. Wyjaśnia, co można zaprezentować na danych testowych, jakie dane trzeba zebrać w praktyce i jakie decyzje poprzedzają uznanie każdego etapu. Przykłady obliczeń są ilustracjami, chyba że wskazano konkretny wynik testu aplikacji.

## Co już sprawdzono w aplikacji

Poniższe wyniki pochodzą z udokumentowanych prób z 25–27 listopada 2026 r. na danych syntetycznych. Nie oznaczają dopuszczenia aplikacji do pracy na rzeczywistych danych ani potwierdzenia któregokolwiek etapu firmy.

| Obszar | Co zaobserwowano | Czego trzeba dowieść osobno |
|---|---|---|
| Receptury | Sprawdzono publikację, historię i przeliczanie ilości. Zapisany scenariusz korzysta z konkretnej publikacji; późniejsza zmiana receptury nie zmienia wcześniejszego wyniku. | Zgodności użytej receptury, uzysku i czasu pracy z warunkami planowanego zakładu. |
| Dzień produkcji | Dwa wyroby dzielą piec. Druga partia czeka 15 minut i kończy wypiek o 06:50. W testowym rachunku po kosztach dnia i sprzedawcy pozostało 56 zł przed pokryciem obciążeń i celu dochodowego właściciela. | Wydajności docelowej obsady i urządzeń, jakości po oczekiwaniu oraz rzeczywistej sprzedaży. |
| Tydzień z pracą nocną | Zapisano, przeliczono i ponownie otwarto tydzień z dwiema pozycjami asortymentu oraz operacją trwającą od niedzieli 22:00 do poniedziałku 06:00. Raport zachował 480 minut historii i osobną ocenę pokrycia zapasu. | Zgodności kalendarza i przejść między dniami z tygodniem, na którym ma się oprzeć rzeczywista decyzja. |
| Miesiąc i porównanie | **Sprawdzone na danych syntetycznych:** [próba w przeglądarce](verification/mvp-two.md#observed-browser-evidence) odtworzyła **60 miesięcy prostego zwrotu** w jednym wariancie i **niezweryfikowany zwrot z powodu braku czynszu** w drugim. Po edycji kalendarza poprzedni wynik oznaczono jako odnoszący się do wcześniejszych danych. Można było wrócić do wcześniejszej wersji i ponownie przeliczyć warianty. | Pełności kosztów, warunków powtarzania miesiąca, rzeczywistych kwot i popytu. Test nie jest oceną lokalu ani decyzją inwestycyjną. |

Codzienne operacje piekarni, automatyczna obserwacja, sprzedaż technologii i jej adaptacja do innej branży mają odrębne warunki oceny. Wyniki scenariuszy inwestycyjnych ich nie potwierdzają.

## Dane potrzebne do pierwszej oceny otwarcia

| Dane | Od kogo i w jakiej postaci | Co zmienia brak danych |
|---|---|---|
| Menu, ilości i terminy | Właściciel określa wyroby, dni oferty, godziny gotowości oraz przewidywany udział poszczególnych wyrobów w sprzedaży. | Brak terminu utrudnia sprawdzenie, czy wyrób trafi na półkę, kiedy będzie potrzebny. Brak udziałów ogranicza ocenę wymaganego poziomu sprzedaży przy wielu wyrobach. |
| Receptury, uzysk i czas operacji | Piekarz podaje wersję receptury, wielkość partii, ilość gotowego wyrobu, straty, czas aktywnej pracy, czas bez udziału człowieka i dopuszczalne oczekiwanie półproduktów. | Można obliczyć zajęcie urządzenia dla znanej kolejności, a jednocześnie pozostawić wykonalność technologiczną otwartą, jeśli brakuje dopuszczalnego czasu oczekiwania. |
| Obsada i zasoby | Właściciel podaje dostępność i preferowany limit godzin, osobno dla piekarza i sprzedawcy, oraz pojemność urządzeń. Oznacza pracę poza wypiekiem, np. pakowanie i sprzątanie. | Wolny piec nie oznacza dostępnego piekarza. Brak pomiaru pracy poza wypiekiem nie pozwala liczyć jej jako zera. |
| Ceny, koszty, obciążenia i nakład | Właściciel z osobą odpowiedzialną za finanse zbierają ceny i założenia sprzedaży, oferty dostawców i najmu, koszty ludzi i mediów, podstawę rozliczenia dochodu właściciela oraz kwoty na start. | Brak istotnego kosztu pozostawia zależny wynik finansowy niezweryfikowany. Ocena harmonogramu może zachować ważność. |
| Kalendarz i zapas | Piekarz i osoba odpowiedzialna za finanse opisują dni wypieku i handlu, wejściowy stan surowców i półproduktów oraz pracę i wydatki potrzebne do ich odtworzenia. | Można otrzymać wynik tygodnia, ale bez tej podstawy nie można potwierdzić powtarzalnej nadwyżki ani zwrotu. |

Dla każdej wartości warto zachować źródło, datę, jednostkę i warunki pomiaru. Przykład: „30 minut wypieku partii 20 sztuk, pomiar z pieca A” nie jest pomiarem czasu nowego pieca B. Jeżeli przyjęto ten sam czas dla B, wariant powinien pokazać go jako estymację. Zgodność z rynkiem również sprawdza się osobno: cena od konkurenta i liczba wyrobów gotowych na czas nie dowodzą, że klienci kupią zaplanowaną liczbę sztuk.

[Próby inspirowane doświadczeniami piekarzy](kopczyk-evidence.md) rozwijają tę listę o porównania czasu pracy, menu, sprzedaży i zakupu sprzętu.

## Próba porównawcza: ile zmienia wyższy najem?

**Pytanie:** czy dopłata za lokal zostawia dość nadwyżki, aby uzasadnić nakład? W tej próbie zmienia się wyłącznie powtarzalny koszt najmu. Jeżeli droższy lokal wymaga też innej kaucji albo wpływa na sprzedaż, to osobne, jawne zmiany w następnym porównaniu.

1. **Ustalić podstawę.** Właściciel opisuje menu, kalendarz, godziny piekarza i sprzedawcy, źródła cen i nakłady. Osoba odpowiedzialna za finanse sprawdza koszty, uzupełnienie początkowych zapasów i półproduktów oraz obciążenia właściciela. W planie produktu punktem odniesienia jest cel **6 000 zł netto miesięcznie** przy jawnych założeniach podatkowych i składkowych. Nie jest to automatyczny warunek osiągnięcia Kopca.
2. **Zapisać bazę i przeliczyć alternatywę.** Wybrać wersję danych przed zmianą i pozostawić jej wynik do późniejszego odtworzenia. Przy porównywalnym kalendarzu, popycie, cenach i obsadzie wyższy czynsz zmniejsza miesięczną nadwyżkę o różnicę w wydatkach. Sprawdzić również przypadek, w którym koszt najmu nie został podany.
3. **Sprawdzić rachunek niezależnie od aplikacji.** W poniższej ilustracji nakład wynosi **120 000 zł** w każdym wariancie. Nadwyżka jest liczona po zapewnieniu dochodu właściciela. Poza brakującym najmem w ostatnim wariancie pozostałe podstawy rachunku przyjęto jako kompletne i porównywalne.

| Wariant | Nadwyżka miesięczna | Prosty zwrot | Wniosek |
|---|---:|---:|---|
| Bazowy | 2 000 zł | 60 miesięcy | Wynik dotyczy powtarzalnego miesiąca przy podanych założeniach. |
| Najem droższy o 1 000 zł miesięcznie | 1 000 zł | 120 miesięcy | Sama dopłata za najem podwaja czas prostego zwrotu. |
| Najem droższy o 2 000 zł miesięcznie | 0 zł | Brak skończonego zwrotu | Nie ma nadwyżki, która mogłaby odtworzyć nakład. |
| Najem nieznany | Niezweryfikowana | Niezweryfikowany | Trzeba uzyskać ofertę. Wniosek o zdolności produkcyjnej może nadal być użyteczny. |

4. **Zapisać decyzję i jej warunki.** Raport powinien zawierać użyte wersje danych, pochodzenie kwot, założenia wspólne, istotne różnice i brakujące pomiary. Popyt, warunki lokalu, rozruch, sezonowość i szczegółowy harmonogram finansowania wymagają osobnego sprawdzenia. Krótszy zwrot w modelu nie rozstrzyga tych kwestii.

## Zakres funkcji wspierających decyzje

Funkcje spoza pierwszych scenariuszy inwestycyjnych można dobierać do rzeczywistych potrzeb piekarni. Każdy przyrost powinien mieć wskazaną decyzję, źródło danych i miarę efektu. Na przykład prognozę ocenia się na późniejszej sprzedaży, a usprawnienie pracy na porównywalnym nakładzie czasu i kosztach.

| Obszar | Dane i działanie | Wynik i granica odpowiedzialności |
|---|---|---|
| Receptury i kalkulacja partii | Uprawniona osoba publikuje skład i proces. Piekarz dobiera wielkość partii i odczytuje potrzebne masy. | Historia pozostaje odtwarzalna. Brak składu zakwasu pozostaje widoczny; uzupełnienia w nowej wersji nie przepisują starej. |
| Plan produkcji i grafik | Produkcja planuje ilości i terminy; osoba odpowiedzialna za obsadę zestawia plan z dostępnością, w tym pracą równoległą. | Widać konflikty i zatwierdzoną podstawę planu. Grafik, rzeczywista obecność i czas pracy przypisany do operacji to osobne zapisy. |
| Partie i zapas | Zespół zapisuje ilości, transfery, odpady i stan zapasu; przy wyborze partii surowca bierze pod uwagę termin przydatności. | Rozliczenie zachowuje pochodzenie ilości. Projekt uzupełnienia zapasu wynika z planu; zakupy wymagają akceptacji. |
| Sprzedaż, zwroty, popyt | Sprzedawca rejestruje transakcje, zwroty i niedostępność. Propozycję wypieku opiera się na historii z rozróżnieniem tych okresów. | Prognozę porównuje się najpierw z prostą metodą bazową. Bardziej złożona metoda ma sens, jeśli daje zmierzoną przewagę. |
| Harmonogram i wykorzystanie zasobów | Dla zadanych ograniczeń można szukać lepszej kolejności operacji oraz porównać obciążenie osób i urządzeń. | Propozycja pokazuje konflikty i wymaga akceptacji. Ocena jednej zadanej kolejności w Kopczyku nie wymaga takiego optymalizatora. |
| Fermentacja i jakość | Historia partii i warunków służy do oceny fermentacji. Monitorowanie jakości może zacząć się od jednego krytycznego urządzenia oraz zapisu alarmów, usterek i reakcji. | Wynik modelu ma pokazać niepewność. Piekarz ocenia przydatność półproduktu; alarm lub analiza obrazu nie zatwierdzają wyrobu. |
| Zamówienia od firm | Zamówienie może zacząć się od formularza lub e-maila i ręcznej weryfikacji. Docelowy przepływ obejmuje historię, produkcję, wydanie i dokumenty. | To kanał sprzedaży wyrobów piekarni. Decyzja o zwiększeniu hurtu wymaga uwzględnienia zdolności produkcyjnej oraz wpływu na detal i gotówkę. |
| Kopiec Intelligence | Pulpit ma zestawiać sprzedaż, odpady, niedostępność, wkład, czas pracy i wykorzystanie zasobów. Odpowiedź ma podawać okres, źródła, ograniczenia i podstawę obliczenia. | Plan, wykonanie i scenariusz pozostają rozróżnione. Odpowiedź asystenta nie zmienia cennika, zamówienia ani harmonogramu. Wartość ocenia się przez poprawność, koszt utrzymania i zmierzoną oszczędność czasu. |

## Warunki oceny etapów i decyzje do podjęcia

Poniższe zestawienie służy do przeglądu projektu. Obowiązkowe dowody i przykłady ich oceny opisują [szczegółowe warunki uznania etapów](company-milestones.md).

| Etap | Co zatwierdzić przed okresem oceny | Jaki materiał przejrzeć | Kiedy dowód nie wystarcza |
|---|---|---|---|
| Kopczyk | Reprezentatywny przypadek, wariant bazowy i alternatywę, lokalne źródła oraz zakres kalendarza i rachunku. | Zapisane wersje wejść i wyników, niezależne przeliczenie, wyjaśnienie ograniczeń i scenariusz z istotnym brakiem danych. | Demonstracja na danych przykładowych pokazuje metodę. Nie uprawnia do inwestycji w lokal. Negatywna ocena poprawnie rozpoznanego wariantu może potwierdzić, że metoda działa. |
| Kopiec | Okres, definicję samodzielności i płynności, wartość pracy właściciela oraz metodę rozdzielenia kosztów piekarni, badań i rozwoju technologii oraz wspólnych kosztów firmy. | Plan i wykonanie z rzeczywistej produkcji, dane sprzedaży i zapasu, wynik uzgodniony z finansami oraz wyjaśnienie różnic. Ręczne dane ze źródłem są dopuszczalne. | Jeden dobry tydzień nie dowodzi powtarzalności. Nieopłacona praca właściciela ani dopłata do bieżących strat nie mogą zastępować wyniku zakładu. |
| Kurhan | Wymagane fakty i źródła z całego uzgodnionego przebiegu, niezależny sposób pomiaru, okres i progi kompletności, poprawności, opóźnienia oraz interwencji. | Porównanie z niezależnym zapisem, odtworzenie przebiegu, raport braków i odzyskania danych po awarii. | Pomiar tylko najłatwiejszej do obserwacji operacji lub konieczność potwierdzenia każdej partii ręcznie nie potwierdzają etapu. |
| Kofun | Segment, problem klienta, oczekiwany efekt, liczbę niezależnych wdrożeń i okres utrzymania, zasady cenowe i odpowiedzialność za sprzęt oraz obsługę. | Płatności, rzeczywiste korzystanie, efekt u nabywcy, porównywalne koszty i wdrożenie wykonane bez stałego udziału założyciela. | Własne lokale i kilka placówek tego samego nabywcy nie potwierdzają równoważnej liczby niezależnych decyzji zakupowych. |
| Kaldera | Pierwszy rynek poza piekarnictwem, problem, oczekiwany stopień ponownego użycia i granicę akceptowalnego kosztu adaptacji. | Płatne użycie u niezależnych klientów, koszt kolejnych wdrożeń i utrzymania, opis wspólnego rdzenia i nowych reguł. | Nowy asortyment tej samej piekarni lub sam pokaz nie potwierdzają zastosowania w innej branży. |

### Jak zapisać decyzję

Przed próbą trzeba wskazać decydenta i osobę, która sprawdzi dowody. Ocena powinna podać zakres i okres, zatwierdzone wcześniej kryteria, źródła oraz wynik każdego obowiązkowego warunku. Decydent zapisuje datowany wniosek: uznanie etapu, kolejna próba, zmiana zakresu albo wstrzymanie inwestycji. Zmiana kryteriów wymaga osobnej oceny. Pierwsze decyzje to wybór reprezentatywnego wariantu otwarcia oraz ustalenie, jak mierzyć samodzielność ekonomiczną działającej piekarni.

## Słownik finansowy i operacyjny

| Pojęcie | Znaczenie w dokumentacji |
|---|---|
| **Przychód i wkład** | Przychód dotyczy sprzedaży. Wkład, czyli marża kontrybucyjna, to przychód po wskazanych kosztach zmiennych; służy do pokrycia pozostałych kosztów i celu właściciela. |
| **Wynik i nadwyżka gotówkowa** | Wynik pokazuje przychody i koszty dla określonej podstawy. Nadwyżka gotówkowa wynika z wpływów i wydatków: sprzedaż z odroczoną płatnością i odnowienie zapasu mogą sprawić, że obie liczby są różne. |
| **Nakład i prosty zwrot** | Nakład to środki potrzebne na start. Prosty zwrot dzieli go przez dodatnią miesięczną nadwyżkę po zapewnieniu dochodu właściciela, jeśli podstawy powtarzalności potwierdzono. To przybliżony okres, który nie uwzględnia szczegółowego harmonogramu finansowania. |
| **Zapas i produkcja w toku** | Surowiec, gotowy wyrób i półprodukt w trakcie procesu mają inne znaczenie w bilansie. Dodatni tydzień może wykorzystać zapas lub wstępnie przygotowane półprodukty i wymagać dodatkowej pracy, aby odtworzyć je przed następnym cyklem. |
| **Zdolność i popyt** | Zdolność to ilość możliwa do dostarczenia w zadanych terminach. Popyt dotyczy zakupów, jakie klienci chcą zrealizować. Bada się je osobno, a niedostępność ogranicza to, co można wywnioskować z samej sprzedaży. |
| **Dane zmierzone, szacowane i brakujące** | Pomiar ma źródło, datę, jednostkę i kontekst. Estymacja wskazuje przyjętą podstawę. Brak danych nie jest ani zerem, ani dowodem, że dany wariant jest niewykonalny. |
