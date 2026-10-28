import { publicMetadata } from "../lib/seo";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DM_Sans, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { AiChatWidget } from "../components/ai-chat-widget";
import { VisitTracker } from "../components/visit-tracker";
import { site, siteUrl } from "../lib/site";
import { themeBootstrapScript } from "./theme";
import "./globals.css";

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
});

const sansFont = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  ...publicMetadata("/"),
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
  metadataBase: new URL(siteUrl),
  applicationName: "Onshell",
  authors: [{ name: site.legalName }],
  creator: site.legalName,
  publisher: site.legalName,
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Onshell",
  },
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0b12" },
    { media: "(prefers-color-scheme: light)", color: "#f6f5ff" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        {/* Warm up the API origin so the first session/config fetch is not
            waiting on DNS and TLS. */}
        <link href="https://challenges.cloudflare.com" rel="preconnect" />
        <link
          href="/llms.txt"
          rel="alternate"
          title="LLM-friendly site summary"
          type="text/plain"
        />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        <VisitTracker />
        {children}
        {/* Mounted at the root so the assistant is reachable from the marketing
            pages, the auth screens, and the console alike. It renders nothing
            until an admin enables the assistant. */}
        <AiChatWidget />
      </body>
    </html>
  );
}
