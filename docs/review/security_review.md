<a id="security-review---5ciastek"></a>
# Przegląd bezpieczeństwa — 5ciastek

<a id="overview"></a>
## Omówienie
Projekt stosuje standardowe praktyki bezpieczeństwa, takie jak walidacja danych wejściowych, i korzysta z nowoczesnych narzędzi. W zależnościach wykryto jednak podatności.

<a id="findings"></a>
## Ustalenia

<a id="1-dependency-vulnerabilities"></a>
### 1. Podatności w zależnościach
`npm audit` wykrył 9 podatności (1 o niskiej, 5 o umiarkowanej i 3 o wysokiej wadze):
- **Rollup (wysoka):** Zapis dowolnego pliku przez wyjście poza dozwoloną ścieżkę (Path Traversal; GHSA-mw96-cpmx-2vgc).
- **Seroval (wysoka):** Liczne podatności prowadzące do odmowy usługi (DoS), zdalne wykonanie kodu (RCE) przy deserializacji JSON oraz Prototype Pollution (GHSA-3rxj-6cgf-8cfw).
- **Undici (umiarkowana):** Nieograniczony łańcuch dekompresji w odpowiedziach HTTP (GHSA-g9mf-h72j-4rw9).
- **JS-YAML (umiarkowana):** Prototype Pollution podczas scalania (GHSA-mh29-5h37-fv8m).

<a id="2-input-validation"></a>
### 2. Walidacja danych wejściowych
- **Zod:** Projekt używa `zod` do walidacji danych według schematu (`fermentationSchema`), co skutecznie chroni przed nieprawidłowo sformatowanymi danymi i niektórymi atakami polegającymi na wstrzykiwaniu danych.
- **Funkcje serwerowe:** `calculateFermentationTimesServer` działa za pośrednictwem TanStack Start. Obliczenia odbywają się na serwerze, co może ograniczać zakres logiki ujawnianej po stronie klienta.

<a id="3-client-side-security"></a>
### 3. Bezpieczeństwo po stronie klienta
- **XSS:** Nie zauważono użycia `dangerouslySetInnerHTML`. Większość ochrony przed XSS zapewnia domyślne zachowanie React.
- **CSRF:** TanStack Start i Router obsługują mutacje danych. W przypadku własnych punktów końcowych serwera należy sprawdzić konfigurację ochrony przed CSRF.
- **Nagłówki bezpieczeństwa:** Podstawowe metatagi są obecne, ale w konfiguracji Nitro/serwera należy ustawić skuteczniejsze nagłówki (CSP, HSTS itp.).

<a id="4-code-patterns"></a>
### 4. Wzorce w kodzie
- **InputField:** Użycie `[key: string]: any` w typie właściwości `InputField` jest antywzorcem. Nie stanowi bezpośredniego zagrożenia, ale przy nieostrożnym użyciu może prowadzić do przypadkowego ujawnienia poufnych danych.

<a id="recommendations"></a>
## Zalecenia
- **Aktualizacja zależności:** Niezwłocznie uruchomić `npm audit fix`, aby usunąć podatności w zależnościach. Zależności przechodnie mogą wymagać ręcznej aktualizacji.
- **Konfiguracja nagłówków bezpieczeństwa:** W konfiguracji Nitro ustawić nagłówki HTTP:
  - `Content-Security-Policy`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
- **Ścisłe typowanie:** Zastąpić `any` we właściwościach komponentów dokładniejszymi typami, aby zapobiec nieoczekiwanym zachowaniom.
- **Sekrety środowiskowe:** Nie umieszczać w commitach kluczy API ani sekretów (podczas przeglądu nie znaleziono ich w podstawowych plikach projektu).
