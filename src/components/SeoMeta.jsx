import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { DEFAULT_SEO, ROUTE_SEO, SITE_URL } from "@/utils/seoConfig";

// Keeps <title>, meta description, canonical and og:* in step with the current route, so each
// URL in public/sitemap.xml is indexed as its own page instead of a copy of the home page.
// Googlebot/Bingbot render JavaScript and read these; non-JS (AI) crawlers read the static
// defaults in index.html and public/llms.txt instead.

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

export default function SeoMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const route = ROUTE_SEO[pathname];
    const { title, description } = route ?? DEFAULT_SEO;
    // Only known public routes get a canonical; query strings are never part of it.
    const canonical = route ? `${SITE_URL}${pathname === "/" ? "/" : pathname}` : null;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setCanonical(canonical);
    if (canonical) setMeta("property", "og:url", canonical);
    else document.head.querySelector('meta[property="og:url"]')?.remove();
  }, [pathname]);

  return null;
}
