import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero, PublicShell } from "../../../components/public-shell";
import { features } from "../../../lib/features";
import { publicMetadata } from "../../../lib/seo";
import { absoluteUrl, site } from "../../../lib/site";
import { safeJsonLd } from "../../../lib/community";
import "../../home.css";
import "../../browser-ssh-client/pillar.css";
import "../../community/community.css";
export function generateStaticParams() {
  return features.map((feature) => ({ feature: feature.slug }));
}
export const dynamicParams = false;
type Props = { params: Promise<{ feature: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { feature: slug } = await params;
  const feature = features.find((f) => f.slug === slug);
  if (!feature) notFound();
  return publicMetadata(`/features/${feature.slug}`);
}
export default async function FeaturePage({ params }: Props) {
  const { feature: slug } = await params;
  const feature = features.find((f) => f.slug === slug);
  if (!feature) notFound();
  const url = absoluteUrl(`/features/${slug}`);
  return (
    <PublicShell>
      <PageHero
        eyebrow="THE ONSHELL WORKSPACE"
        title={feature.name}
        lead={feature.lead}
        primaryCta={{ href: "/signup", label: "Open your workspace" }}
        secondaryCta={{ href: "/download", label: "Get the desktop app" }}
      />
      <div className="community">
        <article
          className="community-prose"
          style={{ maxWidth: 780, margin: "0 auto 64px" }}
        >
          {feature.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.text}</p>
            </section>
          ))}
          <div className="community-article-cta">
            <h2>Learn the workflow.</h2>
            <p>Read practical guides or ask us about your setup.</p>
            <div className="community-actions">
              <Link
                className="community-button"
                href={`/community?category=${encodeURIComponent(feature.category)}`}
              >
                Explore related guides
              </Link>
              <Link href="/contact">Ask a question</Link>
            </div>
          </div>
        </article>
        <section className="community-related">
          <h2>Explore the workspace</h2>
          <div className="community-grid">
            {features
              .filter((f) => f.slug !== slug)
              .map((f) => (
                <article className="community-card" key={f.slug}>
                  <h3>
                    <Link href={`/features/${f.slug}`}>{f.name}</Link>
                  </h3>
                  <p>{f.lead}</p>
                </article>
              ))}
          </div>
        </section>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd([
              {
                "@context": "https://schema.org",
                "@type": "WebPage",
                name: feature.name,
                description: feature.lead,
                url,
                isPartOf: { "@id": `${site.url}/#website` },
                about: { "@id": `${site.url}/#software` },
              },
              {
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: site.url,
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: feature.name,
                    item: url,
                  },
                ],
              },
            ]),
          }}
        />
      </div>
    </PublicShell>
  );
}
