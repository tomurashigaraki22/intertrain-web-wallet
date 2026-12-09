import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const SOURCE = ["app", "components", "features", "api", "hooks", "lib", "config"];
const SOURCE_FILES = SOURCE.map((dir) => `${dir}/**/*.{ts,tsx,js,jsx}`);
const DESIGN_SYSTEM_FILES = ["lib/utils.ts", "lib/motion-tokens.ts", "lib/breakpoints.ts"];
const LEGACY = [
  "app/wallet/page.jsx",
  "app/wallet/AddWsk.jsx",
  "app/wallet/Bills.jsx",
  "app/wallet/BuyNaira.jsx",
  "app/wallet/Launch.jsx",
  "app/wallet/P2P.jsx",
  "app/wallet/Sell.jsx",
];
const MOCK_IMPORTS = {
  group: ["**/api/mock", "**/api/mock.*", "**/api/fixtures", "**/api/fixtures.*"],
  message: "Only a feature's api/index.js and tests import mocks.",
};
const SDK_IMPORTS = {
  group: ["@intertrain-network/*"],
  message: "Only api/chain.ts imports the Intertrain SDK.",
};
const FEATURE_ENTRY = { element: { type: "feature", fileInternalPath: "features/*/index.ts" } };

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "dashboard-server/**",
    "android/**",
    "coverage/**",
    "node_modules/**",
    "vendor/**",
    "contracts/**",
    "server/**",
    "worldstreet/**",
    "components/kokonutui/**",
    "next-env.d.ts",
    ...DESIGN_SYSTEM_FILES,
    ...LEGACY,
  ]),
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": true, "ts-ignore": true },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["components/**/*.{ts,tsx,js,jsx}", "features/*/components/**/*.{ts,tsx,js,jsx}"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Components never fetch. Use a feature hook." },
      ],
    },
  },
  {
    files: SOURCE_FILES,
    rules: { "no-restricted-imports": ["error", { patterns: [MOCK_IMPORTS, SDK_IMPORTS] }] },
  },
  {
    files: ["features/*/api/index.ts", "**/*.test.{ts,tsx,js,jsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [SDK_IMPORTS] }] },
  },
  {
    files: ["api/chain.ts", "lib/chain.js"],
    rules: { "no-restricted-imports": ["error", { patterns: [MOCK_IMPORTS] }] },
  },
  {
    files: SOURCE_FILES,
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { project: "./tsconfig.json" } },
      "boundaries/include": SOURCE_FILES,
      "boundaries/elements": [
        { type: "app", pattern: "app/**", partialMatch: false },
        { type: "layout", pattern: "components/layout/**", partialMatch: false },
        { type: "ui", pattern: "components/ui/**", partialMatch: false },
        { type: "patterns", pattern: "components/patterns/**", partialMatch: false },
        {
          type: "feature",
          pattern: "features/*/**",
          partialMatch: false,
          capture: ["featureName"],
        },
        { type: "api", pattern: "api/**", partialMatch: false },
        { type: "hooks", pattern: "hooks/**", partialMatch: false },
        { type: "lib", pattern: "lib/**", partialMatch: false },
        { type: "config", pattern: "config/**", partialMatch: false },
      ],
    },
    rules: {
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message:
            "{{from.element.type}} may not import {{to.element.type}} here. See docs/architecture.md.",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: {
                to: [
                  {
                    element: {
                      type: ["app", "layout", "patterns", "ui", "api", "hooks", "lib", "config"],
                    },
                  },
                  FEATURE_ENTRY,
                ],
              },
            },
            {
              from: { element: { type: "layout" } },
              allow: {
                to: [
                  {
                    element: {
                      type: ["layout", "patterns", "ui", "api", "hooks", "lib", "config"],
                    },
                  },
                  FEATURE_ENTRY,
                ],
              },
            },
            {
              from: { element: { type: "feature" } },
              allow: {
                to: [
                  {
                    element: {
                      type: "feature",
                      captured: { featureName: "{{from.element.captured.featureName}}" },
                    },
                  },
                  { element: { type: ["patterns", "ui", "hooks", "api", "lib", "config"] } },
                ],
              },
            },
            {
              from: { element: { type: "patterns" } },
              allow: { to: { element: { type: ["patterns", "ui", "hooks", "lib"] } } },
            },
            {
              from: { element: { type: "ui" } },
              allow: { to: { element: { type: ["ui", "hooks", "lib"] } } },
            },
            {
              from: { element: { type: "hooks" } },
              allow: { to: { element: { type: ["hooks", "api", "lib", "config"] } } },
            },
            {
              from: { element: { type: "api" } },
              allow: { to: { element: { type: ["api", "lib", "config"] } } },
            },
            {
              from: { element: { type: "lib" } },
              allow: { to: { element: { type: ["lib", "config"] } } },
            },
            {
              from: { element: { type: "config" } },
              allow: { to: { element: { type: "config" } } },
            },
          ],
        },
      ],
    },
  },
]);
