<a id="mvp-1-plan-review-receipt"></a>
# Protokół przeglądu planu MVP-1

Dokument objęty przeglądem: `docs/plans/2026-11-25-1641-feat-mvp-one-investment-scenario-plan.md`.
Punkt odniesienia: `65abf5ded40fda8c242ec7b6da97b8fcb24164ec`, 2026-11-25.
SHA-256 ostatecznej wersji planu po przeglądzie: `f2afaa6aee6f702ed892cd773e04b188d439a2993b50d9551dd8fa8a24a6e844`.
Tryb: nieinteraktywny. Klasyfikacja: unified-plan.
Źródło: `docs/projects/investment-scenarios.md#task-inv-001`; zakres określony w SCN/PRC/STK/ECO. W trakcie sesji nie podjęto żadnych decyzji.

<a id="authority-and-coverage"></a>
## Uprawnienia i zakres przeglądu

Zlecenie przygotowania planu upoważnia do wprowadzenia w sposobie implementacji i weryfikacji poprawek niezbędnych do spełnienia ustalonego kontraktu produktowego. Zakładane efekty i ograniczenia produktu pozostają bez zmian.
Wszystkie lokalne oceny wykonano kolejno w tym samym kontekście, ponieważ środowisko nie udostępnia mechanizmu uruchamiania subagentów. Nie były to niezależne recenzje; zgodność ocen nie zwiększa poziomu pewności.

| Perspektywa | Powód wyboru | Wynik |
|---|---|---|
| Spójność | Zawsze wymagana | Zakończono; brak uwag do uwzględnienia |
| Wykonalność | Zawsze wymagana | Zakończono; przyjęto jedną miejscową poprawkę konfiguracji testów |
| Kontrola zakresu | Plan implementacji | Zakończono; brak uwag do uwzględnienia |
| Projekt interfejsu | Nowe formularze, trasy, cykl życia i responsywny raport | Zakończono; brak uwag do uwzględnienia |
| Bezpieczeństwo | Listy kontroli dostępu właścicieli, akcje i poufne dane finansowe firmy | Zakończono; brak uwag do uwzględnienia |
| Próba podważenia założeń | Migracja danych trwałych oraz nowe granice obliczeń i zapisu | Zakończono; brak uwag do uwzględnienia |

Pominięto ocenę produktową: kierunek produktu określają wskazani właściciele zadań i funkcji w repozytorium. Plan nie zmienia tego kierunku ani nie wprowadza osobnej strategii.
Nie przeprowadzono weryfikacji przez inny model ani dodatkowego przeglądu całego dokumentu: `command -v` nie znalazło żadnego z narzędzi CLI: `claude`, `grok`, `antigravity` ani `codex`. Nie uruchomiono zadania u innego dostawcy ani nie przesłano mu dokumentu.
Wyszukiwanie pakietów zwróciło zero katalogów głównych, ostrzeżeń i błędów. Żadna z ról recenzentów nie zakończyła pracy błędem ani nie pozostała w kolejce.

<a id="original-finding-evidence"></a>
## Oryginalny zapis ustalenia

```json
{
  "reviewer": "feasibility",
  "findings": [
    {
      "title": "Keep database integration outside the unit-test runner",
      "severity": "P2",
      "section": "U2 — Persist authorized immutable revisions and run receipts",
      "why_it_matters": "The new node:test integration file would also be discovered by the unit-test runner, because the existing Vitest configuration excludes only the recipe integration file. Extending the integration script alone leaves unintended database setup and a second test harness inside the unit suite. Separating discovery preserves the existing test architecture and isolation boundary.",
      "finding_type": "omission",
      "autofix_class": "gated_auto",
      "suggested_fix": "Include vitest.config.ts in the persistence unit and exclude both node:test database integration files from Vitest discovery while retaining their execution through test:integration.",
      "confidence": 100,
      "evidence": [
        "`src/tests/investment-scenarios.integration.test.ts`",
        "Extend the integration script to discover both recipe and scenario integration files"
      ]
    }
  ],
  "residual_risks": [],
  "deferred_questions": []
}
```

Dowody z projektu: `vitest.config.ts` wyklucza `src/tests/recipes.integration.test.ts` według dokładnej ścieżki. `package.json` uruchamia testy integracyjne receptur poleceniem `tsx --test`; `src/tests/recipes.integration.test.ts` importuje `node:test` i przygotowuje izolowaną bazę SQLite po migracjach. Plan dodaje drugi plik zgodny z tą samą konwencją nazewniczą, ale pierwotnie zmieniał tylko polecenie uruchamiające testy integracyjne.

<a id="resolved-review"></a>
## Rozstrzygnięcie uwagi

- Decyzja: **zastosować poprawkę**. Rozdzielenie testów jednostkowych i integracyjnych w kontrakcie weryfikacyjnym nie wystarcza, jeśli oba narzędzia wykrywają nowy zestaw testów bazodanowych. To lokalna poprawka implementacji i weryfikacji mieszcząca się w uprawnieniach do edycji, a nie decyzja produktowa.
- Zakres poprawki wynika z istniejącej architektury izolowanych testów integracyjnych i kontraktu weryfikacyjnego planu. Wystarczy jedno dodatkowe wykluczenie; nie potrzeba nowego frameworka testowego ani zabezpieczenia.
- Zamierzona zmiana: dodać `vitest.config.ts` do listy plików U2, w opisie podejścia U2 wymagać wykluczenia obu zestawów node:test, a w kontrakcie weryfikacyjnym zaznaczyć, że każdy zestaw uruchamia się wyłącznie w przeznaczonym dla niego środowisku.
- Pozostałe oceny lokalne zwróciły puste tablice ustaleń, ryzyk rezydualnych i odroczonych pytań. AS1–AS3 oraz warunki dopuszczenia wydania z rzeczywistymi danymi pozostają oznaczone jako założenia lub warunki planu. Nie są nowymi, nierozstrzygniętymi uwagami z przeglądu.

<a id="final-result"></a>
## Wynik końcowy

Wcześniejsza ocena pewności planu nadała mu kategorię Deep ze względu na ryzyko dotyczące autoryzacji, interpretacji finansowej i migracji danych trwałych. Dokumentacja zewnętrzna wpłynęła na wybory dotyczące dostępu i transakcji, dlatego wymagana była ocena punktowa według listy kontrolnej. Sekcje wymagań, badań i projektu technicznego otrzymały po 0 punktów. Decyzje techniczne, jednostki implementacji, wpływ na cały system i ryzyka otrzymały po 1 punkcie wyłącznie za status sekcji krytycznej. Żadna sekcja nie osiągnęła progu 2 punktów wymagającego pogłębienia analizy. Późniejszy przegląd dokumentu niezależnie zastosował własne kryteria oceny i wskazał opisaną wyżej poprawkę konfiguracji testów. Nie wnioskowano o użycie mocniejszego modelu ani go nie skonfigurowano.

Zakończono przegląd dokumentu w trybie nieinteraktywnym.

Zastosowano 1 poprawkę:
- U2 (trwały zapis rewizji) i kontrakt weryfikacyjny: wyłączono oba zestawy testów integracyjnych bazy danych z wykrywania przez Vitest, zachowując ich uruchamianie poleceniem testów integracyjnych (ocena wykonalności).

Sprawdzono zapisany plan: U2 wymienia `vitest.config.ts`, opis podejścia wyklucza oba zestawy testów bazodanowych, a wiersze poświęcone weryfikacji jednostkowej i integracyjnej wskazują ten podział.
Nie zmieniano ani nie uruchamiano kodu produktu ani testów.

```json
{
  "fixes_applied": 1,
  "proposed_fixes_count": 0,
  "decisions_count": 0,
  "fyi_count": 0,
  "remaining_p0_p1": 0,
  "review_mode": "non-interactive",
  "local_coverage": "complete-inline-non-independent",
  "cross_model_state": "not-run-no-installed-route",
  "review_complete": true
}
```

Przegląd zakończony
