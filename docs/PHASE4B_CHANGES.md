# Phase 4 leftovers (branch `phase4b-leftovers`)

Date: 19 Dec 2026. Status: done locally and tested in a browser; see the pull request for CI.

## 1. What changed

| Item | What was done | Files |
|---|---|---|
| Home page on the server | The home content (hero, services, reels, membership, founder) is now loaded on the server and is in the HTML that search engines and slow phones receive. Refreshes every 30 s, so CMS edits show within about 30 s (before: instantly on each visit). If the server could not reach the API (for example during a build), the page falls back to the old browser-side loader, so it never sticks on the loading skeleton. | `app/(public)/page.tsx`, `components/home/HomeClient.tsx`, `lib/cms.ts` (`fetchGlobalCms`) |
| About page on the server | Same loader; the founder text is in the HTML. It has built-in default text if the API is unreachable. | `app/(public)/about/page.tsx` |
| Image loading | 40 images below the fold in 20 components now carry `loading="lazy" decoding="async"`, so the browser fetches them only when they are near the screen. Hero, navbar and admin images were left alone. | 20 files in `components/` |

## 2. Verified

- `tsc` pass, lint 0 errors, `next build` pass.
- Production server: the server-rendered Home HTML contains the CMS texts (hero, services, membership, founder); About contains the founder text.
- Browser check of the home page: hero renders with the video poster and cards, no console errors.

## 3. Problem found and fixed on the way

My first version rendered the Home hero as a permanent loading skeleton when the build could not reach the API (the hero treats "no data" as "still loading"). Found by looking at the page in a browser. Fixed with the `HomeClient` fallback above.

## 4. Decisions: not done

- **`<img>` to `next/image`:** the 73 images use CMS-provided URLs from unknown hosts and are sized by their parents with CSS. A blind conversion could break layouts, and `next/image` needs every host allowed in config. With lazy loading plus the earlier compression, the main cost is already removed. If you want this, convert one page at a time with a visual check.
- **Splitting the large files** (`BookingSlotsSection` 1,851 lines, `CoworkingCmsStudio` 1,793, `HomePageSettingsPanel` 1,591, `UnifiedDeskPanel` 1,456, and others over 1,000): these are the booking screen and the admin screens, with no browser tests covering them. A split changes no behaviour in theory, but I can't prove that without tests. Recommended order: add browser tests for the booking flow first, then split `BookingSlotsSection`.
- Testing note: running `next start` locally needs `JWT_SECRET`, `OTP_HMAC_SECRET`, `QR_HMAC_SECRET` set, because production mode refuses to start the API without them (Phase 1).
