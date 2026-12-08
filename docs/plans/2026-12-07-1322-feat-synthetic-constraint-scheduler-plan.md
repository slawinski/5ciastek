---
title: Plan generatora harmonogramów z ograniczeniami dla danych syntetycznych
type: feat
date: 2026-12-07
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

<a id="synthetic-constraint-scheduler---plan"></a>

# Plan generatora harmonogramów z ograniczeniami dla danych syntetycznych

<a id="goal-capsule"></a>

## Cel w skrócie

- **Cel:** Planista może sprawdzić, czy dla syntetycznego dnia produkcji chleba i słodkich bułek da się ułożyć harmonogram przy wskazanej obsadzie i wyposażeniu. Widzi też, czego wynik nie rozstrzyga.
- **Metoda:** Przeszukiwanie dokładne z limitami na ustalonych wersjach danych syntetycznych (KTD1–KTD5).
- **Źródła wiążące:** Stan realizacji określa [TASK-OPT-001](../projects/optimization.md#task-opt-001), a zachowanie — [OPT](../specs/optimization.md) i [PRC](../specs/process-execution.md). Plan dotyczy gałęzi `feat/constraint-scheduler` w wersji `46b0426` i nie zmienia tych źródeł.
- **Granica prac:** G1 i G2 rozstrzygnięto wyłącznie dla etapu offline z danymi testowymi. Nie podłączaj kont ani nie pobieraj rzeczywistych danych. Zgoda na wykonanie oraz decyzje dotyczące podłączenia systemów lub wydania należą do zlecającego.

---

<a id="product-contract"></a>

## Kontrakt produktu

<a id="summary"></a>

### Podsumowanie

Zbuduj program działający offline dla niewielkiego, wersjonowanego zestawu syntetycznych scenariuszy dnia produkcji z jednym piecem, jedną lub dwiema osobami i całonocną rezerwacją miejsca w chłodni. Program ma zwracać propozycję harmonogramu lub wyjaśnienie z podaniem granic oceny. Sama suma godzin ani wynik uzyskany dla ustalonej kolejności przydzielania zadań nie uzasadniają wniosku o wykonalności.

<a id="problem-frame"></a>

### Opis problemu

Zatwierdzenie w PLN utrwala zamierzenia produkcyjne, a WRK rejestruje planowaną obsadę. Żaden z tych zapisów nie dowodzi, że można pogodzić w czasie wymagane operacje, dostępność osób z odpowiednimi umiejętnościami, wsady pieca i okna technologiczne. Obecny moduł oceny PRC rozpatruje operacje według priorytetu i wybiera pierwszy pasujący czas rozpoczęcia. Niepowodzenie przy takim wyborze nie dowodzi niczego o innych harmonogramach.

<a id="requirements"></a>

### Wymagania

**Źródła i zakres**

- R1. Wybieraj według ustalonej wersji ręcznie zadane syntetyczne ilości i terminy z PLN oraz dostępność i umiejętności z WRK. Ustal także wersje publikacji receptur i wskaż źródła założeń dotyczących operacji i zasobów. DEM, B2B, rekomendacje WRK, prognozy FER ani EVT nie są warunkiem wstępnym. [OPT-REQ-001 / OPT-AC-001](../specs/optimization.md#opt-ac-001).

**Zasady stosowania ograniczeń**

- R2. Uwzględnij zależności między operacjami, okna technologiczne w zakresie, którego dotyczą, oraz jednoczesną dostępność wymaganej obsady o odpowiednich kwalifikacjach po wyłączeniu zadeklarowanych przerw i obowiązującego odpoczynku. [OPT-REQ-002 / OPT-AC-002](../specs/optimization.md#opt-ac-002), [PRC-REQ-001–003](../specs/process-execution.md#prc-req-001).
- R3. Zachowaj łączną liczbę sztuk przy podziale na wsady pieca, przestrzegaj dostępności i pojemności wyrażonej we właściwej jednostce oraz rezerwuj podany czas na zmianę temperatury i czyszczenie lub przygotowanie. [OPT-REQ-003 / OPT-AC-003](../specs/optimization.md#opt-ac-003).
- R4. Zachowaj ciągłość nocnego etapu pasywnego i zajęcia chłodni na granicy zmian. Osobominuty naliczaj wyłącznie za przydzielone odcinki pracy. [OPT-REQ-004 / OPT-AC-004](../specs/optimization.md#opt-ac-004).

**Wynik i jego uzasadnienie**

- R5. Oceniaj jawną funkcję celu za pomocą rzeczywistego solvera ograniczeń, nigdy za pomocą LLM. Rozróżniaj najlepsze dotąd sprawdzone rozwiązanie dopuszczalne, udowodnioną niewykonalność, przeszukiwanie bez rozstrzygnięcia i udowodnione optimum. [OPT-REQ-005 / OPT-AC-005](../specs/optimization.md#opt-ac-005).
- R6. Przedstaw wersjonowaną propozycję z planowanymi czasami, przydziałami i rezerwacjami albo opisz konflikty, wskazując operację, osobę i umiejętność lub zasób, przedział czasu, naruszoną regułę oraz źródło — w takim zakresie, w jakim udało się je ustalić. Brakujące dane wykazuj oddzielnie. Brak danych nigdy nie oznacza zera, braku ograniczeń ani pomyślnego wyniku sprawdzenia.

<a id="scope-boundaries"></a>

### Granice zakresu

- Dowód uzyskany na danych testowych nie potwierdza działania po podłączeniu PLN i WRK. Zakres nie obejmuje nowej ścieżki w aplikacji, importu dowolnych plików, trwałego zapisu, konfiguracji wydania, adaptera z możliwością zapisu, zatwierdzania planów, publikacji WRK ani ewidencji obecności lub zajęcia zasobów. Wybór spośród dołączonych scenariuszy eliminuje możliwość wprowadzenia rzeczywistych danych. Wróć do tych kwestii dopiero po uzyskaniu zgody na etap z podłączonymi systemami.
- Poza zakresem są wykres Gantta, edycja i akceptacja (OPT-002), wykorzystanie zasobów i porównanie planu z wykonaniem (OPT-003) oraz porównywanie wariantów (OPT-004). Z planu nie wynikają żadne zmiany w rejestrze zadań ani w kontraktach źródłowych.

---

<a id="planning-contract"></a>

## Kontrakt planistyczny

<a id="deferred-gates"></a>

### Warunki do spełnienia na późniejszych etapach

- **Demonstracja z podłączonymi systemami:** Wymaga odczytu konkretnych migawek PLN i WRK zgodnie z uprawnieniami osoby wykonującej operację, w jednorazowym środowisku z danymi syntetycznymi. KTD4 wskazuje interfejsy odczytu; projekcje danych testowych z nich nie korzystają.
- **Wykonalność w praktyce i dopuszczenie do wydania:** Wymagają odpowiednio zweryfikowanych danych z rzeczywistego dnia produkcji, spełnienia mających zastosowanie wymagań [TASK-ASS-006](../projects/engineering-assurance.md#task-ass-006) oraz [zgody na dopuszczenie zmiany do wydania](../engineering-assurance.md#kryteria-dopuszczenia-zmiany-do-wydania). Żaden z tych późniejszych warunków nie blokuje etapu offline.

<a id="baseline-evidence"></a>

### Ustalenia dotyczące wersji bazowej

Między `bc44535` a `46b0426` zmiany w panelu i dzienniku urządzeń wprowadziły własne punkty uruchamiania i sposoby weryfikacji. Nie zmieniły się kontrakty OPT/PRC, `OPT-SOLVE`, źródła zasad zapewnienia jakości i bezpieczeństwa, kod funkcji PLN/WRK/PRC ani ustalona wersja środowiska uruchomieniowego. Manifest nadal zawiera dotychczasowy skrypt `tsx` i wzorce Vitest. Żadna zmiana w wersji bazowej nie koliduje z G1 ani G2. [OPT-SOLVE](../decisions.md#request-classification) pozostawia te decyzje planowi dla danego zakresu; profil danych testowych nie wyznacza ogólnych zasad OPT.

<a id="key-technical-decisions"></a>

### Kluczowe decyzje techniczne

- KTD1. **Ogranicz program do dołączonych danych testowych.** Wykorzystaj istniejący w `package.json` wzorzec uruchamiania skryptów TypeScript. Lokalny skrypt ma przyjmować tylko identyfikatory dołączonych scenariuszy i generować wersjonowany raport. Raport wskazuje scenariusz i schemat, identyfikatory i wersje źródeł, wersje modelu i funkcji celu, granice przeszukiwania, przyczynę zatrzymania oraz identyfikację wyniku. Zmiana danych wejściowych oznacza nową propozycję, nigdy nadpisanie poprzedniej. Program nie wymaga aplikacji, sieci ani bazy danych.
- KTD2. **Odwzoruj w modelu reguły PRC, a nie wyniki modułu oceny.** `src/features/process-execution/schema.ts` i `evaluate.ts` zawierają wzorce opisu odcinków, zależności kolejnościowych, typowanych ilości, rezerwacji i brakujących danych. Zachłanny algorytm modułu oceny nie może służyć jako weryfikator dowodów ani solver. Wykorzystaj wspólne funkcje do obsługi ilości i czasu tam, gdzie wyrażają te same reguły. Nowe, wspólne niezmienniki PRC umieść w PRC, a przeszukiwanie i funkcję celu pozostaw w OPT. Sprawdzaj rozwiązanie stanowiące świadectwo wykonalności bezpośrednio względem skompilowanych ograniczeń, bez ponownego zachłannego rozmieszczania operacji.
- KTD3. **G2 — zastosuj przeszukiwanie dokładne z limitami, zaimplementowane w repozytorium i bez dodatkowych zależności.** (Decyzja uzgodniona w sesji i zatwierdzona przez użytkownika. Odrzucono zewnętrzny CP-SAT, algorytm zachłanny oraz dowodzenie bez weryfikacji lub limitów: zadeklarowany skończony model nie wymaga nowego środowiska uruchomieniowego, a pierwszy pasujący przydział ani przerwane przeszukiwanie nie wystarczają do przeprowadzenia dowodu.) Ukryj silnik za wewnętrznym interfejsem modelu i przed zaakceptowaniem kandydata sprawdź go niezależnym weryfikatorem świadectw. Model obejmuje jeden horyzont 36 godzin mierzonych w pełnych minutach rzeczywistego upływu czasu, dwa produkty, najwyżej 12 operacji po rozwinięciu, w tym przygotowanie, jeden piec, jeden zasób chłodniczy i najwyżej dwie osoby. Ustal podział partii dla każdego scenariusza; dowód nie obejmuje innych podziałów. Odrzucaj nieobsługiwany rozmiar, dokładność lub jednostki zamiast zaokrąglać dane albo orzekać niewykonalność. Zatrzymaj przeszukiwanie **po odwiedzeniu 100 000 węzłów lub po 2 sekundach, zależnie od tego, co nastąpi wcześniej**. Są to limity, a nie gwarancja wydajności czy ukończenia dowodu. Decyzja obowiązuje przy realizacji R2–R6.
- KTD4. **Ustal wersje PLN i WRK w punktach dostępu tylko do odczytu.** `src/features/production-plans/service.ts` przez `readPlan` zwraca historię rewizji i odrębne potwierdzenia zatwierdzenia; `snapshot.ts` utrwala identyfikator i wersję publikacji, tożsamość pozycji, ilość i dokładny termin, ale nie graf operacji. `src/features/workforce/service.ts` przez `readWorkforce` zwraca osobno rewizję najnowszą, oficjalną i jawnie wybraną; `schema.ts`, `snapshot.ts`, `time.ts` i `intervals.ts` odróżniają stan umiejętności od dostępności oraz wyznaczają zmiany i przerwy. Wskazane dane PRC i dane o odpoczynku dostarcz osobno. Na potrzeby dowodu na danych testowych użyj typowanych projekcji migawek, bez wywoływania usług i logowania. Każdy przyszły adapter do podłączonych systemów musi korzystać z istniejących odczytów zgodnych z uprawnieniami wykonawcy, wiązać identyfikatory z właściwym kluczem nadrzędnym, zachowywać informację o pochodzeniu danych (wersja robocza lub zatwierdzona, opublikowana lub wybrana) i przestrzegać kontroli dostępu do źródła. Nie wolno podstawiać najnowszej wersji ani anulowanej publikacji w miejsce obowiązującej. Nie kopiuj do raportu nazwisk, identyfikatorów autorów ani pól dotyczących płac lub obecności.
- KTD5. **G1 — stosuj terminy zadeklarowane w scenariuszu oraz dwupoziomową funkcję celu.** (Decyzja uzgodniona w sesji i zatwierdzona przez użytkownika. Odrzucono domniemywanie dodatkowych bloków czasu i przyjmowanie ogólnych zasad dotyczących terminów, odpoczynku lub nadgodzin: wnioski o harmonogramie można oprzeć wyłącznie na danych zadeklarowanych w scenariuszu.) Każdy termin oznaczony jako twardy jest obowiązkowy. Dla terminu miękkiego nalicz dodatnie opóźnienie tylko raz, w punkcie określonym w scenariuszu jako zakończenie. W pierwszej kolejności minimalizuj sumę opóźnień względem terminów miękkich, a następnie liczbę przydzielonych osobominut w jawnie dopuszczonych przedziałach dodatkowych. Na każdym poziomie stosuj wagi jednostkowe. Wliczaj tylko część przydzielonej pracy przypadającą na te przedziały. Wskazane obowiązujące okresy odpoczynku i przerwy nadal wykluczają pracę; nie domniemuj żadnych przedziałów dodatkowych. Stała kolejność według identyfikatora i czasu służy wyłącznie do rozstrzygania remisów podczas przeszukiwania, nie jest kolejnym celem. Przestoje i wykorzystanie zasobów nie należą do tej funkcji celu. Decyzja obowiązuje przy realizacji R2, R4 i R5.

<a id="high-level-technical-design"></a>

### Zarys rozwiązania technicznego

```mermaid
flowchart TB
  PLN[Wybrana syntetyczna rewizja PLN i publikacje receptur] --> I[Projekcja i walidacja danych testowych]
  WRK[Wybrana syntetyczna rewizja WRK] --> I
  PRC[Graf PRC i limity zasobów ze wskazanych źródeł] --> I
  I --> M[Model ograniczeń o skończonej dziedzinie czasu w minutach]
  M --> S[Przeszukiwanie z ograniczeniami]
  S --> V[Niezależna weryfikacja świadectwa i wartości funkcji celu]
  V --> S
  S --> R[Wersjonowana propozycja lub raport z zakresem oceny]
```

Stosuj przedziały półotwarte na osi rzeczywistego upływu czasu, a do prezentacji zachowaj lokalną datę, strefę czasową i przesunięcie względem UTC. Nakładaj ograniczenia na przydział każdej osoby z osobna, aby osoba o wielu umiejętnościach nie mogła wykonywać dwóch operacji jednocześnie. Dla kolejnych wsadów pieca dobierz kolejność i zarezerwuj każde przejście między nimi, uwzględniając jego kierunek oraz zadeklarowane zapotrzebowanie na zasoby i pracę. Rozróżniaj rezerwację pasywną i zadania aktywne wykonywane w jej trakcie. Rozwiązuj znany model tylko wtedy, gdy można zbudować niezbędne dziedziny zmiennych. Nie wyciągaj wniosków o niesprawdzonych wymiarach; odnotuj dokładnie, których ograniczeń nie udało się sprawdzić. Nigdy nie buduj świadectwa na podstawie zmyślonych czasów trwania, pojemności ani uprawnień do wykonania pracy.

Zgodnie z KTD3 rozpatruj w osobnych gałęziach wszystkie dopuszczalne minuty rozpoczęcia, przydziały różnych osób spełniających wymagania oraz kolejności wsadów wraz z dopuszczalnymi terminami przygotowania. Każde pełne przypisanie wartości w modelu musi pozostać osiągalne, chyba że wykluczy je sprawdzone twarde ograniczenie albo poprawna leksykograficzna granica dolna wykluczy poprawę względem najlepszego dotąd zweryfikowanego rozwiązania. Dopóki nie wykażesz poprawności odcinania gałęzi na podstawie funkcji celu, lepiej go nie stosować. Mierz czas przeszukiwania zegarem monotonicznym i zliczaj każde odwiedzone przypisanie częściowe lub pełne, także odcięte zaraz po wejściu. Sprawdzaj limity podczas rozgałęziania i walidacji kandydatów, tak aby przygotowanie dziedzin w korzeniu ani długa pętla nie pozwalały ominąć limitu czasu. Zapisuj liczniki, czas przeszukiwania i przyczynę zakończenia. Jeżeli kandydat nie przejdzie niezależnej weryfikacji, oznacza to błąd silnika, a nie dowód niewykonalności danej gałęzi. Zakończ działanie bez uznawania wyniku za dowód.

```mermaid
flowchart TB
  I{Czy można zbudować model?} -->|Nie| N[Komunikat walidacyjny lub brak oceny]
  I -->|Tak| E{Czy wystąpił błąd silnika?}
  E -->|Tak| D[Tylko komunikat o błędzie silnika]
  E -->|Nie| T{Czy przeszukiwanie dało dowód?}
  T -->|Tak| P{Czy jest sprawdzone rozwiązanie?}
  P -->|Tak| O[Udowodnione optimum]
  P -->|Nie| X[Brak rozwiązania dopuszczalnego]
  T -->|Nie, przeszukiwanie zatrzymano| W{Czy jest sprawdzone rozwiązanie?}
  W -->|Tak| F[Harmonogram wykonalny]
  W -->|Nie| U[Brak rozstrzygnięcia]
```

| Ustalenia z przeszukiwania | Znaczenie wyniku w raporcie |
|---|---|
| Zweryfikowane świadectwo bez dowodu optymalności, także po wyczerpaniu limitu | `feasible` dla wskazanego modelu; podaj wartość funkcji celu oraz, jeśli dotyczy, przyczynę zatrzymania. |
| Pełny dowód braku rozwiązania w zadanym modelu | `infeasible` wyłącznie dla tego modelu. Wskaż konflikty, jeśli ustalono je niezależnie. Jeżeli nie wyodrębniono żadnego konfliktu, podaj sprawdzony zakres i podstawę dowodu, nie przypisując niepowodzenia konkretnej regule. |
| Osiągnięcie limitu lub przerwanie bez dowodu i bez zweryfikowanego świadectwa | `unresolved`; nie wnioskuj o konflikcie ani o wykonalności. |
| Zweryfikowane świadectwo i dowód optymalności dla zadeklarowanej funkcji celu | `proven_optimum` wyłącznie dla tego modelu, horyzontu i funkcji celu. |
| Nieprawidłowe dane wejściowe lub model albo brak danych uniemożliwiający sformułowanie zadania do rozwiązania | Komunikat walidacyjny lub informacja o braku oceny, niezależnie od statusu przeszukiwania; brak dowodu z solvera. |
| Niezależny weryfikator odrzuca kandydata zaakceptowanego podczas przeszukiwania | Wyłącznie komunikat o błędzie silnika; bez propozycji i bez dowodu z solvera. |

Zakres sprawdzonych ograniczeń jest niezależny od statusu przeszukiwania. Wynik dla znanego podzbioru zawsze wymienia pominięte ograniczenia i nie może potwierdzać wykonalności ani optymalności w pełnym zakresie. Konflikt zaobserwowany w jednej gałęzi nie dowodzi, że wszystkie gałęzie zawiodą. Odróżniaj taką informację diagnostyczną od konfliktu stwierdzonego dla ustalonego przedziału, na przykład gdy wymagane są dwa jednoczesne przydziały, a potwierdzono kwalifikacje tylko jednej dostępnej osoby.

<a id="deferred-implementation-details"></a>

### Szczegóły do ustalenia podczas implementacji

W U2 zostaną ustalone kolejność przeglądania dziedzin, reprezentacja kandydata i ewentualne poprawne reguły odcinania gałęzi. Pomiary wykażą, czy przeszukiwanie dobiega końca dla dołączonych scenariuszy. W U3 zostaną ustalone nazwy pól i sposób prezentacji raportu. Żadne z tych ustaleń nie zmienia uzgodnionej funkcji celu, granic modelu ani reguł dowodzenia.

---

<a id="implementation-units"></a>

## Etapy implementacji

<a id="u1-freeze-synthetic-inputs-and-project-snapshot-contacts"></a>

### U1. Utrwalenie danych syntetycznych i odwzorowanie danych z interfejsów migawek

- **Cel:** Zbudować z wybranych scenariuszy niezmienny zestaw danych wejściowych o określonej wersji. **Wymagania:** R1, R2, R5, R6. **Zależności:** brak.
- **Proponowane pliki:** `src/features/optimization/fixtures.ts`, `src/features/optimization/model.ts`, `src/features/optimization/model.test.ts`.
- **Sposób realizacji:** Sprawdź odwołania do źródeł i skompiluj model zgodnie z KTD2–KTD5. Ogranicz przydziały w zwykłym czasie pracy do części wspólnej zadeklarowanych zmian i potwierdzonej dostępności. Oddziel dopuszczone przedziały dodatkowe od zwykłego czasu pracy i odróżniaj nieznany stan umiejętności lub dostępności od potwierdzonej nieobecności. Dla każdego braku w danych określ, czy uniemożliwia zbudowanie sensownego modelu, czy jedynie ogranicza zakres oceny; w tym drugim przypadku nazwij ten zakres wprost.
- **Wzorce:** `src/features/production-plans/snapshot.test.ts` i `src/features/workforce/snapshot.test.ts`.
- **Scenariusze testowe:**
  - OPT-AC-001: odwzoruj plan produkcji chleba i słodkich bułek dla jednej osoby bez opcjonalnych adapterów, zachowaj obie rewizje i klucze publikacji oraz wykaż brak źródła dla okna oczekiwania.
  - Jeżeli ustalona rewizja różni się od nowszej treści źródła, projekcja obejmuje wyłącznie wybraną treść. Odrzuć niedopasowaną publikację lub klucz rewizji należący do innego obiektu.
  - Osoba na przerwie jest niedostępna niezależnie od tego, czy przerwa jest płatna. Obowiązujący odpoczynek potwierdzony w źródle wyklucza pracę w zadeklarowanym przedziale. Niepotwierdzona umiejętność nie uprawnia do przydziału i pozostaje niezweryfikowana; potwierdzona nieobecność stanowi ograniczenie obsady. Odrzuć graf z cyklem oraz czas nieprzypadający na pełną minutę, bez zaokrąglania.
  - Odrzuć model przekraczający limit po rozwinięciu, nawet jeśli graf przed rozwinięciem mieści się w granicach. Brak danych zgłaszaj osobno od błędnej postaci danych wejściowych; nigdy nie uznawaj go za dowód niewykonalności.
- **Weryfikacja:** Zweryfikowany model korzysta z danych testowych bez bazy danych i bez modyfikowania źródeł. Zapisy o granicach oceny wskazują brakujące dane według zakresu i źródła.

<a id="u2-search-the-constraint-model-and-qualify-proof"></a>

### U2. Przeszukiwanie modelu ograniczeń i ustalenie zakresu dowodu

- **Cel:** Uzyskać sprawdzone warianty i udokumentować podstawę zakończenia przeszukiwania. **Wymagania:** R2–R6. **Zależności:** U1.
- **Proponowane pliki:** `src/features/optimization/solve.ts`, `src/features/optimization/witness.ts`, `src/features/optimization/solve.test.ts`.
- **Sposób realizacji:** Zastosuj KTD2, KTD3, KTD5 i tabelę wyników. Weryfikator świadectwa odtwarza przydziały, rezerwacje i wartość funkcji celu na podstawie skompilowanego modelu i kandydata, a nie pamięci podręcznej przeszukiwania, warunków używanych w gałęziach czy deklarowanej wartości funkcji celu. Dla bardzo małych przypadków porównaj wyniki z niezależnym algorytmem wzorcowym, który w testach przegląda wszystkie możliwości bez odcinania gałęzi.
- **Wzorce:** `src/features/process-execution/evaluate.test.ts` jako wzorzec reguł dla odcinków i pojemności, nie do dowodzenia poprawności przeszukiwania.
- **Scenariusze testowe:**
  - OPT-AC-002: jedna osoba z odpowiednimi kwalifikacjami nie może wykonać nakładających się prac w przedziale 06:00–06:20. Druga osoba bez wymaganych kwalifikacji ani wolny czas po 08:00 nie rozwiązują konfliktu przy ustalonych godzinach. Rozwiązaniem może być druga wykwalifikowana osoba lub dopuszczalne przesunięcie zadań względem siebie. Przy obowiązującym 30-minutowym oknie technologicznym odrzuć oczekiwanie trwające 45 minut i wskaż limit wynikający ze źródła.
  - OPT-AC-003: dla 24 sztuk ustal podział na wsady przy pojemności pieca wynoszącej 20 sztuk. Przez zadeklarowane w scenariuszu czasy lub zależności kolejnościowe wymuś bezpośrednie następstwo wsadów wymagające przejścia 240→180°C. Sprawdź zachowanie liczby sztuk w co najmniej dwóch wsadach i rezerwację 15 minut na zmianę temperatury. Bez danych o pojemności lub przejściu nie można uznać harmonogramu pieca za w pełni sprawdzony.
  - OPT-AC-004: w scenariuszu bez zmiany czasu dziesięciogodzinne spowolnione wyrastanie ciasta w chłodni od 20:00 kończy się następnego dnia o 06:00. Chłodnia pozostaje zajęta bez przerwy, etap pasywny nie nalicza 600 osobominut pracy, a składanie ciasta ma osobny przydział.
  - OPT-AC-005: przeszukaj do końca przypadek z niemożliwym do dotrzymania twardym terminem. Wymuś w sposób deterministyczny przerwanie przed znalezieniem jakiegokolwiek świadectwa oraz po sprawdzeniu świadectwa wykorzystującego zadeklarowany dla jednej osoby dodatkowy blok 30 minut. Przeszukaj do końca mały przypadek optymalizacyjny i porównaj wynik z algorytmem wzorcowym. Sprawdź rozróżnienie wyników dotyczących dowodu i statusu oraz wykrycie celowo błędnego proponowanego świadectwa.
  - Sprawdź ukończenie dokładnie w twardym terminie i minutę po nim. Dla terminów miękkich wybieraj mniejsze łączne opóźnienie, nawet kosztem większej liczby osobominut w dopuszczonych przedziałach dodatkowych. Przy równym opóźnieniu wybieraj mniej dodatkowych osobominut. Bez jawnie dopuszczonego bloku odrzucaj pracę poza zwykłą dostępnością, zamiast przyjmować ją po naliczeniu kary.
  - Osobno sprawdź zatrzymanie po osiągnięciu najpierw limitu węzłów i najpierw limitu czasu, także gdy kandydat nie został jeszcze sprawdzony. Po zatrzymaniu pozostaje tylko najlepsze rozwiązanie zweryfikowane wcześniej. Rozbieżność z weryfikatorem skutkuje błędem silnika, nie harmonogramem ani dowodem.
  - W strategii pierwszego pasującego terminu wcześnie umieszczona operacja o elastycznym początku zablokowałaby operację o węższym oknie. Zmiana czasu rozpoczęcia lub kolejności daje sprawdzony harmonogram, co dowodzi, że program nie odtwarza jedynie wyniku algorytmu zachłannego.
- **Weryfikacja:** Dla bardzo małych przypadków służących do sprawdzenia dowodów wyniki są zgodne z algorytmem wzorcowym. Wymuszone zatrzymania sprawdzają znaczenie wyników niezależnie od szybkości maszyny; rzeczywiste uruchomienie dokumentuje faktyczną przyczynę zatrzymania i dane o limitach.

<a id="u3-expose-one-offline-execution-and-record-its-limits"></a>

### U3. Udostępnienie jednego sposobu uruchomienia offline i udokumentowanie jego ograniczeń

- **Cel:** Umożliwić planiście lub recenzentowi wybór i porównywanie potwierdzeń wykonania scenariuszy testowych w zadanych granicach. **Wymagania:** R1, R5, R6. **Zależności:** U1, U2.
- **Proponowane pliki:** `scripts/constraint-scheduler-demo.ts`, `src/features/optimization/report.ts`, `src/features/optimization/report.test.ts`, `src/tests/constraint-scheduler-cli.test.ts`, `docs/verification/constraint-scheduler.md`.
- **Sposób realizacji:** Zastosuj KTD1. W raporcie przedstaw podstawy wyniku i granice oceny zgodnie z KTD3 i KTD5. Użyj czytelnych polskich etykiet i ustrukturyzowanych kluczy statusu. Odróżniaj błędy polecenia lub danych wejściowych od poprawnych wyników oceny scenariusza. Nie przyjmuj dowolnych plików, adresów URL ani danych uwierzytelniających i nie udostępniaj ścieżki zapisu do aplikacji.
- **Wzorce:** Rozgraniczaj wnioski tak jak w `docs/verification/production-plans.md` i `docs/verification/workforce.md`.
- **Scenariusze testowe:**
  - Uruchom rzeczywisty punkt wejścia dla dołączonych przypadków z rozwiązaniem dopuszczalnym oraz z dowodem niewykonalności. Sprawdź ustalone wersje źródeł, status, granice oceny i treść propozycji lub opisu konfliktu.
  - Nierozpoznane identyfikatory scenariuszy i próby przekazania pliku lub adresu URL powodują błąd bez uruchamiania solvera. Po usunięciu danych o pojemności z dołączonego scenariusza program nigdy nie wyświetla podsumowania oznajmiającego bezwarunkowy sukces.
  - Ponowne uruchomienie ustalonej wersji scenariusza zachowuje tożsamość danych wejściowych i funkcji celu, nawet jeżeli zatrzymanie po upływie limitu czasu zmieni wynik przebiegu. Wybór zmienionej wersji danych testowych daje odróżnialny raport i nie może zmienić poprzedniego.
- **Weryfikacja:** Zapisz wyniki uruchomienia programu offline i znane pominięcia dla testowanej wersji wskazanej przez SHA. Nie deklaruj potwierdzenia integracji z podłączonymi systemami, niezmienionej zawartości bazy danych na podstawie niewykonanej kontroli integracyjnej ani zgody na wydanie.

---

<a id="verification-contract"></a>

## Kontrakt weryfikacji

Podczas implementacji uruchom dostępne w repozytorium polecenia `npm run test`, `npm run typecheck` i `npm run lint`, a także rzeczywisty punkt wejścia dla danych testowych, w wersji środowiska wskazanej w `.node-version`. Zapisz faktyczne wyniki scenariuszy, limity, daty, SHA oraz listę niewykonanych sprawdzeń. Muszą przejść zarówno testy przypisywania statusów do wyników, jak i testy na rzeczywistym modelu; zasymulowane przekroczenie czasu nie jest dowodem wydajności. Jeżeli przeniesiono wspólne funkcje pomocnicze, uruchom testy regresji PRC dotyczące tych zmian. Weryfikacja z podłączonymi systemami, w przeglądarce, na etapie budowania aplikacji ani przed wydaniem nie zastępuje dowodu na danych testowych. Nie przewidziano jej na tym etapie.

---

<a id="definition-of-done"></a>

## Kryteria ukończenia

- U1–U3 wykazują spełnienie OPT-AC-001–005 w jawnie zadeklarowanym zakresie syntetycznym, zarówno dla scenariuszy z jedną osobą, jak i z dwiema.
- Udokumentowano decyzje G1/G2 i wyniki wykonanych sprawdzeń, a raporty oddzielają dowód uzyskany przez przeszukiwanie od informacji o ograniczeniach, których nie można było sprawdzić.
- Nie pozostał porzucony kod silnika, niezamierzone zależności, modyfikacje źródeł, ścieżka wprowadzania rzeczywistych danych ani nieuzasadnione stwierdzenie o dopuszczeniu do wydania. Samo ukończenie prac na danych testowych nie spełnia warunków demonstracji z podłączonymi systemami ani wydania.
