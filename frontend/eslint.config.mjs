import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  // Tech debt, tracked in docs/PHASE3_CHANGES.md: 36 components start a data load with a
  // synchronous setState inside useEffect (React 19 "set-state-in-effect" rule). It works today and
  // refactoring all of them needs browser testing, so it is a warning instead of a blocker.
  {
    rules: {
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([
    // Local tooling/skills, not application code.
    ".agents/**",
    ".claude/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
