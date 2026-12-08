# 09 — Minimalna dokumentacja docelowa i projekty poprawek

## Zasada utrzymania

Zachować obecnych właścicieli mapy rozwoju, warunków przejścia i specyfikacji. Audyt dokumentuje ocenę na określony dzień. Po przyjęciu działań właściciel zapisuje prace programistyczne wyłącznie w istniejących projektach, a dowody biznesowe zbiera w jednej teczce inwestycyjnej o określonym zakresie.

Proponowana lokalizacja dossier: `docs/business/` dla niesensytywnych decyzji i indeksów; faktury, dane osobowe, umowy i szczegółowe receptury w uprawnionym repozytorium dowodów. Poniższe pliki są **propozycjami**, nie zostały utworzone poza katalogiem audytu.

| Plik / zakres | Cel, odbiorca i moment użycia | Opiekun / źródło prawdy | Zależność i akceptacja |
|---|---|---|---|
| `docs/business/investment-case.md` | Jedna karta rynku, wariantu, decyzji i limitu; właściciel/finansujący przed zobowiązaniem | Założyciel; decyzje i identyfikatory źródeł | ACT-001–006; wszystkie liczby odsyłają do modelu, nie kopii |
| `docs/business/evidence-index.md` | Lista źródeł z datami i dostępem; sprawdzający | Opiekun dowodów; wskazania do oryginałów | Każdy istotny parametr ma jednostkę, zakres i właściciela |
| Jeden model finansowy, format do wyboru | Rachunek zysków i strat (P&L), przepływy pieniężne, kapitał, nakłady, scenariusze; finanse przed najmem i co tydzień w rozruchu | Finanse; ceny/umowy jako wejścia, jeden rachunek | ACT-002; saldo i wynik uzgodnione, bez podwójnego kosztu |
| `docs/business/production-basis.md` + karty SKU | Routing, pomiary, uzysk i ograniczenia; piekarz/projektant | Właściciel procesu; wersje receptur i surowe pomiary | ACT-003/005; pełna zmiana i powiązanie ze źródłami |
| `docs/business/site-and-equipment.md` | Lokal, media, oferty i TCO; inwestycja przed umową | Właściciel inwestycji; oferty i opinie właściwych specjalistów | ACT-004; porównywalny zakres i ryzyko wyjścia |
| Zakładowy pakiet bezpieczeństwa + krótkie SOP | Wykonanie i kontrola; personel/organ przed sprzedażą | Operator i odpowiedzialny za bezpieczeństwo | ACT-005; procedury właściwe produktowi i wdrożone, nie sam komplet pól |
| `docs/business/continuity-and-review.md` | Awaria, zastępstwo, tygodniowa decyzja; operacje po uruchomieniu | Operacje; testy i rzeczywiste KPI | ACT-007; reakcja, kontakt, zasoby i udokumentowana próba |

**Teraz:** karta wariantu, indeks dowodów, arkusz, karty pomiaru i ocena możliwości pilotażu. **Przed zakładem:** konkretna infrastruktura, finansowanie i procedury. **Kurhan/Kofun/Kaldera:** tylko odpowiedni dodatkowy pakiet dowodowy z DOC-002, w momencie eksperymentu. Nie pisać dziś SOP dla nieokreślonej branży.

## Konkretne poprawki istniejących plików

| Ustalenie / pliki | Proponowana treść / powód | Brakujące dane i warunek zakończenia |
|---|---|---|
| FND-008: `docs/index.md`, `docs/specs/README.md`, zależne SCN/ECO/STK | „DEC-001 została przyjęta 2026-11-24. Zależna implementacja musi wykazać zgodność z tą regułą. DEC-002 pozostaje otwarta w swoim zakresie.” | Brak nowej decyzji; sprawdzić wszystkie bieżące odwołania, nie usuwać historii |
| FND-009: `docs/projects/investment-scenarios.md` | „Raport 2026-11-27 dokumentuje wykonane kontrole serwera i przeglądarki; pozostałe warunki wydania i status zadania wymagają odrębnej decyzji.” Odsyłać do końcowych sekcji raportu | Właściciel potwierdza pozostałe bramki; nie zastępować in-progress przez done automatycznie |
| FND-010: `docs/company-roadmap.md:43` i właściciele AST | Wariant minimalny: „Propozycja dla Kopczyka: analiza źródeł i założeń wariantu; zakres wymaga przypisania do kontraktu i zadania przed implementacją.” | DEC-AUD-005: propozycja czy zatwierdzony przyrost; spójna ścieżka do REQ/AC |
| FND-011: `docs/kopczyk-evidence.md` | Dodać trwały odsyłacz do dokładnej rewizji promptu, datę i granicę wykorzystania albo przepisać korekty bez wymagania znajomości jego sekcji | Pozyskać od właściciela dokładną wersję instrukcji operacyjnej. Przekazany plik dotyczył audytu |
| FND-012: `AGENTS.md` i wstęp projektu receptur | Zastąpić sprzeczne informacje krótkim odsyłaczem do bieżącego indeksu/architektury i stanu zadania | Potwierdzenie opiekuna architektury; brak konkurencyjnego opisu stanu |

Te projekty nie zostały zastosowane do źródeł. Powielone opisy statusów warto skrócić do odsyłaczy; archiwów nie usuwać tylko dlatego, że są stare. `kopiecos-stan-i-kryteria.md` pozostawić jako widok dla właściciela, lecz dodać bezpośrednie źródła obserwacji. Nie scalaj go mechanicznie ze specyfikacją pełną identyfikatorów.

## Szablon 1 — karta decyzji inwestycyjnej

```text
Wariant / rewizja / data: DO UZUPEŁNIENIA
Decydent i osoba sprawdzająca: DO UZUPEŁNIENIA
Najbliższa decyzja i termin nieodwracalnego zobowiązania: DO UZUPEŁNIENIA
Rynek, adres/obszar, klient, kanał, menu: DO UZUPEŁNIENIA
Cel dochodowy i sposób wypłaty: DO UZUPEŁNIENIA przez właściciela i księgowego
Limit godzin, pracy nocnej i dopłat: DO UZUPEŁNIENIA przed próbą
Wymagana sprzedaż / udowodniona zdolność / dowód popytu: trzy osobne pola
Nakład, najniższe saldo, luka, źródło pokrycia: odsyłacz do modelu i rewizji
Warunki prawne/techniczne i dowody: odsyłacz do macierzy
Wariant alternatywny i koszt wyjścia: DO UZUPEŁNIENIA
GO / CONDITIONAL GO / HOLD / PIVOT / STOP + uzasadnienie:
Dozwolone następne działania, limit wydatku, warunki zatrzymania:
Data kolejnego przeglądu i zdarzenia wymuszające wcześniejszy przegląd:
```

## Szablon 2 — legalna próba rynku

| Pole | Treść do uzupełnienia i sposób pozyskania |
|---|---|
| Hipoteza | Klient w konkretnym obszarze kupuje SKU po cenie i w godzinach wynikających z wariantu |
| Warunki legalnej próby | Operator, miejsce, właściwy zakres rejestracji/zatwierdzenia, procedury i informacje o produkcie; potwierdzić przed sprzedażą |
| Dane | Data/godzina, SKU, cena/rabat, liczba płatnych transakcji i sztuk, dostępność, odpad, koszt kanału, powroty w uzgodnionym oknie |
| Podstawa porównania | Zwykłe dni i godziny sprzedaży. Osobno ująć zakupy podczas wydarzeń, zakupy znajomych, promocje i zamówienia z wyprzedzeniem oraz zakupy klientów przychodzących bez zamówienia |
| Próg | DO UZUPEŁNIENIA przed próbą: wkład wymagany przez koszty i limit pracy, wraz z zakresem niepewności |
| Decyzja | Wystarczający dowód → ograniczony następny wydatek; niewystarczający → powtórzenie z innym kanałem/menu lub HOLD |
| Limit ekspozycji | DO UZUPEŁNIENIA: materiały, miejsce, godziny, maksymalny koszt niesprzedanej produkcji |

Nie zbierać danych osobowych tylko do policzenia koszyka. Jeśli pomiar retencji wymaga identyfikacji, najpierw ustalić proporcjonalną metodę i podstawę przetwarzania.

## Szablon 3 — karta procesu i produktu

| Partia/SKU/wersja | Skład i alergeny ze źródeł dostawcy | Masa ciasta / po wypieku / uzysk jakościowy | Etap i zasób | Start/koniec, osoby, aktywne/pasywne | Warunki i okno ze źródłem | Strata/przyczyna | Mycie/przezbrojenie |
|---|---|---|---|---|---|---|---|
| DO UZUPEŁNIENIA | Karta surowca i zamrożona receptura | Pomiar tej partii, g/kg/szt. | Rzeczywisty identyfikator maszyny/miejsca | Obserwacja całej zmiany | Zatwierdzona podstawa technologiczna; nie liczba z demo | Pomiar i jednostka | Oddzielny czas i zasób |

Uzupełnić ocenę sensoryczną/wad, dopuszczenie, opakowanie, trwałość oraz sposób informacji klientowi. Nie używać tej tabeli jako automatycznego zatwierdzenia bezpieczeństwa.

## Szablon 4 — arkusz przepływów i uzgodnienie

Kolumny: okres/data, wariant, źródło, saldo otwarcia, wpływy ze sprzedaży, należności, zakupy i zapas, płace/sprzedawca, najem/media, pozostały OPEX, podatki/VAT/składki, wypłata właściciela, nakłady/kaucja, wkład właściciela, kredyt/dotacja, kapitał rat, odsetki, saldo zamknięcia, rezerwa, brak do rezerwy.

Wiersze obejmują przygotowanie i minimum 12 miesięcy. Każdy przepływ ma datę kasową. Wydatek ująć przy zapłacie za zakup, a zużycie rozliczyć w wyniku. Uzgodnienie wyniku z przepływami pieniężnymi pokazuje amortyzację i zmiany kapitału obrotowego. Formuły i kwalifikacja NE: raport 04. Kwoty początkowe **DO UZUPEŁNIENIA na podstawie ofert, umów i sald**.

## Szablon 5 — procedura incydentu i wycofania, szkic do zatwierdzenia

1. Operator zapisuje sygnał, czas, źródło oraz partie potencjalnie objęte zdarzeniem; odróżnia pomiar od podejrzenia.
2. Odpowiedzialny wstrzymuje wydanie wskazanego zakresu według zatwierdzonej procedury i zabezpiecza identyfikację. Nie kieruje zwrotu do sprzedaży automatycznie.
3. Ustala surowce, partie produkcyjne, ilości, lokalizacje i odbiorców biznesowych; ujawnia brak identyfikacji.
4. Osoba odpowiedzialna ocenia zagrożenie i uruchamia właściwe powiadomienia/wycofanie według potwierdzonych wymogów. Kontakty, uprawnienia i terminy: DO UZUPEŁNIENIA przez operatora i specjalistę.
5. Dokumentuje ilości odzyskane, pozostające poza kontrolą, odpis i koszty, bez ponownego odejmowania tej samej ilości.
6. Wznowienie wymaga udokumentowania usunięcia przyczyny oraz decyzji uprawnionej osoby.
7. Próbę przeprowadza się na oznaczonym przykładzie bez wysyłania prawdziwych komunikatów i bez zmiany rzeczywistych stanów. Zapisuje się czas odtworzenia, kompletność i poprawki.

To projekt operacyjny wymagający dostosowania. Nie zastępuje planu HACCP, analizy zagrożeń ani ustalenia obowiązków prawnych.
