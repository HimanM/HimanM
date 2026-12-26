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

## How the Resume & PDF Work

- **On screen (`/resume`):** [`components/ResumeViewer.tsx`](components/ResumeViewer.tsx) renders a native HTML resume styled in the website's `Syne` / `Inter` dark & light theme.
- **Print & Download PDF (`/resume.pdf`):** [`components/ResumePrintSheet.tsx`](components/ResumePrintSheet.tsx) renders the classic **1-page A4 Merriweather** layout from the exact same [`data/resume.ts`](data/resume.ts).
- **Automatic build in GitHub Actions:** Every push to `main` touching `website/**`, `profile.json`, or `certifications.json` runs `npm run build` followed by `npm run generate-resume-pdf`, which prints `out/resume.html` into `out/resume.pdf` using headless Chrome and fails the build if it ever spills past 1 page.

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
