import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import boundaries from "eslint-plugin-boundaries";

const SOURCE = ["app", "components", "features", "api", "hooks", "lib", "config"];
const SOURCE_FILES = SOURCE.map((dir) => `${dir}/**/*.{js,jsx}`);
const DESIGN_SYSTEM_FILES = ["lib/utils.js", "lib/motion-tokens.js", "lib/breakpoints.js"];
const LEGACY = [
  "app/wallet/page.jsx",
  "app/wallet/AddWsk.jsx",
  "app/wallet/BuyNaira.jsx",
  "app/wallet/Launch.jsx",
  "app/wallet/P2P.jsx",
  "app/wallet/Sell.jsx",
];
const MOCK_IMPORTS = {
  group: ["**/api/mock", "**/api/mock.js", "**/api/fixtures", "**/api/fixtures.js"],
  message: "Only a feature's api/index.js and tests import mocks.",
};
const SDK_IMPORTS = {
  group: ["@intertrain-network/*"],
  message: "Only api/chain.js imports the Intertrain SDK.",
};
const FEATURE_ENTRY = { element: { type: "feature", fileInternalPath: "index.js" } };

export default defineConfig([
  ...nextVitals,
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "node_modules/**",
    "vendor/**",
    "contracts/**",
    "server/**",
    "worldstreet/**",
    ...DESIGN_SYSTEM_FILES,
    ...LEGACY,
  ]),
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["components/**/*.{js,jsx}", "features/*/components/**/*.{js,jsx}"],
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
    files: ["features/*/api/index.js", "**/*.test.{js,jsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [SDK_IMPORTS] }] },
  },
  {
    files: ["api/chain.js", "lib/chain.js"],
    rules: { "no-restricted-imports": ["error", { patterns: [MOCK_IMPORTS] }] },
  },
  {
    files: SOURCE_FILES,
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { project: "./jsconfig.json" } },
      "boundaries/include": SOURCE_FILES,
      "boundaries/elements": [
        { type: "app", pattern: "app/**", partialMatch: false },
        { type: "layout", pattern: "components/layout/**", partialMatch: false },
        { type: "ui", pattern: "components/ui/**", partialMatch: false },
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
                  { element: { type: ["app", "layout", "ui", "api", "hooks", "lib", "config"] } },
                  FEATURE_ENTRY,
                ],
              },
            },
            {
              from: { element: { type: "layout" } },
              allow: {
                to: [
                  { element: { type: ["layout", "ui", "hooks", "lib", "config"] } },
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
                  { element: { type: ["ui", "hooks", "api", "lib", "config"] } },
                ],
              },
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
