---
title: "feat: Dodanie przeglądu decyzji w Kopiec Intelligence"
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="kopiec-intelligence-first-decision-review"></a>

# Kopiec Intelligence: pierwszy przegląd decyzji

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Właściciel piekarni może sprawdzić założenie inwestycyjne, przejrzeć materiał dowodowy i dostrzec w nim luki, a następnie zapisać kolejny krok, którego wynik da się sprawdzić.
- **Środki:** Prywatne twierdzenia poddane ocenie, zestawione z przypiętym wynikiem deterministycznych obliczeń scenariusza (KTD1–3).
- **Odpowiedzialność:** Dostarczona instrukcja dotycząca modułu Intelligence określa zakres prac, a towarzysząca jej instrukcja dotycząca reguł i symulacji określa zakres obliczeń. Za wyniki odpowiadają SCN/ECO, a za przegląd — AST. Decyzje podejmuje właściciel.
- **Warunek wstrzymania wydania:** Nie wydawaj zmian, dopóki nie zostanie rozwiązany problem z autoryzacją, integralnością materiału dowodowego lub migracją. Wykonawca sprawdza implementację lokalnie i przekazuje ją zlecającemu do przeglądu i wydania.

---

<a id="product-contract"></a>

## Ustalenia produktowe

<a id="summary"></a>

### Podsumowanie

W Kopczyku właściciel wprowadza notatkę lub fragment tekstu, do którego ma prawa, i ocenia zawarte w nim twierdzenie. Może przeszukać ocenione materiały, zestawić je z zapisanym przebiegiem obliczeń inwestycyjnych i zapisać hipotezę wraz ze sposobem jej sprawdzenia za pomocą pomiaru. Przegląd działa także bez usług dostawcy AI.

<a id="problem-frame"></a>

### Opis problemu

Scenariusz pozwala obliczyć skutki przyjętych założeń, ale nie pokazuje, czy założenie z innej piekarni sprawdzi się również w tej. Przykład z zewnątrz może podpowiedzieć, co przetestować, ale nie potwierdza ani wykonalności w lokalnych warunkach, ani miejscowego popytu.

<a id="requirements"></a>

### Wymagania

- R1. Zapisuj notatkę źródłową lub fragment tekstu, do którego użytkownik ma prawa. Ogranicz długość treści. Zapisuj wraz z nią tytuł, opcjonalny adres URL HTTP(S), wskazanie miejsca w źródle, zakres materiału, oświadczenie o prawach do jego wykorzystania, twierdzenie oraz granice jego zastosowania. Adresy URL służą wyłącznie jako odnośniki. Ponowne przesłanie identycznych danych zwraca istniejący rekord. Na tym etapie nie pobieraj materiałów z sieci.
- R2. Uwierzytelniony właściciel może zatwierdzić lub odrzucić oczekujące twierdzenie, podając powód, a także wycofać materiał dowodowy niezależnie od jego stanu. Zachowuj historię ocen. Treść fragmentu źródłowego jest niezmienna: aby ją poprawić, dodaj nowy rekord i wycofaj poprzedni. Ponowne przesłanie identycznych danych nie może przywrócić wycofanego rekordu. Wolno cytować tylko aktualny, zatwierdzony materiał, do którego użytkownik ma prawa. Treść źródłową wyświetlaj jako zwykły tekst.
- R3. Dla podanego wprost tematu decyzji lub pytania wyszukaj pasujące cytowania na podstawie deterministycznego dopasowania słów. Jeśli nie ma dopasowań, wstrzymaj się od odpowiedzi. Pokaż twierdzenie, miejsce w źródle, ograniczenia i materiały przemawiające za innymi wnioskami, nie rozstrzygając, który wniosek jest prawdziwy. Odnalezienie materiału nie jest jego weryfikacją.
- R4. Pozwól opcjonalnie przypiąć konkretną rewizję scenariusza i konkretny przebieg obliczeń. Za pośrednictwem usługi scenariuszy ograniczonej do danych właściciela odczytaj przebieg i sprawdź jego tożsamość. Pokaż zapisany wynik, okres i podstawę obliczeń oraz zastrzeżenia. Wyraźnie zaznacz brak wyniku lub brak jego obsługi. Ustalenia mogą podpowiadać, co sprawdzić, ale nie wolno dopisywać wartości ani przedstawiać planowanych wyników jako obserwacji.
- R5. Zapisuj prywatny szkic przeglądu decyzji zawierający pytanie, identyfikatory bieżących cytowań, opcjonalne wskazanie konkretnego przebiegu oraz hipotezę i plan pomiaru napisane przez człowieka. Przy ponownym otwarciu sprawdź aktualne uprawnienia. W miejscu każdego wycofanego cytowania pokaż wyłącznie oznaczenie niedostępności. Nigdy nie kopiuj automatycznie tekstu źródłowego do osobnych pól szkicu wypełnianych przez właściciela. Poproś autorów, aby sami również nie kopiowali tam fragmentów. Nie zapisuj danych w modułach operacyjnych.
- R6. Udokumentuj, że funkcja początkowo należy do Kopczyka, a późniejszy cykl uczenia się będzie oparty na zestawianiu założeń z lokalnymi wynikami. Nie przedstawiaj opcjonalnej funkcji produktu jako dowodu osiągnięcia kamienia milowego firmy.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1. Po zatwierdzeniu można odnaleźć wprowadzony ręcznie fragment dotyczący wydajności pieca wraz z pierwotnym wskazaniem miejsca w źródle i ograniczeniami. Fragment odrzucony lub wycofany nie pojawia się w wynikach wyszukiwania. W decyzji zapisanej przed wycofaniem widać brak cytowania, ale nie jego tekst. Inny właściciel nie może ponownie otworzyć tej decyzji ani odnaleźć fragmentu.
- AE2. Dla dostarczonego niezależnie przypadku referencyjnego MVP-2 obliczony prosty okres zwrotu wynosi 60 miesięcy. Jeśli w przebiegu obliczeń brakuje kwoty czynszu, przegląd nadal wskazuje ten brak i nie podaje skończonego okresu zwrotu. Zapisanie szkicu nie zmienia żadnej rewizji scenariusza ani żadnego przebiegu obliczeń.

<a id="scope-boundaries"></a>

### Granice zakresu

Ten zakres obejmuje ręczną, lokalną obsługę stanowiącą podstawę fazy 1, a nie całą fazę 1 opisaną w przesłanym dokumencie. Zwykły tekst lub notatkę można wkleić. Zakres nie obejmuje przesyłania i przetwarzania plików binarnych ani tekstowych, wydobywania treści z PDF, pobierania publicznie dostępnych artykułów ani wysyłania materiałów do zewnętrznej usługi ekstrakcji. Żadne zalecenie operacyjne nie jest wykonywane automatycznie. Ani dopasowanie słów, ani pojedyncze ocenione źródło nie potwierdza prawdziwości twierdzenia, związku przyczynowego ani zgodności z wymogami.

<a id="deferred-to-follow-up-work"></a>

### Prace odłożone na później

- Aby ukończyć fazę 1, dodaj pozyskiwanie tekstów, plików PDF i publicznie dostępnych artykułów z uwzględnieniem praw do ich wykorzystania oraz skonfiguruj rzeczywistą usługę wydobywania danych w ustrukturyzowanej postaci. Po uzyskaniu zgody sprawdź rzeczywiste wywołanie usługi, ogranicz jego koszt i zweryfikuj zwrócone wskazania miejsc w źródle. Na obecnym etapie nie ma zatwierdzonego dostawcy ani zasad ujawniania danych.
- Fazy 2–3: kanały informacyjne, transkrypcje i nagrania audio, na których wykorzystanie uzyskano zgodę, obsługa materiałów w różnych formach, kontekst naukowy, ocena jakości wyszukiwania oraz obsługa sprzeczności i aktualizacji źródeł w czasie. Odwołania do dowodów z dokumentu towarzyszącego przenieś dopiero po sprawdzeniu identyfikatorów, praw i zakresu materiałów.
- Fazy 4–6: adaptery zapewniające dostęp tylko do odczytu do niezależnie zweryfikowanych reguł i symulacji, propozycje scenariuszy, pomiar lokalnych wyników i kalibracja, a następnie wyszukiwanie nowych materiałów z inicjatywy systemu w określonych granicach. Przypadków syntetycznych nie zaliczaj do dowodów z rzeczywistej działalności firmy.

---

<a id="planning-contract"></a>

## Ustalenia dotyczące realizacji

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Jedna kolekcja dla tej funkcji, zarządzana przez aplikację, z dostępem ograniczonym do danych właściciela.** Zapisuj materiał dowodowy i migawki szkiców jako JSON o określonych typach i ograniczonym rozmiarze, korzystając z istniejących mechanizmów zapisu i migracji. Treść źródeł i szkiców jest niezmienna. W tej samej kolekcji dopisuj zmiany stanu jako osobne zdarzenia. Klucze zdarzeń unikatowe w obrębie danych właściciela mają zapewnić, że każde źródło można ocenić tylko raz i wycofać tylko raz. Wycofanie ma pierwszeństwo przed równoczesną oceną, aby ocena nie mogła przywrócić wycofanego materiału. Wszystkie wyszukiwania, reguły unikatowości i odczyty po ponowieniu żądania ogranicz do danych uwierzytelnionego właściciela. Blokuj bezpośrednie operacje przez ogólne API, korzystając z istniejącego mechanizmu sprawdzania uprawnień na podstawie kontekstu żądania.
- KTD2. **Lokalny przegląd oparty na fragmentach źródeł.** Dopasowuj znormalizowane tokeny pytania do pól twierdzenia i tematu w zatwierdzonych rekordach. Wyniki i ograniczenia przytaczaj dosłownie. W razie braku dopasowań wstrzymaj się od odpowiedzi. Nie wykonuj zewnętrznego tekstu jako kodu, nie twórz niejawnych syntez ani nie wymyślaj miejsc w źródle. Uporządkuj wyniki, zachowując stałą kolejność przy jednakowej ocenie dopasowania, i ogranicz ich liczbę. Podział na strony przed ustaleniem kolejności nie może ukrywać pasujących rekordów.
- KTD3. **Konkretny zapisany przebieg obliczeń.** Wywołaj `readRevision`, a następnie odczytaj konkretny rekord `scenario-runs` w zakresie danych właściciela, używając `parseRunBody`. Sprawdzaj poprawność powiązania zarówno przy tworzeniu przeglądu, jak i przy ponownym otwarciu. Odczytuj wyłącznie wskaźnik inwestycyjny i wybrane ograniczenia. Wyraźnie wskazuj brak danych, niezgodność przypiętych odwołań i funkcje nieobsługiwane przez silnik. W żadnym z tych przypadków nie podstawiaj najnowszego wyniku.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

```mermaid
flowchart LR
  Capture[Ręczne wprowadzenie materiału] --> Pending[Twierdzenie oczekujące na ocenę]
  Pending --> Reviewed[Zatwierdzone lub odrzucone]
  Reviewed --> Withdrawn[Wycofane]
  Reviewed --> Scoped[Zatwierdzone twierdzenia danego właściciela]
  Withdrawn --> Excluded[Wyłączone z cytowania]
  Scoped --> Review[Przegląd decyzji]
  Run[Wynik SCN i ECO z konkretnego przebiegu] --> Review
  Review --> Draft[Prywatny szkic hipotezy i planu pomiaru]
  Draft --> Reopen[Ponowne sprawdzenie cytowań i przebiegu]
```

<a id="assumptions"></a>

### Założenia

- Dane poszczególnych właścicieli pozostają odseparowane zgodnie z istniejącymi uprawnieniami uwierzytelnionego administratora będącego właścicielem. Nie dodawaj członkostwa w organizacjach ani możliwości powierzania oceny innej osobie.
- Zacznij od decyzji inwestycyjnych oraz przeglądu opartego wyłącznie na materiale dowodowym dla pytania wpisanego własnymi słowami. Obsługa szerszej grupy decyzji wymaga osobnych deterministycznych adapterów źródeł.
- Rozpocznij pracę od czystej wersji `origin/main`. W opublikowanym portfelu produktów dodaj odnośnik do Kopczyka. Do istniejącego, nieopublikowanego planu rozwoju firmy można lokalnie dodać osobną, uzgodnioną notatkę, nie dodając innych zmian do indeksu Git.

<a id="sources-and-research"></a>

### Źródła i ustalenia

- Dostarczony przez użytkownika dokument `kopiecos-intelligence-implementation-prompt.md`, §§3–10, 12–16, oraz dokument towarzyszący `kopiecos-evidence-based-implementation-prompt.md`, §§2–3, 7–10. Żaden z przesłanych dokumentów nie stanowi materiału dowodowego dla aplikacji.
- `src/features/investment-scenarios/service.ts`: `readRevision`, `parseRunBody` oraz zapis niezmiennych danych z kontrolą dostępu. `loadWorkspaceAction` zwraca jeden z ostatnich przebiegów, więc nie nadaje się do identyfikowania konkretnego przebiegu historycznego. `docs/verification/mvp-two.md` wskazuje dane testowe dla inwestycji, które można niezależnie sprawdzić.
- `src/collections/quality-journal.ts` i `src/features/investment-scenarios/access.ts` pokazują mechanizm kontroli dostępu i kontekst nadawany przez aplikację. Dokumentacja Payload potwierdza jawne ustawienie `overrideAccess: false` i polecenie `migrate:create`. Dokładne zachowanie używanej wersji sprawdź w lokalnym kodzie.

---

<a id="implementation-units"></a>

## Zadania wdrożeniowe

<a id="u1-private-evidence-and-decision-persistence"></a>

### U1. Prywatny zapis materiału dowodowego i decyzji

- **Cel:** Zapisuj materiał dowodowy o ograniczonym rozmiarze, niezmienne decyzje i zmiany stanu.
- **Wymagania:** R1, R2, R5. **Zależności:** brak.
- **Pliki:** `src/features/kopiec-intelligence/{schema,access,service}.ts`, `src/collections/kopiec-intelligence.ts`, `src/payload.config.ts`, `src/migrations/`, `payload-types.ts`, `src/tests/kopiec-intelligence.integration.test.ts`.
- **Sposób realizacji:** Wdróż KTD1. Przy zapisie materiału obliczaj stabilny skrót treści. Zabezpiecz tworzenie szkicu przed duplikatami po ponowieniu żądania. Rekordy wskazane przez identyfikatory cytowań odczytuj na serwerze. Nie umieszczaj tekstu źródłowego w rekordach zdarzeń audytowych ani w dziennikach.
- **Scenariusze testowe:** Gdy właściciel ponawia zapis materiału, otrzymuje to samo odwołanie. Próba dostępu przez innego właściciela lub przez ogólne API kończy się odmową. Wyniki zatwierdzenia, odrzucenia i wycofania są zapisywane trwale. Równoczesna ocena i wycofanie nie mogą przywrócić możliwości cytowania materiału.
- **Weryfikacja:** Wygenerowana migracja jedynie rozszerza schemat. Sprawdź zarówno migrację pustej bazy, jak i aktualizację poprzedniego schematu z istniejącą historią scenariuszy. Osobno udokumentuj, że przed wydaniem do pracy na rzeczywistych danych potrzebna jest procedura przechowywania i usuwania danych oraz postępowania z kopiami zapasowymi.

<a id="u2-citation-search-and-pinned-run-review"></a>

### U2. Wyszukiwanie cytowań i przegląd przypiętego przebiegu obliczeń

- **Cel:** Przygotuj przegląd, którego podstawy można sprawdzić, i pokaż stan danych, nie zastępując SCN/ECO.
- **Wymagania:** R2–R5. **Zależności:** U1.
- **Pliki:** `src/features/kopiec-intelligence/{analysis,service}.ts`, `src/features/kopiec-intelligence/analysis.test.ts`, `src/tests/kopiec-intelligence.integration.test.ts`.
- **Sposób realizacji:** Wdróż KTD2–3. Zarówno przy tworzeniu, jak i przy ponownym otwarciu przeglądu pobieraj materiały dopuszczone do cytowania wyłącznie ze zbioru właściciela. W szkicach zachowuj identyfikatory, ale nigdy nie powielaj fragmentów źródłowych.
- **Scenariusze testowe:** Sprawdź normalizację polskich wyrażeń i wstrzymanie się od odpowiedzi przy braku dopasowań w zatwierdzonych materiałach. Po zapisaniu nowszego przebiegu przypięte odwołanie nadal wskazuje ten sam przebieg. Przebieg spoza uprawnień właściciela lub niezwiązany ze scenariuszem jest niedostępny. Wyniku wskazującego rzeczywisty brak danych o kosztach nigdy nie zastępuje się innym wynikiem. Wycofanie materiału dezaktywuje zapisane odwołania.
- **Weryfikacja:** Asercje porównują prognozowane wartości z rzeczywistym, zapisanym wynikiem obliczeń deterministycznych. Sprawdzają też działanie odmowy dostępu i wycofania materiału z uwzględnieniem warstwy trwałego zapisu.

<a id="u3-polish-application-workflow-and-kopczyk-docs"></a>

### U3. Obsługa przeglądu w polskojęzycznej aplikacji i dokumentacja Kopczyka

- **Cel:** Zadbaj o to, aby użytkownik mógł łatwo znaleźć przegląd i z niego korzystać, a zespół mógł go utrzymywać.
- **Wymagania:** R1–R6. **Zależności:** U1–U2.
- **Pliki:** `src/app/(app)/kopiec-intelligence/page.tsx`, `src/features/kopiec-intelligence/`, widok scenariusza inwestycyjnego, `docs/{product-plan,index}.md`, `docs/{specs,projects}/owner-assistant.md`, `docs/architecture/kopiec-intelligence.md`.
- **Sposób realizacji:** Powiąż akcje serwerowe z istniejącą sesją uwierzytelnionego użytkownika. Udostępnij użytkownikom skrzynkę na nowe źródła, wyszukiwarkę ocenionych materiałów oraz formularz szkicu decyzji napisany prostym językiem. Dodaj do niego odnośnik w zapisanym raporcie scenariusza. W AST opisz przyszłe zadania wraz z konkretnymi sposobami ich sprawdzenia.
- **Scenariusze testowe:** Sprawdź ochronę trasy; wprowadzanie materiału, ocenę, wyszukiwanie, zapisywanie i ponowne otwieranie za pomocą klawiatury; skutki wycofania; układ na urządzeniach mobilnych oraz uruchamianie przeglądu dla przebiegu z widoku scenariusza w granicach uprawnień właściciela.
- **Weryfikacja:** Przeprowadź podstawowy test działania w przeglądarce z użyciem syntetycznych danych właściciela i rzeczywistej lokalnej bazy danych.

---

<a id="verification-contract"></a>

## Zakres weryfikacji

- Uruchom kolejno `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run security`, a następnie `npm run build`. Użyj wersji wskazanej w `.node-version` oraz jawnie wskazanych, jednorazowych danych uwierzytelniających i tymczasowej bazy SQLite. Tam, gdzie jest to możliwe, przetestuj zbudowaną aplikację w przeglądarce w sesji uwierzytelnionego użytkownika.
- Sprawdź tworzenie, zatwierdzanie, odrzucanie i wycofywanie materiału, ponowne wprowadzenie identycznej treści, dostęp do konkretnego przebiegu i obsługę braku wyniku, próby dostępu bez uprawnień przez właściciela lub przez REST, skutki wycofania wcześniej zapisanego cytowania oraz izolację operacji.

<a id="definition-of-done"></a>

## Kryteria ukończenia

Właściciel może wykonać czynności z AE1–2 i ponownie otworzyć szkic. Dokumentacja odróżnia dowody z przeprowadzonych sprawdzeń od prac odłożonych na później i uzależnia wdrożenie z rzeczywistymi danymi od spełnienia warunków obowiązującej polityki zapewnienia jakości i bezpieczeństwa. W zmianach nie pozostają żadne niebezpieczne ścieżki wykonania ani fragmenty kodu prowadzące donikąd.
