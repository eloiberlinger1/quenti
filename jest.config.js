module.exports = {
  transform: {
    "^.+\\.ts?$": [
      "ts-jest",
      {
        tsconfig: {
          esModuleInterop: true,
          target: "es2017",
          lib: ["dom", "dom.iterable", "esnext"],
        },
      },
    ],
  },
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/jest-setup.js"],
  testRegex: "/tests/.*\\.(test|spec)?\\.(ts|tsx)$",
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  moduleNameMapper: {
    "^@quenti/lib/(.*)$": "<rootDir>/packages/lib/$1",
  },
};
