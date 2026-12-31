---
title: "astro/no-unused-css-selector"
description: "disallow selectors defined in `style` tag that don't use in HTML"
since: "v0.10.0"
---

# astro/no-unused-css-selector

> disallow selectors defined in `style` tag that don't use in HTML

## 📖 Rule Details

This rule aims to remove unused  CSS selectors.

<ESLintCodeBlock>

<!--eslint-skip-->

```astro
---
/* eslint astro/no-unused-css-selector: "error" */
---

<div class="foo">
  <div class="bar">
  </div>
</div>

<style>
  /* ✓ GOOD */
  .foo,
  .bar,
  .foo > .bar {
    color: red;
  }

  /* ✗ BAD */
  .unused,
  .bar > .foo {
    color: red;
  }
</style>
```

</ESLintCodeBlock>

### Child components

This rule does not inspect the HTML rendered by child components. For example, `.card` can be reported as unused when the only reference in the current file is `<Card className="card" />` (or `<Card class="card" />`), even if `Card` applies that class to an HTML element and forwards the parent's styling scope.

Passing a class prop alone does not guarantee that a parent's scoped CSS will apply. With the default attribute-based scoping strategy, the child must also forward the parent's `data-astro-cid-*` attribute. See Astro's [guide to passing a class to a child component](https://docs.astro.build/en/guides/styling/#passing-a-class-to-a-child-component) for details.

## 🔧 Options

Nothing.

## 🚀 Version

This rule was introduced in eslint-plugin-astro v0.10.0

## 🔍 Implementation

- [Rule source](https://github.com/ota-meshi/eslint-plugin-astro/blob/main/src/rules/no-unused-css-selector.ts)
- [Test source](https://github.com/ota-meshi/eslint-plugin-astro/blob/main/tests/src/rules/no-unused-css-selector.ts)
- [Test fixture sources](https://github.com/ota-meshi/eslint-plugin-astro/tree/main/tests/fixtures/rules/no-unused-css-selector)
