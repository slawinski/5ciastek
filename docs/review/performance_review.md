<a id="performance-review---5ciastek"></a>
# Przegląd wydajności — 5ciastek

<a id="overview"></a>
## Omówienie
Projekt korzysta z nowoczesnego zestawu technologii (React 19, Vite 7, TanStack Start/Router) dobranego pod kątem szybkości działania i wygody pracy programistów.

<a id="findings"></a>
## Ustalenia

<a id="1-build--delivery"></a>
### 1. Budowanie i dostarczanie aplikacji
- **Vite 7:** Wydajne narzędzie do budowania aplikacji z bardzo szybkim HMR.
- **CSS Modules:** Style mają lokalny zakres. Do pakietu CSS trafiają tylko używane style, dzięki czemu pakiet jest mniejszy, a nazwy nie zaśmiecają globalnej przestrzeni nazw.
- **TanStack Start:** Obsługuje renderowanie po stronie serwera (SSR) i przesyłanie strumieniowe, co może znacznie skrócić czas do pierwszego bajtu (Time to First Byte, TTFB) i pierwszego wyświetlenia treści (First Contentful Paint, FCP).

<a id="2-runtime-performance"></a>
### 2. Wydajność podczas działania
- **Debouncing:** Pola wejściowe (np. temperatura) czekają 500 ms po ostatniej zmianie, co ogranicza zbędne obliczenia i żądania do API.
- **Ładowanie zasobów:** Komponenty TanStack `HeadContent` i `Scripts` zarządzają metatagami i arkuszami stylów, zapewniając ich sprawne ładowanie.
- **Ikony Lucide:** Indywidualne importy ikon ułatwiają usuwanie nieużywanego kodu (tree shaking).

<a id="3-optimization-opportunities"></a>
### 3. Możliwości optymalizacji
- **Hydratacja:** Należy monitorować rozbieżności podczas hydratacji, ponieważ React 19 i TanStack Start wymagają starannego zarządzania stanem serwera i klienta.
- **Ładowanie na żądanie:** Warto rozważyć późniejsze ładowanie cięższych komponentów lub tras (np. `ResultsPanel`, `LearnMoreModal`), jeśli nie są potrzebne od razu.
- **Optymalizacja obrazów:** Standardowe obrazy (`logo192.png`, `logo512.png`) są w formacie PNG; warto rozważyć WebP/AVIF ze względu na lepszą kompresję.
- **XState:** Maszyny stanów XState mają duże możliwości, ale mogą zwiększać rozmiar początkowego pakietu. Należy je dzielić na moduły i ładować tylko tam, gdzie są potrzebne.

<a id="recommendations"></a>
## Zalecenia
- **Analiza pakietu:** Uruchomić `npx vite-bundle-visualizer`, aby zidentyfikować duże zależności i poprawić podział kodu na pakiety.
- **Krytyczny CSS:** Ograniczyć globalny CSS do minimum, a style poszczególnych komponentów definiować z użyciem CSS Modules, aby do klienta trafiały tylko potrzebne style.
- **Ładowanie z wyprzedzeniem:** Wstępnie ładować kluczowe trasy lub zasoby, jeśli są często odwiedzane.
- **Formaty obrazów:** Przekonwertować zasoby PNG na nowoczesne formaty (WebP/AVIF), aby zmniejszyć ilość przesyłanych danych.
