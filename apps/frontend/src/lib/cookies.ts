export function cookieHeaderFrom(jar: {
  getAll: () => Array<{ name: string; value: string }>;
}): string {
  return jar
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}
