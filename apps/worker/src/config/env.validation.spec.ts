import { validateWorkerEnv } from "./env.validation";

describe("validateWorkerEnv", () => {
  const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db" };

  it("allows SHEETS_ADAPTER=google without GOOGLE_TOKEN_ENCRYPTION_KEY at boot", () => {
    expect(() =>
      validateWorkerEnv({
        ...base,
        SHEETS_ADAPTER: "google",
        GOOGLE_CLIENT_ID: "id",
        GOOGLE_CLIENT_SECRET: "secret",
      }),
    ).not.toThrow();
  });

  it("requires client id/secret when SHEETS_ADAPTER=google", () => {
    expect(() =>
      validateWorkerEnv({
        ...base,
        SHEETS_ADAPTER: "google",
      }),
    ).toThrow(/GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET/);
  });

  it("does not require Google credentials when adapter is mock", () => {
    expect(() =>
      validateWorkerEnv({ ...base, SHEETS_ADAPTER: "mock" }),
    ).not.toThrow();
  });
});
