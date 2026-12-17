<a id="synthetic-production-recording"></a>
# Rejestracja produkcji na danych syntetycznych

Rejestrator zapisuje czynności w strumieniu zdarzeń [EVT](../specs/production-records.md) w zakresie określonym decyzją [DEC-002](../decisions.md#dec-002). Pierwszy etap [TASK-OBS-001](../projects/production-recording.md#task-obs-001) ogranicza się do zapisu tych czynności na danych syntetycznych.

<a id="runtime-boundary"></a>
## Zakres działania i uprawnień

- `/production-records?site=<site>` wyświetla partie objęte uprawnieniem, a `/production-records/<site>/<batch>` otwiera kartę partii. Wspólne logowanie potwierdza jedynie tożsamość. Rejestrator wymaga potwierdzonego, prywatnego pliku SQLite z danymi syntetycznymi, pozostającego pod lokalną kontrolą, oraz nadanego przez serwer uprawnienia do zakładu i partii. Piekarz z uprawnieniem `operator` może rejestrować czynności. Redaktorzy, użytkownicy anonimowi oraz konta bez odpowiedniego uprawnienia nie mają dostępu do danych rejestratora. Żadna z dwóch kolekcji nie udostępnia ogólnego mechanizmu dostępu do warstwy zapisu.
- Uprawnienie `viewer` administratora jest tylko do odczytu. Jawne uprawnienie `admin-operator` pozwala administratorowi rejestrować zdarzenia w danym zakładzie. Ustawienie `publicationIds: "catalog"` dopuszcza do nowych partii publikacje dla piekarzy z niearchiwizowanych receptur, także po opublikowaniu nowych wersji.
- Przy zapisie jedna dedykowana transakcja SQLite `BEGIN IMMEDIATE` obejmuje sprawdzenie bieżących uprawnień, wyszukanie odpowiedniego potwierdzenia, walidację i dopisanie zdarzeń. W obrębie zakładu pozycje zdarzeń mają ciągłą numerację; każda partia ma własną rewizję. Baza szereguje zapisy nawet między zakładami, ale o nieaktualności polecenia decyduje tylko rewizja danej partii. Potwierdzenie jest zwracane po zatwierdzeniu transakcji. Jeśli ten sam uprawniony użytkownik prześle dla tego samego zakładu ten sam klucz i tę samą treść, otrzyma pierwotne potwierdzenie jeszcze przed sprawdzeniem bieżącej rewizji. Przy tworzeniu partii utrwalane są dokładnie wybrana publikacja i przeskalowany plan, a nie najnowsza receptura.
- Odczyt odtwarza stan na podstawie kompletnych, zatwierdzonych poleceń z jednej migawki ograniczonej do zakresu uprawnień. Punkt odczytu ustala serwer; nie jest to publicznie dostępny kursor. Licznik wyświetla czas od potwierdzonego rozpoczęcia czynności i niczego nie zapisuje. Zadeklarowany anonimowo nakład pracy nie stanowi ewidencji obecności ani przypisanego kosztu. `Brak danych` oznacza, że rejestrator w obecnym zakresie nie ma obserwacji dla danego pola, a nie że wartość wynosi zero. Rozpoczęcie czynności `Wypiek` nie potwierdza użycia pieca.

<a id="safe-local-reproduction"></a>
## Bezpieczne powtórzenie testu lokalnie

Profile wypieku wymagają migracji `20261217_171835_baking_profiles`. Po opublikowaniu przypisań lub zapisaniu nowych zdarzeń nie cofaj samej migracji ani samego kodu: starszy rejestr nie odtworzy nowych zdarzeń. Powrót do poprzedniego wydania wymaga odtworzenia razem poprzedniego kodu i sprawdzonej kopii bazy sprzed wdrożenia. Nowszą bazę zachowaj osobno, aby nie utracić późniejszych wpisów.

W katalogu głównym repozytorium, z projektową wersją Node i zainstalowanymi zależnościami, najpierw zbuduj aplikację, jawnie wskazując jednorazową bazę na potrzeby kompilacji. Następnie uruchom test podstawowy rejestratora, nie podstawiając własnej bazy, uprawnień ani hasła:

```sh
(
  set -eu
  scratch=$(mktemp -d "${TMPDIR:-/tmp}/obs-build.XXXXXXXX")
  trap 'rm -rf -- "$scratch"' EXIT
  DATABASE_URI="file://$scratch/build.db" CONFIRM_DATABASE_URI="file://$scratch/build.db" \
    PAYLOAD_SECRET=$(openssl rand -hex 32) NEXT_TELEMETRY_DISABLED=1 npm run build
)
npm run test:production-records:production
```

Test wykonuje migrację własnego, nowego pliku w systemowym katalogu tymczasowym, wprowadza syntetyczne konta i publikację, po czym uruchamia zbudowaną aplikację na dynamicznie wybranym porcie interfejsu pętli zwrotnej. Odrzuca próby podmiany docelowej bazy lub uprawnień. Nie wybiera ani nie resetuje istniejącej bazy. Przy zakończeniu skrypt zatrzymuje własne procesy i usuwa własne pliki. Proces testowy komunikujący się wyłącznie przez IPC przygotowuje pierwsze zdarzenie zmiany stanu przy użyciu tej samej usługi i tego samego adaptera; skrypt przerywa ten proces przed zatwierdzeniem transakcji. Żadna trasa aplikacji ani flaga uruchomieniowa nie służy do wywoływania awarii. Osobny pośrednik na interfejsie pętli zwrotnej odrzuca odpowiedź zbudowanej aplikacji na akcję po niezależnym odczycie przez SQL. Odtworzony serwer otrzymuje inny, potwierdzony plik utworzony z kopii zapasowej o sprawdzonej integralności. Ponowne uruchomienie z tym samym plikiem bada się osobno.

<a id="when-confirmation-is-unavailable"></a>
## Gdy potwierdzenie jest niedostępne

Traktuj operację jako **niepotwierdzoną**. Nie zakładaj, że została odrzucona lub zatwierdzona ani że można bezpiecznie powtórzyć ją jako nowe polecenie. Poczekaj na przywrócenie dostępności i odśwież kartę, do której masz uprawnienia, aby sprawdzić pełną historię. Jeśli strona zachowała pierwotną próbę i nadal trzeba ją ponowić, wybierz **Ponów to samo polecenie**. Zachowaj dokładnie ten sam klucz, czas, treść i oczekiwaną rewizję. Po ponownym wczytaniu strony najpierw odczytaj potwierdzoną historię. Nie wysyłaj polecenia zastępczego, dopóki nie wiadomo, czy pierwotne polecenie dotarło. Jeśli utracisz dostęp, przerwij pracę i zwróć się do osoby odpowiedzialnej za uprawnienia, zamiast sprawdzać dane bezpośrednio w warstwie zapisu. Ćwiczenie nie określa procedury zastępczej dla pracowni piekarskiej ani nie zatwierdza sposobu obsługi incydentów na rzeczywistych kontach lub danych.

Zobacz [wyniki weryfikacji i otwarte kwestie](../verification/production-recording.md). Niniejsze potwierdzenie nie obejmuje korekt, rzeczywistych ilości i przesunięć, zajętości zasobów, pełnego kontekstu obserwacji, integracji z mapą na żywo ani akceptacji P0, P1 i mających zastosowanie akceptacji P2.
