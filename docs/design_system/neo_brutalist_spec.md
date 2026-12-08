<a id="neo-brutalist-design-system-sourdough-edition"></a>

# Neobrutalistyczny system projektowy: edycja na zakwasie

Inspiracją dla systemu projektowego asystenta piekarskiego 5ciastek był serwis [Gumroad.com](https://gumroad.com/). **Neobrutalizm** ma wyrażać uczciwość, precyzję i rzeczowe podejście do pieczenia.

---

<a id="1-visual-foundation"></a>

## 1. Podstawy stylu wizualnego

<a id="color-palette"></a>

### Paleta kolorów

Czerń atramentu i biel papieru dają silny kontrast i stanowią tło dla wyrazistych akcentów kolorystycznych.

| Nazwa | Kod szesnastkowy | Zastosowanie |
| :--- | :--- | :--- |
| **Crust (Black)** | `#000000` | Obramowania, tekst i cienie bez rozmycia |
| **Flour (White)** | `#FFFFFF` | Podstawowe tło |
| **Sourdough Yellow** | `#FFD338` | Główne wezwanie do działania i wyróżnienia w sekcji otwierającej stronę |
| **Starter Pink** | `#FF90E8` | Drugorzędne wezwania do działania i akcenty na elementach interaktywnych |
| **Ferment Green** | `#05FF00` | Potwierdzenie powodzenia i wskaźniki gotowości |
| **Dough Grey** | `#F0F0F0` | Tła pomocnicze i elementy nieaktywne |

<a id="typography"></a>

### Typografia

Wyraziste, bardzo czytelne liternictwo o mechanicznym charakterze.

- **Nagłówki główne:** `Mabry Pro` lub krój zastępczy `Roboto Mono`. Grubość: **900 (Black)**.
- **Nagłówki niższego poziomu:** `Roboto Mono`. Grubość: **700 (Bold)**.
- **Tekst główny:** `Inter` lub systemowy krój bezszeryfowy. Grubość: **400/500**.
- **Dane:** stosuj krój o stałej szerokości `Roboto Mono` do wszystkich danych liczbowych, czasów fermentacji i etykiet technicznych.

---

<a id="2-core-components"></a>

## 2. Podstawowe komponenty

<a id="the-boxy-card"></a>

### Kanciasta karta

Wszystkie kontenery muszą mieć grube obramowania i cienie bez rozmycia.

```css
.card {
  background: var(--white);
  border: 3px solid var(--black);
  box-shadow: 6px 6px 0px var(--black); /* Hard shadow, no blur */
  padding: 24px;
  transition: transform 0.1s ease;
}

.card:hover {
  transform: translate(-2px, -2px);
  box-shadow: 8px 8px 0px var(--black);
}
```

<a id="neo-brutalist-buttons"></a>

### Przyciski neobrutalistyczne

Przyciski mają przypominać fizyczne klawisze, by od razu było widać, że można je nacisnąć.

- **Stan zwykły:** obramowanie `2px solid black`, cień bez rozmycia (4px).
- **Po najechaniu wskaźnikiem:** tło zmienia kolor na intensywny żółty lub różowy, a cień staje się głębszy.
- **Po wciśnięciu:** przycisk „zapada się” – przesunięcie cienia maleje do 0, a sam przycisk przesuwa się o 4px w dół i w prawo.

<a id="input-fields"></a>

### Pola formularza

- **Obramowanie:** `2px solid black`.
- **Po uzyskaniu fokusu:** tło zmienia kolor na `Sourdough Yellow` (`#FFD338`).
- **Etykieta:** zawsze widoczna nad polem, zapisana czarnym, pogrubionym tekstem.

---

<a id="3-layout-principles"></a>

## 3. Zasady układu strony

- **Widoczna siatka:** oddzielaj sekcje nagłówka i panelu bocznego grubymi liniami poziomymi i pionowymi (`2px solid black`).
- **Konsekwentne wyrównanie:** wyrównuj cały tekst do lewej, aby podkreślić mechaniczny charakter projektu.
- **Duża gęstość informacji:** grupuj informacje w prostokątnych komórkach, tak by kalkulator przypominał instrukcję techniczną.

---

<a id="4-visual-elements"></a>

## 4. Elementy graficzne

- **Ikony:** używaj `lucide-react` z linią o grubości `2.5px`, dobraną do grubości obramowań.
- **Ilustracje:** stosuj styl odręcznego rysunku z grubym czarnym konturem, jak w komiksie.

---

<a id="5-implementation-roadmap-geminimd-integration"></a>

## 5. Plan wdrożenia (integracja z GEMINI.md)

<a id="6-common-pitfalls--debugging"></a>

## 6. Typowe problemy i ich rozwiązywanie

- **Przycinanie obróconych elementów:** kontener nadrzędny z `overflow: hidden` może przyciąć obrócony nagłówek (`transform: rotate(-1deg)`). Zostaw w kontenerze odpowiedni odstęp wewnętrzny lub, jeśli to możliwe, ustaw `overflow: visible`.
- **Niezgodne nazwy klas CSS:** przy korzystaniu z CSS Modules sprawdź, czy `styles['class-name']` w JSX odpowiada klasie `.class-name` w CSS. Rozbieżność może zaburzyć układ lub całkowicie ukryć elementy.
- **Przewijane kontenery:** w układach o stałej wysokości, takich jak kreator (Wizard), zawsze ustawiaj `flex: 1` i `overflow-y: auto` na wewnętrznym kontenerze treści (`stepContainer`). Dzięki temu dłuższą treść można przewijać wewnątrz kontenera bez rozsuwania układu poza obszar widoku.
- **Dostępność:** nie usuwaj atrybutów `id` i `name` ze względów estetycznych. Także w interfejsie o wysokim kontraście użytkownicy muszą móc poruszać się za pomocą czytników ekranu.
