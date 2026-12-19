---
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
type: feat
date: 2026-12-18
---

# Kalendarz tablicy produkcji

## Cel

Domyślna tablica pokazuje bieżące otwarte partie i tylko dzisiejsze zamknięcia. Zamiast osobnej listy historii piekarz wybiera datę na tej samej tablicy.

## Kontrakt produktu

- R1. Trzy otwarte kolumny nie zależą od wieku partii. „Zamknięte dzisiaj” obejmuje zakończenia i odrzucenia z dzisiejszego dnia w strefie `Europe/Warsaw`.
- R2. Wybrana wcześniejsza data pokazuje wszystkie cztery kolumny na koniec tego dnia, wyłącznie do odczytu. Ostatnia obejmuje tylko zamknięcia tego dnia. Otwarta partia pozostaje widoczna, nawet jeśli tego dnia nic przy niej nie zapisano.
- R3. Data dotyczy faktycznego zajścia zdarzenia. Wybór daty nie zmienia zapisów, uprawnień, dostępności bieżących operacji ani zasad terminalnych. Dostępny jest szybki powrót do dziś.
- AE1. Chleb schowany w środę i odpieczony w piątek jest w retarderze na czwartkowej tablicy i w ostatniej kolumnie w piątek. Bułki zamknięte w czwartek widnieją w czwartkowych, ale nie w piątkowych zamknięciach.

## Ustalenia i implementacja

- KTD1 (ustalenie użytkownika): wariant dzienny zamiast stale rosnącej kolumny; kalendarz zamiast osobnej listy; stan całej tablicy na koniec daty zamiast listy aktywności czy zmiany tylko ostatniej kolumny.
- U1. Walidować datę i granice lokalnego dnia, również przy zmianie czasu. Wyznaczyć chwilę zamknięcia z terminalnego zdarzenia; sortować zamknięcia od najnowszego.
- U2. W uprawnionym odczycie `service.ts` zachować walidację pełnego źródła i pozycję strumienia. Odtwarzać tylko pełne prefiksy grup każdej partii przed końcem dnia, z zachowaniem kolejności i przy użyciu `projectRecorder`. Niespójny prefiks zgłasza jawny brak odtworzenia, bez częściowej tablicy. Stan dnia odtwarza obecnie potwierdzone fakty, nie stan wiedzy systemu w przeszłości.
- U3. Dodać pole daty i „Wróć do dzisiaj”; utrwalać datę w `?date=` i zachować wybór zakładu. Zamrozić zegar w widoku historycznym; nie uruchamiać startu partii ani operacji zapisu na historycznej tablicy. Link do bieżącej karty musi być tak oznaczony. Ograniczyć dane wysyłane do tablicy; pełny odczyt serwerowy pozostaje osobnym zagadnieniem skalowania.

## Weryfikacja

- Testy AE1, terminalnych typów, granicy północy, zmiany czasu i niemonotoniczności w obrębie jednej partii.
- Testy daty i uprawnień, braku zapisów, zachowania bieżącej karty i błędu źródła. Kontrola typów, lint i testy rejestru.
- W przeglądarce: dziś, dzień historyczny, powrót, telefon i komputer na danych syntetycznych. Zapisać rzeczywiste wyniki w dokumentacji OBS.
