import { privateMetadata } from "../../../lib/seo";
import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * Never indexed. The page is only meaningful to one person for five minutes, and
 * a search result for "approve onshell desktop" is a ready-made phishing prop.
 */
export const metadata: Metadata = privateMetadata("Approve desktop sign-in");

export default function DesktopAuthorizeLayout({ children }: { children: ReactNode }) {
  return children;
}
