# KoPieC — audyt dokumentacji i wykonalności

**Data:** 2026-12-08 · **Status:** raport dla właściciela przed decyzją inwestycyjną.

**Podstawa:** lokalna kopia robocza rewizji `e99bbd30fbda8e39696cc2aaf7b8ca166eae1b18` z zastanymi zmianami. Nowa mapa rozwoju i warunki uznania etapów były dostępne jako pliki nieśledzone przez Git, poza wskazaną rewizją.

## Werdykt

**Kontynuować ograniczoną walidację Kopczyka. Wstrzymać zgodę na inwestycję w konkretny zakład do zebrania dowodów popytu, procesu, lokalu i płynności.** Nie ma podstaw do odrzucenia koncepcji; nie ma też danych pozwalających potwierdzić jej opłacalność.

| Przedmiot oceny | Wynik | Znaczenie |
|---|---|---|
| Dokumentacja jako system wiedzy | **3/5**, pewność średnia | Dobrze rozdziela odpowiedzialności i rodzaje dowodów; aktualność odsyłaczy i statusów jest nierówna. |
| Pakiet do oceny inwestycji w piekarnię | **41/100**, pokrycie ocen dokumentacyjnych 100% wag | Ocena obejmuje wyłącznie udostępniony pakiet. Wagi i uzasadnienia w raporcie 02. |
| Wykonalność rzeczywistego biznesu | **NE**, pokrycie ocen liczbowych 0% wag | Nieznane są lokalny popyt, konkretne nakłady, pełne koszty, technologia zakładu i finansowanie. NE nie oznacza zera. |
| Walidacja | Dowody syntetyczne; brak przekazanego lokalnego pakietu pomiarów | Historyczne raporty testów nie są próbą produkcyjną ani badaniem rynku. |
| Najbliższy etap | **CONDITIONAL GO: próba Kopczyka** | Najpierw przypadek, role, limit wydatku i źródłowe wejścia. Nie przyznano formalnie kamienia. |
| Uruchomienie zakładu / finansowanie | **HOLD** na podstawie tego pakietu | Brakuje danych do decyzji. Nie jest to stwierdzenie nielegalności ani odmowa finansowania. |

## Co zachować

1. **Pięć etapów firmy, oddzielonych od wersji aplikacji.** Kopczyk → Kopiec → Kurhan → Kofun → Kaldera ma logiczne, warunkowe znaczenie. Nie potrzeba dziś pełnej instrukcji Kaldery.
2. **Brak danych nie jest zerem.** Receptury, nakład pracy, zdolność, popyt, wynik i gotówka mają odrębne znaczenia. Ujemny wariant jest prawidłowym wynikiem analizy.
3. **Ręczne pomiary są dopuszczalne.** Pierwszą ocenę można przeprowadzić bez rejestratora, AI i pełnego mechanizmu optymalizacji.
4. **Praca właściciela i R&D mają być widoczne.** Dokumentacja zabrania wykazywania rentowności przez pominięcie pracy lub subsydiowanie zwykłych strat piekarni technologią.

Podstawa: DOC-001–006, zwłaszcza `company-milestones.md:13,49,63–71` i `product-plan.md:25–43,67–75`.

## Najważniejsze ustalenia

- **FND-001 / P1:** brak lokalnej próby popytu powiązanej z wymaganą marżą i następnym wydatkiem. Rachunek wyznacza wymaganą sprzedaż. Liczbę klientów trzeba sprawdzić w terenie.
- **FND-002 / P1:** brak datowanego modelu płynności przygotowania i rozruchu. Uproszczony miesiąc celowo tego nie obejmuje. Arkusz poza aplikacją wystarczy jako następny krok.
- **FND-003 / P1:** brak kompletnego pomiaru procesu na porównywalnym sprzęcie i w docelowej obsadzie. Czas wypieku nie jest czasem pracy ani przepustowością całego zakładu.
- **FND-004–006 / P1:** brak pakietu konkretnego lokalu, procedur zakładowych, alergenów i trwałości oraz zatwierdzonego limitu czasu/ekspozycji i podziału kosztów piekarnia–technologia.
- **FND-008–012 / P2:** pięć ustaleń dotyczących spójności, aktualności i pochodzenia dokumentów. Na tym etapie zaproponowano poprawki; dokumenty źródłowe pozostały bez zmian.

Nie wykazano obecnego P0: nie otrzymano dowodu rozpoczęcia niezgodnej działalności ani niewypłacalności. **Przed rzeczywistą sprzedażą brak potwierdzenia koniecznych warunków prawnych i bezpieczeństwa jest blokerem odpowiedniej bramki**, niezależnie od punktacji.

## Co mówią liczby

Niezależne przeliczenie ilustracji potwierdza: `460 − 224 − 100 − 80 = 56 PLN` przed obciążeniami i celem właściciela; `24 000 / (20 − 10) = 2 400 szt.`; `120 000 / 2 000 = 60 miesięcy`. W ostatniej ilustracji spadek wpływów z 40 000 do 38 000 PLN/miesiąc przy stałych wydatkach usuwa całą nadwyżkę. Nie przenosimy tych kwot do budżetu KoPieC.

## Decyzje teraz i po pomiarach

**Teraz:** wyznaczyć właścicieli dowodów; wybrać jeden lokalny wariant i alternatywę; zatwierdzić budżet oraz czas taniej walidacji; zlecić wyceny i przegląd lokalu. Przygotować legalną próbę sprzedaży po ustaleniu właściwych warunków.

**Odroczyć:** wiążący najem i zakupy o istotnym koszcie wyjścia, obietnicę zwrotu, skalowanie B2B, zakup automatyzacji i deklarację kwalifikowalności do dotacji. Decyzję o inwestycji oprzeć na wspólnym pakiecie: sprzedaż × marża × wykonalna produkcja × dostępna gotówka × zgodność.

## Zakres i ograniczenia

Przegląd obejmuje wszystkie pięć etapów i wszystkie 12 dziedzin wskazanych w zleceniu audytu. Zakres sprawdzenia źródeł różni się między dziedzinami. Inwentaryzacja rozróżnia pełny odczyt, odczyt częściowy i samo wykrycie pliku. Nie przeprowadzono kontroli zakładu, wywiadu z właścicielem ani ponownego uruchomienia aplikacji. Nie odczytano wszystkich archiwalnych plików i obrazów. Nie uzyskano pełnych aktualnych tekstów aktów przez EUR-Lex; zweryfikowano wskazane materiały GIS/PIP, z ograniczeniami opisanymi w raporcie 06. Próba przypadków obejmuje cztery firmy; nie spełnia celu 3 sukcesy / 3 porażki / 2 mieszane i nie dowodzi rentowności żadnej z nich.

## Jak czytać pakiet

- [01 — materiały i źródła prawdy](01-document-inventory.md)
- [02 — ocena biznesowa i punktacja](02-business-due-diligence.md)
- [03 — badania i przypadki](03-research-and-case-studies.md)
- [04 — obliczenia i brakujące modele](04-financial-and-operational-validation.md)
- [05 — karty wszystkich etapów](05-roadmap-stage-gates.md)
- [06 — zgodność i finansowanie](06-compliance-and-funding-readiness.md)
- [07 — ryzyka i scenariusz porażki](07-red-team-and-risk-register.md)
- [08 — ustalenia i działania CSV](08-findings-and-remediation.csv)
- [09 — docelowe dokumenty i gotowe szablony](09-target-documentation.md)
- [10 — założenia i dowody CSV](10-assumptions-and-evidence.csv)
- [11 — źródła zewnętrzne](11-source-register.md)
- [12 — decyzje i plan 7/30/90 dni](12-owner-decisions-and-action-plan.md)
- [13 — kontrola jakości i pozostałe ograniczenia](13-quality-check.md)
