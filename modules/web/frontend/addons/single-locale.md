---
id: frontend/addons/single-locale
domain: frontend
group: addons
title: Single Locale Hygiene
description: Consistent single-language formatting for dates, numbers, currency, and HTML lang attribute without multi-locale routing overhead
order: 100
disciplines:
  - web
min_level: L1
max_level: L4
conflicts:
  - frontend/addons/i18n
---

## Frontend Add-On: Single Locale Hygiene

1. **Explicit Document Language & Formatting Helpers:**
   - Set the exact BCP 47 `<html lang="...">` attribute on the root document (e.g. `en` or `id`) to ensure screen readers and browser spellcheck behave accurately.
   - Centralize date, time, number, and currency formatting in small shared helpers (`src/lib/format.ts`) using `Intl.DateTimeFormat` and `Intl.NumberFormat` with an explicit fixed locale and timezone so server and browser never render mismatched formats.
2. **Zero Premature i18n Boilerplate:**
   - Keep UI copy clear, natural, and direct without introducing unnecessary translation routing prefixes (`/en/...`) or empty message-catalog abstractions when only one locale is in scope.

<!-- checklist -->
- [ ] Root document declares the exact `<html lang="...">` attribute
- [ ] Date, number, and currency formatting uses centralized `Intl` helpers with explicit locale and timezone to prevent hydration mismatch
