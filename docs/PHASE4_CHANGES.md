# Phase 4: performance and SEO (branch `phase4-performance`)

Date: 19 Dec 2026. Status: done locally and tested; see the pull request for CI.

## 1. What changed

| Item | Before | After | Where |
|---|---|---|---|
| Fonts | A render-blocking stylesheet from Google Fonts on every page. | `next/font`: fonts are downloaded at build time and served from our own domain (`display: swap`). No request to Google. | `app/layout.tsx`, `globals.css` |
| Media weight | 242 MB tracked in `public/` (single images up to 9 MB, videos up to 12 MB). | **74 MB** (-168 MB). Images capped at 1920 px wide and re-encoded; videos re-encoded to 720p H.264. Same file names and formats, so every link (including links stored in the CMS database) still works. Transparency kept on mascots. A before/after check of a turf photo and a mascot looked identical. | `public/**`, `scripts/optimize-media.mjs` |
| Page titles and descriptions | Only the home and turf pages had them. | Title template ("Pool | Porunai Club"), description, Open Graph and Twitter tags; pages for pool, coworking, banquet, cafe, passes, about. | `app/layout.tsx`, page files, `about/layout.tsx` |
| Private pages | Indexable. | `noindex` on admin, login and my-bookings. | `admin/layout.tsx`, `login/layout.tsx`, `my-bookings/layout.tsx` |
| Search engines | No `robots.txt` or sitemap. | `/robots.txt` (blocks admin, api, login, my-bookings) and `/sitemap.xml` (8 public pages). | `app/robots.ts`, `app/sitemap.ts` |
| Theme colour | none | Browser theme colour set. | `app/layout.tsx` |

## 2. Re-running the media tool

`node frontend/scripts/optimize-media.mjs --dry` reports; without `--dry` it shrinks only files that are still large and saves at least 15%. Needs ffmpeg for videos. Run it after adding new images or videos. Originals remain in git history (`git checkout <old commit> -- frontend/public`).

## 3. Settings to know

`NEXT_PUBLIC_SITE_URL` (for example `https://www.example.com`): the public address used in the sitemap, robots and share tags. On Vercel it is taken from the production URL automatically; **on a private server set it**, otherwise the sitemap lists `http://localhost:3000`.

## 4. Errors and fixes

| # | Problem | Cause | Fix |
|---|---|---|---|
| E1 | The media tool printed "unknown error" while saving about 30 files. | On Windows, `sharp` keeps a file locked when it is opened by path. | The tool reads each image into memory first and turns sharp's cache off; writes also retry. |
| E2 | My first scan said one image had no alt text. | The regex missed `alt={step.alt}` on a later line. | False alarm; nothing to fix. |

## 5. Tests

- `tsc` backend and frontend pass; lint 0 errors; `next build` passes.
- Production server check: titles per page, `noindex` on my-bookings, `robots.txt`, `sitemap.xml` all correct; no request to Google Fonts in the HTML.

## 6. Not done

- **`<img>` to `next/image` (73 places):** images come from the CMS with unknown hosts, so each needs a size and a host allow-list; best done page by page with a browser check.
- **Home and About pages still load their data in the browser** (they are client components), so search engines see little text on them. Moving that to the server is the next SEO gain.
- **Splitting the 1,500 to 2,000 line files** and the content fixes from the audit: behaviour-neutral but a large diff; better as separate small pull requests.
- No Lighthouse score was measured (no deployed URL to test).
