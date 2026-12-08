/** @type {import("jest").Config} */
module.exports = {
  testEnvironment: "node",
  injectGlobals: true,
  rootDir: ".",
  setupFiles: ["<rootDir>/test/integration/setup-env.cjs"],
  testMatch: ["<rootDir>/test/integration/**/*.integration.spec.ts"],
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
          experimentalDecorators: true,
          emitDecoratorMetadata: true,
        },
      },
    ],
  },
  transformIgnorePatterns: [],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^@nestjs/terminus$": "<rootDir>/test/integration/stubs/terminus.stub.ts",
    "^@nestjs/throttler$": "<rootDir>/test/integration/stubs/throttler.stub.ts",
    "^@time-tracking/shared$": "<rootDir>/../../packages/shared/src/index.ts",
    "^@time-tracking/shared/crypto$":
      "<rootDir>/../../packages/shared/src/crypto/index.ts",
    "^@time-tracking/db$": "<rootDir>/../../packages/db/src/index.ts",
  },
};
