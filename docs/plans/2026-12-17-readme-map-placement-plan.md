---
title: Mapa dokumentacji na początku README
type: feat
date: 2026-12-17
execution: code
---

# Mapa dokumentacji na początku README

## Cel

Pokaż trzy drogi do dokumentacji od razu po opisie KopiecOS. Zachowaj możliwość przejścia bezpośrednio do dokumentów i otwarcia pełnej, klikalnej mapy.

## Product Contract

- Pod nagłówkiem „Zacznij tutaj” pierwsza ilustracja wskazuje trzy drogi: otwarcie piekarni, rozwój firmy i pracę nad aplikacją.
- Bezpośrednie odsyłacze tekstowe pozostają pod ilustracją. Ilustracja i opisowy odsyłacz otwierają istniejącą pełną mapę.
- Kotwica `docs/index.md#docs-map` nadal działa i odsyła do mapy w README. Zostaw w indeksie tekstowe ścieżki do szczegółów.

## Implementation Units

### U1. Przenieś punkt wejścia do mapy

Dodaj krótki `docs/diagrams/documentation-map-overview.svg` z opisem alternatywnym i etykietami czytelnymi na telefonie. W `README.md` umieść go pod „Zacznij tutaj” jako odsyłacz do `docs/diagrams/documentation-map.svg?raw=true`. Zachowaj odsyłacze do karty otwarcia, mapy firmy, indeksu i wyników prób. W `docs/index.md` zamień osadzoną ilustrację na odsyłacz do `../README.md#zacznij-tutaj`, bez usuwania kotwicy ani tras tekstowych.

## Weryfikacja

Sprawdź `git diff --check`, składnię SVG i odsyłacze. W podglądzie Markdown na komputerze i telefonie potwierdź kolejność w README, możliwość otwarcia pełnej mapy, linki tekstowe i przejście ze starej kotwicy w indeksie. Zmiana dotyczy dokumentacji.
