import type { ReactNode } from "react";
import SiteLayout, { siteMetadata } from "@/app/SiteLayout";

export { viewport } from "@/app/SiteLayout";

/** The picker shows all thirteen languages at once, so it is announced as English. */
const LANG_CODE = "en-IN";

export const metadata = siteMetadata(LANG_CODE);

export default function HomeLayout({ children }: { children: ReactNode }) {
  return <SiteLayout langCode={LANG_CODE}>{children}</SiteLayout>;
}
