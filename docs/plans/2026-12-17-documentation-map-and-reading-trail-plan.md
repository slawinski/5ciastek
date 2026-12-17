---
title: Mapa dokumentacji i ścieżka czytania przed najmem
type: feat
date: 2026-12-17
execution: code
---

# Mapa dokumentacji i ścieżka czytania przed najmem

## Cel

Wprowadź dwa zaakceptowane szkice: statyczną mapę dokumentacji i trzy kroki przed decyzją o najmie. Pokaż, który dokument odpowiada na pytanie czytelnika. Dodaj zmianę do PR #91.

## Product Contract

- Czytelnik przechodzi z README do mapy przy początku `docs/index.md`. Z mapy odczytuje trzy ścieżki: otwarcie piekarni, rozwój firmy i praca nad aplikacją.
- W [karcie wariantu otwarcia](../business/investment-case.md) czytelnik widzi trzy kroki: wpisuje dane, wybiera próby i sprawdza dowody przed wydatkiem.
- Obie ilustracje mają opisy alternatywne i odsyłacze tekstowe. Strzałki mapy oznaczają dalszą lekturę. Pozostałe szkice nie wchodzą w zakres.

## Implementation Units

### U1. Mapa dokumentacji

Dodaj `docs/diagrams/documentation-map.svg` w układzie zaakceptowanego szkicu. README prowadzi do trzech grup: karta otwarcia → próby i wyniki syntetyczne; mapa rozwoju firmy → kryteria kamieni i plan produktu; indeks → rejestr zadań → specyfikacje. Podpisz powiązania. W `docs/index.md` po menu dodaj sekcję z ilustracją i wszystkimi dziewięcioma odsyłaczami względnymi. W `README.md` dodaj skrót do kotwicy tej sekcji.

### U2. Ścieżka czytania przed najmem

Dodaj `docs/diagrams/lease-reading-trail.svg` i sekcję nad pierwszą tabelą w `docs/business/investment-case.md`. Pierwszy odsyłacz prowadzi do nowej kotwicy przy tabeli karty, drugi do `docs/kopczyk-evidence.md#próba-otwarcia`, trzeci do warunków przed najmem w `docs/company-milestones.md#przed-najmem-lub-zakupem-sprzętu`.

## Weryfikacja

- Sprawdź składnię obu SVG, wszystkie dodane odsyłacze i `git diff --check`.
- Wyrenderuj README, indeks i kartę. Otwórz mapę z README, przejdź trzy kroki ścieżki i sprawdź czytelność na komputerze i telefonie. Grafika mapy może otwierać się w pełnym rozmiarze; tekstowe ścieżki muszą działać bez grafiki.
