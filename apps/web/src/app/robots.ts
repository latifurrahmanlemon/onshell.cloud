import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/site";

/** Authenticated surfaces — nothing to index, and no value in crawling them. */
const privatePaths = ["/console", "/admin", "/login", "/signup", "/invite", "/desktop/authorize", "/api/", "/gateway/"];

/** Public content is available to search and assistant crawlers; access rules are not authorization. */
const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
  "YouBot",
  "DuckAssistBot"
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: privatePaths
      },
      ...aiCrawlers.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: privatePaths
      }))
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl
  };
}
