const js = require("@eslint/js");
const globals = require("globals");

/* The files in site/ are classic scripts that share names across <script> tags. */
const shared = { Versions: "writable", Words: "writable", Blocks: "writable", Motion: "writable", module: "readonly" };

module.exports = [
  js.configs.recommended,
  {
    files: ["site/**/*.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.browser, ...shared } },
    rules: { "no-redeclare": "off", "no-unused-vars": ["error", { varsIgnorePattern: "^(Words|Blocks|Motion)$", caughtErrors: "none" }], "no-empty": ["error", { allowEmptyCatch: true }] },
  },
  {
    files: ["tests/**/*.mjs"],
    languageOptions: { sourceType: "module", globals: { ...globals.node, ...globals.browser, seen: "readonly" } },
  },
  { files: ["eslint.config.js"], languageOptions: { sourceType: "commonjs", globals: globals.node } },
];
