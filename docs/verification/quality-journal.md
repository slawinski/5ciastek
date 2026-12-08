<a id="synthetic-device-journal--local-verification"></a>
# Dziennik urządzeń z danymi syntetycznymi — weryfikacja lokalna

2026-12-07 sprawdzono część [TASK-QLT-001](../projects/quality-monitoring.md#task-qlt-001) dotyczącą danych syntetycznych. Testy wykonano na macOS z Node `24.22.3`, na gałęzi `feat/quality-device-journal` w wersji `7343f0b`, z istniejącymi zmianami U3 spoza indeksu Git oraz zmianami U4.

<a id="executed-checks"></a>
## Wykonane kontrole

| Kontrola | Wynik i zakres |
|---|---|
| `npm test` | Pomyślnie przeszło 630 testów w 92 plikach. Testy projekcji i interfejsu QLT sprawdzają oznaczenie syntetycznego pochodzenia danych, rozróżnianie usterek i odczytów wyłącznie historycznych, duplikaty i korekty, powiązania z partiami oraz braki tych powiązań. Sprawdzają też, czy interfejs nie ogłasza sukcesu, zanim zapis zostanie potwierdzony. Są to testy automatyczne, a nie obserwacje z przeglądarki. |
| `npm run test:integration` | Pomyślnie przeszły 43 testy. Testy QLT obejmują odmowę dostępu ze względu na rolę lub bazę docelową, cztery rodzaje czynności utrzymaniowych, oddzielne potwierdzenie przyjęcia zgłoszenia i zapis działania, równoczesne przyjmowanie operacji, wycofanie transakcji przed jej zatwierdzeniem oraz sprawdzenie pełnej zgodności potwierdzenia po zasymulowanej utracie odpowiedzi. Test wycofania migracji receptur usuwa teraz dodatkową tabelę QLT, zanim sprawdzi, czy usunięto cały schemat. |
| `npm run lint`, `npm run typecheck`, `npm run security` | Wszystkie kontrole zakończyły się pomyślnie. `npm audit` nie zgłosił żadnych podatności; skan repozytorium objął tylko ścieżki śledzone przez Git. |
| `npm run build` → `npm run test:quality-journal:production` | Test przeszedł na własnej bazie SQLite i serwerze Next dostępnym przez interfejs pętli zwrotnej. Konfiguracja CI przewiduje teraz ten test po zbudowaniu aplikacji; procesu CI nie uruchomiono zdalnie. |

Gdy środowisko izolowane nie było powiązane z bazą docelową, test zbudowanej aplikacji wykazał odmowę dostępu mimo poprawnego ciasteczka operatora. Po powiązaniu odmówiono dostępu sesjom anonimowym i sesjom bez nadanych uprawnień, zarówno do strony, jak i do akcji odczytu i zapisu. Użytkownik z dostępem tylko do odczytu widział te same materiały dowodowe bez elementów sterujących zapisem i nie mógł zapisywać danych. Operator dokonał zapisu za pomocą akcji uwierzytelnionej ciasteczkiem. Bezpośrednie próby pobrania listy z kolekcji, odczytania elementu, utworzenia, aktualizacji i usunięcia zwracały HTTP 403 dla obu uprawnionych ról i nie zmieniały wierszy. Przy obu uruchomieniach `/recipes` nadal udostępniał podstawowy widok katalogu. Wynik dotyczy autoryzacji i ponowienia identycznej operacji w ramach [QLT-AC-006](../specs/quality-monitoring.md#qlt-ac-006); nie nadaje uprawnień do zatwierdzania.

W przypadku awarii połączenia bieżący stan pozostał niezweryfikowany po potwierdzeniu przyjęcia zgłoszenia i zapisaniu oddzielnego działania naprawczego z wyraźnie oznaczonym brakiem dowodu. Pierwotne odczyty nie zmieniły się. Nowy proces serwera odczytał te same dwa wpisy dziennika z tej samej bazy, a ponowienie identycznego polecenia zwróciło pierwotne potwierdzenie bez dodania wiersza. Obejmuje to przypadek awarii połączenia z [QLT-AC-002](../specs/quality-monitoring.md#qlt-ac-002) oraz rozdzielenie potwierdzenia przyjęcia zgłoszenia od działania w [QLT-AC-003](../specs/quality-monitoring.md#qlt-ac-003). Testy projekcji pokrywają części [QLT-AC-001](../specs/quality-monitoring.md#qlt-ac-001) i [QLT-AC-004](../specs/quality-monitoring.md#qlt-ac-004) dotyczące syntetycznego odczytu i procedury oraz wyłącznie partii.

Test najpierw wykonał migracje do schematu sprzed QLT, utworzył trzy fikcyjne konta, a następnie zastosował oczekującą migrację QLT. Definicje istniejących elementów schematu i wiersze z danymi użytkowników były identyczne przed aktualizacją i po niej. Nowy dziennik był pusty, a SQLite nie zgłosił naruszeń kluczy obcych. Nie użyto źródła danych na żywo ani rzeczywistego profilu.

<a id="reproduce-and-hand-off-to-a-browser"></a>
## Odtworzenie testu i uruchomienie przeglądarki

Użyj wersji Node wskazanej w repozytorium. Dla `npm run build` jawnie ustaw `DATABASE_URI` odrębnej, jednorazowej bazy i tymczasowy `PAYLOAD_SECRET`, jak w [konfiguracji CI](../../.github/workflows/verify.yml). Ogranicz te zmienne do polecenia budowania. Test odrzuca zewnętrzne ustawienia bazy docelowej, uprawnienia i hasła kont testowych. Po zbudowaniu aplikacji:

```sh
npm run test:quality-journal:production
# Local review only; runs the smoke, then holds a freshly seeded journal.
QUALITY_JOURNAL_BROWSER=1 npm run test:quality-journal:production
```

Skrypt testowy zajmuje adres `127.0.0.1:3190` i tworzy `smoke.db` w katalogu `5ciastek-quality-journal-*` z uprawnieniami 0700 w rzeczywistym systemowym katalogu tymczasowym. Sprawdza dokładną zgodność kanonicznego URI pliku i nadaje uprawnienia operatora oraz użytkownika z dostępem tylko do odczytu na podstawie zwróconych liczbowych identyfikatorów kont. Jako pierwsze tworzy konto użytkownika z dostępem do odczytu, ponieważ aplikacja nadaje pierwszemu użytkownikowi rolę administratora. Utworzenie najpierw operatora odtworzyło wcześniejszy problem z konfiguracją: logowanie się udawało, ale dostęp do dziennika był odrzucany. Zabezpieczenie środowiska izolowanego w aplikacji nie zmieniło się. W systemie macOS użyj kanonicznej postaci `/private/var/...` zwracanej przez `realpath`, a nie aliasu `/var/...`.

W trybie podtrzymania serwera dla przeglądarki komunikat `BROWSER_READY` podaje URL, PID procesu nadrzędnego i ścieżkę do pliku z danymi logowania o uprawnieniach 0600, ale nie jego zawartość. Otwórz `/recipes` pod tym samym lokalnym adresem (ten sam protokół, host i port), zaloguj się prywatnie na syntetyczne konto operatora lub użytkownika z dostępem do odczytu i otwórz `/quality-journal`. Użyj oddzielnych sesji przeglądarki dla obu ról. Po zakończeniu przerwij polecenie pierwszoplanowe lub wyślij `SIGTERM` do podanego PID procesu nadrzędnego. Zatrzyma on swój proces potomny i usunie jednorazowe zasoby oraz plik z danymi logowania. Nie kopiuj danych logowania ani ciasteczek do logów, zrzutów ekranu ani udostępnianych materiałów.

<a id="browser-observations"></a>
## Obserwacje z przeglądarki

Test `/quality-journal` w Chrome DevTools na własnym serwerze ze zbudowaną aplikacją zakończył się pomyślnie. Pierwszy odczyt pokazał `P1 / SKU A`. Zatwierdzenie kroku z nieznaną partią za pomocą klawiszy Tab i Enter przeniosło fokus na status odczytu i wyświetliło `Brak identyfikowalności`. Na etapie naprawy przeglądarka odrzuciła pierwszą odpowiedź na zapis już po jej wysłaniu przez serwer. Fokus przeszedł na komunikat o braku potwierdzenia, bez informacji o sukcesie. Za pomocą Tab i Enter ponowiono to samo zserializowane polecenie. Odczyt z kontrolą dostępu pokazał dokładnie jeden wpis naprawy z oznaczeniem `Brak dowodu`, a fokus przeszedł na potwierdzony status. W oddzielnej sesji użytkownik z dostępem do odczytu pod tym samym adresem widział naprawę i brak dowodu, ale nie miał elementów sterujących zapisem.

Oznaczenie wersji demonstracyjnej pozostawało widoczne. Przy powiększeniu CSS do 200% i ograniczonym ruchu dokument nie wykraczał w poziomie poza widok na komputerze (1440×1000), telefonie (390×844) ani tablecie (768×1024). Strona dziennika nie wygenerowała ostrzeżeń ani błędów w konsoli operatora. `/recipes` udostępnił widok logowania dla użytkownika anonimowego. Zgodnie z oczekiwaniem nieuwierzytelnione żądanie pobrania katalogu zwróciło 403. W przeglądarce sprawdzono wymienione czynności wykonywane klawiaturą; nie był to pełny audyt dostępności.

**Wyniki nie stanowią podstawy do wydania.** Nie kwalifikują sprzętu, progów ani źródeł używanych na żywo, prób terenowych na wypadek awarii lub przejścia na tryb zastępczy, kalibracji ani rzeczywistej procedury. Nie pozwalają dopuścić rzeczywistych danych ani podjąć decyzji dotyczącej bezpieczeństwa żywności. [TASK-QLT-002](../projects/quality-monitoring.md#task-qlt-002) i [TASK-ASS-008](../projects/engineering-assurance.md#task-ass-008) pozostają poza zakresem tej weryfikacji.
