---
id: frontend/state/rhf-zod
domain: frontend
group: state
title: React Hook Form + Zod
description: Schema-driven form state and validation with accessible error wiring, double-submit protection, and server error mapping
order: 72
disciplines:
  - web
min_level: L2
max_level: L4
---

## Forms & Validation: React Hook Form + Zod

1. **Single Schema Source of Truth:**
   - Define every form's validation rules in a Zod schema (`z.object(...)`) and bind it via `zodResolver` with inferred TypeScript types (`z.infer<typeof schema>`).
   - Keep schema constraints aligned with backend/SPEC limits (string lengths, numeric ranges, currency/date formats); never treat client validation as a substitute for server validation.
2. **Accessible Field Wiring & Server Error Mapping:**
   - Connect every input with a visible `<label>`, `aria-invalid`, and `aria-describedby` pointing to its inline error message (`role="alert"` for summary errors).
   - Map backend `422` field validation errors (`application/problem+json` `errors[]`) back onto specific fields via `form.setError(...)` so users see exact field-level feedback.
3. **Double-Submit Protection & Dirty State:**
   - Disable the submit button (and show clear submitting feedback) while `formState.isSubmitting` is true to prevent duplicate mutations on rapid clicks.
   - Warn or preserve unsaved drafts on long multi-field forms when `formState.isDirty` is true.

<!-- checklist -->
- [ ] Every non-trivial form uses React Hook Form + `zodResolver` with inferred schema types
- [ ] Inputs wire visible labels, `aria-invalid`, and `aria-describedby`, and backend field errors map via `setError`
- [ ] Submit controls prevent double submissions while `isSubmitting` is active
