# 07 — Analiza założeń i ryzyk

<a id="pre-mortem"></a>

## Scenariusz porażki

HIPOTEZA: po 12–36 miesiącach projekt nie osiągnął celu. Najbardziej spójny mechanizm na podstawie obecnych luk: kalkulator poprawnie policzył zbyt optymistyczny popyt i niepełny tydzień pracy; najem i adaptacja związały kapitał, a rozruch zużył rezerwę. Właściciel uzupełniał brakujące godziny i gotówkę, księgując część pracy jako R&D. Późniejsze funkcje technologiczne zwiększały zajętość, nie usuwały głównego ograniczenia sprzedaży i marży.

Scenariusz służy do sprawdzenia, czy dowody pozwalają wykluczyć opisany przebieg. Dokumentacja przewiduje zabezpieczenia przed wieloma z tych błędów. Ich skuteczność w terenie pozostaje niepotwierdzona.

## Rejestr ryzyk

Prawdopodobieństwo wszystkich zdarzeń: **nieoszacowane** — brak lokalnej częstości i ekspozycji. „Wiarygodny mechanizm” nie oznacza wysokiego prawdopodobieństwa. Nie użyto arbitralnego iloczynu RPN. Dotkliwość jest jakościową oceną możliwego skutku.

| ID / powiązanie | Zdarzenie, przyczyna i skutek | Dotkliwość; moment wykrycia / wskaźnik | Zapobieganie i reakcja | Właściciel / resztkowe / dowód |
|---|---|---|---|---|
| RSK-001 / FND-001 | Za mało zakupów po docelowej cenie; zdolność pomylona z popytem → odpad i brak wkładu | Wysoka; pilotaż przed najmem; płatne powroty i wkład/okno sprzedaży | Test cen/kanału i dostępności; zmniejszyć miks/lokal albo HOLD | Sprzedaż; sezonowość pozostaje; brak lokalnego testu |
| RSK-002 / FND-002 | Gotówka kończy się przed stabilizacją; brak kalendarza adaptacji, rat i wpływów → zatrzymanie działalności | Krytyczna; przed zobowiązaniem i co tydzień; minimalne saldo i dopłaty | Model przepływów, rezerwa i limit ekspozycji; etapować lub zatrzymać kolejne wydatki | Finanse; terminy i koszty nadal zmienne; brak rzeczywistego modelu |
| RSK-003 / FND-003/006 | Właściciel pracuje ponad limit; pominięte mycie, sprzedaż, administracja i R&D → błędy, utrata zdrowia i jakości | Wysoka; pełna próbna zmiana; h/tydzień i praca nocna | Pomiar całości, progi obsady, oddzielenie R&D; ograniczyć ofertę lub zapewnić zastępstwo | Właściciel; choroba pozostaje; brak dziennika i zastępstwa |
| RSK-004 / FND-004 | Lokal/sprzęt wymagają kosztownej przebudowy lub nie mieszczą procesu → opóźnienie i utrata nakładu | Krytyczna; przed umową; rozbieżności mocy, wentylacji, gabarytów i ofert | Przegląd techniczny i warunki najmu; wybrać inny lokal/konfigurację | Inwestycja/projektant; ukryte wady pozostają; brak dokumentacji lokalu |
| RSK-005 / FND-005 | Niebezpieczny lub błędnie oznakowany wyrób → szkoda, wycofanie, utrata zaufania | Krytyczna; przed sprzedażą i w procesie; braki identyfikacji, alergeny, odchylenia | Analiza zagrożeń, zwalidowane limity i informacje; wstrzymać właściwe partie i uruchomić procedurę | Bezpieczeństwo żywności; ryzyko niezerowe; brak próby wycofania |
| RSK-006 / FND-007 | Awaria pieca/chłodzenia, energii lub dostawy → utrata partii i przychodu | Wysoka; przed startem i alarm; stan serwisu, termin dostawy, temperatura | Serwis, alternatywy, zapas wynikający z trwałości; bezpieczne przerwanie i kontakt z klientami | Operacje; alternatywa może być niedostępna; brak testu ciągłości |
| RSK-007 / FND-007 | B2B zwiększa obrót, ale wypiera detal i zamraża pieniądze → niższy wynik i większa luka | Wysoka przy ekspansji; przed kontraktem; wkład/min oraz przeterminowane należności | Pełny koszt kanału, limit kredytu i koncentracji; zmienić warunki lub odmówić nowego zobowiązania | Sprzedaż/finanse; ryzyko odbiorcy pozostaje; brak umów |
| RSK-008 / FND-006 | R&D ukrywa koszt piekarni → fałszywy dowód samodzielności Kopca | Wysoka; przed okresem oceny; nieuzgodnione transfery kosztów/godzin | Stała metoda alokacji, trzy uzgodnione wyniki; skorygować ocenę, nie przepisywać dawnych kryteriów | Finanse; spór o alokację pozostaje; ROADMAP-GAP-003 otwarta |
| RSK-009 / DOC-002:79–97 | Automatyczna obserwacja wymaga stałych ręcznych korekt → koszt większy niż korzyść | Wysoka dla Kurhanu; próba referencyjna; interwencje/partię i czas korekt | Niezależny pomiar odniesienia i próba awarii; prostsze źródło lub odroczenie | Walidacja; zmiana warunków pogarsza model; brak próby |
| RSK-010 / DOC-002:105–121 | Każde wdrożenie technologii wymaga założyciela → biznes usługowy z pozorną marżą produktu | Wysoka dla Kofuna; następne wdrożenie; godziny wsparcia/klienta, rezygnacje | Pełny rachunek kohorty i wdrożenie przez inną osobę; zawęzić ofertę | Biznes technologiczny; ryzyko rynku pozostaje; brak zewnętrznych dowodów |
| RSK-011 / DOC-002:129–141 | Nowa branża wymusza osobny produkt → rozproszenie i utrata środków | Wysoka dla Kaldery; przed ekspansją; koszt adaptacji i utrzymania | Wybór jednej domeny, płatny test i ponowne użycie; zatrzymać kierunek | Produkt; specyfika domeny pozostaje; brak wybranej branży |
| RSK-012 / FND-008–012 | Nieaktualne statusy i rozproszone źródła ustaleń prowadzą do wyboru niewłaściwych prac | Średnia; przed planowaniem; sprzeczne decyzje lub raporty | Uzgodnić odsyłacze i zatwierdzenia z właścicielem kontraktu; zachować historię | Dokumentacja; rozbieżności mogą wrócić; potwierdzono je w tekście |

## Pięć tez do obalenia

| Decyzja | Co musi być prawdą | Co ją obali | Najtańszy test / maksymalna strata przed odpowiedzią |
|---|---|---|---|
| Otworzyć własny detal | Lokalny wkład przy cenie i godzinach pokrywa pełny budżet | Zakupy i powroty nie wystarczają nawet przy realistycznej poprawie | Legalny pilotaż + dane ruchu; limit kosztu ustalić w DEC-AUD-002, nie podpisywać pełnego najmu jako testu |
| Kupić większy piec | Piec jest rzeczywistym ograniczeniem i dodatkowy wyrób znajdzie nabywcę | Po zmianie ogranicza formowanie/chłodzenie lub brak sprzedaży | Pomiar pełnego tygodnia i wariant bez zakupu; koszt próby/wyceny, nie cena maszyny |
| Utrzymać małą obsadę | Cała praca mieści się w zaakceptowanych godzinach i procedurach | Nakład poza modelem lub równoległe czynności przekraczają dostępność | Dziennik całej zmiany i test zastępstwa; limit roboczogodzin próby |
| Automatyzować zapis | Oszczędność i jakość decyzji przewyższają TCO źródeł | Powtarzalne korekty/awarie pochłaniają uwolniony czas | Ograniczony prototyp, mierzyć wszystkie interwencje; zatwierdzony budżet R&D |
| Sprzedawać technologię | Niezależni klienci płacą za efekt, obsługa jest powtarzalna | Klient kupuje wyłącznie pracę założyciela albo rezygnuje | Rozmowa o cenie i płatny pilotaż z rachunkiem godzin; jawna ekspozycja na sprzęt |

## Najlepszy argument za projektem

Kontrakty odróżniają hipotezę od wykonania, pozwalają ocenić wariant przed ukończeniem całego systemu i dopuszczają wynik „nie otwierać”. To obniża koszt sprawdzenia założeń. Własny zakład może dostarczyć wartościowych danych i być samodzielnym biznesem nawet bez Kofuna. Jeżeli założyciel ma poza repozytorium wiarygodne wyniki sprzedaży, dostęp do odpowiedniego procesu i lokalu oraz zabezpieczoną płynność, należy **włączyć te dowody i przeliczyć ocenę** przed decyzją o kierunku rozwoju.
