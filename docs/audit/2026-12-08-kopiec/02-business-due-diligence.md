# 02 — Weryfikacja biznesowa

## Rekonstrukcja modelu

Wariant bazowy w dokumentacji zakłada **właściciela-piekarza i osobnego sprzedawcę**, sprzedaż detaliczną oraz cel 6 000 PLN netto miesięcznie przy jawnej podstawie obciążeń (DOC-003:27). Jednoosobowa obsada dotyczy produkcji; handel, zakupy i administrację trzeba ująć osobno. Parametry 5–7 dni oraz 8–12 h określają dostępność. Nie ustalono miejscowości, adresu lokalu, formy prawnej, daty startu, budżetu ani ostatecznego menu.

DEKLARACJA w roadmapie: firma chce przejść od kalkulatora inwestycji i rentownej piekarni do automatycznej obserwacji, sprzedaży technologii, a potem nowej branży. Każdy kierunek ma inne źródło przychodów i inną ekonomikę. Audyt przyjmuje Polskę/UE jako roboczą jurysdykcję na podstawie PLN i dokumentacji; właściciel musi ją potwierdzić.

## Ocena dziedzinowa

W tabeli mocna strona oznacza właściwy **kontrakt**, chyba że wskazano pomiar. „Brak” dotyczy udostępnionego pakietu. Wszystkie rekomendacje pozostają propozycjami; działania i role zawiera rejestr 08.

| Obszar | Mocna strona / dowód | Luka, słabość lub niezweryfikowane założenie | Praktyka odniesienia i następny krok |
|---|---|---|---|
| 6.1 Strategia | DOC-001:19–33: negatywny wariant jest dopuszczalny; odrębny test rynku technologii | Nieznane lokalne pozycjonowanie i przewaga, akceptowalny dochód względem czasu/ryzyka | SRC-004: rynek i konkurencja przed prognozą. Wybrać klienta i problem, nie „dobry chleb dla wszystkich”; FND-001/006 |
| 6.2 Rynek/lokalizacja | DOC-003:27 i DOC-005:30 oddzielają popyt od zdolności | Brak obszaru dojścia, pomiarów ruchu, cen transakcyjnych i powrotów. Dobór lokalnych punktów odniesienia wymaga adresu | Szacować z pomiaru: ruch × odsetek kupujących × wartość koszyka. Zamówienia z wyprzedzeniem liczyć osobno. Rejestrować dostępność i pogodę; FND-001 |
| 6.3 Produkt/menu | DOC-015:25–29,57–65: historyczny skład, jednostki i zakwas | Nie otrzymano zatwierdzonych SKU z alergenami, masą po wypieku, trwałością i kryteriami odrzutu | SRC-001/003: procedury i informacja o żywności. Mniejszy miks porównać z bazą przy jawnym wpływie na sprzedaż; FND-003/005 |
| 6.4 Produkcja/OR | DOC-007 i DOC-008: aktywne/pasywne czasy, wspólne zasoby, okna; obliczenia 04 | Nie ma pełnych pomiarów mycia, załadunku, chłodzenia, pakowania, awarii i geometrii | Najpierw obserwacja pełnego cyklu i deterministyczny harmonogram; DES dopiero po danych. Wkład/min ograniczenia, nie same szt./h pieca; FND-003 |
| 6.5 Lokal/sprzęt | DOC-003:43 uczciwie wyłącza projekt lokalu z kalkulatora | Brak rzutu, warunków najmu, mocy, wentylacji, odpływów, montażu i ofert | SRC-001: higiena pomieszczeń; równolegle przegląd techniczny przed najmem, TCO i serwis; FND-004 |
| 6.6 Bezpieczeństwo/prawo | DOC-019:5,18,33,50: log nie certyfikuje, przykładowa temperatura nie jest limitem | Brak wskazanego pakietu dopuszczenia zakładu, analizy zagrożeń i próby wycofania | SRC-001–003/010/012: zakres rzeczywistego procesu i kanału, zatwierdzone procedury i dowody stosowania; FND-005 |
| 6.7 Organizacja | DOC-018:37,77: obecność nie jest nakładem, potrzebna równoczesność | Nieznana obsada zastępcza, pełny koszt zatrudnienia, limit godzin i praca poza wypiekiem | SRC-011: właściwe reguły pracowników; oddzielnie preferencje właściciela. Test tygodnia i nieobecności; FND-006/007 |
| 6.8 Kanały/marketing | DOC-020:9,46 i DOC-017:41: ceny, kanał, terminowość i braki towaru | Brak danych o powrotach lokalnych klientów, kosztach pozyskania, dostawach, prowizjach, odroczonych płatnościach i koncentracji odbiorców | W rachunku wkładu B2B uwzględnić koszt obsługi i utraconą sprzedaż detaliczną; FND-001/007 |
| 6.9 Dostawy/ciągłość | DOC-016:41–69: pochodzenie, FEFO, czas dostawy i jawne zakupy | Brak ofert alternatywnych dostawców, zapasów krytycznych, umów serwisu i testu awarii | Zapas według czasu dostawy i trwałości; procedura przerwania produkcji oraz bezpiecznego wznowienia; FND-007 |
| 6.10 Finanse | DOC-006:25–77: praca raz, odtworzenie WIP, netto/brutto, rozdział gotówki | Brak lokalnego CAPEX/OPEX, P&L i przepływów rozruchu; syntetyczne 120 tys. nie jest budżetem | SRC-004 i rachunki 04: datowane wpływy/wydatki oraz niekorzystny wariant; FND-002/006 |
| 6.11 Finansowanie | DOC-001:56 rozdziela piekarnię i R&D | Nie wskazano naboru, wnioskodawcy, wkładu własnego, zabezpieczeń ani harmonogramu wypłat | SRC-005: instrument dobrać do podmiotu, regionu i celu; nie przypisywać innowacyjności zwykłej piekarni; FND-002/013 |
| 6.12 Środowisko/KPI | DOC-006:37 wymaga podstawy energii; DOC-017:45 jawnych mianowników | Brak bazy kWh/kg sprzedanego produktu, wody, odpadu i kosztu raportowania | Zmierzyć rozgrzewanie i postoje, nie tylko moc znamionową. Minimalny zestaw KPI niżej; FND-007 |

## Punktacja dokumentacji do decyzji inwestycyjnej

Przyjęto bez zmian domyślne wagi z promptu, przed wyliczeniem agregatu. Skala 0–5 z promptu. Oceniamy **dostępność treści i dowodów dla oceny konkretnej inwestycji**, nie jakość specyfikacji programistycznych samych w sobie. Pokrycie wag dotyczy oceny pakietu, a nie pełnego odczytu każdego pliku.

| Obszar | Waga | Dokumentacja | Uzasadnienie | Wykonalność |
|---|---:|---:|---|---|
| Strategia i rynek | 15 | 2 | Kierunek jest, konkretnego rynku i dowodów zakupowych brak | NE |
| Produkt i sprzedaż | 10 | 2 | Kontrakty receptur/sprzedaży są, lokalne SKU i kanały niezweryfikowane | NE |
| Produkcja, lokal, sprzęt, dostawy | 20 | 2 | Dobre reguły modelu, brak pełnego lokalnego procesu i infrastruktury | NE |
| Finanse i finansowanie | 25 | 2 | Rachunek i przykłady, brak spójnego modelu realnych przepływów | NE |
| Zgodność i bezpieczeństwo | 15 | 1 | Granice odpowiedzialności, ale brak pakietu konkretnego zakładu | NE |
| Organizacja i odporność | 5 | 2 | Kontrakty obsady, bez zastępstw i rzeczywistej organizacji | NE |
| Roadmapa i zarządzanie | 10 | 4 | Odrębne, testowalne osiągnięcia; role i parametry jeszcze otwarte | NE |

`100 × (15×2/5 + 10×2/5 + 20×2/5 + 25×2/5 + 15×1/5 + 5×2/5 + 10×4/5) / 100 = 41%`.

Pokrycie dokumentacyjne: 100/100 wag, bez wyłączeń. Pewność średnia: materiały nieprzekazane mogą poprawić ocenę. Wykonalność: 0/100 wag ocenionych liczbowo, agregat **nieobliczalny**, nie 0%. Każde NE pozostaje otwarte; nie nadano 0 (fundamentalna niewykonalność). Punktacja nie jest prawdopodobieństwem sukcesu ani punktami konkursowymi.

## Minimalny panel właściciela — projekt

Każda baza i cel: DO UZUPEŁNIENIA po pierwszym pomiarze; nie ustanawiamy arbitralnego „dobrego” procentu.

| Miara / jednostka | Źródło i częstotliwość | Właściciel | Próg reakcji do zatwierdzenia |
|---|---|---|---|
| Wkład po kosztach zmiennych, PLN/dzień i kanał | Sprzedaż + rzeczywiste zużycie; dziennie/tygodniowo | Finanse | Poniżej wkładu wymaganego przez model kosztów |
| Minimalne prognozowane saldo, PLN i data | Przepływy; co tydzień w rozruchu | Właściciel | Poniżej zatwierdzonej rezerwy lub brak pokrycia zobowiązań |
| Cały czas właściciela, h/tydzień | Dziennik, z podziałem piekarnia/R&D; tygodniowo | Właściciel | Powyżej zatwierdzonego limitu; nie kompensować automatycznie nocami |
| Uzysk jakościowy i niesprzedane sztuki | Partia/sprzedaż/odpad; dziennie | Piekarz | Odchylenie zmieniające marżę lub jakość względem zatwierdzonej karty |
| Brak towaru, min/SKU w godzinach handlu | Rejestr dostępności; dziennie | Sprzedaż | Wskazuje okres, w którym sprzedaż była ograniczona dostępnością produktu |
| Wkład/min ograniczenia i spóźnione partie | Harmonogram + pomiar; tygodniowo | Produkcja | Brak marginesu do terminu lub naruszenie okna technologicznego |
| kWh i litry/kg sprzedanego wyrobu | Liczniki i bilans; tygodniowo | Produkcja | Odchylenie wymagające wyjaśnienia przy porównywalnym miksie |
| Odchylenia jakościowe / czas zamknięcia | Rejestr procedur; każda partia/incydent | Bezpieczeństwo żywności | Według zatwierdzonej analizy zagrożeń, nie średniej ekonomicznej |

Raportować tylko miary używane do konkretnej decyzji. Przy braku źródła oznaczyć wskaźnik jako nieznany i wskazać osobę odpowiedzialną za pomiar.
