<a id="project-delivery-records"></a>

# Rejestr realizacji projektów

Zacznij od [portfela projektów](../product-plan.md), wybierz poniżej jedno zadanie, a następnie przeczytaj wskazane dla niego REQ/AC, [decyzje](../decisions.md) i właściwą politykę. **Bieżący stan zadania zapisuje się wyłącznie w jego sekcji w projekcie.** Ani ten indeks, ani portfel nie powielają stanów realizacji.

| Klucz | Projekt | Odpowiedzialność za kontrakt |
|---|---|---|
| REC | [Receptury](recipes.md) | REC; architektura, migracja i realizacja interfejsu |
| INV | [Scenariusze inwestycyjne](investment-scenarios.md) | SCN, PRC, STK, ECO |
| OBS | [Rejestracja produkcji](production-recording.md) | EVT, PRC |
| PLN | [Planowanie produkcji](production-planning.md) | PLN |
| WRK | [Zespół i czas pracy](workforce.md) | WRK, PRC |
| OPS | [Bilanse operacyjne](operational-balances.md) | SAL, STK, ECO |
| MAP | [Mapa przepływu](flow-map.md) | MAP, projekcja EVT |
| DEM | [Popyt](demand.md) | DEM |
| OPT | [Optymalizacja](optimization.md) | OPT, PRC |
| FER | [Fermentacja](fermentation.md) | FER |
| QLT | [Monitorowanie jakości](quality-monitoring.md) | QLT |
| B2B | [Zamówienia B2B](b2b-orders.md) | B2B |
| AST | [Asystent właściciela](owner-assistant.md) | AST; korzysta z SCN/ECO |
| ASS | [Zapewnienie jakości technicznej](engineering-assurance.md) | Istniejące polityki kontroli technicznej i projektowania interfejsu, bez tworzenia nowych obszarów funkcjonalnych |

<a id="task-contract"></a>

## Kontrakt zadania

Zakresy identyfikatorów w opisach zadań obejmują oba końce przedziału i **zawierają prefiks**. Każdy identyfikator odsyła do nagłówka w znakach ASCII we właściwej specyfikacji wskazanej w [rejestrze obszarów funkcjonalnych](../specs/README.md#capability-registry). Zakres określa odpowiedzialność za przyszłą implementację i jej wykazanie, a nie stopień ukończenia produktu. Wspólne wymaganie może być sprawdzane przez kilku odbiorców, ale ma jedno wiążące źródło. Przy kontroli inżynierskiej wskaż istniejącą politykę i zadanie realizujące kontrolę w określonym zakresie; nie powielaj jej jako specyfikacji biznesowej.

Każde zadanie określa uczestnika, cel, przebieg, zakres wymagań, dane wejściowe i wyłączenia, typy zależności, warunki decyzyjne, stan realizacji, gotowość i wymagane dowody. Pełny przebieg obejmuje też właściwy odczyt zapisanych danych, błędy i uprawnienia; nie ogranicza się do warstwy interfejsu lub bazy danych. Przed rozpoczęciem programowania sprawdź stan implementacji i opisz plan techniczny danego zadania. Ilościowe dane testowe są przykładami, chyba że specyfikacja wyraźnie stanowi inaczej.

Tabele zależności mają układ `Type | Target | Scope / condition | Phase` (typ, cel, zakres lub warunek, faza). `parent` wyznacza zakres; `contract-input` określa znaczenie danych lub interfejsu, nie wymaga implementacji dostawcy; `optional-adapter` dodaje tylko wybraną integrację. Jedynie zależności typu `implementation-prerequisite` tworzą acykliczny graf implementacji, również wtedy, gdy obowiązują tylko w określonych warunkach i fazie. Decyzja jest odrębnym warunkiem, a nie zadaniem poprzedzającym. `release-gate` ogranicza wskazane użycie danych rzeczywistych lub użycie obarczone danym ryzykiem; nie unieważnia wstecz izolowanej próby na danych testowych. Ręczne źródło może spełnić kontrakt wejściowy bez aplikacji dostawcy.

<a id="common-evidence"></a>

## Wspólne wymagania dotyczące dowodów

Poniższe wymagania dotyczą dowodów dla każdego zadania; nie stanowią osobnego stanu zadania. **Nie dostarczono odsyłaczy do dowodów**, chyba że sekcja zadania wskazuje niezależne dowody. Przy migracji dokumentacji nie inwentaryzowano implementacji. Początkowy stan `not-started` wynika z braku dowodów. Stan `blocked` stosuje się tu tylko przy wskazanej otwartej decyzji, od której zależy implementacja zadania. Zakres pozostałych warunków wstępnych i warunków gotowości określa się jawnie, bez zakładania, że zostały spełnione.

Aby wykazać ukończenie, podaj identyfikator artefaktu lub PR albo SHA rewizji, datę, dokładne wyniki dla REQ/AC, wyniki właściwych testów funkcjonalnych, uprawnień i błędów oraz pominięte kontrole. Wykaż, że błędy źródła i zapisu są widoczne, odmowa dostępu nie zmienia ani nie ujawnia danych, a ponowienia i współbieżne zapisy zachowują kontrakt tam, gdzie ma zastosowanie. Dla interfejsu sprawdź obsługę klawiaturą i widoczność fokusu, tekstowe oznaczenia stanów, telefon, komputer i tablet na produkcji oraz, gdy ma to znaczenie, ograniczenie animacji. Zapisz klasę danych, prawa odczytu, zapisu i zatwierdzania dla uczestników, granice zaufania i walidacji, sposób migracji i odtwarzania danych trwałych oraz wymagany przegląd prawny. Wydanie z danymi rzeczywistymi wymaga dowodów [kontroli technicznych](../engineering-assurance.md#artefakty-przed-implementacją) i [kontroli interfejsu](../design-system.md#6-kryteria-akceptacji-dla-prac-nad-ui) proporcjonalnych do ryzyka; sama demonstracja syntetyczna nie wystarcza. Nieznane ceny, zastosowanie przepisów, progi i wartości źródłowe pozostają danymi wejściowymi wymagającymi zastrzeżeń; nie wymyślaj wartości domyślnych.

Stan `done` wymaga tych dowodów. Kontrola specyfikacji lub dokumentacji nie jest testem aplikacji. Oczekujące [wycofanie po scaleniu](../migrations/spec-library/retirement.md) nie blokuje opracowania treści ani przekazania PR. Dwanaście kotwic polityk i przypisania kontroli źródłowych znajdują się w dotychczasowych dokumentach właściwych dla polityk, zgodnie z [rejestrem pokrycia](../migrations/spec-library/coverage.md#policy-handoff). Ich obecność nie dowodzi wdrożenia, egzekwowania ani zaliczenia wymaganych kontroli.
