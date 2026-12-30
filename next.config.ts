import type { NextConfig } from "next";

const config: NextConfig = {
  // The embedded database is a local development tool: never bundle or ship it.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingExcludes: { "/**": ["node_modules/@electric-sql/**"] },
};

export default config;
