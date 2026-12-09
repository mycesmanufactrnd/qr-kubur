# 20-knowledge - Folder Index

What was **learned building and operating QubuR** — pitfalls, contracts and conventions that are not
obvious from the code alone, split by domain. Unlike `10-architecture/`, this folder grows lazily:
a subfolder appears the first time a real pitfall or convention is actually found.

- **[[frontend-conventions/index|frontend-conventions/]]** -> The mutation-hooks copy-paste template,
  the admin-page mobile (`useIsNarrow`) convention, and custom Radix dialog animations.
- **[[security/index|security/]]** -> Field-level encryption (`encryptField`/`decryptField`/
  `hashForSearch`), how to add it to a new PII column; public Google/Apple sign-in (one account
  per email, Delete Account).
- **[[dashboards/index|dashboards/]]** -> Parent-organisation Management Overview, and how the
  admin dashboard stats are (and aren't) scoped to child organisations.
- **[[payments/index|payments/]]** -> Billplz is the only payment gateway:
  callback/redirect flow, X-Signature, env vars.
- **[[seo/index|seo/]]** -> Sitemap, robots.txt, llms.txt and per-route meta: how search engines
  and AI assistants see this client-rendered SPA.
- **[[legacy/index|legacy/]]** -> What's actually dead vs. live between the original Base44 scaffold,
  the leftover Supabase CLI state, and the real JWT/tRPC system.

Parent: [[../index|memory root]].
