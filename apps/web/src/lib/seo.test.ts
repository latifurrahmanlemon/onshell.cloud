import { afterEach, expect, it, vi } from "vitest";
import { publicPages, publicMetadata, privateMetadata } from "./seo";
import { features } from "./features";
import { GET as index } from "../app/sitemap.xml/route";
import { GET as pages } from "../app/sitemaps/pages.xml/route";
import { GET as community } from "../app/sitemaps/community.xml/route";
import robots from "../app/robots";

afterEach(() => vi.unstubAllGlobals());
it("defines unique canonical metadata for every public route and feature", () => {
  expect(new Set(publicPages.map((p) => p.path)).size).toBe(publicPages.length);
  expect(new Set(publicPages.map((p) => p.description)).size).toBe(
    publicPages.length,
  );
  for (const p of publicPages) {
    const meta = publicMetadata(p.path);
    expect(meta.alternates?.canonical).toBe(`https://onshell.cloud${p.path}`);
    expect(meta.description?.length).toBeLessThan(201);
    expect(
      meta.openGraph && "url" in meta.openGraph && meta.openGraph.url,
    ).toBe(meta.alternates?.canonical);
  }
  for (const f of features)
    expect(publicPages.some((p) => p.path === `/features/${f.slug}`)).toBe(
      true,
    );
});
it("does not give private account pages a home canonical or indexing permission", () => {
  const meta = privateMetadata("Console");
  expect(meta.alternates?.canonical).toBeNull();
  expect(meta.robots).toMatchObject({
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  });
});
it("serves the index and static page sitemap without depending on the API", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const xml = await index().text();
  expect(xml).toContain("<sitemapindex");
  expect(xml).toContain("/sitemaps/community.xml");
  const staticXml = await pages().text();
  expect(staticXml.match(/<url>/g)).toHaveLength(publicPages.length);
  expect(staticXml).toContain("/features/notebook");
  expect(staticXml).not.toContain("/admin");
  expect(staticXml).not.toContain("/console");
  expect(staticXml).not.toContain("<lastmod>");
  expect(fetcher).not.toHaveBeenCalled();
  expect(robots().sitemap).toBe("https://onshell.cloud/sitemap.xml");
});
it("returns a retryable unavailable sitemap instead of silently reporting zero articles", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("unavailable", { status: 503 })),
  );
  const response = await community();
  expect(response.status).toBe(503);
  expect(response.headers.get("retry-after")).toBe("60");
  expect(response.headers.get("cache-control")).toBe("no-store");
});
it("includes API-published URLs, real modification dates and share images", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          JSON.stringify([
            { slug: "published-guide", modifiedAt: "2026-10-28T03:00:00Z" },
          ]),
        ),
    ),
  );
  const xml = await (await community()).text();
  expect(xml).toContain("<lastmod>2026-10-28T03:00:00Z</lastmod>");
  expect(xml).toContain("published-guide/image</image:loc>");
  expect(xml).not.toContain("draft");
});
