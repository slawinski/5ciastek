# 05 — Mapa rozwoju i warunki przejścia

Zachowujemy pięć istniejących kamieni i ich obowiązujące warunki, w tym `GATE-KOPCZYK-*`. Oznaczenia `GATE-AUD-*` wskazują **decyzje proponowane w audycie**. Audyt nie potwierdził osiągnięcia żadnego etapu. Role wymagają wskazania osób. Kwoty, okresy obserwacji i progi nieustalone w źródłach pozostają DO UZUPEŁNIENIA.

## GATE-AUD-01 — Kopczyk: rzetelna ocena wariantu

- **Cel/zakres:** odtworzyć bazę i alternatywę z jawnych danych, rozdzielając wykonalność planu, wymagany dochód i niewiadome. Poza zakresem: dowód realnego popytu i pozwolenie na otwarcie.
- **Wejście:** ROADMAP-GAP-001/014; konkretny przypadek, wersja kryteriów, decydent i osoba sprawdzająca. Dla rzeczywistych danych obowiązują osobne warunki DOC-023.
- **Zasoby:** właściciel, piekarz dostarczający pomiar, finanse/sprawdzający; istniejący kalkulator i prosty arkusz. Budżet oraz godziny analizy zatwierdza właściciel przed pracą.
- **Realizacja/zależności:** dane → zapis bazy → alternatywa → przebieg → niezależny rachunek → zapis ograniczeń. Dostarczenie źródeł jest na ścieżce krytycznej. Próbę można przeprowadzić bez automatycznego rejestratora.
- **Walidacja:** koszt najmu zmienia wynik; brak kosztu pozostaje brakiem; niedodatnia nadwyżka nie daje skończonego zwrotu; dawna wersja nie znika. Reprezentatywny proces ma pełną granicę czasu i WIP.
- **Finanse/ekspozycja:** tylko zatwierdzony budżet próby; nie przenosić syntetycznych 120000 PLN do nakładu. Limit pracy i kosztu: DEC-AUD-002.
- **Ryzyko/awaria:** dane z innej maszyny mogą być estymacją; zachować arkusz/karty ręczne przy braku dopuszczenia aplikacji.
- **Decyzja:** GO po udokumentowaniu wszystkich obowiązujących warunków; CONDITIONAL GO dla przygotowania i próby po podjęciu wymaganych decyzji; HOLD dla formalnego uznania przy brakach. PIVOT do prostszej metody, jeśli aplikacja kosztuje więcej niż informacja, którą daje; STOP konkretnego wariantu, jeśli analiza wykaże, że żadne rozwiązanie nie mieści się w limitach właściciela.
- **Ocena:** dokumentacja 4/5 jako metoda; rzeczywisty wariant NE. Pewność średnia.

## GATE-AUD-02 — Decyzja o zobowiązaniu kapitału między Kopczykiem a Kopcem

Osobna decyzja inwestycyjna między istniejącymi etapami nie wymaga rozbudowy MVP. **HOLD** do łącznego przedstawienia dowodów lokalnego popytu, reprezentatywnego procesu, ofert i technicznej możliwości adaptacji, planu zgodności oraz zabezpieczenia minimalnego salda gotówki. Koszt wyjścia z najmu, zaliczki i warunki dotacji sprawdzić przed zobowiązaniem.

GO oznacza datowaną decyzję właściciela, który zna skalę ryzyka finansowego. Zysk pozostaje niepewny. CONDITIONAL GO może dotyczyć wyłącznie wskazanych prac, z których można się wycofać. Sprzedaż wymaga odpowiedniego dopuszczenia. Powiązania: FND-001–006, REQ-AUD-001–009.

## GATE-AUD-03 — Kopiec: działająca, samodzielna piekarnia

- **Cel/zakres:** realna produkcja i handel; wybrane połączone przepływy KopiecOS; powtarzalne pokrycie kosztów i pracy właściciela. Nie wymaga pełnej automatyzacji.
- **Wejście:** pozytywna decyzja inwestycyjna GATE-AUD-02, właściwe warunki rozpoczęcia działalności, minimalna obsada, finansowanie rozruchu. Przed okresem oceny zatwierdzić ROADMAP-GAP-002/003.
- **Zasoby:** konkretny lokal/sprzęt, właściciel-piekarz, sprzedaż i zastępstwo, księgowość oraz bezpieczeństwo żywności; środki dostępne na czas, nie oczekiwana dotacja.
- **Realizacja/zależności:** ocena lokalu → warunkowe/zweryfikowane zobowiązanie → adaptacja/dopuszczenie → próba → start → stabilizacja. Ścieżkę krytyczną determinują faktyczne terminy mediów, adaptacji i organów; dziś nie ma danych do datowania.
- **Walidacja:** uzgodnione plan–produkcja–sprzedaż–odpad–koszty i księgowość w reprezentatywnym okresie; wartość pracy i odtworzenie wyposażenia uwzględnione; jawne saldo firmy i alokacja R&D. Jednego dobrego tygodnia nie ekstrapolować.
- **Finanse:** budżet przygotowania i 12 miesięcy, maksymalna luka i źródło pokrycia; osobna rezerwa osobista. Limit dopłat ustalić przed startem.
- **Ryzyka/reakcja:** choroba, awaria, słaby popyt; mniejszy miks i bezpieczne zawieszenie produkcji według procedury zamiast ukrytych dopłat.
- **Decyzja:** GO po udokumentowaniu obowiązujących warunków na podstawie rzeczywistej działalności; dziś HOLD dla startu i uznania etapu na podstawie tego pakietu. PIVOT, jeśli popyt istnieje, ale detal lub lokal nie pozwala utrzymać marży. STOP kolejnych zobowiązań po osiągnięciu zatwierdzonego limitu strat bez wiarygodnej korekty.
- **Ocena:** dokumentacja 3/5 jako kontrakt pomiaru; wykonanie/wykonalność NE. Nie stwierdzono, że działalność już się rozpoczęła.

## GATE-AUD-04 — Kurhan: wiarygodna automatyczna obserwacja

- **Cel/zakres:** rzeczywiste fakty uzgodnionego przebiegu bez rutynowego ręcznego utrzymywania modelu; nie autonomiczna decyzja o żywności.
- **Wejście:** proces odniesienia, granice i fakty ROADMAP-GAP-004; progi i okres 005; kontrakt źródeł 006. Rozpoznanie można prowadzić wcześniej, lecz brak dowodów Kopca nie znika.
- **Zasoby:** właściciel procesu, inżynier źródeł, osoba walidująca niezależne odniesienie, sprzęt uzasadniony pomiarem wartości.
- **Realizacja:** mapa faktów → pomiar ręczny odniesienia → ograniczony prototyp → reprezentatywna próba → awaria i odtworzenie. Brak rozpoznawalnej tożsamości partii blokuje zależny zakres, nie uzasadnia zgadywania.
- **Walidacja:** kompletność, błędy ilości/czasu/przypisań, opóźnienie, czas interwencji; utrata źródła widoczna, ponowienie bez duplikatów. Progi z ryzyka decyzji i kosztu błędu, zatwierdzone przed próbą.
- **Finanse:** osobny budżet R&D, TCO czujników, kalibracji, czyszczenia i serwisu; porównać z kosztem ręcznej ewidencji.
- **Ryzyko/reakcja:** ukryta praca operatora i złudna kompletność; ręczny tryb awaryjny chroni zakład, ale liczy się jako interwencja.
- **Decyzja:** dziś CONDITIONAL GO wyłącznie na ograniczone rozpoznanie po zatwierdzeniu budżetu; HOLD dla zakupu i uznania etapu. PIVOT do prostszych źródeł, jeśli poprawiają wynik ekonomiczny; STOP automatyzacji w tym zakresie, jeśli błąd lub koszt przekracza zatwierdzone limity.
- **Ocena:** dokumentacja 4/5 jako przyszły kontrakt; wykonalność NE.

## GATE-AUD-05 — Kofun: powtarzalna sprzedaż technologii

- **Cel/zakres:** niezależni płacący klienci, trwałe użycie i uzasadniona ekonomika dostarczenia. Zamówienia B2B pieczywa nie są dowodem Kofuna.
- **Wejście:** segment/problem/wartość i skala dowodu (007), oferta/ekonomika (008), rola piekarni (009), warunki danych (010) i sprzętu (011).
- **Zasoby:** sprzedaż, produkt, wdrożenie i serwis możliwe do wykonania przez inną osobę/partnera, umowy i finansowanie cyklu sprzętu.
- **Realizacja:** rozmowy i obserwacja → płatny pilotaż → pomiar wartości → następne niezależne wdrożenie → retencja → decyzja o skali. Rozmowy mogą zacząć się teraz; pełny kontrakt wielu klientów dopiero przed odpowiednim użyciem.
- **Walidacja:** płatności, użycie, efekt klienta, utrzymanie i rezygnacje; koszt pozyskania, instalacji, szkolenia, infrastruktury, wsparcia i wymiany dla tej samej kohorty/okresu. Jednorazowy sprzęt oddzielony od przychodu powtarzalnego.
- **Finanse:** kapitał obrotowy sprzętu i pełne koszty założyciela; nie przyjmować nieskończonej wartości klienta z pierwszej faktury.
- **Ryzyko/reakcja:** każdy klient staje się projektem usługowym; zawęzić ofertę lub jawnie wybrać usługi, zamiast deklarować skalowalny produkt.
- **Decyzja:** CONDITIONAL GO dla rozmów po ustaleniu limitu pracy; HOLD dla zwiększania skali. GO po wykazaniu powtarzalności i opłacalności zgodnie z obowiązującymi warunkami; PIVOT/STOP, jeśli klienci nie chcą płacić za oferowaną wartość lub przychody nie pokrywają kosztów obsługi.
- **Ocena:** dokumentacja 4/5 jako opcja strategiczna; wykonalność NE.

## GATE-AUD-06 — Kaldera: nowa branża

- **Cel/zakres:** wielokrotne płatne zastosowanie wspólnego rdzenia technologii poza piekarnictwem.
- **Wejście:** wybór rynku i dowodu 012, reguły rdzenia/adaptacji 013, wyniki biznesu technologicznego oraz ograniczony budżet ekspansji.
- **Zasoby:** właściciel biznesu, produkt i ekspert nowej domeny; zdolność wsparcia bez osłabienia obecnych klientów.
- **Realizacja:** porównanie sąsiednich potrzeb → wybrana domena → płatna próba → drugi niezależny przypadek → ocena kosztu ponownego użycia. Nie narzucamy dziś docelowej branży.
- **Walidacja:** wartość, płatności, zakres rzeczywiście wspólnych reguł i koszt kolejnego wdrożenia; odrębne wymagania bezpieczeństwa nowej domeny.
- **Finanse:** osobne koszty wejścia, utrzymania i utraconych możliwości na rynku piekarskim; maksymalny koszt adaptacji do zatwierdzenia.
- **Ryzyko/reakcja:** ukryte tworzenie nowej firmy usługowej dla każdego klienta; zmniejszyć zakres lub wrócić do bazowej oferty.
- **Decyzja:** dziś HOLD dla zobowiązania kapitału. Można rozpocząć ograniczoną analizę dostępnych źródeł przed uznaniem etapu. GO po udokumentowaniu obowiązujących warunków; PIVOT/STOP, gdy wspólny rdzeń nie daje powtarzalnej korzyści.
- **Ocena:** dokumentacja 4/5 jako warunkowy kierunek; wykonalność NE.

## Kolejność i terminy

Nie ustanawiać dat etapów na podstawie nazw. Najbliższa ścieżka: decyzje właściciela → źródła rynku/procesu/ofert (równolegle) → spójny model → przegląd inwestycyjny. Stan audytu i plan 7/30/90 dni znajdują się w 12. Progi finansowe wynikają z kosztów i tolerancji strat; progi produkcyjne z terminów i jakości; prawne z właściwej procedury. Średnia ocen nigdy nie zastępuje niespełnionej bramki.
