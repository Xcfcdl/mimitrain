// ESLint Flat Config for Next.js + TypeScript
export default [
  {
    files: ["**/*.{ts,tsx}"]
  },
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module"
    },
    linterOptions: { reportUnusedDisableDirectives: true },
    rules: {
      // 基本规则：保持严格但避免过度噪音
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-undef": "off"
    }
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts"
    ]
  }
];
