# KopiecOS

KopiecOS ma pomóc właścicielowi małej piekarni odpowiedzieć na dwa pytania: **czy warto otworzyć zakład i na jakich warunkach?** A po otwarciu: **czy sprzedaż wystarcza na utrzymanie piekarni, w tym na wynagrodzenie pracy właściciela?**

## Od czego zacząć?

| Chcę… | Pierwszy dokument | Dokąd dalej |
|---|---|---|
| Zdecydować, czy podpisać najem lub kupić piec | [Karta wariantu otwarcia](docs/business/investment-case.md) — wpisz najbliższy wydatek, termin decyzji i koszt wycofania się. | [Warunki decyzji przed najmem](docs/company-milestones.md#przed-najmem-lub-zakupem-sprzętu) i [propozycje prób ceny, menu, czasu i sprzętu](docs/kopczyk-evidence.md). |
| Zrozumieć kierunek firmy | [Mapa projektu poniżej](#mapa-projektu) — pięć decyzji od oceny inwestycji po sprzedaż technologii. | [Roadmapa firmy](docs/company-roadmap.md) i [kryteria uznania każdego kamienia](docs/company-milestones.md). |
| Ocenić projekt jako finansujący | [Podsumowanie audytu](docs/audit/2026-12-08-kopiec/00-executive-summary.md) — werdykt i spis wszystkich raportów. | [Rachunki i brakujący model rozruchu](docs/audit/2026-12-08-kopiec/04-financial-and-operational-validation.md), [zgodność i finansowanie](docs/audit/2026-12-08-kopiec/06-compliance-and-funding-readiness.md) oraz [odbiór raportu](docs/audit/2026-12-08-kopiec/odbior-rewizji-2.md). |
| Sprawdzić, co można już pokazać w aplikacji | [Przewodnik po modułach](#przewodnik-po-modułach) — od zadania do odpowiedniego raportu. | [Indeks techniczny](docs/index.md) podaje ścieżki ekranów i sposób odtworzenia prób. |
| Rozwijać konkretną funkcję | [Plan produktu](docs/product-plan.md) → [rejestr zadań](docs/projects/README.md) → [specyfikacje](docs/specs/README.md). | [Uruchomienie lokalne](#uruchomienie-lokalne), [decyzje kontraktowe](docs/decisions.md) i [warunki wydania](docs/engineering-assurance.md). |

**Stan decyzji inwestycyjnej po audycie z 8 grudnia 2026 r.: HOLD.** Właściciel przyjął raport z 3 ustaleniami zamkniętymi i 10 otwartymi. Do decyzji o wydatku potrzebne są m.in. płatne zakupy klientów, pomiar pełnego tygodnia pracy, oferty dla konkretnego lokalu i prognoza najniższego salda gotówki. [Plan działań właściciela](docs/audit/2026-12-08-kopiec/12-owner-decisions-and-action-plan.md) wskazuje kolejność zbierania dowodów.

## Mapa projektu

| Etap | Główna decyzja | Co jest dowodem |
|---|---|---|
| **Kopczyk** | Otworzyć piekarnię, zmienić wariant czy odłożyć inwestycję? | Odtwarzalna ocena wykonalności i finansów, porównanie wariantów i jawna lista braków. |
| **Kopiec** | Czy piekarnia utrzymuje się z własnej działalności? | Powiązane dane z rzeczywistej pracy i sprzedaży, uzgodnione rozliczenia i uwzględniona praca właściciela. |
| **Kurhan** | Czy produkcję można wiarygodnie obserwować bez przepisywania zdarzeń? | Niezależny pomiar kompletności, poprawności i aktualności danych oraz liczby interwencji. |
| **Kofun** | Czy inne piekarnie zapłacą za technologię i czy opłaca się je obsługiwać? | Kolejni niezależni płacący klienci, trwałe korzystanie, mierzalny efekt i pełne koszty dostarczenia. |
| **Kaldera** | Czy produkt da się przenieść poza piekarnictwo? | Powtarzalne, płatne wdrożenia w wybranej branży z udokumentowanym ponownym użyciem produktu. |

Nazwy w tabeli oznaczają etapy rozwoju firmy. [Mapa rozwoju firmy](docs/company-roadmap.md) wyjaśnia, jak wyniki jednego etapu wpływają na decyzje w następnym. [Warunki uznania etapów](docs/company-milestones.md) określają, jakie dowody trzeba przedstawić i które kryteria trzeba jeszcze uzgodnić.

[Plan produktu KopiecOS](docs/product-plan.md) opisuje zakres receptur, scenariuszy inwestycyjnych i dalszych projektów dotyczących pracy piekarni. W dokumencie [Stan projektu i kryteria oceny](docs/kopiecos-stan-i-kryteria.md) można sprawdzić, co już zweryfikowano na danych testowych. Przykłady liczbowe w README nie są prognozą ani wynikami działającej piekarni.

## Kopczyk — sprawdzić plan przed otwarciem piekarni

**Decyzja:** czy przy danym lokalu, menu, wyposażeniu i obsadzie można dostarczyć na czas tyle wyrobów, ile trzeba sprzedać, żeby inwestycja miała sens? Ocenę można zacząć przed podpisaniem umowy najmu lub zakupem pieca.

1. **Zbudować wariant otwarcia.** Właściciel wybiera wersje receptur, skaluje je do planowanych partii i określa menu oraz dni produkcji i sprzedaży. Podaje czasy etapów, dostępność ludzi, pojemność urządzeń i terminy gotowości wyrobów. W wariancie odniesienia właściciel pracuje jako piekarz, a sprzedaż prowadzi osobna osoba. Ich godziny i koszty są liczone oddzielnie. Pomiary można wprowadzić ręcznie ze źródłem i kontekstem. Czas zmierzony na innym piecu jest dla nowego zakładu estymacją.
2. **Sprawdzić, czy plan jest wykonalny.** KopiecOS przelicza zadaną kolejność pracy dla kilku produktów korzystających z tych samych ludzi i urządzeń. Pokazuje, co będzie gotowe na otwarcie lub na uzgodnioną godzinę, gdzie powstaje kolejka i czy półprodukt nie czeka zbyt długo na kolejny etap. Uwzględnia pracę przez noc, jeśli przewiduje ją wariant. Przekroczony termin ujawnia problem z badaną kolejnością; inny harmonogram może dać inny wynik.
3. **Rozdzielić trzy liczby dotyczące sprzedaży.** System zestawia **ilość dostępną na czas**, **ilość, którą według założenia kupią klienci**, i **sprzedaż wymaganą**, aby pokryć koszty i osiągnąć cel dochodowy. Nadwyżka wypieku sama nie zwiększa przychodu. Jeżeli wymagana sprzedaż jest wyższa niż ilość dostępna na czas, wariant nie może dojść do celu w obecnej postaci. Jeżeli mieści się w zdolności produkcyjnej, nadal trzeba sprawdzić popyt.
4. **Policzyć wynik i prosty zwrot.** Rachunek uwzględnia ceny, surowce, straty, płace, najem i pracę właściciela. Cel dochodu netto wymaga jawnych założeń o podatkach i składkach. Zanim wynik tygodnia stanie się podstawą oceny miesiąca, trzeba sprawdzić kalendarz i koszt odtworzenia zużytego zapasu oraz półproduktów, z którymi rozpoczyna się cykl. Prosty zwrot z nakładów na wyposażenie, lokal, kaucję i zapas można potwierdzić dopiero przy dodatniej, zweryfikowanej miesięcznej nadwyżce po zapewnieniu dochodu właściciela.
5. **Zapisać i porównać alternatywę.** Właściciel może ponownie otworzyć i przeliczyć wariant, a następnie porównać go np. z droższym lokalem, węższym menu lub innym piecem. Porównanie pokazuje, co zmieniło się w założeniach, godzinach pracy, terminach i finansach. Poprzedni wynik pozostaje dostępny. Nieznany najem nie staje się kosztem zerowym: zależny od niego wniosek pozostaje niezweryfikowany.

**Jak czytać rezultat:** znana niedodatnia nadwyżka oznacza brak skończonego zwrotu; brak ważnego kosztu oznacza, że zwrotu nie da się jeszcze ocenić. Dla ilustracji: przy nakładzie 120 000 zł i zweryfikowanej nadwyżce 2 000 zł miesięcznie prosty zwrot wynosi 60 miesięcy. To przykład działania rachunku. Na danych planowanego zakładu wynikiem może być otwarcie pod określonymi warunkami, zmiana planu, dodatkowy pomiar albo decyzja o nieotwieraniu.

Przed najmem lub zakupem sprzętu właściciel uzupełnia [kartę wariantu otwarcia](docs/business/investment-case.md). W [Kopiec Intelligence](docs/architecture/kopiec-intelligence.md) administrator może przejrzeć źródła założeń dla konkretnego zapisanego przebiegu i zaplanować pomiar. Dostępny przebieg syntetyczny pokazuje metodę; lokalny pomiar pozostaje zadaniem właściciela.

### Przykład Kopczyka: dwa wypieki, jeden piec

W sprawdzonym przypadku testowym partia **20 sztuk A** zajmuje piec od **06:00 do 06:30**. Partia **12 sztuk B** jest gotowa do włożenia o **06:15**, czeka **15 minut** i kończy wypiek o **06:50**. Jeśli oba produkty mają być na półce o 06:45, plan dostarcza do tego czasu 20 sztuk A i żadnej sztuki B. Nawet przy dostępnym piecu trzeba osobno sprawdzić, czy 15 minut oczekiwania mieści się w dopuszczalnym oknie dla B. Brak danych o tym oknie pozostawia ocenę technologiczną otwartą.

Rachunek dzienny z testu to **460 zł przychodu − 224 zł kosztów zmiennych = 236 zł wkładu**. Po odjęciu **100 zł kosztów dnia** i **80 zł kosztu sprzedawcy** pozostaje **56 zł przed pokryciem obciążeń i celu dochodowego właściciela**. To inna miara niż miesięczna nadwyżka służąca do obliczenia zwrotu. Godzina 06:45 jest przykładowym terminem zastosowanym do odczytu tej kolejności.

### Przykład Kopczyka: ile trzeba sprzedać?

Załóżmy dla uproszczenia jeden wyrób po **20 zł** i **8 zł kosztu zmiennego na sprzedaną sztukę**, z uwzględnieniem założonej straty. Oznacza to **12 zł wkładu**. Jeżeli koszty okresu wraz z kwotą potrzebną na dochód i obciążenia właściciela wynoszą razem **28 800 zł**, trzeba sprzedać **2 400 sztuk**, czyli osiągnąć **48 000 zł przychodu**. Przy założeniu 4% strat trzeba wytworzyć co najmniej **2 500 sztuk**. Rozróżnienie wielkości zmienia decyzję:

| Wielkość w przykładowym miesiącu | Sztuki | Odczyt biznesowy |
|---|---:|---|
| Założona sprzedaż | 2 300 | Zakładana liczba kupionych sztuk; do sprawdzenia na rynku. |
| Ilość dostępna na czas według planu | 2 200 | Nawet przy większym popycie badany plan nie dostarczy więcej na wymagane terminy. |
| Sprzedaż wymagana | 2 400 | Przy tej cenie i kosztach planowi brakuje 200 sztuk dostępności, a założeniu sprzedaży — 100 sztuk. To dwie osobne luki, których się nie sumuje. |

**Następny krok:** porównać np. kolejność wypieków lub mniejsze menu, zanim rozważy się droższy piec. Uwolniona godzina poprawia dostępność; staje się oszczędnością płacową dopiero wtedy, gdy zmienia płatne godziny albo ich koszt.

## Kopiec — prowadzić i rozliczać działającą piekarnię

**Decyzja:** co wypiekać, kogo zaplanować do pracy i co zmienić, żeby rzeczywista sprzedaż regularnie pokrywała koszty działalności? Poniżej opisano docelowy dzień pracy piekarni. Zakres dostarczonych funkcji i wykonanych prób można sprawdzić w [przewodniku po modułach](#przewodnik-po-modułach).

- **Przed zmianą — plan wypieku i obsady.** Zespół ustala ilości i terminy, dobiera partie z receptur i sprawdza, czy osoby oraz urządzenia są dostępne wtedy, gdy są potrzebne. Zatwierdzona wersja planu pozostaje punktem odniesienia do rozliczenia zmiany. Zatwierdzenie nie oznacza, że produkcja się odbyła, grafik został opublikowany albo zakupy zlecono.
- **W trakcie zmiany — zapis rzeczywistej pracy.** Piekarz rejestruje partie, etapy, obsadę, rzeczywiste ilości, straty i zajęcie urządzeń. Widać, co wykonano inaczej niż w planie i gdzie powstały opóźnienia. Osobny zapis obecności pozwala odróżnić grafik od faktycznej pracy.
- **Po sprzedaży — bilans i koszt wyrobu.** Zespół rejestruje sprzedaż, zwroty, okresy niedostępności i odpady. Tygodniowy bilans pomaga odróżnić produkt, który się nie sprzedał, od takiego, którego zabrakło. Koszt wyrobu można prześledzić do surowców i przypisanej pracy, a z zatwierdzonego planu i stanu zapasu wyliczyć zapotrzebowanie na surowce. Decyzję o zakupie podejmuje człowiek.
- **Na koniec okresu — plan kontra wykonanie.** Właściciel porównuje rzeczywistą sprzedaż, zużycie, czas pracy i straty z założeniami Kopczyka. Planowany pulpit i asystent mają pokazać podstawę liczb i braki danych, np. kiedy przychód jest znany, ale brak kosztów nie pozwala obliczyć marży. Wynik operacyjny trzeba uzgodnić z rozliczeniami finansowymi; KopiecOS nie zastępuje księgowości.

**Warunek osiągnięcia Kopca:** w uzgodnionym okresie piekarnia utrzymuje się z własnej działalności po uwzględnieniu zapasu, strat, kosztów i wartości pracy właściciela. Finansowanie prac nad technologią rozlicza się oddzielnie. Dodatni wynik zależny od nieopłaconej pracy właściciela lub dopłaty do zwykłych strat nie potwierdza samodzielności zakładu.

**Decyzje o rozwoju działającej piekarni.** Gdy pojawią się dane ze sprzedaży, planowana prognoza popytu ma wspierać decyzję, ile piec w poszczególne dni. Godzina, o której skończył się towar, ma pomóc odróżnić niską sprzedaż od sytuacji, w której klienci nie mieli już czego kupić. Osobne porównania inwestycyjne mają pokazać, czy dodatkowa osoba, drugi piec, nowy punkt sprzedaży albo większy hurt wystarczająco poprawią wynik. Dla takich decyzji liczą się nie tylko koszty zakupu i utrzymania, lecz także próg rentowności i terminy wpływów oraz wydatków. Te funkcje można rozwijać w miarę potrzeb; nie wszystkie są warunkiem Kopca.

### Przykład Kopca: piątkowy bilans i rozliczenie miesiąca

Plan przewidywał **110 bochenków i 7 roboczogodzin**. Zespół zarejestrował **100 gotowych bochenków i 8 roboczogodzin**. Po zamknięciu sprzedaży 100 sztuk rozliczono jako **80 sprzedanych, 10 odpadów i 10 w zapasie**. Przy cenie 20 zł daje to **1 600 zł przychodu** przed ewentualnymi korektami. Pozostałe 10 sztuk nie jest przychodem, a ich dalsze wykorzystanie zależy od przydatności. Zwrot pieniędzy zmienia rozliczenie sprzedaży, lecz nie zwiększa stanu zapasu bez fizycznego zwrotu i dopuszczenia wyrobu.

Sprzedawca odnotował też godzinę, kiedy zabrakło innego produktu. Sprzedaż do tej godziny wyznacza dolną granicę popytu. Do oszacowania utraconych zakupów potrzeba dodatkowych danych. Właściciel może zestawić ten zapis z odchyleniami godzin i ilości oraz sprawdzić, czy zmiana menu lub godzin wypieku jest lepszym rozwiązaniem niż zwiększenie produkcji wszystkich wyrobów.

Jeżeli przykładowy miesięczny wynik wynosi **+5 000 zł przed uwzględnieniem pracy właściciela**, a jej uzgodniona wartość to **6 000 zł**, wynik po tym koszcie wynosi **−1 000 zł**. Jeśli praca właściciela była już ujęta w podstawie rachunku, nie odejmuje się jej ponownie. Wniosek o samodzielności wymaga jeszcze uzgodnienia z rozliczeniami, sprawdzenia gotówki, zapasu i reprezentatywności okresu.

## Kurhan — obserwować produkcję bez rutynowego przepisywania danych

**Decyzja:** czy na obrazie produkcji w KopiecOS można polegać bez prowadzenia równoległego rejestru? Planowany cyfrowy bliźniak ma pokazywać rzeczywisty stan uzgodnionego zakresu produkcji: która partia jest na jakim etapie, ile wyrobu przeszło dalej, co stracono oraz kiedy i które urządzenia były zajęte.

- **Automatyczne zbieranie faktów.** Odczyty urządzeń, czujników lub analiza obrazu mają zasilać zapisy z informacją o źródle i aktualności. Jeżeli pracownik musi potwierdzić każdą partię, zbieranie danych nadal wymaga jego pracy.
- **Widok bieżącej pracy i historia.** Zespół może sprawdzić stan partii i odtworzyć przebieg zmiany. Gdy źródło przestaje działać, aplikacja ma pokazać lukę w danych. Powrót po awarii nie może podwoić zapisu ani ilości.
- **Ocena wiarygodności.** Niezależny pomiar ma pokazać, ile zdarzeń pominięto, ile przypisano błędnie, z jakim opóźnieniem trafiają do systemu i jak często trzeba interweniować. Audyty, awaryjne wpisy i wyjątkowe korekty są dopuszczalne i odnotowywane. Za wypiek i decyzje jakościowe nadal odpowiada człowiek.

### Przykład Kurhanu: awaria źródła podczas wypieku

Niezależna obserwacja wykazuje **40 zdarzeń**, które model miał zarejestrować. Automatycznie zarejestrował **38**; jedno z nich przypisał do złej partii. To **95% kompletności automatycznego zapisu** i **37 z 38 poprawnych przypisań** wśród automatycznie zarejestrowanych zdarzeń. Osoba oceniająca podaje oba mianowniki. Osobno zapisuje opóźnienia i ręczne interwencje. Jeśli podczas awarii źródła jeden transfer trzeba zapisać ręcznie, ujmuje się go jako interwencję, a po odzyskaniu połączenia ten sam transfer nie zwiększa ilości w modelu po raz drugi. Podane liczby ilustrują sposób oceny; progi i okres pomiaru trzeba uzgodnić przed próbą.

## Kofun — sprzedawać technologię innym piekarniom

**Decyzja:** czy rozwiązanie sprawdzone we własnym zakładzie można powtarzalnie sprzedawać, wdrażać i utrzymywać u niezależnych klientów? Oferta ma łączyć oprogramowanie i sprzęt w zakresie odpowiadającym problemowi klienta. Dokładny zakres i model płatności pozostają do sprawdzenia na rynku.

- **Wdrożenie i obsługa u klienta.** Potrzebny jest powtarzalny sposób instalacji, konfiguracji i szkolenia, z odrębnymi danymi klientów, podziałem odpowiedzialności oraz procedurą na awarię i wymianę sprzętu. Kolejne wdrożenie i obsługa nie powinny wymagać osobistego udziału założyciela na każdym kroku.
- **Wartość i ekonomika oferty.** Ocena obejmuje płatności, dalsze korzystanie i mierzalny efekt u klienta. Przychody jednorazowe i powtarzalne porównuje się z pełnymi kosztami pozyskania, instalacji, szkolenia, utrzymania, wsparcia, sprzętu i rozwoju. Pierwszy płatny pilotaż jest sygnałem; o powtarzalności świadczą kolejne niezależne wdrożenia.

Na tym etapie technologia ma stać się głównym kierunkiem rozwoju firmy. Dalsza rola własnej piekarni pozostaje osobną decyzją. Sprzedaż KopiecOS to inny biznes niż hurtowa sprzedaż pieczywa.

### Przykład Kofuna: płatne wdrożenie i jego koszt

W przykładowej ofercie klient płaci **8 000 zł jednorazowo** za wdrożenie i **1 000 zł miesięcznie** za usługę. W ciągu sześciu opłaconych miesięcy daje to **14 000 zł przychodu**. Jeżeli pozyskanie i wdrożenie ze sprzętem kosztowały **9 500 zł**, a przez te same sześć miesięcy obsługa i utrzymanie kosztowały **3 600 zł**, zostaje **900 zł przed przypisaną częścią rozwoju produktu**. Przy **1 500 zł** takiego kosztu wynik spada do **−600 zł**. Płatność i korzystanie przez jednego klienta są sygnałem. Kolejne wdrożenia powinny sprawdzić też mierzalny efekt u klienta i to, czy inna osoba potrafi go obsłużyć w podobnym koszcie. Cennik i okres są przykładowe.

## Kaldera — sprawdzić zastosowanie poza piekarnictwem

**Decyzja:** czy wspólne funkcje KopiecOS rozwiązują konkretny problem w innej branży produkcyjnej przy akceptowalnym koszcie dostarczenia i utrzymania? Pierwszy rynek pozostaje do wyboru na podstawie potrzeb i gotowości klientów do zapłaty.

- **Wspólne funkcje a adaptacja.** Przy kolejnym wdrożeniu trzeba pokazać, które elementy, np. planowanie zasobów lub śledzenie partii, nadają się do ponownego użycia. Reguły procesu charakterystyczne dla nowej branży trzeba ustalić i sprawdzić osobno.
- **Powtarzalna sprzedaż.** Dowodem są płatne wdrożenia w rzeczywistej produkcji, z udokumentowanym kosztem adaptacji i obsługi. Jednorazowy projekt zbudowany od zera dla jednego klienta nie potwierdza, że ten sam produkt można wdrożyć u następnego.

### Przykład Kaldery: przeniesienie śledzenia partii

Hipotetyczny pierwszy klient spoza piekarnictwa chce wiedzieć, które partie czekają na wspólne stanowisko pakowania. Z piekarni można spróbować przenieść identyfikację partii, kolejkę, zajęcie zasobu i historię zdarzeń. Z nowym klientem trzeba osobno określić warunki przejścia do pakowania i reguły odrzutu. Jeżeli pierwsza adaptacja kosztuje przykładowo **20 000 zł**, a u kolejnego niezależnego klienta koszt dostosowania i wdrożenia wynosi **8 000 zł**, spadek jest przesłanką do dalszej oceny. Trzeba jeszcze wykazać, co rzeczywiście użyto ponownie, ile kosztuje bieżąca obsługa i czy przychód pokrywa pełne koszty. W tym przykładzie nie wybrano branży ani progu rentowności projektu.

## Przewodnik po modułach

Specyfikacja opisuje wymagane zachowanie. Raport weryfikacji mówi, co sprawdzono, na jakich danych i z jakim wynikiem. Stan zadania znajdziesz w [rejestrze projektów](docs/projects/README.md). Przykładowo: zapisany plan wypieku potwierdza, co zaplanowano; żeby ustalić, czy piec naprawdę pracował, trzeba sięgnąć do zapisu wykonania.

| Obszar | Co można w nim sprawdzić | Gdzie czytać |
|---|---|---|
| Receptury i ważenie | Z której publikacji receptury pochodzą ilości? Jak zmiana wielkości partii wpływa na masę składników? | [Reguły skalowania](docs/specs/recipes.md) · [weryfikacja receptur](docs/verification/mvp-zero.md) |
| Scenariusze inwestycyjne | Czy produkty zdążą na termin i ile zostanie po kosztach? Co zmienia alternatywny wariant? | [Próba dnia](docs/verification/mvp-one.md) · [porównanie tygodnia, miesiąca i nakładu](docs/verification/mvp-two.md) · [warianty rozwoju](docs/verification/investment-growth.md) |
| Plan produkcji i grafik | Którą wersję planu zatwierdzono i kto ma być dostępny? Grafik pozostaje odrębny od faktycznej obecności. | [Plan i jego historia](docs/verification/production-plans.md) · [grafiki pracy](docs/verification/workforce.md) |
| Zapis produkcji i mapa | Jak utrwalane są zdarzenia w zakładzie? Jak obejrzeć przepływ na publicznej mapie demonstracyjnej? | [Rejestrowanie pracy](docs/architecture/production-recording.md) · [próba odtworzenia zapisów](docs/verification/production-recording.md) · [mapa demo](docs/architecture/flow-map.md) |
| Fermentacja i jakość | Jak zachować obserwację partii? Jak odróżnić odczyt urządzenia, awarię i reakcję operatora? | [Obserwacje fermentacji](docs/verification/fermentation-observations.md) · [dziennik urządzenia testowego](docs/verification/quality-journal.md) |
| Sprzedaż i zapasy | Kiedy podgląd sprzedaży z CSV staje się przyjętym importem? Dlaczego zwrot pieniędzy nie oznacza przyjęcia produktu na stan? | [Format CSV](docs/formats/kopiec-sales-csv-v1.md) · [weryfikacja przyjęcia importu](docs/verification/operational-balances-admission.md) · [reguły bilansu zapasu](docs/specs/stock-inventory.md) |
| Popyt i harmonogram | Czy niski wynik oznacza słaby popyt, czy brak produktu na półce? Jak wskazana kolejność wypieków wypada przy ograniczonych zasobach? | [Historia godzinowa](docs/verification/demand-history.md) · [metoda bazowa popytu](docs/verification/demand-baseline.md) · [próba planowania z ograniczeniami](docs/verification/connected-scheduler.md) |
| Zamówienia B2B | Co zamówił odbiorca pieczywa, co zweryfikowano i co potwierdzono? Ręczna ocena zdolności nie rezerwuje produkcji. | [Obsługa zamówień](docs/architecture/b2b-orders.md) · [zakres weryfikacji](docs/verification/b2b-orders.md) |
| Narzędzia właściciela | Pulpit pokazuje wybrany syntetyczny dzień; Kopiec Intelligence pozwala prześledzić założenie w ocenie inwestycji. | [Pulpit właściciela](docs/verification/owner-dashboard.md) · [Kopiec Intelligence](docs/architecture/kopiec-intelligence.md) |

## Uruchomienie lokalne

Użyj wersji Node zapisanej w [`.node-version`](.node-version). Przed startem ustaw `PAYLOAD_SECRET` i `DATABASE_URI` według [`.env.example`](.env.example). [Instrukcja architektury i konfiguracji](docs/architecture/mvp-zero.md) opisuje przygotowanie bazy, migracje i dane syntetyczne.

Domyślnie dostępne są Receptury, Produkcja oraz kalkulatory fermentacji i nawodnienia. Bezpośrednie adresy pozostałych modułów zwracają 404. Aby przetestować pełny zakres, ustaw `ENABLE_UNFINISHED_FEATURES=true` w środowisku serwera i uruchom go ponownie. Flaga nie zmienia danych ani uprawnień użytkowników.

Lokalne testy HTTP niedokończonych modułów uruchamiaj z tą samą flagą, np. `ENABLE_UNFINISHED_FEATURES=true npm run test:map:production`. `npm run test:focused-release:production` sam sprawdza oba tryby po kompilacji.

```bash
npm ci
npm run dev
```

Otwórz `http://localhost:3000`. Do chronionych ekranów prowadzi wspólne logowanie pod `/login`. Od receptur zacznij pod `/recipes`, od wariantów otwarcia pod `/investment-scenarios`, a publiczną demonstrację przepływu znajdziesz pod `/flow-map`. Do startu produkcyjnego wykonaj najpierw `npm run build`, potem `npm run start`. [Indeks poleceń](docs/index.md#commands) oraz [manifest projektu](package.json) zawierają polecenia testowe i skrypty dla poszczególnych modułów.

## Jak pracować z dokumentacją

- **Znaczenie pojęcia lub liczby:** [słownik domenowy](docs/domain/glossary.md) i [przykłady obliczeń](docs/reference-examples.md). W razie wątpliwości wróć do specyfikacji wskazanej przy przykładzie.
- **Zmiana w aplikacji:** z [planu produktu](docs/product-plan.md) przejdź do zadania i wskazanych tam wymagań (`REQ`) oraz kryteriów akceptacji (`AC`). Sprawdź [decyzje kontraktowe](docs/decisions.md) przed zmianą reguły. [Styl specyfikacji](docs/specification-style.md) opisuje sposób zapisu wymagań i zależności.
- **Implementacja i interfejs:** [indeks techniczny](docs/index.md), [instrukcje dla agentów](AGENTS.md), [system projektowania interfejsu](docs/design-system.md) i [architektura modułów](docs/architecture/). Używany stos, skrypty i wersje zależności sprawdzaj w manifeście projektu.
- **Przegląd przed wydaniem:** [zasady ochrony i integralności danych](docs/engineering-assurance.md) oraz [raporty weryfikacji](docs/verification/). Zaliczenie próby syntetycznej nie zatwierdza użycia danych pracowników, klientów ani rzeczywistych partii.
- **Historia i dalsze kroki:** [plany prac](docs/plans/), [wcześniejsze przeglądy](docs/review/) i [mapa migracji dawnych wymagań](docs/migrations/spec-library/coverage.md) wyjaśniają pochodzenie decyzji. Bieżące ustalenia biznesowe sprawdzaj w [odbiorze audytu](docs/audit/2026-12-08-kopiec/odbior-rewizji-2.md) i karcie wariantu.
