const config = {
  source: ["src/design-tokens/**/*.json"],
  platforms: {
    css: {
      transformGroup: "css",
      buildPath: "src/styles/generated/",
      files: [{ destination: "tokens.css", format: "css/variables" }],
    },
  },
};
export default config;
