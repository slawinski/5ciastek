---
title: Wspólne logowanie do aplikacji
date: 2026-12-07
type: feat
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Wspólne logowanie do aplikacji

## Goal Capsule

- **Objective:** Użytkownik loguje się raz i wraca do funkcji, którą zamierzał otworzyć.
- **Product authority:** Zakres potwierdzony przez użytkownika; uprawnienia pozostają zgodne z [polityką dostępu](../engineering-assurance.md#ass-access).
- **Open blockers:** Brak.

## Product Contract

### Summary

Aplikacja ma jeden ekran logowania i wspólną sesję. Użytkownik może rozpocząć logowanie z nagłówka lub przez wejście na chronioną stronę. Kalkulatory pozostają publiczne.

### Problem Frame

Obecnie formularz logowania znajduje się w Recepturach, nawet kiedy użytkownik chce otworzyć porównanie inwestycyjne. Inne strony nie pokazują wspólnej granicy dostępu, więc użytkownik nie wie, kiedy potrzebuje konta ani gdzie się zalogować.

### Requirements

- R1. Kalkulatory fermentacji (`/`) i hydratacji (`/hydration`) otwierają się bez logowania.
- R2. Receptury, scenariusze inwestycyjne wraz z historią i porównaniami, pieczenie krok po kroku, historia pieczenia i profil wymagają ważnej sesji przed udostępnieniem strony.
- R3. Wejście na stronę z R2 bez ważnej sesji prowadzi do wspólnego logowania, a po udanym logowaniu wraca do żądanej strony wraz z jej parametrami. Bez poprawnego celu użytkownik trafia na stronę główną.
- R4. Nagłówek oferuje logowanie gościowi i wylogowanie zalogowanemu użytkownikowi. Po wylogowaniu użytkownik może nadal korzystać z publicznych kalkulatorów.
- R5. Zalogowany użytkownik bez uprawnień otrzymuje odmowę zamiast ponownej prośby o logowanie. Dotychczasowe uprawnienia ról i właścicieli nadal obowiązują na serwerze.
- R6. Receptury i scenariusze nie mają odrębnych formularzy ani instrukcji logowania przez inną funkcję.

### Key Decisions

- Publiczne pozostają oba kalkulatory, ale nie pieczenie krok po kroku (session-settled: user-directed — chosen over making the entire app private or keeping guided baking public: leave standalone calculators usable without an account). Governs R1, R2.
- Aplikacja używa centralnego ekranu z powrotem do żądanego widoku (session-settled: user-approved — chosen over the recipe-first flow: direct links resume the task that prompted sign-in). Governs R3, R6.

### Scope Boundaries

- Poza zakresem: zmiany uprawnień, zakładanie kont, zmiana sposobu odzyskiwania hasła, przebudowa panelu administracyjnego i zmiana sposobu przechowywania danych pieczenia.

### Acceptance Examples

- AE1 (R1, R2). Gość otwiera oba kalkulatory bez logowania; wejście na każdą chronioną stronę prowadzi do logowania.
- AE2 (R3, R6). Uprawniony użytkownik otwiera zapisane porównanie z bezpośredniego linku i po jednym logowaniu wraca do niego bez odwiedzania Receptur. Może następnie otworzyć Receptury bez ponownego logowania.
- AE3 (R5). Zalogowany użytkownik bez uprawnień do scenariuszy lub do cudzego zapisu nie otrzymuje chronionych danych ani kolejnego formularza logowania.
- AE4 (R2, R4). Po wylogowaniu kalkulatory pozostają dostępne; ponowne otwarcie chronionego linku wymaga zalogowania.

## Planning Contract

**Product Contract preservation:** Product Contract unchanged; added trace links for settled decisions. The implementation baseline is `origin/main`. Other shipped account workspaces are protected. The existing [public synthetic flow-map demo](../architecture/flow-map.md) retains its documented access policy; it has no account data. The demo, the R1 calculators, and the sign-in entry are the explicit public routes.

### Key Technical Decisions

- KTD1. Reuse the Payload Users REST login/logout cookie and server `payload.auth` with incoming headers. Do not copy tokens into application state or add a new account store. Confirm a current user on the server before running protected page code; feature actions and data handlers keep their own role and ownership enforcement. See [Payload authentication](https://payloadcms.com/docs/authentication/operations) and [Next.js authentication](https://nextjs.org/docs/app/guides/authentication#authorization).
- KTD2. Check each protected page through a shared server helper, before data loading. Pass the page's actual route and query arguments explicitly to restore deep links without trusting a client-supplied request header. Do not rely on a shared layout running on every navigation. Add a route inventory test so newly added product pages require an explicit access decision.
- KTD3. Validate return destinations against application navigation policy and use a local fallback. Use a full document navigation after session changes to discard the current client router/query tree. Preserve browser-local baking data unless the user separately requests account-scoped storage.
- KTD4. Keep session-aware responses dynamic and private, including the public pages' session-aware header. Reuse Payload cookie and session settings; verify successful logout ends the current session and that expired sessions, access denials, and service failures produce distinct outcomes without returning protected data.

### High-Level Technical Design

Directional flow: protected page → verify session → render with existing feature permissions, or redirect to sign-in with local destination → Payload sets its cookie → reopen destination. Header → Payload logout → return to public home. A successful session check never turns a feature denial into an authentication prompt.

## Implementation Units

### U1. Shared session and sign-in entry

- **Requirements:** R3, R4, R5.
- **Files:** `src/features/auth/`, `src/app/(app)/login/page.tsx`, `src/app/(app)/layout.tsx`, `src/components/Header/index.tsx` and its CSS module. Reuse current `PageLayout`, `InputField` and `Button` patterns.
- **Approach:** Implement safe local return handling and the server session reader with request-scoped reuse. Pass only a signed-in boolean to the header. Render Polish labeled inputs and pending, invalid credential, and retryable request failure states. Use existing same-origin Payload endpoints. Logout errors must not claim success; an absent session can return home.
- **Tests:** `src/features/auth/navigation.test.ts` exercises deep routes and repeated query values, missing/malformed destinations, and unsupported destinations. Built/browser smoke verifies sign-in failure, session continuity, sign-out and header state.

### U2. Protect the current application route tree

- **Dependencies:** U1.
- **Requirements:** R1, R2, R3, R5; AE1–AE4.
- **Files:** page entries under `src/app/(app)/`, `src/tests/app-route-auth.test.ts`, and a built-server smoke based on `scripts/production-smoke.mjs` or `scripts/investment-scenarios-smoke.ts`.
- **Approach:** Cover Recipes, scenarios and nested views, guided bake/history/profile, orders, demand history, fermentation observations, operational balances, owner dashboard, plans, quality journal and workforce. Retain each page's existing query semantics and the photo/API/action authorization paths. Add a guard before each protected page's feature work; leave the documented public exceptions above accessible.
- **Tests:** Check the on-disk page inventory against public exceptions and guarded pages. A built server must redirect anonymous direct requests across protected roots and representative dynamic routes before feature rendering, preserve the query, allow both public calculators, and keep native admin behavior separate.

### U3. Retire Recipe-first instructions and verify permissions

- **Dependencies:** U1, U2.
- **Requirements:** R5, R6; AE2, AE3.
- **Files:** `src/features/recipes/components/Catalog.tsx` and `Catalog.test.tsx`, affected workspace pages/components and action message copy, `docs/index.md`, `docs/architecture/investment-scenarios.md`, `docs/projects/engineering-assurance.md` where applicable.
- **Approach:** Distinguish missing session (central sign-in) from authenticated denial. Search all product pages, components and action/access messages for Recipe-first prompts, including scenarios, comparisons, production plans, demand, workforce, operational balances, observations, quality and owner dashboard. Use denial-only copy for authenticated users; keep the useful retry controls. Route the existing scenario/comparison logout controls through the same sign-out flow. Update active documentation; historical evidence need not be rewritten.
- **Tests:** Catalog still displays an empty or loaded catalog and recovers from transport failures; unauthorized access does not render private contents or an embedded credential form. Use the existing scenario and collection permission suites for the role and owner boundaries.

## Verification Contract

- Run lint, typecheck, unit and integration suites on the branch. Run the production build and isolated synthetic auth smoke, and exercise calculator → protected deep link → sign-in → another feature → sign-out in a browser. Also check narrow viewport and keyboard access.
- Verify public/anonymous, signed-in authorized, signed-in wrong role, and cross-owner outcomes. A page redirect is not proof of API permissions; existing access tests must continue passing.
- Record any check not executed. Real-data release remains governed by `docs/engineering-assurance.md`.

## Definition of Done

- R1–R6 and AE1–AE4 are implemented with the corresponding verification evidence.
- Current feature routes are guarded, central sign-in restores deep links, and role/ownership checks remain enforced by the feature.
- Active instructions no longer direct users to Receptury to sign in.
