/** @type {import("jest").Config} */
module.exports = {
  testEnvironment: "node",
  injectGlobals: true,
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  extensionsToTreatAsEsm: [".ts"],
  moduleFileExtensions: ["ts", "js", "json", "mjs"],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: {
          module: "ESNext",
          moduleResolution: "Node",
          esModuleInterop: true,
          allowJs: true,
        },
      },
    ],
  },
  transformIgnorePatterns: [],
  collectCoverageFrom: ["**/*.(t|j)s", "!**/*.spec.ts"],
  coverageDirectory: "../coverage",
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^@time-tracking/shared$":
      "<rootDir>/../../../packages/shared/src/index.ts",
    "^@time-tracking/shared/crypto$":
      "<rootDir>/../../../packages/shared/src/crypto/index.ts",
    "^@time-tracking/db$": "<rootDir>/../../../packages/db/src/index.ts",
  },
};
