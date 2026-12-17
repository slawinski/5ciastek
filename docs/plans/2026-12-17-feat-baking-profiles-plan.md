# Profile wypieku dla partii

## Cel i decyzje

- **R1.** Redaktor zapisuje współdzielony profil w CMS: nazwę, opcjonalne oznaczenie pieca i programu oraz uporządkowane kroki (temperatura, minuty, instrukcja pary lub wyciągu).
- **R2.** Zatwierdzony kierunek: jeden domyślny profil na recepturę/partię zamiast osobnego modelu wsadu; odstępstwo lub wspólny wsad można opisać w notatce. Receptura bez profilu pozostaje używalna.
- **R3.** Publikacja utrwala identyfikator profilu. Przed pieczeniem karta pokazuje jego bieżącą wersję. Start utrwala treść i wersję w zdarzeniu; późniejsza edycja profilu nie zmieni historii. Jeśli profil zmienił się od odczytu karty, odświeżenie ma poprzedzić start.
- **R4.** Opcjonalna notatka w historii opisuje faktyczne odstępstwo, z czasem i autorem; instrukcja nie oznacza odczytu ani sterowania piecem. Osobne profile według formatu i komory oraz telemetryczny wspólny wsad są poza tym przyrostem.

## Jednostki wdrożeniowe

### U1 — CMS, walidacja i migracja

Użyć wzorca kolekcji redakcyjnej z `src/collections/recipes.ts` i istniejącego generatora Payload. Dodać `baking-profiles`, serwerowo kontrolowany numer wersji oraz opcjonalną relację w recepturze. Walidować znormalizowane kroki wspólnym schematem. Publikacja przekazuje tylko numeryczny identyfikator; bez migracji starych publikacji. Odczyt profilu bezpośrednio z CMS pozostaje redakcyjny. Sprawdzić generowane typy, świeżą i istniejącą bazę oraz walidację i odmowę dostępu piekarza w testach integracyjnych.

### U2 — Odczyt i utrwalenie na starcie wypieku

U1 poprzedza U2. Przenieść identyfikator z publikacji do zamrożonego planu partii. W autoryzowanym odczycie pojedynczej partii i przy `resume_guided_batch` rozwiązać wyłącznie powiązanie z tej partii po stronie serwera. Start porównuje wersję widoczną przy odczycie, a kopia nastaw zostaje zapisana w `activity_started`. Dodać punktowe zdarzenie notatki w trakcie pieczenia bez resetu zegara. Użyć istniejącego odtworzenia historii i ochrony transakcyjnej. Pokryć brak profilu, konflikt zmiany wersji, utrwalenie nastaw i ograniczenie notatki do wypieku.

### U3 — Karta piekarza i weryfikacja

Po U2 pokazać nastawy przed kliknięciem startu, podczas pieczenia i w historii po zakończeniu. Dodać opcjonalną akcję „Dodaj notatkę o wypieku”. W przeglądarce lokalnej sprawdzić konfigurację i edycję CMS, odczyt na karcie, start i historyczne nastawy po zmianie profilu. Uruchomić lint, kontrolę typów, testy i migrację; przekazać przez otwarty PR bez scalania.
