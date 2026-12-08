---
title: Widok pracy z recepturą na pełną szerokość ekranu komputera
date: 2026-12-08
type: feat
artifact_contract: ce-unified-plan/v1
execution: code
product_contract_source: ce-plan-bootstrap
---

<a id="goal-capsule"></a>

## Cel

Na komputerze użytkownik może czytać i skalować opublikowaną recepturę bez opuszczania katalogu. Na urządzeniach mobilnych do odważania składników nadal służy osobny ekran.

<a id="problem-frame"></a>

## Opis problemu

Na gałęzi `main` po otwarciu receptury jej widok roboczy zastępuje katalog. Ma najwyżej 55rem szerokości, a niezależnie od szerokości ekranu szczegóły procesu i publikacji można odczytać dopiero po rozwinięciu sekcji. Widok scenariuszy inwestycyjnych pokazuje, jak wykorzystać całą powierzchnię strony i umieścić powiązane treści obok siebie.

<a id="product-contract"></a>

## Wymagania produktowe

- **R1.** Na komputerze wykorzystaj pełną szerokość obszaru treści: obok katalogu pokaż wyraźną zachętę do wyboru receptury lub wybraną recepturę. Ustawienia i wyniki odważania, etapy procesu, wybór wersji, opis i uzysk bazowy mają być widoczne bez rozwijania sekcji.
- **R2.** Na wąskich ekranach zachowaj dotychczasową nawigację: katalog → osobny ekran receptury → katalog. Zachowaj działanie przycisku Wstecz w przeglądarce, przywracanie filtra i fokusu klawiatury oraz rozwijane sekcje z dodatkowymi informacjami.
- **R3.** Przy zmianie rozmiaru okna zachowaj wybraną publikację, skalę i jednostkę wyświetlania. Zachowaj tryb tylko do odczytu, dotychczasowe stany interfejsu i istniejące kontrole dostępu ([TASK-REC-004/005](../projects/recipes.md#task-rec-004), [REC-REQ-007](../specs/recipes.md#rec-req-007)).

**Kluczowe decyzje:** Na komputerze obowiązuje wspólny widok na pełną szerokość (R1). Podczas sesji użytkownik wybrał go zamiast wąskiego układu z osobnymi ekranami, aby informacje o recepturze były widoczne razem. Na urządzeniach mobilnych pozostają osobne ekrany (R2). Podczas sesji użytkownik wybrał je zamiast ścieśniania paneli z widoku komputerowego w wąskim oknie.

Poza zakresem: edycja, punkty kontrolne produkcji, zmiany danych lub API oraz zmiany w widoku scenariuszy inwestycyjnych.

<a id="planning-contract"></a>

## Założenia realizacji

- Rozpocznij od aktualnego stanu `origin/main`, który obejmuje osobny widok roboczy receptury i współdzielony komponent `PageLayout` wykorzystujący pełną szerokość strony.
- Przełączaj układ na progu `--laptop` (1024 CSS px). Tam, gdzie zmienia się semantyka interfejsu, lokalnie nasłuchuj zmian wyniku zapytania medialnego; po stronie serwera przyjmij stan dla wąskiego ekranu. Zachowaj jeden katalog i jeden widok roboczy receptury. Dotychczasowe obliczenia ilości do odważenia i wybór publikacji pozostaw poza kodem opisującym układ dla danej szerokości.
- Pierwszy wybór otwiera istniejący wpis receptury w historii przeglądarki. Na komputerze wybór kolejnej receptury aktualizuje ten wpis zamiast dodawać następny. Na komputerze fokus pozostaje na wybranym wierszu katalogu. Na wąskim ekranie po otwarciu receptury fokus przechodzi na nagłówek widoku roboczego, a przycisk Wstecz przywraca pozycję na liście.
- Na wąskich ekranach użyj natywnych sekcji rozwijanych dla etapów procesu i informacji o wersji; na komputerze wyświetl te sekcje na stałe. Zachowaj dotychczasowe wyniki analityczne zależne od jednostki. Określenie „pokaż wszystko” („show all”) dotyczy sekcji z treścią, a nie jednoczesnego wyświetlania wyników we wszystkich trybach jednostek.

<a id="implementation-units"></a>

## Zadania wdrożeniowe

- [ ] **U1. Responsywny układ katalogu i widoku roboczego receptury (R1–R3).** Zaktualizuj `src/features/recipes/components/Catalog.tsx`, `RecipeWorkbench.tsx` i `Catalog.module.css`. Umieść katalog w jednej kolumnie, a szczegóły w drugiej, o elastycznej szerokości. Jeśli jest dość miejsca, umieść sekcję odważania obok informacji o procesie i publikacji. Oznacz wybraną recepturę w jej wierszu katalogu. Komunikat o braku wyboru pokazuj tylko wtedy, gdy są pasujące receptury. W widoku mobilnym zachowaj kolejność elementów, etykiety i sekcje rozwijane.
  - **Scenariusze:** Przy szerokości typowej dla komputera wybierz recepturę A, następnie B i zmień wersję B. Pole wyszukiwania ma pozostać widoczne, wybrany wiersz ma być oznaczony, a wersja, opis, etapy procesu, tabela i ustawienia skalowania mają być dostępne bez rozwijania sekcji. Przy szerokości typowej dla telefonu wyniki zastępują listę, sekcje są początkowo zwinięte, a przycisk Wstecz przywraca stan wyszukiwania i fokus klawiatury. Przy ustawieniu 30 sztuk zmień jednostkę, a następnie rozmiar okna. Sprawdź, czy nadal można pracować z tą samą recepturą, skalą i jednostką. Sprawdź, czy przy długich etykietach, pustych filtrach i błędach treść nie wychodzi poza dostępny obszar, a nieaktualne szczegóły nie są przedstawiane jako bieżące.
  - **Weryfikacja:** Uruchom istniejące testy regresji z pliku `src/features/recipes/components/Catalog.test.tsx`. Sprawdź układ w rzeczywistej przeglądarce przy szerokościach typowych dla telefonu i tabletu, na progu przełączenia układu dla laptopa oraz na szerokim ekranie komputera.

<a id="verification-contract"></a>

## Zasady weryfikacji

Uruchom testy katalogu, linter i kontrolę typów, a następnie zbuduj wersję produkcyjną. Sprawdź zmienioną stronę w przeglądarce na jednorazowym zestawie danych syntetycznych. Uwzględnij zachowanie fokusu i układ strony zarówno w wąskim, jak i w szerokim oknie.

<a id="definition-of-done"></a>

## Kryteria ukończenia

Na komputerze katalog i pełna receptura są widoczne na jednej stronie. Dotychczasowe testy regresji dla nawigacji mobilnej przechodzą pomyślnie. Zmiana rozmiaru okna nie zmienia wybranej skali. Zmiany na gałęzi przeszły przegląd i gałąź jest gotowa do procesu wydania.
