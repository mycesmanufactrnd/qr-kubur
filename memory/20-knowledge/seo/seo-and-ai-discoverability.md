# SEO and AI-assistant discoverability

Learned 2026-12-09. The files that work together:

| File | Role |
|---|---|
| `public/sitemap.xml` | Public landing routes + burial-guide PDFs. Paths are case-sensitive route names. |
| `public/robots.txt` | One shared group for `*` and named AI bots; disallows admin and per-person pages. |
| `public/llms.txt`, `public/llms-full.txt` | Plain-text summaries for AI assistants. |
| `index.html` | Home meta, JSON-LD, and a static crawlable block inside `#root`. |
| `src/utils/seoConfig.js` + `src/components/SeoMeta.jsx` | Per-route title, description, canonical and og:* at runtime. |

Add a new public page to sitemap, `seoConfig.js` and, if it matters, `llms.txt` in the same change.

## Pitfalls

- **Live nginx serves `index.html` for every unknown path (status 200).** A canonical tag hard-coded
  in `index.html` therefore marked every page a duplicate of `/`. Canonical is set per route by
  `SeoMeta.jsx`, and only for routes listed in `seoConfig.js`. Real files in `public/` are served
  as-is. A folder path returns a 301 to a trailing slash, or a 403 when it has no index, so
  per-route `dist/<Route>/index.html` prerendering would add redirects.
- **Most AI crawlers (GPTBot, ClaudeBot, PerplexityBot, CCBot) don't run JS.** They only see the
  static block in `#root`, the JSON-LD and `llms.txt`. React's `createRoot().render()` replaces the
  block on mount. Keep it visible: hiding it with CSS would count as cloaking.
- **A `<style>` block in `index.html` breaks `vite build` on Windows** when the shell's drive letter is
  lower-case (`c:`), with the error "vite:html-inline-proxy … No matching HTML proxy module".
  Use inline `style=""` attributes instead.
- **The static block doubles as the loading splash** (2026-12-09): a full-height `<header>` with the
  logo inside a spinning ring (inline SVG animated with SMIL `<animateTransform>`, since `<style>`
  and CSS keyframes are off-limits here), matching `PageLoadingComponent`; the crawlable h1/text
  sits below it. `<body style="margin:0">` keeps the ring at the same spot as the React loader.
- **robots.txt:** a bot with its own named `User-agent` group ignores the `*` group. List all agents
  in one group so the Disallow rules apply to every bot.
- SEO titles are deliberately **not** passed through `translate()`. They are crawler metadata, so
  they must stay the same whatever language the visitor picked.
- `GraveDetails`, `DeadPersonDetails`, `DetailJenazah` and `FamilyTree` are disallowed in
  robots.txt and left out of the sitemap, because they show data about one person (see
  [[../../60-compliance/pdpa-malaysia|60-compliance/pdpa-malaysia.md]]).

Parent: [[index|seo/]].
