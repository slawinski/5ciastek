---
title: Wspólne logowanie do aplikacji
date: 2026-12-07
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Wspólne logowanie do aplikacji

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Użytkownik loguje się raz i wraca do funkcji, którą zamierzał otworzyć.
- **Podstawa ustaleń produktowych:** Zakres potwierdzony przez użytkownika; uprawnienia pozostają zgodne z [polityką dostępu](../engineering-assurance.md#ass-access).
- **Nierozwiązane przeszkody:** Brak.

<a id="product-contract"></a>

## Ustalenia produktowe

<a id="summary"></a>

### Podsumowanie

Aplikacja ma jeden ekran logowania i wspólną sesję. Użytkownik może rozpocząć logowanie z nagłówka lub przez wejście na chronioną stronę. Kalkulatory pozostają publiczne.

<a id="problem-frame"></a>

### Opis problemu

Obecnie formularz logowania znajduje się w Recepturach, nawet kiedy użytkownik chce otworzyć porównanie inwestycyjne. Inne strony nie pokazują wspólnej granicy dostępu, więc użytkownik nie wie, kiedy potrzebuje konta ani gdzie się zalogować.

<a id="requirements"></a>

### Wymagania

- R1. Kalkulatory fermentacji (`/`) i hydratacji (`/hydration`) otwierają się bez logowania.
- R2. Receptury, scenariusze inwestycyjne wraz z historią i porównaniami, pieczenie krok po kroku, historia pieczenia i profil wymagają ważnej sesji przed udostępnieniem strony.
- R3. Wejście na stronę z R2 bez ważnej sesji prowadzi do wspólnego logowania, a po udanym logowaniu wraca do żądanej strony wraz z jej parametrami. Bez poprawnego celu użytkownik trafia na stronę główną.
- R4. Nagłówek oferuje logowanie gościowi i wylogowanie zalogowanemu użytkownikowi. Po wylogowaniu użytkownik może nadal korzystać z publicznych kalkulatorów.
- R5. Zalogowany użytkownik bez uprawnień otrzymuje odmowę zamiast ponownej prośby o logowanie. Dotychczasowe uprawnienia ról i właścicieli nadal obowiązują na serwerze.
- R6. Receptury i scenariusze nie mają odrębnych formularzy ani instrukcji logowania przez inną funkcję.

<a id="key-decisions"></a>

### Kluczowe decyzje

- Publiczne pozostają oba kalkulatory, ale nie pieczenie krok po kroku (decyzja podjęta w trakcie sesji na polecenie użytkownika — zamiast wymagać konta w całej aplikacji lub pozostawić pieczenie krok po kroku dostępne publicznie, zachowujemy możliwość korzystania z samodzielnych kalkulatorów bez konta). Ta decyzja określa wymagania R1, R2.
- Aplikacja używa wspólnego ekranu logowania z powrotem do żądanego widoku (decyzja zatwierdzona przez użytkownika w trakcie sesji — zamiast zaczynać od Receptur, użytkownik otwierający bezpośredni link wznawia po zalogowaniu zadanie, które wymagało logowania). Ta decyzja określa wymagania R3, R6.

<a id="scope-boundaries"></a>

### Granice zakresu

- Poza zakresem: zmiany uprawnień, zakładanie kont, zmiana sposobu odzyskiwania hasła, przebudowa panelu administracyjnego i zmiana sposobu przechowywania danych pieczenia.

<a id="acceptance-examples"></a>

### Przykłady akceptacyjne

- AE1 (R1, R2). Gość otwiera oba kalkulatory bez logowania; wejście na każdą chronioną stronę prowadzi do logowania.
- AE2 (R3, R6). Uprawniony użytkownik otwiera zapisane porównanie z bezpośredniego linku i po jednym logowaniu wraca do niego bez odwiedzania Receptur. Może następnie otworzyć Receptury bez ponownego logowania.
- AE3 (R5). Zalogowany użytkownik bez uprawnień do scenariuszy lub do cudzego zapisu nie otrzymuje chronionych danych ani kolejnego formularza logowania.
- AE4 (R2, R4). Po wylogowaniu kalkulatory pozostają dostępne; ponowne otwarcie chronionego linku wymaga zalogowania.

<a id="planning-contract"></a>

## Ustalenia dotyczące realizacji

**Zachowanie ustaleń produktowych:** Ustalenia produktowe pozostają bez zmian; dodano odwołania łączące podjęte decyzje z wymaganiami. Punktem wyjścia do implementacji jest `origin/main`. Pozostałe wdrożone obszary robocze powiązane z kontem są chronione. Dotychczasowe zasady dostępu opisane dla [publicznej demonstracji mapy przepływu na danych syntetycznych](../architecture/flow-map.md) nadal obowiązują; demonstracja nie zawiera danych kont. Jawnie wskazane trasy publiczne to demonstracja, kalkulatory z R1 i strona logowania.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. Wykorzystaj istniejący plik cookie używany przy logowaniu i wylogowaniu przez API REST kolekcji Users w Payload. Na serwerze wywołuj `payload.auth` z nagłówkami przychodzącego żądania. Nie kopiuj tokenów do stanu aplikacji ani nie dodawaj nowego magazynu kont. Zanim uruchomisz kod chronionej strony, potwierdź na serwerze tożsamość bieżącego użytkownika. Akcje i procedury obsługi danych poszczególnych funkcji nadal samodzielnie sprawdzają role i prawa właściciela. Zobacz [uwierzytelnianie w Payload](https://payloadcms.com/docs/authentication/operations) i [uwierzytelnianie w Next.js](https://nextjs.org/docs/app/guides/authentication#authorization).
- KTD2. Na każdej chronionej stronie przed wczytaniem danych sprawdź sesję za pomocą wspólnej funkcji serwerowej. Przekazuj jej wprost rzeczywistą trasę strony i parametry zapytania, aby odtworzyć adres z bezpośredniego linku bez polegania na nagłówku żądania podanym przez klienta. Nie zakładaj, że wspólny układ strony wykona się przy każdym przejściu między stronami. Dodaj test wykazu tras, tak aby każda nowa strona produktu wymagała jawnej decyzji o dostępie.
- KTD3. Sprawdzaj adres powrotu zgodnie z zasadami nawigacji aplikacji, a w razie potrzeby używaj zastępczego adresu lokalnego. Po zmianie sesji wczytaj cały dokument od nowa, aby odrzucić bieżące drzewo tras i zapytań po stronie klienta. Zachowaj dane pieczenia przechowywane lokalnie w przeglądarce, chyba że użytkownik osobno poprosi o powiązanie zapisu z kontem.
- KTD4. Odpowiedzi zależne od sesji muszą być dynamiczne i prywatne. Dotyczy to również stron publicznych, których nagłówek zależy od stanu sesji. Wykorzystaj istniejące ustawienia plików cookie i sesji w Payload. Sprawdź, czy udane wylogowanie kończy bieżącą sesję oraz czy wygaśnięcie sesji, odmowa dostępu i awaria usługi dają różne wyniki, a w żadnym z tych przypadków aplikacja nie zwraca chronionych danych.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

Przebieg: chroniona strona → sprawdzenie sesji → wyświetlenie strony zgodnie z dotychczasowymi uprawnieniami do funkcji albo przekierowanie do logowania z lokalnym adresem powrotu → ustawienie pliku cookie przez Payload → ponowne otwarcie strony docelowej. Nagłówek → wylogowanie przez Payload → powrót na publiczną stronę główną. Po potwierdzeniu sesji odmowa dostępu do funkcji nigdy nie skutkuje ponowną prośbą o logowanie.

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-shared-session-and-sign-in-entry"></a>

### U1. Wspólna sesja i ekran logowania

- **Wymagania:** R3, R4, R5.
- **Pliki:** `src/features/auth/`, `src/app/(app)/login/page.tsx`, `src/app/(app)/layout.tsx`, `src/components/Header/index.tsx` i jego moduł CSS. Wykorzystaj istniejące wzorce `PageLayout`, `InputField` i `Button`.
- **Sposób realizacji:** Zaimplementuj bezpieczną obsługę lokalnego adresu powrotu. Odczytuj sesję na serwerze tak, aby w obrębie jednego żądania można było ponownie wykorzystać wynik odczytu. Do nagłówka przekazuj tylko wartość logiczną określającą, czy użytkownik jest zalogowany. Nadaj polom formularza polskie etykiety. Pokaż stan oczekiwania, informację o błędnych danych logowania oraz komunikat o niepowodzeniu żądania, które można ponowić. Korzystaj z istniejących punktów końcowych Payload o tym samym pochodzeniu co aplikacja. W razie błędu nie informuj o pomyślnym wylogowaniu; jeśli sesji już nie ma, użytkownik może wrócić na stronę główną.
- **Testy:** `src/features/auth/navigation.test.ts` sprawdza odnośniki do zagnieżdżonych tras i powtarzające się wartości parametrów zapytania, a także brak adresu docelowego, jego błędny format i adresy nieobsługiwane. Podstawowy test gotowej aplikacji w przeglądarce sprawdza nieudane logowanie, ciągłość sesji, wylogowanie i stan nagłówka.

<a id="u2-protect-the-current-application-route-tree"></a>

### U2. Ochrona obecnego drzewa tras aplikacji

- **Zależności:** U1.
- **Wymagania:** R1, R2, R3, R5; AE1–AE4.
- **Pliki:** pliki definiujące strony w `src/app/(app)/`, `src/tests/app-route-auth.test.ts` oraz podstawowy test zbudowanego serwera oparty na `scripts/production-smoke.mjs` lub `scripts/investment-scenarios-smoke.ts`.
- **Sposób realizacji:** Obejmij ochroną Receptury, scenariusze i ich zagnieżdżone widoki, pieczenie krok po kroku, historię pieczenia i profil, zamówienia, historię popytu, obserwacje fermentacji, bilanse operacyjne, panel właściciela, plany, dziennik jakości i zarządzanie personelem. Zachowaj dotychczasową interpretację parametrów zapytania na każdej stronie oraz sposób sprawdzania uprawnień do zdjęć, API i akcji. Na każdej chronionej stronie sprawdź sesję przed wykonaniem kodu danej funkcji. Wymienione wyżej wyjątki pozostaw publicznie dostępne.
- **Testy:** Porównaj wykaz stron w systemie plików z listą wyjątków publicznych i stron chronionych. W przypadku bezpośrednich żądań od niezalogowanych użytkowników zbudowany serwer musi przekierowywać z głównych tras chronionych i reprezentatywnych tras dynamicznych przed wyświetleniem funkcji, zachowując parametry zapytania. Oba publiczne kalkulatory muszą pozostać dostępne, a panel administracyjny musi zachować własny sposób obsługi dostępu.

<a id="u3-retire-recipe-first-instructions-and-verify-permissions"></a>

### U3. Usunięcie instrukcji logowania przez Receptury i sprawdzenie uprawnień

- **Zależności:** U1, U2.
- **Wymagania:** R5, R6; AE2, AE3.
- **Pliki:** `src/features/recipes/components/Catalog.tsx` i `Catalog.test.tsx`, strony i komponenty obszarów roboczych objętych zmianą oraz treść komunikatów akcji; w stosownych miejscach także `docs/index.md`, `docs/architecture/investment-scenarios.md`, `docs/projects/engineering-assurance.md`.
- **Sposób realizacji:** Odróżnij brak sesji (przejście do wspólnego ekranu logowania) od odmowy dostępu zalogowanemu użytkownikowi. Na wszystkich stronach produktu, w komponentach i w komunikatach dotyczących akcji lub dostępu wyszukaj wskazówki kierujące do logowania przez Receptury. Uwzględnij scenariusze, porównania, plany produkcji, popyt, zarządzanie personelem, bilanse operacyjne, obserwacje, jakość i panel właściciela. Zalogowanego użytkownika informuj jedynie o odmowie dostępu; zachowaj przydatne opcje ponowienia próby. Istniejące przyciski wylogowania w scenariuszach i porównaniach połącz ze wspólnym mechanizmem wylogowania. Zaktualizuj obowiązującą dokumentację; historycznych zapisów potwierdzających wcześniejsze zachowanie nie trzeba zmieniać.
- **Testy:** Katalog nadal wyświetla zarówno widok pusty, jak i wczytane pozycje, a po błędzie transmisji może wznowić działanie. Przy braku uprawnień nie wyświetla prywatnych treści ani osadzonego formularza logowania. Za pomocą istniejących zestawów testów uprawnień do scenariuszy i kolekcji sprawdź ograniczenia wynikające z roli oraz z tego, do kogo należy zapis.

<a id="verification-contract"></a>

## Zasady weryfikacji

- Na tej gałęzi uruchom linter, sprawdzanie typów oraz zestawy testów jednostkowych i integracyjnych. Zbuduj wersję produkcyjną i uruchom izolowany podstawowy test uwierzytelniania na danych syntetycznych. W przeglądarce sprawdź przebieg: kalkulator → bezpośredni link do chronionej strony → logowanie → inna funkcja → wylogowanie. Sprawdź także działanie przy wąskim obszarze wyświetlania i obsługę za pomocą klawiatury.
- Sprawdź wyniki dla dostępu publicznego bez logowania, dostępu po zalogowaniu z odpowiednimi uprawnieniami, dostępu po zalogowaniu z niewłaściwą rolą oraz próby dostępu do zapisu innego właściciela. Przekierowanie ze strony nie dowodzi, że API egzekwuje uprawnienia; dotychczasowe testy dostępu nadal muszą przechodzić pomyślnie.
- Odnotuj każdą pominiętą kontrolę. Wydanie do pracy na rzeczywistych danych nadal podlega zasadom z `docs/engineering-assurance.md`.

<a id="definition-of-done"></a>

## Warunki ukończenia

- Wymagania R1–R6 i przykłady akceptacyjne AE1–AE4 zostały zrealizowane, a odpowiednie wyniki weryfikacji to potwierdzają.
- Obecne trasy funkcji są chronione, wspólny ekran logowania pozwala wrócić pod adres z bezpośredniego linku, a każda funkcja nadal sprawdza rolę użytkownika i prawa właściciela.
- Obowiązujące instrukcje nie kierują już użytkowników do Receptur w celu zalogowania się.
