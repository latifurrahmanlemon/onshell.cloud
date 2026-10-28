import { sitemapIndexXml, xmlResponse } from "../../lib/sitemaps";
export const dynamic = "force-dynamic";
export function GET() {
  return xmlResponse(sitemapIndexXml());
}
