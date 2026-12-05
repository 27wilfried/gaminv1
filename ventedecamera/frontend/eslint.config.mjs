import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-gaming-check/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // LWS deployment build and package (npm run package:lws).
    ".next-lws/**",
    "deploy/**",
  ]),
]);

export default eslintConfig;
