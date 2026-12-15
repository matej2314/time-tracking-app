type TranslateErrors = {
  (key: "generic", values: { status: number }): string;
  (key: `codes.${string}`): string;
  has: (key: string) => boolean;
};

export function envelopeToastMessage(
  t: TranslateErrors,
  body: unknown,
  status: number,
): string {
  const code =
    body &&
    typeof body === "object" &&
    "code" in body &&
    typeof (body as { code: unknown }).code === "string"
      ? (body as { code: string }).code
      : undefined;

  if (code) {
    const key = `codes.${code}`;
    if (t.has(key)) {
      return t(key as `codes.${string}`);
    }
  }

  return t("generic", { status });
}
