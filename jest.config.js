module.exports = {
  transform: {
    "^.+\\.ts?$": ["ts-jest", { tsconfig: { esModuleInterop: true } }],
  },
  testEnvironment: "node",
  testRegex: "/tests/.*\\.(test|spec)?\\.(ts|tsx)$",
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  moduleNameMapper: {
    "^@quenti/lib/(.*)$": "<rootDir>/packages/lib/$1",
  },
};
