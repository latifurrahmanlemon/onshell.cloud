import { communitySitemapXml, xmlResponse } from "../../../lib/sitemaps";
import { publishedPosts } from "../../../lib/community";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return xmlResponse(communitySitemapXml(await publishedPosts()));
  } catch {
    return new Response(
      "Community sitemap is temporarily unavailable. Please retry.",
      {
        status: 503,
        headers: { "Cache-Control": "no-store", "Retry-After": "60" },
      },
    );
  }
}
