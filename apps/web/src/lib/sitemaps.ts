import { publicPages } from "./seo";
import { absoluteUrl } from "./site";
import { xmlEscape, type CommunityPost } from "./community";
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
export const sitemapPaths = [
  "/sitemaps/pages.xml",
  "/sitemaps/community.xml",
] as const;
export function sitemapIndexXml() {
  return `${declaration}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapPaths.map((path) => `<sitemap><loc>${xmlEscape(absoluteUrl(path))}</loc></sitemap>`).join("")}</sitemapindex>`;
}
export function pagesSitemapXml() {
  return `${declaration}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${publicPages.map((page) => `<url><loc>${xmlEscape(absoluteUrl(page.path))}</loc></url>`).join("")}</urlset>`;
}
export function communitySitemapXml(posts: CommunityPost[]) {
  return `${declaration}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${posts
    .map((post) => {
      const url = absoluteUrl(`/community/${post.slug}`);
      return `<url><loc>${xmlEscape(url)}</loc><lastmod>${xmlEscape(post.modifiedAt)}</lastmod><image:image><image:loc>${xmlEscape(`${url}/image`)}</image:loc></image:image></url>`;
    })
    .join("")}</urlset>`;
}
export function xmlResponse(body: string) {
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
