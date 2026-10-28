import Link from "next/link";
import { PageHero, PublicShell } from "../../components/public-shell";
import { publicMetadata, publicPages } from "../../lib/seo";
import { articleDate, publishedPosts } from "../../lib/community";
import "../home.css";
import "../community/community.css";
export const dynamic = "force-dynamic";
export const metadata = publicMetadata("/sitemap");
export default async function SiteMap() {
  // The product directory remains useful during a temporary API outage.
  const result = await publishedPosts()
    .then((posts) => ({ posts, unavailable: false }))
    .catch(() => ({ posts: [], unavailable: true }));
  return (
    <PublicShell>
      <PageHero
        eyebrow="EXPLORE ONSHELL"
        title="Find your next step."
        lead="A directory of our product pages, features, guides and support resources."
      />
      <div className="community">
        <section className="community-library">
          <h2>Pages and features</h2>
          <div className="community-grid">
            {["Product", "Features", "Learn", "Company", "Legal"].map(
              (group) => (
                <section className="community-card" key={group}>
                  <h3>{group}</h3>
                  <ul>
                    {publicPages
                      .filter((page) => page.group === group)
                      .map((page) => (
                        <li style={{ marginTop: 12 }} key={page.path}>
                          <Link href={page.path}>{page.title}</Link>
                        </li>
                      ))}
                  </ul>
                </section>
              ),
            )}
          </div>
        </section>
        <section className="community-library">
          <h2>Published guides</h2>
          {result.unavailable ? (
            <p>
              Guide listings are temporarily unavailable.{" "}
              <Link href="/community">Try the Community page</Link>.
            </p>
          ) : !result.posts.length ? (
            <p>New guides will appear here when published.</p>
          ) : (
            <ul>
              {result.posts.map((post) => (
                <li key={post.slug} style={{ marginBottom: 16 }}>
                  <Link href={`/community/${post.slug}`}>{post.title}</Link>
                  <div className="community-meta">
                    {post.category} · {articleDate(post.publishedAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="community-library">
          <h2>Feeds and crawl resources</h2>
          <p>
            <a href="/sitemap.xml">XML sitemap index</a> ·{" "}
            <a href="/sitemaps/pages.xml">Public pages sitemap</a> ·{" "}
            <a href="/sitemaps/community.xml">Published guides sitemap</a> ·{" "}
            <a href="/community/feed.xml">RSS feed</a> ·{" "}
            <a href="/llms.txt">Product summary</a>
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
