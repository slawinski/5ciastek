# Mapa rozwoju firmy — od Kopczyka do Kaldery

[KopiecOS — opis projektu](../README.md)

Utworzono: 2026-12-05

## Cel i zakres

Firma przechodzi od oceny inwestycji w piekarnię, przez prowadzenie rentownego zakładu i automatyczną obserwację produkcji, do sprzedaży technologii piekarniom oraz wejścia do kolejnych branż. KopiecOS jest narzędziem tej drogi. Firma, działająca piekarnia i produkt technologiczny mają odrębne wyniki ekonomiczne.

Nazwy **Kopczyk → Kopiec → Kurhan → Kofun → Kaldera** oznaczają osiągnięcia przedsiębiorstwa. O uznaniu każdego etapu decydują dowody dotyczące działalności firmy, niezależnie od wersji aplikacji, pakietu funkcji czy daty premiery.

Dokument zapisuje kierunek uzgodniony z założycielem. [Kontrakt kamieni milowych](company-milestones.md) określa bramki, przykłady akceptacji i luki. Nie przedstawiono tu dowodów osiągnięcia żadnego kamienia. Nieustalone progi pozostają otwarte; samo przyjęcie mapy nie rozstrzyga ich wartości.

## Mapa

![Dwie ścieżki: dowody narastają od Kopczyka przez Kopiec, Kurhan i Kofun do Kaldery. Badania sprzętu, rozmowy z klientami i rozpoznanie rynków mogą się nakładać.](diagrams/company-evidence.svg)

Strzałki oznaczają **kolejność narastania dowodów**, nie daty wydań ani blokadę równoległej pracy. Badania sprzętu, rozmowy z klientami i rozpoznanie rynków mogą ruszyć wcześniej. Nie zastępują [dowodów wymaganych przy uznaniu kamienia](company-milestones.md).

| Kamień | Pytanie biznesowe | Osiągnięcie | Granica dowodu |
|---|---|---|---|
| [Kopczyk](company-milestones.md#milestone-kopczyk) | Czy umiemy rzetelnie ocenić plan otwarcia piekarni? | Gotowa ścieżka aplikacji ocenia wykonalność i opłacalność wariantu na podstawie jawnych danych. Demonstracja może używać danych przykładowych; rzeczywiste dane można dostarczyć ręcznie. | Poprawny model nie potwierdza popytu ani rentowności nieotwartego zakładu. Wynik „nie otwierać przy tych założeniach” jest pełnoprawnym rezultatem. |
| [Kopiec](company-milestones.md#milestone-kopiec) | Czy umiemy prowadzić samodzielnie utrzymującą się piekarnię? | Działająca piekarnia używa KopiecOS w codziennej pracy i wykazuje powtarzalną zdolność utrzymania działalności z uwzględnieniem pracy właściciela. | Dane operacyjne mogą być zbierane ręcznie. Dotacja na technologię ani bezpłatna praca założyciela nie zastępują wyniku piekarni. |
| [Kurhan](company-milestones.md#milestone-kurhan) | Czy cyfrowy model odzwierciedla rzeczywistą produkcję bez rutynowego ręcznego zbierania danych? | Cyfrowy bliźniak obejmuje uzgodniony zakres produkcji. Zwykła praca nie wymaga ręcznego utrzymywania jego zapisów. | Dopuszczone są audyty i wyjątkowe korekty. Obserwacja nie oznacza autonomicznego wypieku ani automatycznego zatwierdzania jakości. |
| [Kofun](company-milestones.md#milestone-kofun) | Czy potrafimy skalować biznes technologiczny dla piekarni? | Sprzedaż rozwiązań programowych i sprzętowych staje się głównym kierunkiem firmy. Niezależni klienci płacą, pozostają klientami, a wdrożenia i obsługa mają uzasadnioną ekonomikę i nie zależą od osobistej pracy założyciela przy każdym zakładzie. | Własna piekarnia dowodzi użyteczności wewnętrznej. Dopiero zewnętrzne wdrożenia dowodzą przenoszalności, a utrzymanie klientów i ekonomika — trwałości biznesu. |
| [Kaldera](company-milestones.md#milestone-kaldera) | Czy sprawdzona technologia ma wartość także poza piekarniami? | Firma uzyskuje powtarzalne, płatne zastosowania w wybranym obszarze produkcji poza piekarnictwem, zachowując użyteczny wspólny rdzeń produktu. | Nowa etykieta, prezentacja lub pojedynczy projekt na zamówienie nie dowodzą przenoszalnego biznesu. Docelowa branża pozostaje do wyboru. |

## Logika rozwoju

1. **Kopczyk ogranicza ryzyko decyzji inwestycyjnej.** Ujawnia wymagany poziom sprzedaży, ograniczenia produkcji i brakujące dane przed wydaniem kapitału. Nie wymusza otwarcia piekarni, jeśli wynik jest niekorzystny.
2. **Kopiec weryfikuje założenia na podstawie działalności.** Powstają rzeczywiste dane o sprzedaży, pracy, stratach i kosztach. Różnice względem modelu służą kolejnym decyzjom. Dawne założenia pozostają w zapisie.
3. **Kurhan usuwa rutynową pracę przy pozyskiwaniu danych.** Pozwala oceniać rzeczywistą produkcję bez utrzymywania równoległego ręcznego rejestru. CV, ML, algorytmy i czujniki dobiera się do potrzeb obserwacji i decyzji.
4. **Kofun zamienia wewnętrznie sprawdzoną technologię w skalowalną ofertę.** Oprócz rozwoju funkcji wymaga sprzedaży, wdrażania, utrzymania i obsługi sprzętu u klientów.
5. **Kaldera sprawdza przenoszalność poza pierwotną branżę.** Firma wybiera sąsiedni rynek na podstawie problemu klienta i dowodów handlowych. Nie zakłada z góry uniwersalnego systemu dla każdej produkcji.

Kolejność opisuje narastanie dowodów. Rozmowy z klientami, badania sprzętu czy rozpoznanie sąsiednich branż mogą zacząć się wcześniej. Nie trzeba czekać z całą pracą do formalnego osiągnięcia poprzedniego kamienia. Nie wolno jednak zastępować brakującego dowodu wcześniejszego etapu sukcesem późniejszego eksperymentu.

## Jak zakres aplikacji wspiera rozwój firmy

[Plan produktu](product-plan.md) zawiera jedyny przegląd portfela oprogramowania. Listę zadań i stan ich realizacji prowadzi się w [projektach](projects/README.md). Mapa wyjaśnia, dlaczego firma wybiera dany przyrost.

| Obszar portfela | Wkład w drogę firmy | Czego sam nie potwierdza |
|---|---|---|
| [Receptury i skalowanie partii](product-plan.md#mvp-0) | Podstawa danych dla Kopczyka i pracy piekarni | Gotowości całej oceny inwestycji |
| [Podstawowy scenariusz otwarcia](product-plan.md#mvp-1) i [porównanie wariantów otwarcia](product-plan.md#mvp-2) | Główna istniejąca ścieżka do Kopczyka | Rzeczywistego popytu, otwarcia ani samodzielnego utrzymania piekarni |
| [Kopiec Intelligence](architecture/kopiec-intelligence.md) | W Kopczyku można użyć syntetycznego przebiegu do przeglądu źródeł i zaplanowania lokalnego pomiaru. Próbę można też wykonać ręcznie. W Kopcu: porównanie oczekiwań z faktycznymi wynikami po uzyskaniu danych. | Poprawności źródła, potwierdzenia hipotezy lub realizacji dowolnej bramki kamienia milowego |
| OBS, PLN, WRK, OPS i rozliczenia ECO | Wybrane, połączone przepływy codziennej działalności dla Kopca | Konieczności ukończenia wszystkich projektów ani rentowności wynikającej z samego wdrożenia |
| EVT, PRC, STK, MAP, QLT i nowe źródła automatyczne | Podstawa semantyczna i obserwacyjna Kurhanu | Istnienia automatycznego pozyskiwania danych w obecnym zakresie EVT |
| DEM, OPT, FER, AST | Możliwa poprawa decyzji i wyniku na kolejnych etapach | Obowiązku wdrożenia każdego modelu ani przewagi ML bez pomiaru |
| Oferta dla zewnętrznych klientów | Nowy zakres potrzebny dla Kofuna | Pokrycia przez obecny projekt B2B, który dotyczy zamówień na wyroby piekarni |
| Adaptacja do nowej branży | Nowy zakres potrzebny dla Kaldery | Potrzeby przebudowy obecnego produktu na platformę ogólną już teraz |

Do oceny etapu wybiera się funkcje i przepływy potrzebne do uzyskania określonego dowodu biznesowego. Samo ukończenie projektu w aplikacji nie potwierdza osiągnięcia etapu.

## Zasady inwestowania wysiłku

- **Najpierw dowód dla decyzji.** Przyrost ma określone zastosowanie, odbiorcę, koszt utrzymania i sposób oceny wartości zgodnie z [zasadami wyboru projektów](product-plan.md#selection-guidance).
- **Dane zbierane ręcznie wystarczają na początek.** Dla Kopczyka i Kopca trzeba udokumentować ich źródło i kontekst.
- **Nie ukrywamy kosztu eksperymentu.** Wynik piekarni, nakłady technologiczne oraz wynik całej firmy muszą dać się rozróżnić i uzgodnić. Sposób podziału wspólnych kosztów pozostaje do ustalenia.
- **Wewnętrzny sukces nie zastępuje rynku.** Kurhan dowodzi działania we własnym zakładzie; Kofun wymaga niezależnych płacących klientów; Kaldera wymaga zastosowań poza piekarnictwem.
- **Przejście dalej zależy od wyników.** Nieopłacalny wariant, nierzetelna automatyzacja lub brak popytu na technologię uzasadniają zmianę zakresu, odłożenie inwestycji albo zatrzymanie prac w danym kierunku.
- **Nie ma obowiązku odejścia od piekarni.** Kofun zmienia główny kierunek biznesu. Utrzymanie, delegowanie, sprzedaż lub zamknięcie własnej piekarni wymaga osobnej decyzji; żadna z tych opcji nie została wybrana.

## Jak używać mapy

Przy wyborze następnego przyrostu wskaż kamień, brakujący dowód i ograniczony przepływ, który ma go dostarczyć. Przed oceną osiągnięcia kamienia zastosuj [procedurę i pakiet dowodowy](company-milestones.md#milestone-review). Najpierw zatwierdź brakujące parametry; nie dopasowuj ich po zobaczeniu wyniku.

[Plan przyjęcia mapy](plans/2026-12-05-1809-company-roadmap-adoption-plan.md) porządkuje kolejne decyzje. [Luki](company-milestones.md#roadmap-gaps) wskazują moment, przed którym trzeba je rozstrzygnąć. Nie są drugim rejestrem wykonania ani deklaracją obecnego poziomu firmy.
