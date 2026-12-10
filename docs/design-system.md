<a id="kopiec-os--design-system-i-biblioteka-komponentów"></a>

# KoPieC OS — system projektowy i biblioteka komponentów

**Status:** obowiązująca wytyczna projektu. Punktem odniesienia jest interfejs 5ciastek na gałęzi `main` w chwili rozpoczęcia migracji. Dokument określa kierunek, nie twierdzi, że powstała już kompletna biblioteka komponentów.

## 1. Kierunek wizualny

**KoPieC OS musi zachować istniejący charakter 5ciastek: brutalizm internetowy / neobrutalizm.** Nie wprowadzać nowego motywu z powodu migracji do Next.js, integracji Payload ani instalacji biblioteki komponentów.

Źródła istniejącego stylu:
- [src/styles.css](../src/styles.css) — zmienne kolorów, typografia, obramowania, cienie, podstawowe klasy.
- [src/components/PageLayout/PageLayout.module.css](../src/components/PageLayout/PageLayout.module.css) — układ strony, tytuły i karty.
- Istniejące komponenty i ich CSS Modules stanowią wzorce dla nowych komponentów.

Przed migracją zachować zrzuty referencyjne aktualnych ekranów mobilnych i desktopowych. Porównać je po migracji. Nie wymaga się ślepego kopiowania błędów UX lub dostępności.

## 2. Zastane tokeny (stan początkowy)

**Kolory — `src/styles.css`:**

| Token | Wartość |
| --- | --- |
| `--color-black` | `#000000` |
| `--color-white` | `#ffffff` |
| `--color-pink` | `#ff90e8` |
| `--color-yellow` | `#ffd338` |
| `--color-green` | `#05ff00` |
| `--color-sky-blue` | `#a8ddff` |
| `--color-apricot` | `#ffbc87` |
| `--color-lavender` | `#cbbaff` |
| `--color-grey-soft` | `#f0f0f0` |
| `--border-width` | `3px` |
| `--shadow-offset` | `6px` |
| `--font-mono` | Roboto Mono, monospace |
| `--font-sans` | Inter, system sans-serif |

**Charakterystyczne reguły:**
- Karty receptur używają sześciu kolorów akcentu w polu hydracji. Kolor jest przypisany do receptury i nie oznacza wartości hydracji; brak danych oznaczają neutralne tło i znaki zapytania.
- Widoczne czarne obramowania, kontrastowe tła i przesunięte cienie bez rozmycia.
- Mocne nagłówki o kroju monospace, dużym ciężarze i często wielkich literach.
- Proste geometryczne powierzchnie. Nie zastępować tego stylu przypadkowymi gradientami, subtelnymi cieniami, efektem szkła ani domyślnym wyglądem gotowego zestawu komponentów.
- Widoczne, zrozumiałe stany interakcji. Nie opierać znaczenia wyłącznie na kolorze.
- Korzystać ze wspólnych tokenów zamiast kopiować wartości do nowych komponentów. Ewentualne zmiany tokenów wprowadzać świadomie, z opisem wpływu na istniejące ekrany.

## 3. Zasady budowy i rozwijania biblioteki

**Biblioteka komponentów KoPieC OS musi powstawać stopniowo na podstawie istniejących komponentów 5ciastek.**

1. Przed dodaniem komponentu sprawdź, czy istnieje odpowiedni wzorzec. W pierwszej kolejności rozbuduj istniejący komponent.
2. Zdefiniuj lub wykorzystaj współdzielone tokeny kolorów, obramowań, typografii, odstępów i stanów. Zmiany wprowadź w jednym miejscu.
3. Komponent ogólny dodaj do współdzielonej biblioteki. Komponent specyficzny dla jednej funkcji pozostaw przy tej funkcji, dopóki nie pojawi się realna potrzeba ponownego użycia.
4. Stosuj React, TypeScript i CSS Modules zgodnie z istniejącą strukturą. Next.js i Payload nie wymagają zmiany tych zasad.
5. Jeśli korzystasz z gotowej biblioteki zachowań (np. komponentów bez własnej warstwy wizualnej), nadaj komponentom wygląd zgodny z tokenami KoPieC OS. Nie importuj domyślnego stylu sprzecznego z projektem.
6. Każdy komponent musi mieć opis API, stanów, wariantów oraz przykład zastosowania. Dla wspólnych komponentów utrzymuj prosty katalog przykładów lub Storybook, jeśli skala to uzasadni.
7. Nowe komponenty muszą obsługiwać stan zwykły, fokus, wyłączenie, ładowanie, błąd i brak danych, o ile dany stan dotyczy komponentu.
8. Stosuj semantyczne elementy HTML. Zapewnij obsługę klawiatury, widoczny fokus i odpowiedni kontrast. Motyw nie może utrudniać dostępu.
9. Dostosuj układ i wielkość powierzchni dotykowych do użycia w piekarni na telefonie i tablecie. Nie zmieniaj tego wymogu w dekoracyjny efekt.
10. Weryfikuj zmianę w widoku mobilnym i desktopowym, również w trybie wysokiego powiększenia. Zapewnij czytelny tekst oraz obsługę `prefers-reduced-motion`, gdy występują animacje.

## 4. Początkowy katalog komponentów

**Ponownie wykorzystać lub ujednolicić istniejące:** `PageLayout`, `InputField`, nagłówki, karty i podstawowe wzorce nawigacji.

**Dodawać, gdy wymaga tego funkcja:** `Button`, `Select`, `NumberInput`, `Tabs` / `SegmentedControl`, `StatusBadge`, `Alert`, `Dialog`, `DataTable`, `EmptyState`, `LoadingState`, `Confirmation` i odpowiednie elementy formularzy.

**Komponenty domenowe** (np. `RecipeIngredientsTable`, `BatchActivityControl`, `WorkerCountSelector`) wykorzystują elementy współdzielone, ale nie stają się częścią biblioteki ogólnej wyłącznie dlatego, że są renderowane w więcej niż jednym miejscu.

To lista kandydatów, nie polecenie budowy wszystkich komponentów w MVP-0.

## 5. Granica między KoPieC OS i Payload CMS

- **KoPieC OS**: interfejs dla piekarzy, produkcji i operacji. Obowiązuje system projektowy opisany w tym dokumencie.
- **Payload Admin**: narzędzie administracyjne do zarządzania treścią i konfiguracją. Może używać własnego interfejsu. W MVP-0 nie trzeba nadawać każdej części panelu Payload cech brutalizmu internetowego.
- Jeśli w przyszłości funkcja administracyjna trafi do KoPieC OS, jej interfejs musi korzystać z biblioteki KoPieC OS.

## 6. Kryteria akceptacji dla prac nad UI

- [ ] Zmiana używa istniejących tokenów i komponentów albo dokumentuje powód wprowadzenia nowego.
- [ ] Nowy współdzielony komponent jest wizualnie zgodny z brutalistycznym stylem interfejsu 5ciastek.
- [ ] Komponent obsługuje wymagane stany, semantykę i interakcje klawiatury.
- [ ] Widok jest poprawny na telefonie i desktopie. Przy zadaniach produkcyjnych sprawdzić także tablet.
- [ ] Test lub porównanie wizualne wykrywa niezamierzone odstępstwa od stylu.
- [ ] Migracja Next.js nie powoduje nieuzgodnionej zmiany palety, typografii, obramowań ani stylu kart i przycisków.

<a id="stable-control-interface"></a>

## Stałe zasady projektowania i weryfikacji interfejsu

<a id="ui-design"></a>

### Projektowanie interfejsu

Ten dokument określa obowiązujące zasady projektowania interfejsu. Zachowaj opisane wyżej tokeny stylu brutalistycznego, typografię, obramowania, cienie bez rozmycia i CSS Modules. Przed migracją sporządź wykaz ekranów i komponentów oraz wykonaj zrzuty widoków na telefonie i komputerze. Po migracji porównaj zmienione ekrany ze zrzutami, ale nie powielaj znanych błędów dostępności. Zanim dodasz komponent, wykorzystaj lub rozbuduj istniejący wzorzec. Podstawowe komponenty ogólnego przeznaczenia umieszczaj we wspólnej bibliotece, a komponenty właściwe jednej funkcji – przy tej funkcji. W miarę rozwoju biblioteki dokumentuj API, stany, warianty i przykłady użycia. Lista proponowanych komponentów nie zobowiązuje do budowy całego katalogu ani do instalacji Storybooka.

W pracach utrzymaniowych korzystaj z [obecnego zestawu technologii](index.md#current-stack-and-applicability). Przyszłą architekturę obejmuje zadanie [TASK-REC-001](projects/recipes.md#task-rec-001), a migrację – [TASK-REC-002](projects/recipes.md#task-rec-002). Ani przyjęcie biblioteki, ani migracja nie uzasadniają dowolnej zmiany wyglądu. Zgodnie z wyjątkiem w sekcji 5 panel Payload Admin może zachować własny interfejs, ale funkcja administracyjna przeniesiona do KoPieC OS musi być zgodna z tym systemem projektowym. Zadanie [TASK-REC-007](projects/recipes.md#task-rec-007) obejmuje wdrożenie wspólnych elementów interfejsu; zasady nadal określa ten dokument.

<a id="ui-accessibility"></a>

### Dostępność interfejsu

W każdym zmienionym komponencie i na każdym zmienionym ekranie sprawdź semantykę HTML, obsługę klawiaturą, widoczność fokusu, kontrast oraz to, czy elementy mają zrozumiałe nazwy dostępne dla czytników ekranu i czy łatwo w nie trafić dotykiem. Sprawdź widok na telefonie, tablecie używanym na produkcji i komputerze, także przy dużym powiększeniu. Po zatrzymaniu animacji lub włączeniu `prefers-reduced-motion` tekst musi pozostać czytelny, a informacje dostępne. Nie przekazuj znaczenia wyłącznie kolorem lub ruchem. Elementy sterujące mapy i dostępna lista stanowiąca jej alternatywę muszą przedstawiać te same stany i ilości ([MAP-REQ-010](specs/flow-map-demo.md#map-req-010)).

Tam, gdzie ma to zastosowanie, uwzględnij stan zwykły, fokus, wyłączenie, ładowanie, brak danych, błąd i odmowę dostępu. Odróżniaj błąd pobierania od pustego wyniku, a zapis bez potwierdzenia od zapisu zakończonego powodzeniem. Teksty biznesowe, treści interfejsu i wytyczne techniczne pisz po polsku. Kod, identyfikatory i literały techniczne zachowuj w oryginale. Weryfikuj zmienione ekrany w działającej aplikacji i wykonuj na nich zmienione interakcje. Zrzut z dokumentacji, lista komponentów ani zatwierdzona specyfikacja nie potwierdzają dostępności ani braku regresji wizualnych. Nadal obowiązuje powyższa lista kryteriów akceptacji.

Pochodzenie zasad: [zestawienie źródeł](migrations/spec-library/coverage.md#policy-handoff) wskazuje, gdzie ujęto ustalenia ze zgłoszenia #25 oraz wymagania dotyczące interfejsu ze zgłoszeń #15/#16/#17/#19/#31/#32/#41. Zachowanie funkcji określają ich specyfikacje źródłowe. Stan realizacji odnotowuje się wyłącznie w opisach zadań projektowych.
