import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/",
    "public/sw*",
    "public/swe-worker*",
    "vendor/",
    "swatscraper/",
    "next-env.d.ts",
  ]),
]);
