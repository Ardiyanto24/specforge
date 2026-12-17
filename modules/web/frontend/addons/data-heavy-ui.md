---
id: frontend/addons/data-heavy-ui
domain: frontend
group: addons
title: Data-Heavy UI (Tables, Virtualization & Charts)
description: High-density data grids, server-driven pagination/filtering, list virtualization, and responsive accessible data visualizations
order: 105
disciplines:
  - web
min_level: L3
max_level: L4
---

## Frontend Add-On: Data-Heavy UI (Tables & Charts)

1. **Server-Driven Pagination, Sorting & Filtering:**
   - Back large datasets with server-side pagination, sorting, and filtering synchronized to URL `searchParams` (TanStack Table or equivalent); **never** fetch tens of thousands of rows into browser memory for client-side filtering.
   - Debounce free-text search inputs (250-350ms) and cancel stale in-flight requests (`AbortSignal`) so fast typing never displays out-of-order results.
2. **Virtualization & Main-Thread Responsiveness:**
   - Virtualize long scrollable lists or tables exceeding ~100 visible rows (`@tanstack/react-virtual`) to keep scroll frame rates smooth and DOM node counts bounded.
   - Lazy-load charting libraries and export helpers (CSV/XLSX/PDF) outside the initial route bundle.
3. **Accessible Tables & Honest Visualizations:**
   - Use semantic `<table>`, `<thead>`, `<th scope="col">`, tabular numerals (`font-variant-numeric: tabular-nums`), horizontal scroll containers on narrow screens (zero page-level overflow), and non-color-only visual encodings (labels, patterns, or tooltips) for charts.

<!-- checklist -->
- [ ] Large tables use server-driven pagination/filtering/sorting synced with URL `searchParams` and debounced cancellable search
- [ ] Lists exceeding ~100 rendered rows use virtualization and heavy chart/export libraries are lazy-loaded
- [ ] Tables use semantic headers, tabular numerals, contained horizontal scroll on mobile, and accessible chart labels
