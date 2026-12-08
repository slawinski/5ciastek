<a id="synthetic-owner-dashboard--verification"></a>
# Panel właściciela z danymi syntetycznymi — weryfikacja

Zakres: [TASK-AST-001](../projects/owner-assistant.md#task-ast-001), [etap U3 planu panelu właściciela](../plans/2026-12-07-1335-feat-synthetic-owner-dashboard-plan.md#u3-render-the-polish-read-only-dashboard-and-prove-the-route). Testy wykonano lokalnie 2026-12-07 w środowisku Node v24.22.3 na wersji bazowej `9b71ceb2721146d66c259b0f626b7cdbdffd5d88` z niezatwierdzonymi zmianami U3. Sam identyfikator SHA wersji bazowej nie obejmuje interfejsu panelu ani testu podstawowego działania.

<a id="executed-locally"></a>
## Wyniki kontroli lokalnych

| Kontrola | Wynik |
|---|---|
| `npm test` | 89 zestawów, 612 testów zakończonych pomyślnie. Obejmują sześć przypadków renderowania, nawigację w głównym interfejsie aplikacji oraz niezmienione testy kwalifikacji źródeł i wczytywania danych w dozwolonym zakresie. |
| `npm run lint`, `npm run typecheck` | Obie kontrole zakończyły się pomyślnie. |
| `npm run build` | Budowanie z losowym jednorazowym sekretem i tymczasową bazą SQLite powiodło się; `/owner-dashboard` zbudowano jako stronę generowaną na żądanie. |
| `npm run test:owner-dashboard:production` | Po zbudowaniu aplikacji test przeszedł na zarezerwowanym dla niego lokalnym porcie 3191. Wykonał migracje we własnej jednorazowej bazie SQLite, wypełnił ją danymi, a następnie sprawdził treść odpowiedzi HTML, odpowiedzi Flight przy nawigacji oraz odpowiedzi przy wczytywaniu z wyprzedzeniem. |

- **AE1 / AST-AC-001; AST-REQ-001 i AST-REQ-004:** W widoku za 20 czerwca właściciel z pełnymi uprawnieniami na koncie syntetycznym widział 100 sprzedanych sztuk, 1,000 PLN, 10 wyrzuconych sztuk, 60 min braku towaru i 12 roboczogodzin. Brak danych o marży i brak odczytu z pieca oznaczono jako luki, a nie zera. Potwierdzone zero za 21 czerwca miało odnośnik do źródła. Widok za 22 czerwca był pusty; nieistniejące lub powtórzone daty były nieprawidłowe. Testy renderowania sprawdziły, czy awarię pojedynczego źródła można odróżnić od zera lub braku danych. W teście zbudowanej aplikacji nie wymuszano awarii źródła.
- **AE2 / AST-AC-004; AST-REQ-004:** Dane o sprzedaży obejmują okres do południa czasu warszawskiego, dane kosztowe kończą się 19 czerwca, a 75% pojawia się wyłącznie w polu wartości planowanej. Sześć odnośników w pełnym dokumencie HTML prowadzi do materiałów dowodowych na tej samej stronie, do których użytkownik ma dostęp. Materiały wskazują źródło i rewizję, okres, strefę czasową, moment odcięcia, zakres danych, podstawę i ograniczenia.
- **AE3 / AST-AC-005, wyłącznie filtrowanie odczytów panelu; AST-REQ-005:** Odmówiono odczytu użytkownikowi anonimowemu, sesji z nieprawidłowym ciasteczkiem, piekarzowi oraz administratorowi bez przypisania. Właściciel z ograniczonymi uprawnieniami zachował dostęp do sprzedaży i braków towaru. Nie widział zastrzeżonych wartości, momentów odcięcia, identyfikatorów raportów ani docelowych kotwic, również gdy otworzył ten sam URL bezpośrednio po właścicielu z pełnymi uprawnieniami lub podał dodatkowe parametry zakresu i źródła. Test zbudowanej aplikacji sprawdził treść odpowiedzi (w tym dane osadzone w HTML), izolację odpowiedzi Flight i wczytywania z wyprzedzeniem oraz brak identyfikatorów danych testowych w zasobach statycznych. Potwierdził też odmowę dostępu przy użyciu poprzedniego ciasteczka po wylogowaniu, przy braku uprawnień lub niezgodnym potwierdzeniu bazy docelowej. Fragment adresu URL obsługuje lokalnie przeglądarka: zwrócony dokument nie zawierał ani niedostępnego elementu docelowego, ani odnośnika. Nie ma akcji AST ani trasy REST. Sygnatury bazy danych i dziennika nie zmieniły się podczas kontroli odczytów panelu.

<a id="local-browser-handoff"></a>
## Uruchomienie lokalnego testu w przeglądarce

Użyj zweryfikowanej już kompilacji produkcyjnej. Upewnij się, że Node 24 jest dostępny w `PATH`, a środowisko procesu testowego nie zawiera `DATABASE_URI`, `CONFIRM_DATABASE_URI` ani `OWNER_DASHBOARD_GRANTS`. Uruchom:

```sh
OWNER_DASHBOARD_BROWSER=1 npm run test:owner-dashboard:production
```

Po pomyślnym teście komunikat `BROWSER_READY` podaje lokalny URL panelu, `ownerPid` oraz ścieżkę do pliku JSON z danymi logowania. Plik ma uprawnienia `0600` i znajduje się w katalogu tymczasowym procesu testowego. Zaloguj się pod adresem `/recipes` w tym samym źródle (protokół, host i port), używając syntetycznego konta o wybranej roli, a następnie wybierz **Panel właściciela** z menu aplikacji. Nie kopiuj danych logowania do zapisów sesji ani materiałów dowodowych. Zakończ proces pierwszoplanowy skrótem Ctrl-C lub wyślij `SIGTERM` do `ownerPid`. Proces nadrzędny zatrzyma proces potomny i usunie bazę oraz dane logowania. Jeżeli port jest zajęty, test zgłosi błąd zamiast łączyć się z procesem, który już na nim nasłuchuje.

W Chromium na zbudowanej aplikacji potwierdzono otwarcie dostępnej kotwicy materiału dowodowego klawiszem Enter, a następnie zmianę sesji z pełnej na ograniczoną pod tym samym adresem URL. Przy powiększeniu CSS do 200% i ograniczonym ruchu dokument nie wykraczał poza widok na komputerze (1440×1000), telefonie (390×844) ani tablecie (768×1024). Test HTTP potwierdził walidację dat i odmowę dostępu po unieważnieniu sesji. Nie przeprowadzono pełnego audytu kontrastu ani nawigacji klawiaturą.

<a id="limits"></a>
## Ograniczenia

Niezależny przegląd statyczny nie wykazał problemów blokujących. Pozostały uwagi utrzymaniowe: kontrola neutralnego widoku bez danych zależy od wspólnej wartości oznaczającej brak, zbiór kluczy odczytów w danych testowych jest otwarty, a zgodność zabezpieczenia środowiska izolowanego z narzędziem wypełniającym bazę opiera się na przyjętej konwencji. Rozłączne zakresy dostępu do danych syntetycznych i wymuszone awarie źródeł sprawdzono lokalnie, bez żądań HTTP do zbudowanej aplikacji. Wyniki zdalnego CI są śledzone w PR. Wyniki syntetyczne nie potwierdzają rzeczywistych obserwacji produkcyjnych ani zgody na wydanie. Za stosowanie [warunków ASS-002/005 i odpowiednich warunków P0/P1/P2](../engineering-assurance.md#poziomy-wdrożenia) przy rzeczywistym użyciu nadal odpowiada właściciel repozytorium.
