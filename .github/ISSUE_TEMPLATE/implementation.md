---
name: "KoPieC OS — odsyłacz do zadania w repozytorium"
about: "Wskaż zadanie w repozytorium. Nie twórz drugiego rejestru realizacji."
title: "[Odsyłacz do repozytorium] "
---

<a id="repository-authority"></a>

## Gdzie opisujemy i śledzimy prace

Prace implementacyjne opisujemy i śledzimy w repozytorium. Zacznij od [indeksu dokumentacji](../../docs/index.md). Z [portfela projektów](../../docs/product-plan.md) przejdź do [zadania o określonym zakresie](../../docs/projects/README.md), a następnie przeczytaj wskazane w nim kanoniczne REQ/AC, decyzje i zasady. Istniejące zgłoszenia w GitHubie dokumentują pochodzenie ustaleń. Ani stan zgłoszenia, ani zaznaczone pola wyboru nie dowodzą ukończenia zadania.

<a id="canonical-task-link"></a>

## Odsyłacz do zadania w repozytorium

<!-- Podaj odsyłacz bezpośrednio do nagłówka zadania w pliku projektu, np. docs/projects/recipes.md#task-rec-005. Jeśli zadanie jeszcze nie istnieje, najpierw zaproponuj zmianę w repozytorium zgodnie z poniższymi zasadami. Nie nadawaj identyfikatorów REQ/AC na potrzeby zgłoszenia ani nie powielaj tu informacji o stanie zadania. -->

<a id="context-for-the-repository-change"></a>

## Uzasadnienie zmiany w repozytorium

<!-- Opisz obserwację, przedstaw dowody lub zaproponuj zmianę zakresu. Nie twórz osobnej listy wymagań ani kryteriów akceptacji. Wymagania biznesowe, przykłady, teksty interfejsu i wytyczne inżynierskie pisz po polsku. Kod, identyfikatory, literały techniczne i adresy URL zachowuj w oryginalnej postaci. -->

<a id="what-belongs-in-the-repository-task"></a>

## Co zapisać w zadaniu w repozytorium

Stosuj [konwencje opisu zadań](../../docs/specs/README.md#project-and-task-conventions) i [zasady pisania wymagań](../../docs/specification-style.md). Wskaż wykonawcę i cel. Opisz jeden ograniczony przepływ, który można zademonstrować. Podaj pełne identyfikatory kanonicznych REQ/AC objętych zadaniem, dane wejściowe, jednostki, źródła rozstrzygające o danych oraz wyłączenia z zakresu. Dla każdej zależności określ typ, cel, zakres, warunek i fazę. Wskaż decyzje warunkujące dalsze prace, stan implementacji, osobną ocenę gotowości oraz dowody realizacji. Wspólne reguły utrzymuj w specyfikacji, która za nie odpowiada. Tam też dodawaj nowe wymagania.

W zadaniu zapisz właściwe dla niego kontrole dotyczące [projektowania i ponownego użycia komponentów](../../docs/design-system.md#ui-design) oraz [dostępności](../../docs/design-system.md#ui-accessibility). Wskaż istniejące tokeny i komponenty, a dla nowych komponentów podaj uzasadnienie i miejsce w projekcie. Uwzględnij porównanie wizualne, istotne stany interfejsu, obsługę klawiaturą, fokus i kontrast. Sprawdź interfejs na telefonie, komputerze i tablecie używanym na produkcji.

Zastosuj [zasady zapewnienia jakości i bezpieczeństwa](../../docs/engineering-assurance.md#ass-risk). Określ klasę danych, cel przetwarzania, minimalny zakres danych, okres przechowywania i właściciela. Opisz uprawnienia do odczytu, zapisu i zatwierdzania po stronie serwera, walidację, granicę zaufania, obsługę błędów zapisu, ponowień i operacji współbieżnych. Uwzględnij historię zmian oraz migrację, tworzenie kopii zapasowych i odtwarzanie danych trwałych. Wskaż, które wymogi prawne mają zastosowanie i kto odpowiada za zatwierdzenie. Jeśli dana kontrola nie ma zastosowania, wyjaśnij dlaczego. Podaj odsyłacze do konkretnych kontroli w dokumentach źródłowych; ogólna deklaracja bezpieczeństwa nie wystarcza.

Dowody ukończenia zapisz wyłącznie w zadaniu w repozytorium. Wskaż artefakt, PR lub SHA commitu, datę i środowisko weryfikacji, dokładne wyniki dla poszczególnych REQ/AC, wyniki sprawdzenia uprawnień, błędów i przypadków granicznych oraz dowody odtworzenia działania. Wymień pominięte kontrole. Zachowaj historię i możliwość odtworzenia; nie oznaczaj pominiętej kontroli jako zaliczonej. Dopóki wymagany przegląd prawny i operacyjny się nie zakończy, rzeczywiste użycie objęte tym przeglądem pozostaje zablokowane. Rozróżniaj zakres funkcji nadrzędnej, kontrakt wejściowy, warunek implementacyjny, adapter opcjonalny i warunek wydania. Demonstracja na danych syntetycznych nie oznacza zgody na użycie danych rzeczywistych. Oddziel propozycje techniczne od wymaganego zachowania.

Nie prowadź w zgłoszeniu drugiej listy kontrolnej zadania ani grafu zależności. Nie aktualizuj tu stanu implementacji. W historycznym zgłoszeniu notatka o migracji lub wycofaniu opisuje przeniesienie wymagań, a nie ukończenie funkcji. Wycofanie zgłoszenia po scaleniu zmian wymaga odrębnego upoważnienia i zastosowania [procedury wycofania](../../docs/migrations/spec-library/retirement.md).
