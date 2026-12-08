# FER — Obserwacje i prognoza fermentacji

[Specyfikacja FER](../specs/fermentation.md) opisuje obserwacje fermentacji. Dopuszczalny czas oczekiwania w modelu procesu można podać ręcznie już wcześniej. Obowiązują [zasady opisu zadań i dowodów](README.md#task-contract).

### TASK-FER-001

**Cel/przepływ:** piekarz zapisuje kontekst partii, temperaturę i czas fermentacji w masie, rozrostu i chłodzenia, opcjonalne pH, kwasowość, wilgotność i aktywność zakwasu, ocenę, wynik i zdjęcie oraz ponownie odczytuje historię. **Zakres wymagań:** FER-REQ-001–004, FER-REQ-009 / FER-AC-001–003, FER-AC-007 (historia i dostęp). Wejścia: wersja REC, mąka, hydracja, udział zakwasu i sól z podstawami odniesienia, rozróżnienie temperatury ciasta i urządzenia, historia zakwasu, czas i źródło; brak opcjonalnego pomiaru nie blokuje przepływu. Bez deklarowania gotowości modelu lub zatwierdzenia HACCP.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [REC-REQ-001](../specs/recipes.md#rec-req-001), [EVT-REQ-001](../specs/production-records.md#evt-req-001), [EVT-REQ-002](../specs/production-records.md#evt-req-002) | Historyczny skład i pochodzenie korekt; dopuszczone ręczne obserwacje ze źródłem | start |
| release-gate | [FER-REQ-004](../specs/fermentation.md#fer-req-004), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Rzeczywisty kontekst i ocena własnych partii przed deklaracją kalibracji oraz ochrona zdjęć | release |

**Stan:** in-progress. **Warunek decyzyjny:** DEC-002 tylko dla wspólnego trwałego strumienia obserwacji, DEC-001 dla zależnych mas. **Gotowość:** skala oceny i punkt stwierdzenia gotowości muszą pochodzić od piekarza lub z procedury jako wejście z określoną kwalifikacją, nie uniwersalna DEC. **Dowody:** [lokalne dowody syntetyczne](../verification/fermentation-observations.md) obejmują historię po publikacji nowej receptury, niejednoznaczne 20%, nocny zapis z luką i korektą 24→25°C, przyrost objętości 0,8 l, ocenę, prywatne zdjęcie, odmowy dostępu i odczyt z odtworzonej kopii. Weryfikacja przeglądarkowa i zgody na rzeczywiste użycie pozostają otwarte.

### TASK-FER-002

**Cel/przepływ:** osoba kalibrująca buduje prosty model bazowy regułowy lub kinetyczny temperatura–czas na własnych partiach, wersjonuje go, prognozuje okno kontroli i niepewność oraz porównuje nowe partie z oceną doświadczonego piekarza i rzeczywistym wypiekiem. **Zakres wymagań:** FER-REQ-005–009 / FER-AC-004–007. Wejścia: jawne założenia, kontekst, parametry modelu bazowego, niepewność i dostarczona reguła alarmowa; wady wypieków, stabilność jakości i koszt czujników. Bez nowego modelu mikrobiologicznego, automatycznej decyzji o gotowości lub bezpieczeństwie ani wymyślonego progu temperatury, błędu lub długości historii.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-FER-001](#task-fer-001) | Wersjonowane obserwacje własnych partii | demonstration |
| optional-adapter | [OPT-REQ-004](../specs/optimization.md#opt-req-004) | Późniejsze użycie prognozy, nie zależność blokująca w przeciwnym kierunku | demonstration |
| release-gate | [FER-REQ-008](../specs/fermentation.md#fer-req-008), [TASK-ASS-008](engineering-assurance.md#task-ass-008) | Weryfikacja piekarza na nowych partiach i stosowna procedura rzeczywistego użycia do kontroli jakości | release |

**Stan:** not-started. **Warunki decyzyjne:** metoda, model bazowy i kryterium oceny należą do ograniczonego planu zadania; profile, kalibracja i ocena to wejścia z określoną kwalifikacją, nie nowa DEC dla całego produktu. **Gotowość:** rezultat określony, brak danych empirycznych i planu. **Dowody:** P1–10 użyte do kalibracji nie są P11 używaną do walidacji; 12:00 wobec 12:20 daje błąd 20. Niepewność i brak kontekstu dają ostrzeżenie; 4→9°C uruchamia dostarczoną regułę alarmową, nie decyzję bezpieczeństwa. Wersja v2 nie nadpisuje starej ocenionej prognozy; brak danych o wadach, stabilności lub koszcie nie oznacza 0. Dowody: brak.
