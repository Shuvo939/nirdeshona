import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // One icon set for the whole site: import icons from "@/components/icons", not lucide-react.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/icons/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "lucide-react", message: 'Import icons from "@/components/icons" (the site icon set).' }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // A method body that build.mjs pastes into JSCPP, not a file of its own.
    "scripts/ict/jscpp-array-init.js",
  ]),
]);

export default eslintConfig;
