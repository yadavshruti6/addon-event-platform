import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents is intentionally OFF: this is a session-driven dashboard
  // app that reads the auth cookie on (almost) every page. The classic
  // dynamic-rendering model fits it better than the static-shell model,
  // which would force every authenticated section behind a <Suspense>
  // boundary. See docs/app/guides/authentication-with-cache-components.md.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
