# Website (`himanm.com`)

Personal portfolio and native resume site built with **Next.js 15 (static export)**, **React 19**, **Tailwind CSS v4**, and deployed to GitHub Pages via [`.github/workflows/deploy-website.yml`](../.github/workflows/deploy-website.yml).

> For AI coding agents making edits in this repository, see [`../AGENTS.md`](../AGENTS.md).

---

## Where to Edit Content

| What you want to change | File to edit | Notes |
|---|---|---|
| **Profile, bio, links, education, flat skills** | [`../profile.json`](../profile.json) | Edit the **root** file (auto-synced to `website/data/profile.json` on dev/build). |
| **Homepage certifications & SEO schema** | [`../certifications.json`](../certifications.json) | Edit the **root** file (auto-synced to `website/data/certifications.json`). |
| **Resume page (`/resume`) & downloadable PDF (`/resume.pdf`)** | [`data/resume.ts`](data/resume.ts) | Single source of truth for both the themed web resume and the 1-page A4 Merriweather PDF. |
| **Portfolio projects & case studies** | [`data/projects.ts`](data/projects.ts) + `content/projects/<slug>.tsx` | Also register new slugs in [`content/projects/index.ts`](content/projects/index.ts) and [`public/sitemap.xml`](public/sitemap.xml). |
| **Sitemap / SEO dates** | [`public/sitemap.xml`](public/sitemap.xml) | Add any new route and bump `<lastmod>` on significant updates. |

---

## How the Resume, PDF & PR Previews Work

- **Seamless popup + standalone route:** Clicking **Resume** in the navbar (or **View Resume** in About) opens [`components/ResumeModalProvider.tsx`](components/ResumeModalProvider.tsx) over the current page (bottom-sheet drawer on mobile, centered modal on desktop), while `/resume` remains a full standalone permalink. Both render [`components/ResumeDocument.tsx`](components/ResumeDocument.tsx) from [`data/resume.ts`](data/resume.ts).
- **Print & Download PDF (`/resume.pdf`):** [`components/ResumePrintSheet.tsx`](components/ResumePrintSheet.tsx) renders the classic **1-page A4 Merriweather** layout from the exact same [`data/resume.ts`](data/resume.ts).
- **Automatic GitHub Actions deploys & PR previews:**
  - Pushing to `main` runs [`.github/workflows/deploy-website.yml`](../.github/workflows/deploy-website.yml) (`build`, `generate-resume-pdf`, `check-seo.mjs`, deploy to GitHub Pages).
  - Opening or updating a PR runs [`.github/workflows/pr-preview.yml`](../.github/workflows/pr-preview.yml) + [`.github/workflows/deploy-pr-preview.yml`](../.github/workflows/deploy-pr-preview.yml) to publish a live `noindex` preview at `https://www.himanm.com/pr-preview/pr-<number>/` (plus `resume.pdf`), comment the preview URLs on the PR, and clean it up automatically on merge/close.

---

## Common Commands

Run from inside `website/`:

```bash
# Start local dev server (auto-syncs root profile.json & certifications.json)
npm run dev

# Build static export into website/out/
npm run build

# Regenerate out/resume.pdf and sync it into public/resume.pdf for local dev
npm run generate-resume-pdf -- --sync-public

# Run ESLint and SEO/schema verification
npm run lint
node scripts/check-seo.mjs
```
