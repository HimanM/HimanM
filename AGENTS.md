# Agent Instructions (`HimanM/HimanM`)

Concise guide for AI coding agents modifying the profile repo and Next.js portfolio in `website/`.

## 1. Source-of-Truth Files (Read Before Editing)

| Data | Canonical File | Sync / Impact |
|---|---|---|
| Identity, bio, socials, homepage education & skills | `profile.json` (repo root) | **Never edit `website/data/profile.json` directly.** `npm run sync-data` overwrites it on `predev` / `prebuild`. |
| Homepage certifications & `ProfilePage` JSON-LD | `certifications.json` (repo root) | **Never edit `website/data/certifications.json` directly.** `website/scripts/check-seo.mjs` asserts exact equality with the root copy. |
| Resume (`/resume` + `/resume.pdf`) | `website/data/resume.ts` | Pulls `name`, `title`, `location`, `email`, `linkedin`, `github` from `profile.json`. Stores curated 1-page `summary`, `education`, `projects`, `certifications`, and categorized `skills`. |
| Portfolio projects & case studies | `website/data/projects.ts` + `website/content/projects/*.tsx` | Register new articles in `website/content/projects/index.ts`. |
| Indexable URLs | `website/public/sitemap.xml` | Every URL in `sitemap.xml` is checked by `website/scripts/check-seo.mjs`. |

## 2. Common Editing Recipes

### Adding or updating a certification
1. Update **`certifications.json`** at the repo root (include `title`, `issuer`, `year`, and verified `link` / `credentialId` / `issuedOn` / `expiresOn` / `verifiedOn` only when verified — **never invent dates**, as `check-seo.mjs` validates this).
2. If the certification belongs on the 1-page resume, also add or update its entry in **`website/data/resume.ts`** under `certifications`.
3. Update `<lastmod>` in **`website/public/sitemap.xml`** for `/` and `/resume`.

### Updating resume experience, summary, or skills
1. Edit **`website/data/resume.ts`** (use `**bold**` inside bullet strings for highlighted tech/metrics; no raw HTML).
2. Keep total content concise enough to fit on **1 single A4 page**. `website/scripts/generate-resume-pdf.mjs` enforces `pageCount === 1` and fails the build if it overflows.
3. Run `npm run build && npm run generate-resume-pdf -- --sync-public` inside `website/` so `website/public/resume.pdf` stays in sync locally (GitHub Actions also regenerates `website/out/resume.pdf` at deploy time).

### Adding or updating a portfolio project
1. Add metadata to **`website/data/projects.ts`** and create/edit its case study under **`website/content/projects/<slug>.tsx`** (exported via `website/content/projects/index.ts`).
2. Add or update its `<url>` entry and `<lastmod>` in **`website/public/sitemap.xml`**.
3. If featured on the resume, link its `caseStudySlug` and `repository` in **`website/data/resume.ts`**.

## 3. Architecture & Guardrails

- **Static export only:** `website/next.config.ts` uses `output: 'export'` for production builds (GitHub Pages). Do not introduce runtime server features (API routes, SSR-only headers/cookies, `next/image` optimization).
- **Theme CSS tokens (`website/app/globals.css`):** Keep `html:root` and `html[data-theme="light"]` **outside `@layer base`** so external/extension styles cannot override `--muted` or `--accent` (`#FF3D00`).
- **Custom cursor (`website/components/Cursor.tsx` & `globals.css`):** Never hide the native OS cursor unconditionally. Keep `cursor: none !important` scoped strictly to `html.custom-cursor-active:not(:has(.error-state))` and only activate on live `pointerType === 'mouse'` events at desktop widths (`>= 768px`, non-reduced-motion).
- **PR preview `basePath` contract:** Production builds run with `NEXT_PUBLIC_BASE_PATH=""`, while PR previews build with `NEXT_PUBLIC_BASE_PATH=/pr-preview/pr-<N>`. Prefix any raw `/...` asset paths (images, PDFs) with `withBasePath()` from `website/lib/basePath.ts`.
- **Resume dual-view contract:**
  - `website/components/ResumeDocument.tsx` renders the shared native themed resume sheet, used inside both `ResumeModalProvider.tsx` (seamless popup / mobile bottom-sheet triggered from `Navbar` and `About`) and `ResumeViewer.tsx` (standalone `/resume` page).
  - `website/components/ResumePrintSheet.tsx` renders the classic 1-page A4 **Merriweather** (`#2E3D50`) layout for `@media print` and headless Chrome PDF generation. Keep all views reading exclusively from `website/data/resume.ts`.

## 4. Required Verification Before Committing / Opening a PR

Run all four checks inside `website/`:

```bash
npm run lint
npm run build
npm run generate-resume-pdf -- --sync-public
node scripts/check-seo.mjs
```

All four must exit `0` (with a verified 1-page A4 `resume.pdf` and passing SEO/schema assertions).
