---
id: frontend/addons/rich-content
domain: frontend
group: addons
title: Rich Content (Markdown / WYSIWYG / Sanitized HTML)
description: Safe authoring and rendering of Markdown, MDX, or rich-text HTML with strict allowlist sanitization and media constraints
order: 102
disciplines:
  - web
min_level: L3
max_level: L4
---

## Frontend Add-On: Rich Content & Sanitization

1. **Strict Allowlist HTML Sanitization:**
   - **Never** render user-authored or CMS-sourced HTML directly with `dangerouslySetInnerHTML`, `innerHTML`, or `set:html` without first passing it through a maintained allowlist sanitizer (`DOMPurify` / `sanitize-html` / `rehype-sanitize`).
   - Strip `<script>`, `<iframe>` (unless strictly allowlisted embed hosts), inline `on*` event attributes, and `javascript:` / `data:` URLs in `href` and `src`.
2. **Link & Media Safety in Rendered Prose:**
   - Enforce `rel="noopener noreferrer"` on external links opening in new tabs (`target="_blank"`), and constrain embedded images/tables inside responsive wrappers so wide content never breaks mobile layouts.
   - Lazy-load rich-text editor packages (TipTap, Lexical, ProseMirror) so read-only pages never pay the editor JavaScript bundle cost.

<!-- checklist -->
- [ ] All external or user-authored rich HTML/Markdown passes through an explicit allowlist sanitizer rejecting `script`, inline handlers, and `javascript:` URLs
- [ ] Rendered prose enforces responsive media/table wrappers and `rel="noopener noreferrer"` on external target-blank links
- [ ] Rich-text editor bundles are lazy-loaded only on authoring views
