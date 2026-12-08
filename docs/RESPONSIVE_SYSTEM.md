<a id="responsive-breakpoints--postcss"></a>

# Progi szerokości ekranu i PostCSS

W projekcie definiujemy progi szerokości za pomocą zmiennych obsługiwanych przez `postcss-custom-media`. Dzięki temu łatwiej je aktualizować.

<a id="variable-definitions"></a>

## Definicje zmiennych

Wszystkie wspólne progi są zdefiniowane w pliku `src/media-queries.css`:

```css
@custom-media --tablet (min-width: 768px);
@custom-media --laptop (min-width: 1024px);
@custom-media --desktop (min-width: 1440px);
@custom-media --wide (min-width: 1920px);

/* Helper aliases */
@custom-media --mobile-only (max-width: 767px);
@custom-media --compact (max-width: 640px);
```

<a id="how-to-use"></a>

## Jak stosować progi

Zamiast wpisywać szerokość w pikselach bezpośrednio w regule, jak w `@media (min-width: 1024px)`, użyj nazwy zdefiniowanego progu:

```css
/* In any .module.css file */
.myComponent {
  padding: 10px;
}

@media (--laptop) {
  .myComponent {
    padding: 40px;
  }
}
```

<a id="why"></a>

## Dlaczego używamy wtyczki?

Natywnych zmiennych CSS (`--var`) nie można używać w warunkach zapytań medialnych. Wtyczka PostCSS obsługuje podobną składnię i przetwarza ją podczas budowania aplikacji. Dzięki temu w całym projekcie obowiązują te same progi.
