---
title: Osobny widok roboczy receptury – plan
type: feat
date: 2026-12-07
topic: focused-recipe-workbench
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

<a id="focused-recipe-workbench---plan"></a>

# Osobny widok roboczy receptury – plan

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Piekarz szybko znajduje opublikowaną recepturę, odczytuje masy dla wybranej liczby sztuk i wraca do przeglądania od miejsca, w którym skończył.
- **Wiążące źródła wymagań:** [REC](../specs/recipes.md), [TASK-REC-004](../projects/recipes.md#task-rec-004), [TASK-REC-005](../projects/recipes.md#task-rec-005) i [system projektowy](../design-system.md#ui-design).
- **Nierozwiązane przeszkody:** Brak.

<a id="product-contract"></a>

## Ustalenia produktowe

<a id="summary-and-decisions"></a>

### Podsumowanie i decyzje

- **Osobny widok roboczy** (podczas sesji użytkownik wskazał ten wariant zamiast rozwijania szczegółów w wierszu listy lub podziału ekranu na dwie części: podczas ważenia wyniki nie konkurują z katalogiem). Ta decyzja wyznacza wymagania R2, R3, R4.
- **Czytelna na pierwszy rzut oka lista i natychmiastowa aktualizacja wyników po zmianie skali** (podczas sesji użytkownik zatwierdził ten wariant zamiast wspólnego układu listy i szczegółów: piekarz widzi zmianę tam, gdzie jej potrzebuje). Ta decyzja wyznacza wymagania R1, R4, R5.

<!-- ce-section: work-relationships -->
<a id="how-this-work-fits-together"></a>

### Powiązania z innymi pracami

Pierwszy etap obejmuje katalog i skalowanie receptur. Kalkulator fermentacji i historia wypieków służą wyłącznie jako wzorce. Pozostałe formularze, logowanie i panel redakcyjny pozostają poza zakresem.

<a id="requirements"></a>

### Wymagania

- R1. Wyszukiwanie po nazwie zwraca zwięzłe wiersze z nazwą, istniejącym kodem i najnowszą opublikowaną wersją.
- R2. Otwarcie wyniku przenosi piekarza do osobnego widoku receptury.
- R3. Powrót zachowuje zapytanie i pozycję przewijania; przy obsłudze klawiaturą przywraca fokus pozycji, jeśli nadal istnieje.
- R4. Główny obszar prowadzi od nazwy i aktywnej wersji przez wybór liczby sztuk do podsumowania i mas do odważenia.
- R5. Zmiana liczby sztuk natychmiast aktualizuje podsumowanie i listę mas, bez zatwierdzania.
- R6. Wersje, jednostki g/kg/% i instrukcje procesu pozostają łatwo dostępne bez zasłaniania ważenia.
- R7. Dostęp, wersje, skalowanie i braki pozostają zgodne z REC. Przeliczenie nie zapisuje receptury, planu ani partii.
- R8. Widoki spełniają [wytyczne dostępności i języka](../design-system.md#ui-accessibility) i odróżniają wynik pusty, awarię i odmowę dostępu.

<a id="acceptance-examples"></a>

### Przykładowe scenariusze odbioru

- AE1. Na telefonie wyszukaj po nazwie, otwórz recepturę, wybierz 15 szt. i odczytaj podsumowanie oraz masę bez zatwierdzania. Wynik odpowiada [REC-AC-010](../specs/recipes.md#rec-ac-010). Sprawdzane wymagania: R1, R2, R4, R5.
- AE2. Otwórz pozycję z przewiniętej listy. Powrót zachowuje zapytanie, przewinięcie i przywraca fokus klawiatury. Sprawdzane wymagania: R3, R8.
- AE3. Wybierz starszą publikację: wersja i przeliczenie pozostają spójne. Zmiana skali lub jednostki nie zapisuje danych. Sprawdzane wymagania: R6, R7.
- AE4. Brak składu nie ukrywa znanych mas ani nie potwierdza nieznanych wartości. Awaria nie wygląda jak brak wyników, a odmowa nie ujawnia danych publikacji. Sprawdzane wymagania: R7, R8.

<a id="scope-boundaries"></a>

### Granice zakresu prac

- Bez zmian uprawnień, edycji i publikowania receptur, nowych obliczeń ani tworzenia planów i partii.
- Zachować styl KoPieC OS bez mechanik gry i animacji odwracających uwagę.

<a id="planning-contract"></a>

## Ustalenia dotyczące realizacji

- W ramach istniejącej chronionej trasy `/recipes` utrzymuj oba widoki w stanie zamontowanym w tym samym kontrolerze po stronie klienta. Pokazuj tylko aktywny widok. Zachowaj dotychczasowe żądanie pobrania publikacji w trybie no-store, schemat danych, pomijanie nieaktualnych odpowiedzi oraz wspólne przekierowania do logowania.
- Przy każdym otwarciu widoku roboczego dodaj do historii jeden wpis dotyczący tego samego dokumentu. Liczbowy identyfikator publikacji zapisz w polu stanu z wydzielonej przestrzeni nazw; przy zmianie wersji zastąp wartość tego pola. Zarówno przycisk powrotu w aplikacji, jak i przycisk Wstecz w przeglądarce mają prowadzić do listy w jednym kroku. Przed ukryciem listy zapamiętaj pozycję przewijania zewnętrznego kontenera PageLayout (wskazanego przez `containerClassName`) oraz element, z którego otwarto recepturę. Po ponownym wyświetleniu listy odtwórz pozycję i przywróć fokus klawiatury bez dodatkowego przewijania. Zapytanie wyszukiwania przechowuj w pamięci komponentu. Przy nowym wejściu domyślnie pokazuj listę. Nigdy nie wyświetlaj danych niedostępnej pozycji.
- Wydziel warstwę prezentacji widoku roboczego receptury. Wykorzystaj istniejące funkcje skalowania i formatowania. W tabeli ważenia wyeksponuj przeliczone masy. Zachowaj dostęp do wartości bazowych, adnotacji o składzie, instrukcji procesu i elementów sterujących. Użyj CSS Modules i istniejących tokenów projektowych.

<a id="implementation-units"></a>

## Zadania wdrożeniowe

<a id="u1-separate-browsing-from-weighing"></a>

### U1. Oddzielenie przeglądania od ważenia

- **Pliki:** `src/features/recipes/components/Catalog.tsx`, a w tym samym katalogu `Catalog.module.css`, nowy komponent widoku roboczego przeznaczony dla modułu receptur oraz `Catalog.test.tsx`.
- **Weryfikacja:** rozszerz istniejące testy komponentów o scenariusz przeliczenia na 15 sztuk, przywracanie fokusu i pozycji przewijania po powrocie oraz zachowanie wybranej wersji archiwalnej. Zachowaj dotychczasowy zakres testów żądań i dostępu. W działającej aplikacji sprawdź widok na wąskim ekranie telefonu i na komputerze. Upewnij się, że przycisk Wstecz przeglądarki działa, treść nie wykracza poza obszar strony, a wyniki przeliczeń receptury pozostają bez zmian.

<a id="verification-contract"></a>

## Zasady weryfikacji

- W wersji Node wskazanej w repozytorium uruchom `npm run lint`, `npm run typecheck` i `npm test`, a następnie zbuduj aplikację w wersji produkcyjnej.
- Sprawdź scenariusze w przeglądarce po zalogowaniu, na urządzeniu mobilnym i na komputerze, korzystając z danych syntetycznych. Zapisz, które scenariusze i czynności wykonywane klawiaturą udało się sprawdzić. Zachowaj kontrolę uprawnień oraz odrębne stany ładowania, błędu i braku wyników.

<a id="definition-of-done"></a>

## Kryteria ukończenia

- Scenariusze AE1–AE4 kończą się pomyślnie, przegląd jest zakończony, a do wdrożenia dołączono wyniki potwierdzające weryfikację.
