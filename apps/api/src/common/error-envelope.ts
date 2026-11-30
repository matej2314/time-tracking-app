export type ErrorEnvelope = {
  statusCode: number;
  message: string;
  code?: string;
};

export function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.statusCode === "number" &&
    typeof record.message === "string"
  );
}
