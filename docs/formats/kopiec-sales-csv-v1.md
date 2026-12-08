# KoPieC CSVv1 — pozycja sprzedaży brutto

Format opisuje proponowany plik źródłowy. Nie potwierdzono go na rzeczywistym eksporcie z systemu kasowego (POS). Na stronie `/operational-balances` podgląd, przypisanie SKU i obliczenia odbywają się w przeglądarce. Dopiero operacja „Potwierdź przyjęcie”, opisana w [zasadach przyjmowania plików](kopiec-sales-csv-admission-v1.md), wysyła CSV na serwer i zapisuje potwierdzenie. Plik nie może zawierać danych klientów. Wcześniejszy plan i raport z prób obejmują wyłącznie podgląd.

Plik ma kodowanie UTF-8 (dopuszczalny BOM na początku), separator przecinkowy i zakończenia wierszy LF lub CRLF. Pole ujęte w cudzysłów może zawierać przecinki i znaki nowego wiersza; dwa kolejne cudzysłowy `""` oznaczają jeden cudzysłów w wartości pola. Każdy wymagany nagłówek musi wystąpić dokładnie raz. Kolejność kolumn jest dowolna; dodatkowe kolumny są niedozwolone. Puste wiersze na końcu są pomijane. Pusty rekord wewnątrz pliku, niepoprawne cudzysłowy lub błędna liczba kolumn powodują odrzucenie całego pliku. Limit wynosi 1 MiB w UTF-8 i 5000 rekordów danych, łącznie z duplikatami i błędnymi rekordami. System nie podaje sum dla obciętego pliku.

| Wymagana kolumna | Znaczenie i dopuszczalne wartości |
|---|---|
| `source`, `lineId` | Identyfikatory źródła i pozycji sprzedaży. Każdy musi być niepusty i mieć najwyżej 128 znaków. Wielkość liter ma znaczenie. |
| `sourceSku` | SKU w systemie źródłowym. Parę `(source,sourceSku)` trzeba jawnie przypisać do opublikowanej wersji receptury. Podobieństwo nazw nie wystarcza. |
| `location` | Identyfikator lokalizacji, maksymalnie 128 znaków. |
| `occurredAt` | `YYYY-MM-DDTHH:mm:ss±HH:mm`. Przesunięcie względem UTC musi odpowiadać podanej osobno strefie IANA zakładu w chwili sprzedaży, z uwzględnieniem czasu letniego. |
| `quantity`, `unit` | Ilość: dodatnia, bezpieczna liczba całkowita. Jednostka: dokładnie `piece`. |
| `unitPricePLN` | Nieujemna cena jednostkowa brutto w PLN. Separator dziesiętny to kropka; do 14 cyfr części całkowitej i do 2 po kropce. |
| `discountPercent` | Jawny rabat od 0 do 100% z dokładnością do dwóch miejsc po kropce. Puste pole nie oznacza zera. |
| `channel`, `basis` | Kanał: `retail` albo `b2b`. Podstawa: dokładnie `gross`. |

W polach liczbowych nie używa się znaków plus/minus, notacji wykładniczej ani separatorów tysięcy. Ilości netto, refundacje, zwroty i inne jednostki są błędami; nie przelicza się ich na sprzedaż brutto ani ruch zapasu. Suma sztuk i suma groszy w podglądzie nie mogą przekroczyć `Number.MAX_SAFE_INTEGER` (9 007 199 254 740 991). Przekroczenie limitu odrzuca cały podgląd.

Dla jednego klucza `(source,lineId)` identyczny zestaw zdekodowanych pól liczy się raz. Kolejne kopie są duplikatami. Jeśli zestawy pól się różnią, **wszystkie** wiersze o tym kluczu mają konflikt, nawet gdy inny wariant zawiera błędną ilość. Sposób cytowania pól i zakończenia wierszy nie zmieniają zdekodowanej treści. Wielkość liter, białe znaki i zapis liczb są porównywane bez normalizacji.

Kwoty liczy się w całych groszach, a rabat w punktach bazowych. Wynik zaokrągla się **raz na pozycję**, z połówkami w górę, a potem sumuje unikatowe przyjęte pozycje. `3 × 20.00` przy rabacie `10%` daje `54.00 PLN`; `3 × 0.05` przy tym samym rabacie daje `0.14 PLN`. Sumy według lokalizacji, wybranej publikacji i kanału pokazują wydane sztuki brutto oraz przychód brutto po rabacie. Nie określają kwot netto po rozliczeniu VAT, stanu magazynu, popytu ani kompletności danych za tydzień.

**[Przykład syntetyczny, zawierający poprawne i błędne rekordy](../examples/kopiec-sales-csv-v1.csv):** przypisz P/CH do publikacji i wybierz `Europe/Warsaw`. P/7 wnosi 54 PLN tylko raz, P/8 ma konflikt, P/9 podaje nieobsługiwaną podstawę netto, a P/10 wymaga osobnego przypisania SKU.
