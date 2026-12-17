# Dwie akcje zapisu receptury w CMS

## Cel

- **R1, uzgodnione:** „Zapisz i opublikuj” jest główną akcją formularza receptury. Zapisuje dane i publikuje nową, niezmienną wersję.
- **R2, uzgodnione:** „Zapisz szkic” jest osobną akcją. Nie zmienia publikacji ani partii korzystających z dotychczasowych wersji. Niejawne wysłanie formularza i skrót zapisu również nie publikują.
- **R3:** Po zapisaniu szkicu redaktor nadal może go opublikować bez dodatkowej edycji. Niepoprawny formularz nie publikuje, a podwójne kliknięcie nie inicjuje równoległych zapisów.

## U1 — Akcje i weryfikacja

- Zarejestrować nadpisanie `admin.components.edit.SaveButton` wyłącznie dla receptur w warstwie konfiguracji CMS. Ukryć dawne pole w panelu, zachowując `publishNow` w serwerowym kontrakcie i istniejącą publikację REC-REQ-001. Użyć `FormSubmit` oraz nadpisania `publishNow` na poziomie pojedynczego wywołania formularza; nie zmieniać mechanizmu publikacji ani migracji.
- Zarejestrować komponent w import mapie. Zaktualizować instrukcję obsługi CMS. Weryfikacja na danych syntetycznych: utworzenie szkicu, zapis bez nowej publikacji, publikacja zapisanego szkicu, zachowanie starej wersji, odmowa publikacji niepełnego szkicu oraz układ i klawiatura. Uruchomić kontrolę typów, lint i test integracyjny receptur.
- Pozostawić dotychczasową lokalną pracę nad podglądem nastaw poza tym przyrostem. Aktualizować istniejący PR #93, bez scalania.
