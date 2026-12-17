<a id="documentation-index"></a>

# Indeks dokumentacji

- [Uruchom aplikację lokalnie](../README.md#uruchomienie-lokalne) — konfiguracja, dostępne moduły i start. Zobacz też [polecenia testowe i skrypty](#commands).
- [Znajdź regułę, która rozstrzyga zachowanie](#reading-route-and-authority) — prześledź skalowanie receptury od zadania do przykładu.
- [Wybierz zadanie do realizacji](projects/README.md) — zakres i stan prac.
- [Sprawdź wyniki weryfikacji](#verification-results) — wykonane próby i odsyłacze do raportów.

<a id="docs-map"></a>

## Mapa dokumentacji

[![Otwórz klikalną mapę lektury: otwarcie piekarni, rozwój firmy i praca nad aplikacją.](diagrams/documentation-map.svg)](diagrams/documentation-map.svg?raw=true)

Strzałki pokazują, dokąd zajrzeć po odpowiedź. [Otwórz klikalną mapę](diagrams/documentation-map.svg?raw=true) i wybierz dokument albo skorzystaj z odsyłaczy poniżej.

- **Otwarcie piekarni:** wypełnij [kartę wariantu otwarcia](business/investment-case.md), wybierz [próby do wykonania](kopczyk-evidence.md#próba-otwarcia) i sprawdź, [co już zweryfikowano na danych syntetycznych](kopiecos-stan-i-kryteria.md#co-już-sprawdzono-w-aplikacji).
- **Rozwój firmy:** zacznij od [mapy rozwoju firmy](company-roadmap.md). [Kryteria kamieni milowych](company-milestones.md) mówią, co trzeba wykazać, a [plan produktu](product-plan.md) opisuje zakres aplikacji.
- **Praca nad aplikacją:** wróć do [menu indeksu](#documentation-index), wybierz zadanie z [rejestru zadań](projects/README.md) i sprawdź jego reguły w [specyfikacjach funkcjonalnych](specs/README.md#capability-registry).

Zacznij od [portfela produktów](product-plan.md): MVP-0 obejmuje receptury, MVP-1 łączy je z jednym wąsko zdefiniowanym scenariuszem inwestycyjnym, a MVP-2 pozwala porównywać warianty z różnymi produktami. Prace nad działalnością operacyjną i rozwojem to odrębne projekty, które można podjąć później, bez obowiązku wydawania ich w ustalonej kolejności. W pierwszym scenariuszu można wykorzystać ręczne pomiary z udokumentowanym źródłem, nawet bez kompletnego systemu rejestracji produkcji.

<a id="reading-route-and-authority"></a>

## Kolejność lektury i dokumenty rozstrzygające

Od portfela przejdź do [zadania w repozytorium](projects/README.md), następnie do [wiążącej specyfikacji](specs/README.md#capability-registry), obowiązujących decyzji i zasad. Przykład: **jak sprawdzić wynik skalowania receptury?**

1. [TASK-REC-005](projects/recipes.md#task-rec-005) wskazuje zakres pracy, zależności i stan realizacji.
2. [REC-REQ-002](specs/recipes.md#rec-req-002) określa regułę obliczeń. [DEC-001](decisions.md#dec-001) ustala dopuszczalną dokładność.
3. [REC-AC-010](specs/recipes.md#rec-ac-010) podaje przykładowe oczekiwane wyniki.

Specyfikacje funkcjonalne określają reguły biznesowe i zachowanie interfejsu. Stan realizacji śledź wyłącznie w sekcjach zadań projektowych; portfel i indeksy nie powielają tych informacji. Zgłoszenia w GitHub i [archiwum źródeł](migrations/spec-library/source-baseline.json) dokumentują jedynie pochodzenie ustaleń. [Zestawienie migracji](migrations/spec-library/coverage.md) wskazuje, dokąd przeniesiono materiał. Za [wycofanie starych materiałów](migrations/spec-library/retirement.md) po scaleniu zmian odpowiada osoba zlecająca; ta czynność nie oznacza ukończenia funkcji. Ani gotowa dokumentacja, ani demonstracja na danych syntetycznych nie potwierdzają implementacji czy zgody na użycie rzeczywistych danych.

| Temat | Co przeczytać | Zakres i ograniczenia |
|---|---|---|
| Forma i język zadań | [Zasady pisania specyfikacji](specification-style.md), [szablon zadania implementacyjnego](../.github/ISSUE_TEMPLATE/implementation.md) | Specyfikacje biznesowe, teksty interfejsu i wytyczne inżynierskie pisz po polsku. Kod, identyfikatory, polecenia, ścieżki, adresy URL i inne literały techniczne zachowuj w oryginale. |
| Interfejs użytkownika | [Projekt interfejsu](design-system.md#ui-design), [dostępność](design-system.md#ui-accessibility) | Tokeny, ponowne wykorzystanie komponentów, dostępność i wyjątek dotyczący Payload Admin |
| Bezpieczeństwo, integralność, prywatność i dopuszczenie do użycia | [Zasady kontroli ryzyka](engineering-assurance.md#ass-risk), [zadania wdrożeniowe](projects/engineering-assurance.md) | P0 przed użyciem rzeczywistych kont lub danych; P1 przed użyciem rzeczywistych zdarzeń produkcyjnych (nie obowiązuje automatycznie w inwestycyjnym MVP-1); P2 przed zastosowaniem o wysokim ryzyku, którego dotyczy ta kontrola |
| Wersje receptur i utrwalony skład | [REC-REQ-001](specs/recipes.md#rec-req-001) | Wartości opublikowane w przeszłości pozostają danymi wejściowymi dla funkcji, które z nich korzystają |
| Skalowanie | [REC-REQ-002](specs/recipes.md#rec-req-002), [REC-REQ-012](specs/recipes.md#rec-req-012) | Przyjmuje ilości; nie zapisuje ani nie zatwierdza planu produkcji |
| Zapisany plan produkcji i zatwierdzone wersje | [PLN-REQ-001](specs/production-plans.md#pln-req-001) | Zatwierdzenie planu nie oznacza jego wykonania ani nie dowodzi wykonalności |
| Zdarzenia produkcyjne i ich projekcja | [EVT-REQ-001](specs/production-records.md#evt-req-001), [EVT-REQ-009](specs/production-records.md#evt-req-009) | Rzeczywiste przemieszczenie lub zajęcie zasobu wymaga osobnego zapisu faktu; odpowiedniki z symulacji pozostają odizolowane |
| Wspólne reguły wykonania, zapasów i kosztów | [PRC](specs/process-execution.md), [STK](specs/stock-inventory.md), [ECO](specs/economics-investment.md) | Każda wspólna reguła ma jednego właściciela; korzystają z niej zarówno procesy rzeczywiste, jak i hipotetyczne |
| Personel | [Przewodnik po zgodności](workforce-planning.md), [WRK-REQ-001](specs/workforce.md#wrk-req-001) | Planowana dostępność, obecność konkretnej osoby i anonimowe osobominuty to różne dane; za zapisany plan produkcji odpowiada PLN |
| Prezentacja mapy | [MAP](specs/flow-map-demo.md) | Układ mapy nie zmienia wyników produkcji; mapę rysuje jeden mechanizm, a alternatywą jest widok listy |
| Podstawy decyzji | [AST](specs/owner-assistant.md#ast-req-010), [TASK-AST-006](projects/owner-assistant.md#task-ast-006) | Podstawą dla Kopczyka są sprawdzone źródła prywatne i konkretny przebieg hipotetycznego scenariusza wraz z planem pomiaru na miejscu |
| Bilans sprzedaży i podział kosztów | [SAL-REQ-003](specs/sales-returns.md#sal-req-003), [STK-REQ-002](specs/stock-inventory.md#stk-req-002), [ECO-REQ-001](specs/economics-investment.md#eco-req-001) | Zwrot towaru i zwrot pieniędzy to różne zdarzenia; dokładna kalkulacja kosztów wymaga jawnego podziału wspólnego nakładu pracy |

Materiały pomocnicze (o zachowaniu systemu rozstrzyga specyfikacja wskazana w odsyłaczu):

- [Słownik dwujęzyczny](domain/glossary.md): jeden słownik podaje polskie definicje i odpowiadające im angielskie nazwy; nie tworzy drugiej wersji wymagań.
- [Przykłady referencyjne](reference-examples.md): tabele dla poszczególnych dziedzin odsyłają do pełnych identyfikatorów źródłowych REQ/AC. Przygotowanie wykonywalnych zestawów testowych pozostaje zadaniem implementacyjnym.
- [Decyzje](decisions.md): DEC-001 dopuszcza dokładność 0.001 g; DEC-002 pozostawia otwarte kwestie podziału strumienia i kolejności zdarzeń. Wstrzymane są tylko te prace, które zależą od nierozstrzygniętego wyboru.

Na przykład [TASK-MAP-001](projects/flow-map.md#task-map-001) pozwala zademonstrować projekcję EVT na odizolowanych danych testowych MAP bez działającego zaplecza aplikacji. Taka demonstracja nie potwierdza rzeczywistych ilości ([EVT-REQ-011](specs/production-records.md#evt-req-011)) ani zajętości zasobów ([EVT-REQ-013](specs/production-records.md#evt-req-013)). [Znaczenie powiązań](specification-style.md#znaczenie-powiązań) wyjaśnia, jak odróżniać dane wejściowe kontraktu od warunków rozpoczęcia implementacji i warunków dopuszczenia rzeczywistych danych.

<a id="current-stack-and-applicability"></a>

## Obecny zestaw technologii i jego zastosowanie

Źródłem informacji o zainstalowanych zależnościach i skryptach jest [package.json](../package.json). Przy utrzymaniu aplikacji korzystamy obecnie z React 19, Next.js App Router, Payload 3 z SQLite, TanStack Query, XState 5 i Zod. Aplikację uruchamia Next.js. Vite obsługuje Vitest. Ograniczenia zgodności i wdrażania opisuje [ADR-001](architecture/mvp-zero.md).

Wyniki prac nad architekturą i migracją dokumentujemy w [TASK-REC-001](projects/recipes.md#task-rec-001) i [TASK-REC-002](projects/recipes.md#task-rec-002). Dopuszczenie rzeczywistych kont lub danych nadal wymaga zgody P0.

<a id="commands"></a>

## Polecenia

Po zainstalowaniu zależności z manifestu poleceniem `npm install` możesz korzystać z następujących skryptów:

| Polecenie | Skrypt z manifestu | Zastosowanie |
|---|---|---|
| `npm run dev` | `next dev --webpack -p 3000` | Lokalny serwer programistyczny na porcie 3000 |
| `npm run build` | `next build --webpack` | Zbudowanie wersji produkcyjnej, wymagane przed uruchomieniem serwera produkcyjnego |
| `npm run start` | `next start -p 3000` | Uruchomienie zbudowanego serwera produkcyjnego |
| `npm run test` | `vitest run` | Uruchomienie istniejących testów produktu |

Uruchom również `npm run lint`, `npm run typecheck`, `npm run test:integration` i `npm run security`. Użyj wersji Node wskazanej w `.node-version`, zainstaluj zależności przez `npm ci` i jawnie ustaw wartości `PAYLOAD_SECRET` oraz `DATABASE_URI` według `.env.example`. [Instrukcja operacyjna MVP-0](architecture/mvp-zero.md) opisuje migrację i przygotowanie środowiska z danymi syntetycznymi. Sama konfiguracja CI nie potwierdza włączenia ochrony gałęzi ani zgody na użycie rzeczywistych danych.

Otwórz chroniony obszar roboczy bezpośrednio lub wybierz **Zaloguj się** w nagłówku. Wspólny ekran `/login` po zalogowaniu kieruje użytkownika z powrotem do wybranego obszaru. Nadal obowiązują uprawnienia do tego obszaru.

Obszar powiązanych scenariuszy inwestycyjnych znajduje się pod adresem `/investment-scenarios`, a zapisana historia pod `/investment-scenarios/[scenarioKey]`. Właściciela scenariusza wyznacza obecnie przypisanie administratora do właściciela opisane w [architekturze implementacji](architecture/investment-scenarios.md). `npm run test:integration` uruchamia oba odizolowane zestawy testów bazodanowych: dla receptur i dla scenariuszy. `npm run test:scenarios` uruchamia tylko drugi zestaw. Po zbudowaniu aplikacji `npm run test:scenarios:production` sprawdza uwierzytelnione akcje scenariuszy i filtrowanie dostępu REST według właściciela, korzystając z własnej tymczasowej bazy z danymi syntetycznymi. [Wyniki lokalnej weryfikacji MVP-1](verification/mvp-one.md) wskazują, co sprawdzono i które warunki wdrożenia musi jeszcze spełnić osoba zlecająca.

<a id="verification-results"></a>

## Wyniki weryfikacji

- [Receptury: publikacja, historia i skalowanie](verification/mvp-zero.md).
- [Jeden wariant otwarcia: harmonogram i rachunek dnia](verification/mvp-one.md).
- [Porównanie wariantów: próby na zbudowanym serwerze i w przeglądarce](verification/mvp-two.md#integrated-caller-verification--2026-11-27). Na danych syntetycznych odtworzono **60 miesięcy prostego zwrotu** oraz wariant z **niezweryfikowanym zwrotem z powodu braku czynszu**. Wynik nie zatwierdza użycia danych rzeczywistych.
- [Pozostałe raporty według modułu](../README.md#przewodnik-po-modułach).

MVP-2 dodaje wersjonowane dane wejściowe dotyczące tygodnia, miesiąca i nakładów oraz historię przypiętą do wersji pod `/investment-scenarios/comparisons/[comparisonKey]`. Aby [pozostawić lokalny serwer do kontroli w przeglądarce](architecture/investment-scenarios.md#verification-commands), użyj portu 3198 na interfejsie pętli zwrotnej i jawnie ustaw jednorazowe `SMOKE_PASSWORD`. Nie umieszczaj danych logowania w udostępnianych materiałach.

<a id="engineering-guidance"></a>

## Wytyczne inżynierskie

Obszar inwestycji obsługuje też warianty rozwoju i porównania przypięte do ich konkretnych wersji. [Weryfikacja wariantów rozwoju i jej ograniczenia](verification/investment-growth.md) przedstawia dane źródłowe dotyczące środków pieniężnych, wykonalności i historii.

Ręczne planowanie pracy jest dostępne pod `/workforce` i `/workforce/[scheduleKey]`. Parametr `?revision=<record-id>` otwiera historię tylko do odczytu. Zapis, publikacja i anulowanie są zastrzeżone dla administratora i niezależne od ewidencji obecności i płac. `npm run test:workforce:production` sprawdza role, sesje i dostęp przez REST w zbudowanej aplikacji, a także niezależnie sprawdza historię po przywróceniu danych i odtworzenie przebiegu. [Architektura](architecture/workforce.md) i [wyniki weryfikacji ze wskazaniem źródeł](verification/workforce.md) określają nadal obowiązujące warunki prawne i warunki ochrony prywatności przed użyciem danych rzeczywistych pracowników.

W obszarze `/operational-balances`, dostępnym tylko dla administratora, [podgląd CSV](formats/kopiec-sales-csv-v1.md) pozostaje lokalny aż do [jawnego potwierdzenia przyjęcia danych](formats/kopiec-sales-csv-admission-v1.md). Potwierdzenie zapisuje niezmienne poświadczenie i historię oraz sprawdza duplikaty i konflikty w skali całego systemu. Nie jest to raport o stanie zapasów. `npm run test:sales:production` sprawdza w jednorazowych środowiskach dostęp do strony, akcji i REST, przyjęcie danych i odtworzenie przebiegu, a także odczyt przywróconych danych w osobnym procesie. [Wcześniejsza weryfikacja podglądu](verification/operational-balances-preview.md) nie potwierdza zapisu importu; [weryfikacja przyjęcia danych](verification/operational-balances-admission.md) dokumentuje zakres tego późniejszego rozszerzenia.

Plany produkcji można zapisywać pod `/production-plans` i `/production-plans/[planKey]`. Parametr `?revision=<record-id>` wybiera konkretną wersję historii tylko do odczytu. Po zbudowaniu aplikacji `npm run test:plans:production` sprawdza akcje planu uwierzytelniane plikiem cookie, odmowy dostępu przez REST oraz odczyt przywróconych danych w osobnym procesie. Test korzysta z własnej tymczasowej bazy z danymi syntetycznymi na interfejsie pętli zwrotnej na porcie 3197. Zobacz [architekturę PLN i polecenia do kontroli w przeglądarce](architecture/production-plans.md) oraz [wyniki wykonanych testów lokalnych](verification/production-plans.md). Wyniki te nie potwierdzają niezależnego przeglądu ani zgody na użycie rzeczywistych danych.

Ręczne przyjmowanie zamówień B2B jest dostępne tylko dla administratora pod `/b2b-orders` i `/b2b-orders/[orderKey]`. Historię tylko do odczytu wskazują parametry `?revision=<record-id>&verification=<record-id>`. Zapis, weryfikacja i potwierdzenie to osobne czynności. Ręczna ocena zdolności produkcyjnych nie rezerwuje zasobów ani nie przekazuje zamówienia do PLN. Po zbudowaniu aplikacji `npm run test:b2b:production` sprawdza akcje uwierzytelniane plikiem cookie, odmowy dostępu przez REST, odtworzenie przebiegu i niezależny odczyt przywróconych danych w jednorazowych środowiskach na interfejsie pętli zwrotnej na porcie 3194. Zobacz [instrukcję obsługi B2B i kontroli w przeglądarce](architecture/b2b-orders.md) oraz [wyniki weryfikacji ze wskazaniem źródeł](verification/b2b-orders.md). Użycie rzeczywistych danych klientów lub danych handlowych wymaga zgody R9 dotyczącej prywatności i przekazania do eksploatacji; tej zgody jeszcze nie udzielono.

Publiczna strona `/flow-map` („Mapa procesu — demo”) nie wymaga logowania i korzysta wyłącznie z syntetycznych danych testowych oraz lokalnego JSON. Po zbudowaniu aplikacji przez osobę zlecającą `npm run test:map:production` sprawdza przez HTTP szkielet strony i zasoby oraz izolację od chronionej części aplikacji na zarezerwowanym dla testu porcie 3193 interfejsu pętli zwrotnej. Zobacz [architekturę MAP i instrukcję kontroli w przeglądarce](architecture/flow-map.md) oraz [wyniki ze wskazaniem źródeł i zestaw oczekujących testów przeglądarkowych](verification/flow-map.md). Mapa nie jest panelem LIVE ani panelem REPLAY z trwałym zapisem.

Ręcznie prowadzona dokumentacja FER jest dostępna pod `/fermentation-observations`. Na stronach partii parametr `?revision=<revision-id>` otwiera dokładnie wskazaną wersję tylko do odczytu. Zdjęcia są dostępne wyłącznie w sesjach z odpowiednimi uprawnieniami. Po zbudowaniu aplikacji `npm run test:fermentation:production` sprawdza w jednorazowych środowiskach przebieg operacji uwierzytelnianych plikiem cookie w zbudowanej wersji, odtworzenie przebiegu oraz przywrócenie prywatnych zdjęć. Ani [instrukcja obsługi FER i kontroli w przeglądarce](architecture/fermentation-observations.md), ani [wyniki wykonanych testów](verification/fermentation-observations.md) nie stanowią zgody na użycie rzeczywistych danych.

Panel `/owner-dashboard` jest dostępny tylko do odczytu. Pokazuje wybrany dzień z danych syntetycznych, a na tej samej stronie udostępnia materiały źródłowe w zakresie uprawnień użytkownika. Planowane wykorzystanie pieca prezentuje oddzielnie od obserwacji. Nawet po zalogowaniu użytkownik potrzebuje potwierdzonego, jednorazowego środowiska testowego i nadanego przez serwer uprawnienia do danych syntetycznych. Po zbudowaniu aplikacji uruchom `npm run test:owner-dashboard:production`. [Weryfikacja AST i kontrola w przeglądarce](verification/owner-dashboard.md) opisuje wyniki i ich ograniczenia.

`/kopiec-intelligence` korzysta ze wspólnego logowania i wymaga konta administratora. Aby przejrzeć same materiały źródłowe, zacznij od tej strony. Aby przypiąć konkretny przebieg scenariusza, przejdź do niej z zapisanego raportu tego scenariusza. [Architektura Kopiec Intelligence i instrukcja odtworzenia](architecture/kopiec-intelligence.md) opisuje weryfikację w jednorazowym środowisku oraz warunki użycia rzeczywistych danych.

Syntetyczny dziennik `/quality-journal` pokazuje jedno fikcyjne urządzenie, jego odczyty i usterki oraz osobne zapisy operatora. Jest dostępny wyłącznie w potwierdzonym, jednorazowym środowisku testowym dla użytkowników z uprawnieniami nadanymi przez serwer. Po zbudowaniu aplikacji uruchom `npm run test:quality-journal:production`. [Weryfikacja QLT i kontrola w przeglądarce](verification/quality-journal.md) wskazuje wykonane testy i oczekujący przegląd w przeglądarce.

<a id="structure-and-types"></a>

### Struktura i typy

- W TypeScript definiuj konkretne interfejsy. Dla właściwości komponentów i w logice biznesowej nie używaj `any` ani `unknown`. Dobieraj typy do zastosowania, np. `React.ButtonHTMLAttributes<HTMLButtonElement>`.
- Rozmieszczaj komponenty zgodnie z [systemem projektowym](design-system.md). Podstawowe komponenty ogólnego przeznaczenia umieszczaj w `src/components/ComponentName/` wraz z plikami `index.tsx` i `ComponentName.module.css`. Komponenty właściwe dla danej funkcji trzymaj razem z nią w `src/features/`. Nie przenoś wszystkich komponentów do wspólnej biblioteki.
- Grupuj komponenty domenowe, maszyny stanów, schematy i funkcje serwerowe w obrębie funkcji aplikacji, do której należą. Złożoną logikę umieszczaj w maszynach XState lub funkcjach pomocniczych, a nie w komponentach renderujących. Katalogi `src/machines/` i `src/utils/` służą do przechowywania logiki współdzielonej; logikę specyficzną dla domeny pozostaw w jej obrębie.
- Definicje tras poszczególnych stron trzymaj w `src/app/(app)/`, a logikę biznesową powierz modułom funkcjonalnym. Układ stron w tym katalogu odpowiada za wspólną oprawę interfejsu. Do nawigacji używaj komponentu `Link` z Next, a do ładowania danych — stron serwerowych i hydratacji Query.
- W funkcjach serwerowych Next sprawdzaj poprawność danych i umieszczaj te funkcje w module, który z nich korzysta. Za trwały zapis odpowiada Payload. Przy wywołaniach Local API w imieniu użytkownika jawnie sprawdzaj jego uprawnienia. Złożony stan współdzielony w ramach modułu udostępniaj przez dostawców React Context, zamiast przekazywać właściwości przez kolejne poziomy komponentów.

<a id="ui-accessibility-and-performance"></a>

### Interfejs, dostępność i wydajność

- Style komponentów zapisuj w CSS Modules. Nie używaj Tailwind. Zanim dodasz komponent, sprawdź, czy możesz wykorzystać istniejący. Obowiązujące tokeny określa wyłącznie [system projektowy](design-system.md). [Specyfikacja neobrutalistyczna](design_system/neo_brutalist_spec.md) uzupełnia wytyczne.
- Zachowaj neobrutalistyczny charakter Sourdough: widoczne czarne obramowania (co najmniej 2px, z użyciem obowiązującego tokenu obramowania), ostre, przesunięte cienie bez rozmycia oraz natychmiastowe lub bardzo krótkie (0.1s) mechaniczne przejścia. Stosuj obowiązującą paletę i tokeny. Nie twórz osobnej palety na podstawie nazw takich jak Flour White, Crust Black, Sourdough Yellow czy Starter Pink.
- Projektuj najpierw dla urządzeń mobilnych. Korzystaj z progów `postcss-custom-media` zdefiniowanych w `src/media-queries.css` (np. `@media (--laptop)`), zamiast wpisywać wartości pikselowe w zapytaniach o media. Zgodnie z systemem projektowym sprawdzaj widok mobilny i komputerowy, działanie po powiększeniu, wielkość obszarów dotykowych oraz obsługę preferencji ograniczenia ruchu.
- Używaj wyłącznie ikon `lucide-react`. Importuj je pojedynczo, aby narzędzia budujące mogły pominąć nieużywany kod.
- Każdemu `InputField` przekaż unikatowy `id`. Używaj semantycznych znaczników obszarów strony (`main`, `nav`, `header`), a przyciskom z samą ikoną nadawaj opisowe wartości `aria-label`. Zadbaj o wymaganą przez system projektowy obsługę klawiatury, fokus i kontrast oraz, tam gdzie mają zastosowanie, stany ładowania, braku danych, błędu i wyłączenia.
- Przy częstych zmianach wartości wprowadzanych przez użytkownika (np. temperatury) użyj istniejącego mechanizmu `useDebounce`, aby przetworzyć wartość po krótkiej przerwie we wpisywaniu.

<a id="validation-dependency-hygiene-and-verification"></a>

### Walidacja, utrzymanie zależności i weryfikacja

- Sprawdzaj wszystkie dane wejściowe po stronie klienta i serwera za pomocą schematów Zod. Walidacja po stronie klienta nie zastępuje walidacji na serwerze. Stosuj [zasady kontroli ryzyka](engineering-assurance.md) dotyczące dostępu, integralności, prywatności i odzyskiwania danych, zamiast powielać je tutaj.
- Niezwłocznie reaguj na każdą podatność zgłoszoną przez `npm audit`: oceń, czy dotyczy aplikacji, i dobierz działania naprawcze do ryzyka oraz etapu wydania. Dla każdego odstępstwa wskaż osobę odpowiedzialną zgodnie z polityką, uzasadnienie i termin przeglądu. Nie pomijaj zgłoszeń bez wyjaśnienia. Bez potwierdzenia nie deklaruj, że skanowanie lub kontrola zostały wdrożone ani że wynik był pozytywny.
- Zanim naprawisz błąd, odtwórz go za pomocą skryptu lub przypadku testowego Vitest. Dodaj test regresji lub inny dowód pozwalający sprawdzić poprawione zachowanie.
- Do funkcji pomocniczych i maszyn stanów dołączaj testy jednostkowe w `src/tests/` lub obok kodu źródłowego. Sprawdzaj poprawność zachowania i struktury zmienianego rozwiązania, dobierając sposób weryfikacji do zakresu zmian. Przy zmianach samego tekstu sprawdzaj dokumentację zamiast dodawać testy produktu.
- Podawaj, co faktycznie sprawdzono i jakie ryzyka pozostają nierozstrzygnięte. Pominięty test nie jest testem zaliczonym, a demonstracja na danych syntetycznych nie stanowi zgody na użycie rzeczywistych danych. W sprawie wymaganych dowodów z CI i procesu wydania oraz zgód prawnych i operacyjnych stosuj obowiązujące zasady kontroli ryzyka.
