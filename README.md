# Post-production specialist portfolio

A lean portfolio site for a video editor, built with Astro and Tailwind CSS. Projects live as Markdown files in a Content Collection and deploy as a static site to GitHub Pages.

Pattern inspired by [r66ff.github.io](https://github.com/r66ff/r66ff.github.io).

## Tech stack

- **[Astro](https://astro.build/) 7** — static site generation
- **[Tailwind CSS](https://tailwindcss.com/) 4** — via `@tailwindcss/vite`
- **Markdown** — Content Collections for project pages
- **GitHub Pages** — CI deploy with Actions

## Prerequisites

- [Node.js](https://nodejs.org/) **22.23+** (see `.nvmrc`)
- npm (comes with Node.js)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:4321](http://localhost:4321).

```bash
npm run build    # astro check && astro build → dist/
npm run preview  # preview the production build
```

## Project structure

```
/
├── .github/workflows/deploy.yml   # GitHub Pages deploy
├── public/
│   ├── .nojekyll
│   └── favicon.svg
├── src/
│   ├── components/                # Header, Footer, ProjectCard, ThemeToggle
│   ├── content/
│   │   ├── pages/home.md          # Homepage copy (hero, about, contact)
│   │   └── projects/              # Project markdown files
│   ├── content.config.ts          # Collection schema (Astro 7)
│   ├── layouts/BaseLayout.astro
│   ├── lib/video.ts               # YouTube / Vimeo embed helper
│   ├── pages/
│   │   ├── index.astro
│   │   └── projects/[slug].astro
│   └── styles/global.css          # Tailwind 4 + @theme
├── astro.config.mjs
└── package.json
```

## Editing homepage copy

Update [`src/content/pages/home.md`](src/content/pages/home.md):

- **Frontmatter** — page title, hero heading/tagline/CTA, Cloudinary `heroImagePublicId` / `heroImageVersion` / `heroImageAlt`, section headings, contact email, resume link
- **Body** — About section (Markdown paragraphs)

Cloudinary images (hero, homepage work cards, and project banners) are delivered with **signed URLs** generated at build time: explicit `f_webp` / `f_jpg` (not `f_auto`, which can resolve to AVIF and break strict-mode signing), responsive `srcset`, and quality tuned by surface — **`q_auto:best`** on the homepage, **`q_auto`** on project detail banners. With Strict transformations enabled, unsigned transform URLs return `401` unless the browser `Referer` matches an allowed domain (often missing locally or with privacy tools).

1. Copy [`.env.example`](.env.example) to `.env` and set `CLOUDINARY_API_SECRET` (Cloudinary Dashboard → Settings → API Keys).
2. For GitHub Pages deploys, add a repository secret named `CLOUDINARY_API_SECRET` (Settings → Secrets and variables → Actions). The [deploy workflow](.github/workflows/deploy.yml) passes it into `npm run build`.

Project frontmatter may keep absolute Cloudinary delivery URLs; the build parses `publicId` / version and rewrites them into optimized signed transforms.

## Adding a project

1. Create a Markdown file in `src/content/projects/`:

```markdown
---
title: "Project Title"
description: "Short description of the edit"
tags: ["Commercial", "Premiere Pro"]
date: 2025-06-01
featured: true
client: "Client Name"
role: "Editor"
video: "https://www.youtube.com/watch?v=..."
image: "/img/thumbnail.jpg"
banner: "/img/banner.jpg"
---

## Project overview

Your write-up in Markdown...
```

2. Put images under `public/img/` (create the folder as needed).
3. The project appears on the homepage and at `/projects/<filename>`.

### Frontmatter

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | Project title |
| `description` | string | Yes | Short summary |
| `tags` | string[] | Yes | Genre / tool tags |
| `date` | date | Yes | `YYYY-MM-DD` |
| `featured` | boolean | No | Default `false` |
| `client` | string | No | Client name |
| `role` | string | No | Your role on the piece |
| `video` | URL | No | YouTube or Vimeo watch URL (supports `watch?v=`, `youtu.be`, and `/shorts/`) |
| `videoLayout` | `landscape` \| `portrait` | No | Embed aspect on the project page; defaults from URL (`/shorts/` → portrait) |
| `image` | string | No | Card thumbnail path |
| `banner` | string | No | Detail page banner path (skipped when `video` is set; YouTube click-to-play facade is used instead) |

Project detail pages load a YouTube **thumbnail + play button** first; the iframe mounts only after the visitor clicks play (with `autoplay` + `playsinline` for mobile). Facades prefer the official custom thumb (`maxresdefault.jpg`) with a fallback chain (`hq720` → `oar2` for portrait → `sd`/`hq`).

## Deployment (GitHub Pages)

1. Push to `main`.
2. In the repo: **Settings → Pages → Source → GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds with Node 22 and publishes `dist/`.

Site URL: `https://h-a-m-a.github.io`

## License

Content and branding are yours to replace. Scaffold code may be reused freely for this portfolio.
