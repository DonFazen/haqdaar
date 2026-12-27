import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole app is plain files in `out/`, so any static host can serve it.
  output: "export",
  // `/ur-IN/questions/` becomes `ur-IN/questions/index.html`, which every static host can open
  // directly or after a refresh.
  trailingSlash: true,
  // Set when the site lives below the root of its domain, such as `/haqdaar` on GitHub Pages.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  experimental: {
    // Without this, `next dev` appends upgrade instructions for coding agents to AGENTS.md and
    // leaves every contributor with an uncommitted change.
    agentUpgrade: false,
    // There are two root layouts, so the 404 page has to bring its own. See
    // `app/global-not-found.tsx`.
    globalNotFound: true,
  },
};

export default nextConfig;
