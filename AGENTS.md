<a id="agent-entry"></a>

# Instrukcje dla agentów

Polecenia i wytyczne techniczne znajdziesz w [indeksie dokumentacji](docs/index.md). Zacznij od [portfela projektów](docs/product-plan.md), wybierz [zadanie w repozytorium](docs/projects/README.md), następnie przeczytaj właściwe REQ/AC, obowiązujące decyzje i zasady, a na końcu przykłady. Zachowanie określają specyfikacje funkcji. Stan realizacji sprawdzaj wyłącznie w opisach zadań projektowych. Zgłoszenia w GitHubie dokumentują pochodzenie ustaleń. Dla wybranego zadania sięgaj do wskazanych dokumentów źródłowych; nie musisz przeglądać całej listy zadań ani historii zmian.

Do bieżących prac utrzymaniowych służą React 19, TanStack Start/Router, XState 5, Zod i Vite 7. Next.js/Payload należą do przyszłych zadań [TASK-REC-001](docs/projects/recipes.md#task-rec-001) (architektura) i [TASK-REC-002](docs/projects/recipes.md#task-rec-002) (migracja). Stosuj technologie wymagane przez wybrane zadanie; przy zwykłym utrzymaniu korzystaj z obecnych narzędzi.

- [Zasady redakcyjne](docs/specification-style.md): specyfikacje, teksty interfejsu i wytyczne techniczne pisz po polsku. Kod, identyfikatory i literały techniczne zachowuj w oryginale.
- [System projektowy](docs/design-system.md) określa zasady interfejsu i wskazuje, gdzie umieszczać komponenty wspólne, a gdzie komponenty poszczególnych funkcji.
- [Zasady zapewnienia jakości i bezpieczeństwa](docs/engineering-assurance.md) określają zabezpieczenia stosownie do ryzyka i warunki wydania. Sam opis zabezpieczenia nie potwierdza jego wdrożenia.
