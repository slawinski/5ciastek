<a id="uxui-review---5ciastek"></a>
# Przegląd UX/UI — 5ciastek

<a id="overview"></a>
## Omówienie
„5ciastek” to asystent pieczenia na zakwasie dostosowany do urządzeń mobilnych. Ma przejrzysty, nowoczesny wygląd, boczną nawigację i interfejs skupiony na kalkulatorach.

<a id="findings"></a>
## Ustalenia

<a id="1-accessibility-a11y"></a>
### 1. Dostępność (A11y)
- **Powtarzające się identyfikatory:** `InputField` ma domyślnie `id="input"`. Przy kilku polach, np. w formularzu, identyfikatory w DOM się powtarzają, co zaburza powiązania etykiet z polami i pogarsza dostępność.
- **Etykiety:** Formularze używają semantycznych etykiet prawidłowo powiązanych z polami.
- **Ikony:** Ikony Lucide są na ogół dobrze zaprojektowane i dostępne, o ile mają odpowiednie etykiety.
- **ARIA:** Przyciski nawigacyjne mają `aria-label` („Open menu”, „Close menu”).

<a id="2-layout--responsiveness"></a>
### 2. Układ i responsywność
- **Mobile-first:** Układ jest responsywny; na mniejszych ekranach dostępny jest panel boczny.
- **Nagłówek:** Prosty, wyśrodkowany tytuł i przycisk menu po lewej stronie z ikoną trzech kresek.
- **Obszar wyświetlania:** W `__root.tsx` poprawnie ustawiono metatag `width=device-width, initial-scale=1`.

<a id="3-interactions"></a>
### 3. Interakcje
- **Debouncing:** Pole temperatury reaguje po 500 ms od ostatniej zmiany. Dzięki temu interfejs działa płynniej: nie wywołuje API ani nie wykonuje kosztownych obliczeń po każdym naciśnięciu klawisza.
- **Informacja zwrotna:** Po błędzie walidacji komunikat pojawia się pod polem (np. w `FermentationCalculator`).
- **Panel boczny:** Kliknięcie poza panelem zamyka go, co jest dobrą praktyką UX.

<a id="4-visual-design"></a>
### 4. Projekt graficzny
- **Style:** CSS Modules ograniczają zakres stylów i ułatwiają zarządzanie nimi.
- **Ikony:** W nawigacji i elementach służących do wykonywania akcji konsekwentnie używana jest biblioteka `lucide-react`.
- **Motyw:** Minimalistyczny projekt kładzie nacisk na użyteczność.

<a id="recommendations"></a>
## Zalecenia
- **Identyfikator pola:** Zmienić `InputField` tak, aby wymagał unikatowego `id` lub generował go, gdy nie został podany.
- **Walidacja:** Zapewnić dokładniejsze informacje zwrotne dla wszystkich pól formularzy.
- **Tryb ciemny:** Rozważyć wprowadzenie ciemnego motywu, popularnego we współczesnych aplikacjach internetowych.
- **Brak danych:** Wyraźnie wskazywać użytkownikowi, kiedy dane nie są dostępne (np. w Bake History).
