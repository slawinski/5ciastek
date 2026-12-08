# 04 — Weryfikacja finansowa i operacyjna

## Status liczb

Wszystkie liczby z przykładów niżej są **ZAŁOŻENIAMI syntetycznymi**. Nie otrzymano rzeczywistego arkusza, cennika, faktur, pomiarów ani harmonogramu finansowania KoPieC. „Sprawdzono” oznacza wyłącznie niezależne przeliczenie przykładów. Podstawa netto lub brutto musi być wspólna i jawna. Właściwe stawki VAT i innych podatków trzeba ustalić osobno.

## Uzgodnienia rachunkowe

| Próba | Źródło | Niezależny rachunek | Wynik |
|---|---|---|---|
| Dwa produkty w dniu | SCN-AC-021; DOC-012:20 | `20×20 + 12×5 = 460`; `20×10 + 12×2 = 224`; `460−224−100−80` | 56 PLN/dzień przed obciążeniami i celem właściciela |
| Wspólny piec | SCN-AC-021 | A 06:00–06:30; B gotowe 06:15; czeka 15 min i piecze 20 min | B kończy 06:50; 30 osobomin pracy nie jest pełnym czasem dnia |
| Sprzedaż wymagana | ECO-AC-004 | `24000/(20−10)`; `2400×20` | 2400 szt. i 48000 PLN; zdolność 2200 oznacza deficyt 200 szt. |
| Miks A/B, strata B 20% produkcji | ECO-AC-005 | Produkcja 80 A i 100 B; sprzedaż 80+80; `80×20+80×30−80×10−100×10` | 2200 PLN wkładu; B kosztuje 12,50 PLN/sprzedaną szt. |
| Praca współdzielona | ECO-AC-001 | `30/60×60 = 30`, alokacja połowa/połowa | 15+15 PLN, nie 60 PLN |
| Nakład i czas | PRC-AC-005 | `10×1 + 20×2` | 50 osobomin przy 30 min operacji |
| Kalendarz | ECO-AC-007 | `100×22` | 2200 szt./miesiąc, nie 2000 |
| Odtworzenie WIP | ECO-AC-008 | `10−10+6=6 kg`; brakujące 4 kg: `4×4 +20/60×60` | 36 PLN dodatkowego kosztu, raz; pozostałe 6 kg również wymaga rozliczenia |
| Normalny miesiąc | ECO-AC-009 | `40000−30000−2000−6000` | 2000 PLN/miesiąc po celu właściciela |
| Nakład / prosty zwrot | ECO-AC-009 | `80000+20000+10000+10000=120000`; `120000/2000` | 60 miesięcy |
| Wzrost najmu | DOC-005:40–47 | `120000/(2000−1000)`; przy wzroście o 2000 mianownik 0 | 120 miesięcy albo brak skończonego zwrotu |
| Znana strata / brak | ECO-AC-010 | `35000−30000−2000−6000=−3000` | Brak skończonego zwrotu; nieznany najem zamiast tego oznacza NE |
| Bilans wyrobów | STK-AC-006 | `100−80−10−10` | 0 szt. różnicy; przychód tylko za 80 sprzedanych |
| Wkład na ograniczenie | ECO-AC-003 | `100 PLN /20 min` | 5 PLN/min wskazanego pieca; nie dowodzi, że piec jest faktycznym ograniczeniem |

Przykład 2400 szt. przy **ilustracyjnie** 22 dniach i 8 h sprzedaży daje średnio 109,09 szt./dzień i 13,64 szt./h. Zaokrąglenie planu musi zachować sumę 2400 i całe partie. To nie liczba transakcji: potrzebny jest koszyk szt./transakcję, a ruch nie jest równomierny. 2200 szt. przy wkładzie 10 PLN daje 22000 PLN, o 2000 PLN mniej od wymaganego budżetu; brak 4000 PLN przychodu nie jest automatycznie stratą netto 4000 PLN.

## Wrażliwość istniejącej ilustracji

Przy wpływach 40000 PLN/miesiąc i sumie wydatków/celu 38000 PLN/miesiąc bufor wynosi 5% wpływów. Spadek do 38000 przy niezmienionych wydatkach daje zero. **Nie jest to granica spadku wolumenu przy elastycznych kosztach**: nie znamy podziału 30000 PLN na koszty stałe i zmienne. Ten brak uniemożliwia takie przeliczenie bez nowego założenia.

## Cztery scenariusze — osobna ilustracja ASM-006

Model powstał na potrzeby audytu i zawiera wyłącznie dane przykładowe. Zakłada jeden umowny produkt, sprzedaż wszystkich sztuk zdatnych jakościowo, koszty zmienne przypisane do sprzedanych sztuk i wspólną podstawę cen. Budżet F obejmuje wszystkie pozostałe koszty i cel właściciela **raz**. Model pomija kredyt, rozliczenie VAT, rozruch i zmiany zapasu. Ocena finansowania wymaga osobnych przepływów po podatku. Zakresy są ilustracyjne i nie mają przypisanych prawdopodobieństw.

| Scenariusz | Sprzedaż szt./mies. | Cena PLN/szt. | Koszt zmienny PLN/szt. | F PLN/mies. | Nakład PLN | `q×(p−v)−F`, PLN/mies. |
|---|---:|---:|---:|---:|---:|---:|
| Bazowy | 2600 | 20 | 10 | 24000 | 120000 | 2000 |
| Pesymistyczny | 2340 | 20 | 11 | 25000 | 120000 | −3940 |
| Optymistyczny | 2860 | 20 | 10 | 24000 | 120000 | 4600 |
| Skrajny ilustracyjny | 2080 | 19 | 12 | 27000 | 144000 | −12440 |

Pesymistyczny łączy mniejszy wolumen, wyższy koszt jednostkowy i F; skrajny także niższą cenę oraz większy nakład. Ich wiarygodność dla KoPieC pozostaje do ustalenia. W bazie próg pokrycia F to 2400 szt./miesiąc; zapas wolumenu 200/2600 = 7,69%. W pesymistycznym potrzeba co najmniej `ceil(25000/9)=2778 szt.`, w skrajnym `ceil(27000/7)=3858 szt.`. Brak pomiaru zdolności i popytu nie pozwala uznać żadnego scenariusza za osiągalny.

## Wymagany rzeczywisty model — arkusz wystarczy

Horyzont: przygotowanie + pierwsze 12 miesięcy, dalej 24–36 miesięcy lub okres finansowania, jeśli decyzja tego wymaga. W okresie najniższego salda użyć tygodni. Model ma łączyć:

1. **SKU i kanał:** wyprodukowane, odrzucone jakościowo, sprzedane, przecenione, przeniesione i odpisane; cena netto/brutto i termin wpływu.
2. **Proces:** receptura/wersja, uzysk, pełna praca i zasoby. Koszt niesprzedanej produkcji nie znika; koszt jednostkowy sprzedanej sztuki może rosnąć.
3. **CAPEX i przedstart:** urządzenia, transport/montaż, adaptacja, projekt, kaucja, zapas, koszty przed otwarciem, rezerwa wyprowadzona z ofert/ryzyk. Kaucja nie jest automatycznie kosztem P&L.
4. **OPEX:** płace z pełnym kosztem i zastępstwami, najem, energia, woda, serwis, odpady, ubezpieczenie, księgowość, opakowanie, prowizje, marketing i dostawy. Właściciel ma odrębnie wartość pracy oraz wypłatę.
5. **Podatki i finansowanie:** zatwierdzona forma i podstawa, VAT należny/naliczony i terminy; kredyt jako wpływ finansowy, kapitał raty jako wydatek finansowy, odsetki odrębnie. Dotacja dopiero według realnego harmonogramu i warunków.
6. **Uzgodnienie:** wynik ekonomiczny → korekty niegotówkowe → zmiany należności/zapasów/zobowiązań → przepływy operacyjne → inwestycje → finansowanie → saldo.

Formuły (REKOMENDACJA):

```text
marża_pokrycia = przychód_netto − przypisane_koszty_zmienne
wynik_ekonomiczny = marża_pokrycia − pozostałe_koszty − wartość_pracy_właściciela
saldo[t] = saldo[t−1] + wpływy_operacyjne[t] + finansowanie[t]
           − wydatki_operacyjne[t] − inwestycje[t] − obsługa_finansowania[t]
           − wypłata_właściciela[t]
luka_przed_nowym_finansowaniem = max(0, −min(saldo_przed_nowym_finansowaniem[t]))
zapotrzebowanie_z_rezerwą = max(0, rezerwa_minimalna − min(saldo_przed_nowym_finansowaniem[t]))
DSCR[t] = CFADS[t] / (kapitał_rat[t] + odsetki[t])
NPV = suma(CF[t] / (1+r)^t), z CF[0] zawierającym nakład początkowy
```

CFADS i r trzeba uzgodnić z finansującym, okres stopy z okresem przepływu. Przy braku długu DSCR = N/A, nie nieskończona zdolność kredytowa. Dla projektu obecnie DSCR/NPV/IRR i maksymalna luka = **NE**. IRR może nie być jednoznaczna przy wielokrotnych zmianach znaku przepływów; prosty zwrot nie jest jej zamiennikiem.

Nie podwajać kosztu pracy właściciela i jego celu w tej samej podstawie. Nieodpłatną pracę właściciela ująć w wyniku ekonomicznym. W przepływach pieniężnych wykazać faktyczne wpływy i wydatki, bez wartości tej pracy i amortyzacji.

<a id="routing-i-pomiar-procesu--projekt-nie-obserwacja"></a>

## Kolejność czynności i plan pomiaru procesu

Zakwas/przygotowanie → mieszanie → fermentacja ze składaniami → dzielenie i formowanie → rozrost/chłodzenie według receptury → wypiek → studzenie → pakowanie/ekspedycja. Dostawy, mycie, przezbrojenia i odpad to oddzielne czynności. Rzeczywisty przebieg może różnić się zależnie od SKU. Chłodzenie uwzględnić tam, gdzie przewiduje je receptura.

Karta pomiaru: partia i wersja receptury, sprzęt, masa wsadu, osoby/kwalifikacje, początek/koniec, czas aktywny/pasywny, zajęta przestrzeń/urządzenie, energia, temperatura i kontekst, uzysk jakościowy, odpad, mycie, transport oraz dopuszczalne okno. Objąć pomiarem całą zmianę. Sprawdzić sumę i **nakładanie przedziałów** ludzi, pieca, chłodzenia, stołu i miejsca studzenia.

TOC: kandydatem na ograniczenie jest zasób blokujący termin lub dodatkowy wkład w badanym miksie. Nie wybrać pieca z góry. Lean: ograniczyć zbędne przenoszenie i przezbrojenia dopiero po obserwacji, bez skracania zwalidowanych czynności higienicznych. Prawo Little’a `WIP = przepustowość × średni czas przejścia` służy kontroli jednostek i stabilnego przepływu; bez stabilności i spójnych granic nie jest prognozą rozruchu.

## DES / Monte Carlo

Nie uruchomiono: brak empirycznych rozkładów i zależności nie uzasadnia pozornej dokładności. Specyfikacja przyszłej próby: jednostka partia/wsad; zasoby osoby, maszyny i miejsca; zdarzenia przyjęcia, startu/końca, transferu, awarii i naprawy; kolejki z oknami technologicznymi; kalendarz z WIP wejściowym; wyniki terminowości, uzysku, godzin, wkładu i gotówki.

Najpierw zgodność z deterministycznym przypadkiem i pomiarem referencyjnym. Rozkłady oszacować z powtarzalnych obserwacji, oddzielając różne skale i sprzęt. Horyzont, rozgrzewkę modelu, liczbę replikacji, listę ziaren i tolerancję niepewności zatwierdzić przed próbą; dziś wszystkie są DO UZUPEŁNIENIA. Dla wariantów zachować porównywalny popyt i warunki. Analiza czułości bez prawdopodobieństw jest obecnie uczciwsza.

## Testy stresowe realnego arkusza

Wolumen/miks/ceny → niższy wkład; surowce/płace/energia/najem → koszty; opóźnienie startu → przedstart bez przychodów; przekroczenie adaptacji → większy nakład; awaria → utrata partii i sprzedaży plus naprawa; brak dotacji → brak wpływu; opóźnienie B2B → większe należności i zapotrzebowanie na gotówkę. Każdy zakres ma pochodzić z ofert, pomiarów, terminów lub jawnego założenia właściciela. Wynikiem ma być najwcześniejsza data naruszenia salda, limitu czasu lub limitu dopłat, nie tylko roczny zysk.
