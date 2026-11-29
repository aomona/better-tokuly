module.exports = (api) => {
  // Component tests run on Node in jest's module system, which has no `import()`:
  // there it becomes `require` (`requestRules` in `@tokuly/api` loads that way).
  const test = api.env("test");
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }], "nativewind/babel"],
    plugins: test ? ["@babel/plugin-transform-dynamic-import"] : [],
  };
};
