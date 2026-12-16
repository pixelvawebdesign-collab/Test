const isGitHubPages = process.env.GITHUB_ACTIONS === "true";

/** @type {import("next").NextConfig} */
const basePath = isGitHubPages ? "/Test" : "";

const nextConfig = {
  output: "export",
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: { unoptimized: true },
  ...(isGitHubPages ? { basePath, assetPrefix: `${basePath}/` } : {}),
};

export default nextConfig;
