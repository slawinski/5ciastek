# `dem-hourly/v1` — godzinowy zapis sprzedaży i dostępności

Profil niezależnego pliku źródłowego dla [DEM-REQ-001](../specs/demand.md#dem-req-001). Jeden plik opisuje jedną lokalizację i jedną strefę. To nie jest [KoPieC CSVv1](kopiec-sales-csv-v1.md): linie sprzedaży z cenami nie dokumentują pokrycia godzin, przestojów ani pochodzenia cech. Przykład jest syntetyczny i nie potwierdza zgodności żadnego eksportu produkcyjnego.

## Plik i klucze

JSON w UTF-8 (opcjonalny początkowy BOM), najwyżej 1 MiB (1 048 576 bajtów przed dekodowaniem) i 5000 wierszy. Każde wymienione pole jest wymagane, poza kluczami poszczególnych cech. Nieznane pola, nieobsługiwana wersja i błędne wartości odrzucają cały plik; nie ma częściowego wyniku.

| Pole główne | Znaczenie |
|---|---|
| `schemaVersion` | Dokładnie `"dem-hourly/v1"`. |
| `sourceId`, `sourceVersion` | Identyfikator producenta lub zbioru i niezmienna rewizja danych. Korekta wymaga nowej rewizji, którą analityk wybiera jawnie. |
| `locationId` | Identyfikator jednej lokalizacji. |
| `zone` | `Europe/Warsaw` lub `UTC`. |
| `rows` | Tablica obserwacji w dowolnej kolejności; `[]` jest prawidłowe. |

`sourceId`, `sourceVersion`, `locationId`, `sku` i `recordId` są niepustymi tekstami o długości do 128 znaków, bez białych znaków na początku lub końcu i bez znaków sterujących. Identyfikatory porównuje się dokładnie, z uwzględnieniem wielkości liter.

| Pole wiersza | Znaczenie |
|---|---|
| `sku` | Stabilny identyfikator SKU. |
| `recordId` | Stabilny identyfikator wiersza, unikatowy w całym pliku. Z danymi głównymi pozwala wskazać źródło sprzedaży, niedostępności i odpadu. |
| `hourStart` | Lokalny początek godziny w postaci `YYYY-MM-DDTHH:00:00±HH:mm`, z rzeczywistą datą z lat 2000–2099. Offset musi odpowiadać deklarowanej strefie w tej chwili; dla UTC wpisz `+00:00`. Nieistniejąca godzina jest błędem, powtórzoną rozróżnia offset. |
| `soldPieces` | Zaobserwowana sprzedaż brutto w sztukach: nieujemna bezpieczna liczba całkowita albo `null`. Zwroty i refundacje nie korygują tej obserwacji ani nie potwierdzają dostępności. |
| `stockoutMinutes` | Potwierdzona niedostępność z powodu wyczerpania zapasu: całkowita liczba minut od 0 do 60 albo `null`. |
| `wastePieces` | Osobna obserwacja odpadu w sztukach: nieujemna bezpieczna liczba całkowita albo `null`. |
| `features` | Obiekt cech; `{}` oznacza brak wpisów. |

Wartość liczbowa oznacza obserwację obejmującą całą daną godzinę. Pokrycie częściowe lub niepotwierdzone zapisuje się jako `null`. W szczególności `stockoutMinutes: 0` potwierdza godzinę objętą obserwacją bez stockoutu; nie oznacza dostępności w godzinie zamkniętej lub nieobserwowanej. Powtórzenie `recordId` albo pary `(sku, chwila początku godziny)` jest błędem nawet dla identycznych wierszy. Maksymalna bezpieczna liczba całkowita to 9 007 199 254 740 991. Przekroczenie jej przez sumę sprzedaży lub odpadu dla dowolnego SKU w którymkolwiek dopuszczalnym okresie odrzuca cały plik.

## Surowe cechy

Dozwolone klucze to `weekday`, `season`, `holiday`, `weather`, `promotion`, `localEvent` (dzień tygodnia, sezon, święto, pogoda, promocja, wydarzenie lokalne). Każdy obecny wpis ma trzy pola:

- `rawValue`: tekst do 256 znaków, liczba JSON o skończonej wartości, wartość logiczna albo `null`. Znaczenie i jednostkę określa dostawca wskazany w `sourceRef`. Wartości nie są przeliczane; `false` i `0` nie są brakami.
- `sourceRef`: niepusty tekst do 256 znaków wskazujący dostawcę i rekord lub rewizję danych. Wyświetla się go jako tekst, nie jako link ani HTML.
- `firstKnownAt`: moment pierwszej dostępności z datą, sekundami (możliwy ułamek), `Z` lub offsetem `±HH:mm` zgodnie z RFC 3339, albo `null`. Może używać innego offsetu niż lokalizacja i przypadać po obserwacji. Zapis jest zachowany bez zmian; chwile porównuje się według czasu, nie według kolejności tekstu. Nie podstawia się godziny obserwacji, północy ani chwili wczytania i nie ocenia przydatności cechy do prognozy.

Brak wpisu lub `rawValue: null` to „Brak cechy”. Zaobserwowana wartość z `firstKnownAt: null` ma „Nieznany moment dostępności”. Podany moment dostępności pozostaje częścią dowodu także wtedy, gdy brakuje wartości.

## Odczyt szeregu

Wybór obejmuje dokładny SKU, strefę zgodną z plikiem i od 1 do 31 dni kalendarzowych włącznie z lat 2000–2099. Szereg obejmuje chwile od lokalnej północy pierwszego dnia do lokalnej północy po ostatnim dniu (bez niej). Kroki trwają po jednej godzinie; doba UTC ma 24 godziny, a doby zmiany czasu w Warszawie mają 23 lub 25. Godziny porządkuje się według chwil i pokazuje z offsetem.

Brak pasujących wierszy to prawidłowy pusty wynik, nie błąd walidacji. Jeżeli choć jeden wiersz pasuje, każda brakująca godzina ma nieznane wartości. Dodatni potwierdzony stockout oznacza „Ocenzurowana”, nawet przy nieznanej sprzedaży. Znana sprzedaż i potwierdzony brak stockoutu oznaczają „Nieocenzurowana”. W pozostałych przypadkach obowiązuje „Brak danych do kwalifikacji”. Dla każdej miary sumuje się tylko znane wartości i podaje liczbę godzin zaobserwowanych względem oczekiwanych. Suma bez obserwacji pozostaje nieznana. Sprzedaż nie jest miarą popytu, a szereg nie wylicza utraconej sprzedaży.

Wybierz ręcznie [syntetyczny plik przykładowy](../examples/dem-hourly-v1.json), SKU `A`, `Europe/Warsaw` i `2026-12-07` jako obie daty. Wynik [DEM-AC-001](../specs/demand.md#dem-ac-001) to 20 sprzedanych sztuk (2 z 24 godzin) i 120 minut niedostępności (3 z 24 godzin). O 10:00 sprzedaż wynosi 0, o 11:00 jest nieznana, a obie godziny są ocenzurowane. Brak pogody pozostaje brakiem; odpad to osobne 2 sztuki (1 z 24 godzin).
