<a id="mvp-1-boundary-follow-up--2026-11-26"></a>

# MVP-1 — ponowny przegląd granic dostępu i akcji — 2026-11-26

Jedna osoba niezależnie sprawdziła ustalenia #3/#8/#11/#12/#13/#15 w drzewie roboczym przy HEAD `0ee305b95a37072af1a012eb819a1d733531906d`, łącznie z poprawkami spoza commita. Pierwotny zapis przeglądu: `/var/folders/zl/fkgnlthd363175f4ffymzcjh0000gn/T/opencode/ce-code-review/mvp-one-merge-20261125/review.json`. Podstawa oceny: TASK-INV-001, SCN-REQ-007/008/020/021 i punkt AS1 architektury. W ramach przeglądu nie wprowadzono poprawek do produktu, nie wykonano commita ani push i nie delegowano oceny.

<a id="result"></a>

## Wynik

**Potwierdzono poprawki we wszystkich sześciu punktach objętych przeglądem.** Na początku przeglądu nadal występował opisany niżej błąd #12. Ostateczna poprawka na granicy akcji jawnie zachowuje `ZodError` we wszystkich trzech blokach `catch`. 2026-11-26 na Node 24.22.3 pomyślnie wykonano nowy build produkcyjny i cały niezmieniony test dymny HTTP. Poniższa diagnoza i wyniki pierwszych nieudanych kontroli wyjaśniają, dlaczego sam test warstwy usługowej nie wystarczał.

| Ustalenie | Wyniki weryfikacji |
|---|---|
| #3 — przejęcie lub usunięcie konta innego użytkownika | Poprawkę potwierdzono dla sprawdzonych operacji natywnych. `src/collections/recipes.ts:23–42` odrzuca zmiany hasła i adresu e-mail innego użytkownika na poziomie każdego dokumentu. Przed usunięciem cudzego konta zlicza należące do niego wersje, niezależnie od aktualnej roli właściciela. W zainstalowanym Payload 3.94.2 aktualizacja zbiorcza wywołuje `updateDocument` (`dist/collections/operations/update.js:260–290`). Hook kolekcji `beforeChange` działa przed haszowaniem hasła (`utilities/update.js:156–169,302–310`). Usuwanie pojedyncze i zbiorcze uruchamia `beforeDelete` przed usunięciem (`deleteByID.js:68–79`, `delete.js:107–118`). Kontrole obejmują rzeczywiste ścieżki operacji. Nie wywołują hooków bezpośrednio ani nie podmieniają zabezpieczeń. Testy integracyjne sprawdzają także odmowę usunięcia konta właściciela, któremu obniżono uprawnienia. Diagnostyka HTTP potwierdza odmowy pojedynczej i zbiorczej zmiany cudzego hasła i adresu e-mail oraz usunięcia konta właściciela, nieudane próby zalogowania się na przejmowane konto, skuteczne logowanie prawowitego właściciela i odmowę dostępu do scenariusza innego właściciela. |
| Dozwolone operacje na kolekcji Users | Diagnostyka HTTP potwierdza, że nadal działają: tworzenie kont przez administratora, zmiana roli bez zmiany adresu e-mail, zbiorcza zmiana ról, usunięcie konta bez scenariuszy oraz pojedyncza i zbiorcza zmiana własnych danych logowania z późniejszym skutecznym uwierzytelnieniem. Test integracyjny sprawdza też odzyskiwanie przez zaufane Local API bez wskazanego wykonawcy. Zainstalowany Payload nie pozwala klientowi tworzyć ani aktualizować natywnych pól skrótu hasła, soli i tokena resetowania. Hooki sprawdzające własność nie pozwalają ominąć zabezpieczeń odzyskiwania przez HTTP. |
| #8 — historia na stronie tworzenia scenariusza | Poprawkę potwierdzono. Przy wczytywaniu wskazanej wersji `ScenarioWorkspace.tsx:40–50` korzysta z ustalonego `key.current`. Test regresji komponentu tworzy dwie wersje przy `scenarioKey=null`, otwiera wersję 1 i sprawdza klucz zapisanego scenariusza przekazany do akcji oraz przywrócone dane wejściowe. |
| #11 — pełna historia i wyszukiwanie w zakresie właściciela | Poprawkę potwierdzono. `service.ts:25–37` pobiera wszystkie wersje danego właściciela z `pagination:false, limit:0`. Przy wyborze konkretnej wersji używa `findByID` z kontrolą dostępu i sprawdza klucz scenariusza. Test na rzeczywistej bazie zachowuje 101 wersji i drugi scenariusz, zwraca najstarszą wersję i odrzuca identyfikatory innego scenariusza lub właściciela (`investment-scenarios.integration.test.ts:131–138`). Akcja używa tego samego wyszukiwania (`scenario.actions.ts:34`). Diagnostyka HTTP potwierdza obie odmowy. |
| #13 — sprawdzenie historii przez HTTP w zbudowanej aplikacji | Uzupełniono zakres testu. Test dymny obsługuje teraz wiele argumentów akcji i sprawdza dokładne identyfikatory zapisanej wersji, danych wejściowych i publikacji, klucze wersji, identyfikator przebiegu, jego dane wejściowe i raport, zmienioną wersję 2 z nową publikacją oraz ponowny odczyt wskazanej wersji 1 (`scripts/investment-scenarios-smoke.ts:40–44,63–89`). Te asercje przeszły w przebiegu diagnostycznym HTTP. W tamtym momencie standardowy test dymny nadal kończył się błędem. |
| #15 — wyścig przy ponowieniu podczas wylogowywania | Poprawkę potwierdzono. `ScenarioWorkspace.tsx:33,40–46,90–100` synchronicznie blokuje wczytywanie do czasu zakończenia wylogowywania oraz czyści stan odpowiedzi i zwiększa numer ich generacji przed wylogowaniem i po nim. `scenarioMachine.ts:15` blokuje ponowne wczytywanie oraz spóźnione zdarzenia w stanie `loggingOut`. Testy komponentu z odroczonymi obietnicami obejmują trwające wylogowywanie, spóźnione odpowiedzi historii i przebiegu, skuteczne wylogowanie bez przywrócenia chronionych danych oraz wznowienie działania dopiero po zakończeniu nieudanej próby wylogowania. |

<a id="remaining-actionable-issue"></a>

## Problem wymagający poprawki na etapie pierwszej weryfikacji

<a id="12--p2--action-discards-the-new-field-validation-error"></a>

### #12 / P2 — akcja gubi nowy błąd walidacji pola

**Miejsce:** `src/features/investment-scenarios/scenario.actions.ts:48` w połączeniu z `service.ts:55–57`.

Usługa poprawnie odrzuca nieprawidłowy etap publikacji i wskazuje ścieżkę `input.operations.2.step`. Tworzy błąd przez `new z.ZodError(issues)`. W zainstalowanej wersji Zod **4.6.7** dla tego obiektu `instanceof ZodError` daje wynik prawdziwy. `instanceof Error` daje wynik fałszywy. Blok `catch` w akcji podstawia więc `new Error('Save failure')`, zanim `failure()` zdąży rozpoznać pierwotny błąd. Odpowiedź HTTP z wersji produkcyjnej zawiera `category='persistence', fields=[]`. Oczekiwany był błąd walidacji ze wskazaniem edytowalnego pola i komunikatem po polsku. Ponowienie nie naprawi danych wejściowych. Żadna wersja nie zostaje dopisana.

**Zalecona poprawka:** jawnie zachować `ZodError` w bloku `catch` akcji przed ogólnym ujednoliceniem błędów. Zachować dotychczasowe mapowanie błędu walidacji i dokładne asercje testu dymnego wersji produkcyjnej dotyczące kategorii, ścieżki i komunikatu. Te asercje już wykrywają błąd. Pozytywny wynik asercji Zod na poziomie usługi nie potwierdza poprawki na granicy akcji.

<a id="executed-verification"></a>

## Wykonane kontrole

- `npm run test -- src/features/investment-scenarios/components/ScenarioWorkspace.test.tsx src/features/investment-scenarios/scenarioMachine.test.ts` — **zaliczono 12/12**.
- `npm run test:scenarios` — **zaliczono** na rzeczywistej, odizolowanej bazie SQLite. Sprawdzono natywne operacje na kolekcji Users, wycofanie zapisu i brak dopisania wersji przy nieprawidłowych etapach, historię 101 wersji i wyszukanie wskazanej wersji w zakresie właściciela.
- `npm run build` z jawnie ustawionym środowiskiem syntetycznym — **zaliczono**. Następnie przywrócono ścieżki deweloperskie w wygenerowanych importach typów Next.
- `npm run test:scenarios:production` — **błąd w wierszu 72** zarówno przed nowym buildem, jak i po nim: zwrócono `persistence`, oczekiwano `validation`. Błąd odtworzono na nowym buildzie, co wykluczyło nieaktualny artefakt jako przyczynę.
- Dodatkowa nakładka diagnostyczna działająca w pamięci na niezmienionym teście dymnym odnotowała dwa niepowodzenia asercji w wierszach 72–73 i wykonała wszystkie pozostałe asercje. Wystąpiły dokładnie **dwa niepowodzenia dotyczące #12**. Przeszły pozostałe asercje HTTP, w tym dotyczące zachowania liczby wersji, odczytu historii i natywnych operacji związanych z ochroną kont, zmianami na własnym koncie, tworzeniem kont i zmianami ról. Nie podmieniono żądań, hooków ani zachowania usługi. Standardowy test dymny pozostawał wówczas niezaliczony.
- Bezpośrednia próba na zainstalowanej bibliotece: `new z.ZodError([...]) instanceof Error` daje `false`, a `instanceof ZodError` daje `true`. Niepowodzenie `.parse()` schematu daje `Error`. To wyjaśnia, dlaczego zwykła walidacja schematu i test usługi nie ujawniają tego problemu w bloku `catch`.

W trakcie przeglądu sprawdzono ówczesną dokumentację Payload i Zod przez Context7. Wnioski dotyczące konkretnych wersji oparto na zainstalowanej implementacji i wynikach jej uruchomienia. Źródła: [hooki kolekcji w Payload](https://payloadcms.com/docs/hooks/collections), [błędy Zod Core](https://zod.dev/packages/core#errors). Dokumentacja opisuje także nowsze ustawienia domyślne Payload. W przeglądzie oparto się na zainstalowanym kodzie v3 i jawnie ustawionych flagach dostępu.

Zakres dowodów: wyścig w interfejsie sprawdzono przez uruchomienie komponentu i maszyny stanów. Nie uruchomiono nowej sesji przeglądarkowej. Pierwsze kontrole wykonano na dostępnym Node **24.8.0**. Wersja przypięta w repozytorium to **24.22.3**. Przegląd nie obejmuje pozostałych pierwotnych ustaleń ani nie stanowi zgody na wydanie.
