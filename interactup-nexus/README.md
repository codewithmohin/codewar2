# InteractUp - redesign v3

Vite + React 19 + Tailwind 4 single-page redesign of interactup.in, tuned for
responsiveness, Core Web Vitals, SEO and AI-SEO (GEO/AEO).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build

```bash
npm run build    # tsc check + vite build + SSG prerender into dist/index.html
npm run preview  # serve the production build locally
```

`npm run build` prerenders the whole page into static HTML, so the initial
document already contains every heading, paragraph and link (good for crawlers
and answer engines). The React app then hydrates that markup.

## What is in v3

Responsiveness and UI states
- Zero horizontal overflow from 320px to 1920px+ (verified in the build test).
- Fluid type via clamp(), 16px body base, balanced heading wrapping.
- 44px minimum tap targets, mobile menu locks scroll and closes on Escape.
- Loading skeletons on gallery posters, empty states on both filters,
  visible :focus-visible rings, WCAG AA contrast (coral text darkened on
  light sections), alt text on every meaningful image, reduced-motion support.

Speed
- LCP element is the hero text (no hero image dependency).
- Every image carries explicit width/height (no layout shift), lazy loading
  below the fold, async decoding, and WebP throughout.
- Vendor code split: react and motion load as separate chunks.
- Fonts are self-hosted (latin woff2, preloaded, display=swap).
- public/_headers ships immutable caching for fingerprinted /assets (Netlify).

SEO and AI-SEO
- Unique title (~55 chars) and meta description, canonical, Open Graph and
  X cards with a 1200x630 og-cover.png, theme-color, robots meta.
- robots.txt allows Google, Bing and the major AI crawlers, with sitemap.
- sitemap.xml, llms.txt with a concise site summary and key links.
- JSON-LD: Organization, WebSite, BreadcrumbList and FAQPage matching the visible FAQ section.
- One H1, logical H2/H3 hierarchy, semantic landmarks, answer-first FAQ copy
  (GEO/AEO), scannable lists and a program comparison table.

## After deploy (one-time steps on the live domain)

These need the live site and cannot be done in the codebase:

1. HTTPS: enforce the 301 http -> https redirect at the host (Netlify/Vercel
   do this automatically on their domains).
2. Google Search Console: verify the domain, submit sitemap.xml, confirm 0
   indexing errors and a green Core Web Vitals report.
3. Bing Webmaster Tools: verify and submit the same sitemap.
4. PageSpeed Insights: run the live URL, target Performance 90+,
   LCP < 2.5s, INP < 200ms, CLS < 0.1.
5. Rich Results Test: paste the live URL, confirm the FAQ and Organization
   structured data show 0 errors.
6. OpenGraph.xyz or X Card Validator: check the 1200x630 preview renders.

If the final domain is not www.interactup.in, search-and-replace
`https://www.interactup.in/` in index.html, public/robots.txt,
public/sitemap.xml and public/llms.txt.
