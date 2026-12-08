# QLT — Urządzenia, alarmy i decyzja człowieka

[Specyfikacja QLT](../specs/quality-monitoring.md) opisuje monitorowanie jakości. Przed użyciem w zakładzie oceń procedurę zakładową i stosowane w niej progi. Obowiązują [wspólne wymagania dotyczące dowodów](README.md#common-evidence).

### TASK-QLT-001

**Cel/przepływ:** operator monitoruje jedno krytyczne urządzenie wybrane analizą ryzyka, rozpoznaje alarmy czujnika, sieci, kalibracji i zakresu, zapisuje przegląd, czyszczenie, naprawę lub działanie ze wskazaniem człowieka i dowodu oraz wiąże je z partią. **Zakres wymagań:** QLT-REQ-001–005, QLT-REQ-008 / QLT-AC-001–003, QLT-AC-004 (partia), QLT-AC-006. Wejścia: rzeczywiste urządzenie i źródło, znaczniki czasu, °C i jakość pomiaru, wybrana procedura i wersja, czas reakcji alarmu, odbiorca i ważność kalibracji. Bez CV/AI/CAPP i certyfikacji HACCP.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| contract-input | [REC-REQ-001](../specs/recipes.md#rec-req-001), [EVT-REQ-001](../specs/production-records.md#evt-req-001) | Tożsamość produktu i partii bez bramki pełnego schematu | start |
| release-gate | [TASK-ASS-008](engineering-assurance.md#task-ass-008), [QLT-REQ-007](../specs/quality-monitoring.md#qlt-req-007) | Dowody prób rzeczywistego urządzenia, awarii i procedury ręcznej oraz uprawnienia człowieka przed wydaniem | release |

**Stan:** in-progress. Dziennik syntetyczny ma zweryfikowany odczyt demonstracyjny i zapis działań operatora. **Warunki decyzyjne:** profile urządzenia i procedury są wejściami przed demonstracją sprzętu, nie globalną DEC. **Gotowość:** rzeczywisty sprzęt, źródło i procedura pozostają niezweryfikowane. **Dowody:** po awarii ostatni poprawny odczyt nie daje zielonego stanu; cztery typy usterek są rozróżnione, duplikat źródłowy liczony raz, potwierdzenie odbioru alarmu nie oznacza usunięcia przyczyny. Konserwacja i działanie mają autora, czas i dowód; nieznanej partii nie zgaduje się. Odmowa zatwierdzenia lub przekroczenie czasu oczekiwania nie oznaczają sukcesu. [Dowody zakresu syntetycznego](../verification/quality-journal.md); próby urządzenia i dopuszczenie do użycia pozostają otwarte.

### TASK-QLT-002

**Cel/przepływ:** osoba odpowiedzialna za bezpieczeństwo żywności odczytuje kompletny raport powiązany z procedurą i jawnie zapisuje decyzję po próbach awarii i procedury ręcznej. **Zakres wymagań:** QLT-REQ-006–007 / QLT-AC-004 (przegląd), QLT-AC-005. Wejścia: rzeczywista zatwierdzona procedura, rola, wersja i reguły zamknięcia; bez automatycznej decyzji bezpieczeństwa na podstawie danych, AI lub kompletności raportu.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| implementation-prerequisite | [TASK-QLT-001](#task-qlt-001) | Rzeczywisty raport dziennika, alarmów i działań | demonstration |
| release-gate | [TASK-ASS-008](engineering-assurance.md#task-ass-008), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Ocena stosowania HACCP i identyfikowalności, rzeczywista procedura i zatwierdzenie człowieka; nie certyfikat | release |

**Stan:** not-started. **Warunki decyzyjne:** istniejące kwalifikacje prawne i proceduralne oraz wyznaczona osoba zatwierdzająca w domenie, nie wymyślone progi lub globalna DEC. **Gotowość:** kontrakt określony, brak dowodów procedury i prób awarii. **Dowody:** awaria sieci 08:00–08:20 oraz próby błędnego odczytu, kalibracji i postępowania ręcznego; wykrycie o 08:03 od początku 08:00 daje 3 min. Raport ujawnia utratę danych, straty i kompletność dokumentacji bez fikcyjnych odzyskanych pomiarów; decyzja wskazuje osobę, wersję i datę, a brak uprawnienia skutkuje odmową zatwierdzenia. Dowody: brak.

### TASK-QLT-003

**Cel/przepływ:** osoba oceniająca opcjonalnie porównuje kolor skórki, rozmiar, kształt i nacięcia z zatwierdzoną referencją oraz odczytuje pomocnicze różnice jakości. **Zakres wymagań:** QLT-REQ-009 / QLT-AC-007. Wejścia: wybrany zakres obrazu i referencja człowieka; monitoring działa bez CV. Bez identyfikacji lub oceny pracowników i autonomicznych decyzji bezpieczeństwa.

| Typ | Cel | Zakres / warunek | Faza |
|---|---|---|---|
| optional-adapter | [QLT-REQ-009](../specs/quality-monitoring.md#qlt-req-009) | Źródło obrazu z kamery i osobny wybór zakresu | demonstration |
| release-gate | [TASK-ASS-008](engineering-assurance.md#task-ass-008), [TASK-ASS-005](engineering-assurance.md#task-ass-005) | Osobne zatwierdzenie wartości, konieczności, proporcjonalności, prywatności i podstaw prawnych przed wdrożeniem | release |

**Stan:** not-started. **Warunki decyzyjne:** opcjonalne przyjęcie rozwiązania i przegląd prawny, nie globalna blokada innych zadań QLT. **Gotowość:** wejścia dotyczące wartości, referencji i uprawnień są niezweryfikowane. **Dowody:** po wyłączeniu kamery dziennik i alarmy nadal działają; pomocnicza różnica nacięcia nie oznacza zatwierdzenia. Bez odrębnego przeglądu nie ma wdrożenia; pracownicy nie są oceniani. Dowody: brak.
