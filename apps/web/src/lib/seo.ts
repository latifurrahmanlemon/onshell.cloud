import type { Metadata } from "next";
import { absoluteUrl, site } from "./site";

/** Canonical public routes, reused by metadata, XML and the human-readable sitemap. */
export const publicPages = [
  {
    path: "/",
    title: "Browser SSH Client & Desktop Terminal for Teams",
    description:
      "Manage SSH hosts, SFTP files, credentials, snippets and server workflows with Onshell. Use a browser terminal or the desktop app for direct SSH.",
    group: "Product",
  },
  {
    path: "/browser-ssh-client",
    title: "Browser SSH Client — Online Terminal for Teams",
    description:
      "Open SSH terminals in your browser with saved hosts, SFTP file access and an encrypted credential vault. Learn how Onshell's web SSH gateway works.",
    group: "Product",
  },
  {
    path: "/desktop",
    title: "SSH Client for Windows, macOS & Linux — Onshell Desktop",
    description:
      "Download an open-source SSH and SFTP client with local shells, saved offline hosts and direct connections. Sync workspace changes when the API returns.",
    group: "Product",
  },
  {
    path: "/download",
    title: "Download Onshell Desktop & Agent for Windows, Mac & Linux",
    description:
      "Get Onshell Desktop for direct SSH, SFTP and local terminals on Windows, macOS or Linux, or download the optional agent for enrolled computers.",
    group: "Product",
  },
  {
    path: "/security",
    title: "SSH Security, Credential Encryption & Team Access",
    description:
      "Understand Onshell's encrypted SSH vault, two-factor sign-in, per-host access, session records and the trust boundaries of browser and desktop connections.",
    group: "Product",
  },
  {
    path: "/community",
    title: "SSH Guides, SFTP Tutorials & DevOps Workflows",
    description:
      "Practical Onshell guides for SSH troubleshooting, SFTP transfers, offline desktop access, notebooks, snippets and team server management.",
    group: "Learn",
  },
  {
    path: "/features/sftp",
    title: "SFTP File Manager for Browser & Desktop",
    description:
      "Browse, upload, download and edit remote files with Onshell's SFTP client. Keep file access alongside saved SSH hosts and terminal sessions.",
    group: "Features",
  },
  {
    path: "/features/ssh-vault",
    title: "SSH Credential Vault for Keys & Passwords",
    description:
      "Manage SSH keys and passwords in Onshell's encrypted credential vault. Attach credentials to hosts and understand browser and offline desktop access.",
    group: "Features",
  },
  {
    path: "/features/notebook",
    title: "DevOps Notebook with Note Version History",
    description:
      "Keep private server notes beside your terminals. Pin, color, archive and restore Onshell notebook entries, and inspect their saved version history.",
    group: "Features",
  },
  {
    path: "/features/snippets",
    title: "SSH Command Snippets & Reusable Server Runbooks",
    description:
      "Organize personal, team and host command snippets in Onshell. Set a useful order, review commands and send them to the intended terminal.",
    group: "Features",
  },
  {
    path: "/features/team-access",
    title: "Team SSH Access & Per-Host Permissions",
    description:
      "Organize team server access with workspace roles, host permissions, enrolled devices and session records. Plan onboarding, review and offboarding.",
    group: "Features",
  },
  {
    path: "/features/self-hosting",
    title: "Self-Hosted SSH Manager for Browser & Desktop",
    description:
      "Run the Onshell web, API and gateway on your infrastructure. Plan database backups, TLS, desktop connectivity and updates using the deployment guides.",
    group: "Features",
  },
  {
    path: "/contact",
    title: "Contact Onshell Support, Sales & Security",
    description:
      "Contact Onshell about SSH access, desktop setup, self-hosted deployments, account questions or security reports. Choose the right team for your request.",
    group: "Company",
  },
  {
    path: "/donate",
    title: "Support Onshell Open-Source Development",
    description:
      "Support Onshell's open-source SSH, SFTP, desktop and server workflow tools with a one-time contribution. Review the donation details before paying.",
    group: "Company",
  },
  {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "Read how Holy LLC handles account data, server access records, payments and support information when operating Onshell.cloud.",
    group: "Legal",
  },
  {
    path: "/terms",
    title: "Terms of Service",
    description:
      "Read the terms for using Onshell.cloud, including accounts, authorized server access, payments and responsibilities when using the service.",
    group: "Legal",
  },
  {
    path: "/refund-policy",
    title: "Refund Policy",
    description:
      "Review Onshell.cloud's refund policy for purchases and contributions, and learn how to contact support about a payment to Holy LLC.",
    group: "Legal",
  },
  {
    path: "/sitemap",
    title: "Site Map — Onshell Pages, Features & Guides",
    description:
      "Explore Onshell's product pages, SSH and SFTP features, desktop downloads, community guides and support resources in one accessible site map.",
    group: "Learn",
  },
] as const;
export function publicMetadata(path: string): Metadata {
  const page = publicPages.find((page) => page.path === path);
  if (!page) throw new Error(`Missing public SEO metadata for ${path}`);
  const title = `${page.title} | Onshell`;
  return {
    title: { absolute: title },
    description: page.description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: {
      type: "website",
      url: absoluteUrl(path),
      siteName: site.name,
      title,
      description: page.description,
      locale: "en_US",
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: "Onshell SSH and server workspace",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: page.description,
      images: [absoluteUrl("/opengraph-image")],
    },
  };
}
export function privateMetadata(title: string): Metadata {
  return {
    title: { absolute: `${title} | Onshell` },
    description: "Onshell account workspace.",
    alternates: { canonical: null },
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false, noimageindex: true },
    },
    referrer: "no-referrer",
  };
}
