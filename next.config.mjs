const isGitHubPages = process.env.GITHUB_ACTIONS === "true";

/** @type {import("next").NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(isGitHubPages ? { basePath: "/Test", assetPrefix: "/Test/" } : {}),
};

export default nextConfig;
