# aarosnid.github.io

Aaron Snider's portfolio. Built with [Eleventy](https://www.11ty.dev/) and
deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to
`main`. The built output (`_site/`) is never committed.

## Local development

Requires Node 20 or newer.

```sh
npm install      # once
npm start        # dev server with live reload at http://localhost:8080
npm run build    # production build into _site/
```

## Layout

```
_data/site.js                  site-wide values: URL, name, links, share image
_data/projects.js              reads projects/manifest.json + each project.json
_includes/layouts/base.njk     every page: <head> metadata, terminal header/nav, boot script
_includes/layouts/project.njk  project pages: title, meta line, hero image, GitHub link
index.html                     home page content
projects/index.njk             projects listing (generated from the manifest)
projects/manifest.json         which projects are listed, and in what order
projects/<slug>/project.json   a project's title, tagline, status, images, GitHub URL
projects/<slug>/index.html     a project's article body only
projects/<slug>/assets/        that project's images and optional css/page.css
assets/css/                    theme.css (shared) + home/listing/project styles
assets/js/boot.js              boot sequence and page-transition animation
assets/fonts/                  JetBrains Mono (OFL, see OFL.txt)
r/index.html, r/redirects.json URL redirector (?id=...), copied unchanged
r/mobile-landing/              business card QR landing page (noindex, not linked from the site)
redirects.njk                  forwards old URLs that moved (e.g. /mobile_landing/)
```

## Adding a project

1. Create `projects/<slug>/` (lowercase, hyphens) with:
   - `project.json`: copy an existing one; `slug` must match the folder name.
   - `index.html`: the article body only. Start it with an empty front matter
     block (`---` / `---`), or list extra stylesheets there under `styles:`.
   - `assets/images/`: source images at full size, lowercase-hyphenated names.
2. Add `{ "slug": "<slug>" }` to `projects/manifest.json`.

The listing entry, header, nav, page title and share-preview tags are
generated from `project.json`.

## Images

Write plain `<img src="assets/images/photo.jpg" alt="...">` tags. The build
converts each into a `<picture>` with AVIF/WebP/original-format versions at
480/960/1400px wide, adds `width`/`height` (so the page doesn't jump while
images load), `loading="lazy"` and `decoding="async"`.

Per-image overrides on the tag:

- `loading="eager" fetchpriority="high"` for images visible without scrolling
  (the project hero image already gets this).
- `sizes="..."` for images narrower than the text column (gallery images use
  `(min-width: 760px) 332px, calc(100vw - 2rem)`).
- `eleventy:widths="140,280"` for custom output widths.

A missing image file fails the build rather than shipping a broken page.
