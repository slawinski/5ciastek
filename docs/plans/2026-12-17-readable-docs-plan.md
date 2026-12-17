---
title: Ułatwić pierwszy kontakt z dokumentacją KopiecOS
type: feat
date: 2026-12-17
execution: code
---

# Ułatwić pierwszy kontakt z dokumentacją KopiecOS

## Goal

Czytelnik szybko znajduje odpowiedni dokument lub przykład. Trzy statyczne grafiki z tekstem alternatywnym objaśniają decyzje. Zachowaj źródła reguł, dostęp do audytu, instrukcję uruchomienia i istniejące kotwice. Zmiana dotyczy dokumentacji.

## Product Contract

- README prowadzi do karty otwarcia, wyników prób, indeksu technicznego i mapy firmy. Zachowaj dostęp do audytu inwestycji i przewodnika po modułach.
- Indeks prowadzi do poleceń, przykładu skalowania, zadań i wyników weryfikacji. Przykład wyjaśnia rolę każdego źródła.
- Dodaj oś czasu wspólnego pieca i wykres punktowy sprzedaży na wspólnej skali. Tekst obok przekazuje ten sam wniosek bez grafiki.
- Oznacz próbę syntetyczną przy wyniku 60 miesięcy i wariancie bez czynszu. Dodaj link do weryfikacji i oddziel wynik od zgody na użycie danych rzeczywistych.
- Na mapie firmy pokaż osobno kolejność dowodów i prace badawcze, które mogą się nakładać. Strzałki nie oznaczają terminów wydań ani warunków rozpoczęcia prac. Warunki uznania etapów nadal opisuje kontrakt kamieni milowych.

## Implementation Units

### U1. Nawigacja

W `README.md` zastąp tabelę nawigacji krótkimi pytaniami i dodaj bezpośredni link do przykładu pieca. W `docs/index.md` dodaj menu według czynności czytelnika, przykład skalowania i skrót do wyników weryfikacji.

### U2. Dowody i grafiki

Zmień `README.md`, `docs/kopiecos-stan-i-kryteria.md` i `docs/company-roadmap.md`. W `docs/diagrams/` dodaj trzy pliki SVG z czytelnymi etykietami. Pokaż zajęcie pieca 06:00–06:30 i 06:30–06:50, kolejkę 06:15–06:30 i przykładowy termin 06:45, który nie był warunkiem próby MVP-1. Rozmieść proporcjonalnie 2 200, 2 300 i 2 400 sztuk i podpisz obie niezależne luki. Oddziel kolejność dowodów od możliwych badań. Wynik zaobserwowany w MVP-2 odróżnij od ilustracji innych cen najmu.

## Weryfikacja

- Sprawdź białe znaki w diffie, odsyłacze, kotwice, składnię XML i opisy SVG.
- W lokalnym podglądzie przejdź ścieżki z README i indeksu. Sprawdź trzy grafiki na ekranie komputera i telefonu oraz odczytaj wnioski z samego tekstu.
- Otwórz PR do `main` obejmujący wyłącznie tę zmianę dokumentacji.
