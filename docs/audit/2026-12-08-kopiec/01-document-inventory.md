# 01 — Inwentaryzacja i autorytet

## Granica materiałów

Zbadano lokalny katalog projektu, listę plików śledzonych i nieignorowanych, osiem ostatnich rewizji Git oraz wskazane dokumenty. Podstawa wersji: HEAD `e99bbd30fbda8e39696cc2aaf7b8ca166eae1b18` **plus stan roboczy zastany 2026-12-08**. Materiał biznesowy nie obejmował baz aplikacji, sekretów, zależności, plików wynikowych kompilacji ani innych katalogów roboczych Git. Nie uzyskano dostępu do prywatnej dokumentacji właściciela poza tą kopią roboczą.

`F` = pełny odczyt przez prowadzącego lub pomocniczy przegląd; `C` = częściowy odczyt; `I` = inwentaryzacja nazwy i położenia bez analizy treści. Przeglądy pomocnicze wykonali agenci; opinie osób z uprawnieniami pozostają poza zakresem. Status pliku w Git nie określa zatwierdzenia biznesowego. Jeśli dokument nie podaje daty wersji, stosujemy oznaczenie „stan roboczy 2026-12-08”.

## Rejestr głównych dokumentów

Ścieżki podano względem katalogu głównego repozytorium. Role wskazują odpowiedzialność za zakres lub proponowaną opiekę nad nim. Obsady tych ról nie potwierdzono.

| ID | Ścieżka; zakres odczytu | Cel / odbiorca / opiekun | Status, wersja i zależności |
|---|---|---|---|
| DOC-001 | `docs/company-roadmap.md`; F | Kierunek firmy; właściciel i finansujący; założyciel | Utworzono 2026-12-05; nieśledzony; zapis uzgodnionego kierunku. Warunki uznania osiągnięć opisuje DOC-002; zob. też DOC-003 |
| DOC-002 | `docs/company-milestones.md`; F | Warunki uznania etapów; decydent i sprawdzający; założyciel | 2026-12-05; nieśledzony; parametry otwarte; DOC-001 i specyfikacje |
| DOC-003 | `docs/product-plan.md`; F | Portfel aplikacji; właściciel produktu; produkt | Zmieniony lokalnie. Stan realizacji opisują dokumenty DOC-010–012 |
| DOC-004 | `docs/kopczyk-evidence.md`; F | Źródła i próby; właściciel/piekarz; opiekun dowodów | Rewizja 1, 2026-12-07; nieśledzony; brak dostępnej kopii przywołanego promptu; DOC-002/006 |
| DOC-005 | `docs/kopiecos-stan-i-kryteria.md`; F | Objaśnienie dla właściciela i finansów; produkt | Nieśledzony; streszcza próby 25–27.11 na podstawie DOC-013/014 |
| DOC-006 | `docs/specs/economics-investment.md`; F | Rachunek ekonomiczny; finanse i implementator; ECO | Reguły obliczeń do zastosowania w modelu rzeczywistej inwestycji; REC/PRC/STK/SCN; nieaktualne odwołanie DEC-001 |
| DOC-007 | `docs/specs/process-execution.md`; F | Czasy i zasoby; technolog/implementator; PRC | Kontrakt ograniczony do zadanej kolejności; pełny DES poza zakresem; SCN/EVT |
| DOC-008 | `docs/specs/scenarios-comparison.md`; F | Warianty i kwalifikacja; właściciel/implementator; SCN | Zmieniony lokalnie; REC/PRC/STK/ECO |
| DOC-009 | `docs/decisions.md`; F | Decyzje kontraktowe; implementator; decydent domenowy | Zmieniony; DEC-001 przyjęta 2026-11-24, pozostałe otwarte |
| DOC-010 | `docs/specs/README.md`; F | Rejestr właścicieli zachowania; produkt/inżynier | Wtórne statusy decyzji wymagają uzgodnienia z DOC-009 |
| DOC-011 | `docs/projects/README.md`; F | Jedyny model rejestru wykonania; zespół | Zakres ograniczony do zadań projektowych |
| DOC-012 | `docs/projects/investment-scenarios.md`; F | Dostarczenie INV; zespół | Zmieniony; INV-001–005 in-progress, INV-006 not-started; częściowo stare opisy dowodów |
| DOC-013 | `docs/verification/mvp-one.md`; F | Historia weryfikacji; implementator/sprawdzający | Historyczny raport syntetyczny; nie powtórzono kontroli |
| DOC-014 | `docs/verification/mvp-two.md`; F | Historia weryfikacji; implementator/sprawdzający | Późniejsze sekcje z 2026-11-27 zastępują wcześniejsze PENDING |
| DOC-015 | `docs/specs/recipes.md`; F | Publikacje i skalowanie; piekarz/redaktor | Zmieniony; obejmuje pełny skład i uzysk. Karta bezpieczeństwa SKU wymaga osobnego zatwierdzenia |
| DOC-016 | `docs/specs/stock-inventory.md`; F | Partie, FEFO i bilans; operacje | Wymagania magazynowe. Wdrożenie wymaga osobnego potwierdzenia |
| DOC-017 | `docs/specs/sales-returns.md`; F | Sprzedaż, refund, brak produktu; sprzedaż | Wymagania; brak historii lokalnej sprzedaży w materiale |
| DOC-018 | `docs/specs/workforce.md`; F | Grafik/obecność/nakład; kierownik | Wymagania; prawo i faktyczne zatrudnienie do oceny osobno |
| DOC-019 | `docs/specs/quality-monitoring.md`; F | Monitoring i decyzje; bezpieczeństwo żywności | Wymaga rzeczywistej procedury zakładu; nie jest HACCP zakładu |
| DOC-020 | `docs/specs/b2b-orders.md`; F | Zamówienia wyrobów; sprzedaż | Nie oferta technologiczna Kofuna; DEC-004/005 otwarte |
| DOC-021 | `docs/specs/owner-assistant.md`; F | Asystent operacyjny; właściciel | Niespójność ze strategicznym zakresem AST Kopczyka |
| DOC-022 | `docs/projects/owner-assistant.md`; F | Dostarczenie AST; produkt | Rozwój wariantów zależy od INV-006 |
| DOC-023 | `docs/engineering-assurance.md`; F | Warunki danych/wydania; właściciel usługi | Zmieniony; polityka nie dowodzi wdrożenia kontroli |
| DOC-024 | `docs/plans/2026-12-05-1809-company-roadmap-adoption-plan.md`; F | Przyjęcie mapy; założyciel | Nieśledzony; nie stan osiągnięć |
| DOC-025 | `docs/index.md`; F | Nawigacja i inżynieria; wykonawca | Zmieniony; sprzeczność DEC-001 i instrukcji stosu |
| DOC-026 | `README.md`; F | Punkt wejścia; wszyscy | Zmieniony; streszcza informacje z właściwych dokumentów |
| DOC-027 | `PRODUCT.md`; F | Wskazówka dla narzędzi projektowych | Zmieniony; odsyła do portfela, brak własnych liczb biznesowych |
| DOC-028 | `AGENTS.md`; F | Instrukcje wykonania; agenci/opiekun repo | Nieaktualny opis stosu względem indeksu i zadań |
| DOC-029 | `docs/projects/recipes.md`; C: 1–65 | Dostarczenie receptur; produkt | Zmieniony; opisuje wdrożoną migrację i pozostałą weryfikację |
| DOC-030 | `docs/migrations/spec-library/source-baseline.json`; C: wyniki wyszukiwania | Archiwum zgłoszeń; osoba badająca pochodzenie wymagań | Historyczne źródła i komentarze. Przejrzano jedynie wyniki wyszukiwania |
| DOC-031 | `docs/verification/mvp-two-desktop.png`; F: obraz | Obraz porównania; sprawdzający | Widać dwa warianty, przypięte ID i brak najmu; obraz nie potwierdza rachunku niżej poza kadrem |
| DOC-032 | `src/features/economics-investment/required-sales.ts`; F | Pomocnicza kontrola rachunku | Odczyt przez przegląd wykonalności, bez zmiany kodu |
| DOC-033 | `src/features/economics-investment/month.ts`; F | Jak powstaje kwalifikowany miesiąc | Jak wyżej; nie pełny audyt kodu |
| DOC-034 | `src/features/economics-investment/investment.ts`; F | Prosty zwrot | Jak wyżej |
| DOC-035 | Przesłany `KoPieC_prompt_audyt_dokumentacji.md`; F | Zlecenie i standard audytu | Przesłano 2026-12-08. Materiał określa sposób przeprowadzenia audytu |

## Pozostałe materiały wykryte — zakres I

Poniższe pliki zinwentaryzowano bez analizy treści. Opiekun specyfikacji i projektów to właściciel odpowiedniej zdolności; za plany i raporty odpowiadają autor oraz opiekun dokumentacji. Wersja odpowiada lokalnemu stanowi z dnia audytu. Status zatwierdzenia biznesowego jest nieznany. Zależności opisuje indeks.

| Grupa | Ścieżki / zbiór plików | Cel i odbiorca |
|---|---|---|
| DOC-I01 | `GEMINI.md`, `.github/ISSUE_TEMPLATE/implementation.md`, `.github/workflows/verify.yml` | Instrukcje i automatyzacja inżynierska |
| DOC-I02 | `docs/architecture/mvp-zero.md`, `docs/architecture/investment-scenarios.md` | Architektura implementacji; zespół techniczny |
| DOC-I03 | `docs/RESPONSIVE_SYSTEM.md`, `docs/design-system.md`, `docs/design_system/neo_brutalist_spec.md`, `docs/design_system/visual_map.mmd` | Projekt UI i diagram systemu wizualnego; nie rzut piekarni |
| DOC-I04 | `docs/domain/glossary.md`, `docs/specification-style.md`, `docs/reference-examples.md`, `docs/workforce-planning.md` | Słownik, styl i materiał pochodny; implementator |
| DOC-I05 | `docs/specs/demand.md`, `fermentation.md`, `flow-map-demo.md`, `optimization.md`, `production-plans.md`, `production-records.md` w tym samym katalogu | Pozostałe kontrakty; znaczenie biznesowe oceniono przez portfel i kamienie, nie pełny tekst |
| DOC-I06 | `docs/projects/b2b-orders.md`, `demand.md`, `engineering-assurance.md`, `fermentation.md`, `flow-map.md`, `operational-balances.md`, `optimization.md`, `production-planning.md`, `production-recording.md`, `quality-monitoring.md`, `workforce.md` w tym samym katalogu | Rejestry dostarczenia; nie przypisano ukończenia na podstawie nazw |
| DOC-I07 | `docs/migrations/spec-library/coverage.md`, `retirement.md`, `verification.md` | Historia migracji specyfikacji |
| DOC-I08 | `docs/review/2026-11-25-1641-mvp-one-plan-review.md`, `2026-11-26-mvp-one-boundary-followup.md`, `2026-11-26-mvp-one-domain-followup.md`, `code_quality_review.md`, `performance_review.md`, `security_review.md`, `ux_ui_review.md` w tym samym katalogu | Historyczne przeglądy, nie aktualne opinie o biznesie |
| DOC-I09 | `docs/ideation/2026-11-17-agent-usable-documentation-ideation.html` | Materiał koncepcyjny organizacji wiedzy |
| DOC-I10 | `docs/plans/2026-11-17-1735-refactor-agent-ready-specifications-plan.md`, `2026-11-21-1814-refactor-repository-spec-library-plan.md`, `2026-11-24-1805-feat-mvp-zero-recipes-plan.md`, `2026-11-25-1641-feat-mvp-one-investment-scenario-plan.md`, `2026-11-26-2012-feat-mvp-two-investment-comparison-plan.md`, `2026-11-27-1647-feat-approved-production-plans-plan.md`, `2026-12-07-2048-feat-focused-recipe-workbench-plan.md`, `2026-12-07-2236-feat-investment-scenarios-ux-plan.md`, `2026-12-08-1347-feat-bakery-batch-recording-plan.md` w tym samym katalogu | Plany implementacyjne; nie są biznesplanem zakładu |
| DOC-I11 | `docs/verification/mvp-zero.md`, `mvp-zero-browser.md`, `mvp-one-work-return.json` w tym samym katalogu | Historyczne raporty wykonania |
| DOC-I12 | Pozostałe `docs/verification/*.png` oraz wszystkie `docs/verification/mvp-zero-browser/*.png` i `*.json` | Obrazy/logi historycznych testów; poza odczytanym DOC-031 treści nie badano |
| DOC-I13 | `public/favicon.svg`, `logo192.png`, `logo512.png`, `manifest.json`, `robots.txt`, `tanstack-circle-logo.png`, `tanstack-word-logo-white.svg` | Zasoby aplikacji; nie dowody lokalu lub sprzętu |

Nie znaleziono w `docs/` plików PDF/XLS/XLSX/ODS/CSV/DOCX przed utworzeniem audytu. Nie oznacza to braku modeli przechowywanych gdzie indziej. Nie pobrano aktualnych issues: według DOC-025 są historyczną proweniencją; przeszukano lokalny snapshot. Pełny audyt każdego materiału archiwalnego pozostaje niewykonany.

## Mapa autorytetu i braków

`DOC-001 kierunek → DOC-002 bramki firmy → DOC-003 portfel → DOC-011/012 zadania → specyfikacja zdolności → decyzja/polityka → przykład/test`.

Brakuje drugiej, **biznesowej** ścieżki dowodowej: `konkretny rynek/lokal → pomiary i oferty → model przepływów → decyzja inwestycyjna → wykonanie`. Obecna architektura jej nie zabrania, ale sama jej nie dostarcza. Nie trzeba zastępować systemu specyfikacji oprogramowania biznesplanem.

Parametry: receptura — publikacja REC; fakty ilościowe — źródłowy rejestr partii/ruchów; koszty — historyczne faktury/oferty i model finansowy; podatki — zatwierdzona podstawa księgowa; progi właściciela — datowana decyzja; osiągnięcie etapu — osobny pakiet DOC-002. Podcast nie jest właścicielem żadnej lokalnej liczby.

## Jakość systemu i odbiorcy

Ocena systemowa **3/5**: mocne identyfikatory, odrębne kontrakty i historia; obniżają ją stale powtarzane statusy decyzji, rozbieżności opisów dowodów oraz brak trwałego odsyłacza do promptu operacyjnego. To ocena przeglądu, nie certyfikat ISO ani zgodność polskiego tekstu z ASD-STE100.

| Odbiorca | Co już może wykorzystać | Co musi otrzymać dodatkowo / czego nie udostępniać zbędnie |
|---|---|---|
| Właściciel | Kierunek, warunki sukcesu, jawne braki | Jednostronicowa decyzja i lokalne dane do planu uruchomienia. Lista zadań produktu ma odrębne zastosowanie |
| Pracownik | Model receptury i partii | Krótka zatwierdzona karta operacyjna; bez wyników prywatnych finansów właściciela |
| Technolog/projektant | Rozdział czasów, zasobów i jakości | Menu, rzut, media, warunki procesu; bez niepotrzebnych danych klientów |
| Bank/leasing/inwestor | Logika etapów i rachunku | Oferty, przepływy, kapitał, zabezpieczenia i dowody popytu; receptury tylko w niezbędnym zakresie |
| Organ/instytucja finansująca | Wskazanie odpowiedzialności | Konkretne załączniki właściwe procedurze; bez sekretów aplikacji i nadmiarowych danych osobowych |

Nie wykazano „documentation theater” jako intencji. Rozbudowane kontrakty mogą sprawiać wrażenie, że zakład jest gotowy. Najlepszą korektą jest dołączenie krótkiego pakietu dowodów.
