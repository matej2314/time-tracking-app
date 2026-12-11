declare const brand: unique symbol;

type Brand<T, B extends string> = T & { readonly [brand]: B };

export type UserId = Brand<string, "UserId">;
export type EmployerId = Brand<string, "EmployerId">;
export type ProjectId = Brand<string, "ProjectId">;
export type TaskId = Brand<string, "TaskId">;
export type SheetId = Brand<string, "SheetId">;
export type TrackingId = Brand<string, "TrackingId">;
export type TrackingIntervalId = Brand<string, "TrackingIntervalId">;
export type ApiKeyId = Brand<string, "ApiKeyId">;

export function asUserId(value: string): UserId {
  return value as UserId;
}

export function asEmployerId(value: string): EmployerId {
  return value as EmployerId;
}

export function asProjectId(value: string): ProjectId {
  return value as ProjectId;
}

export function asTaskId(value: string): TaskId {
  return value as TaskId;
}

export function asSheetId(value: string): SheetId {
  return value as SheetId;
}

export function asTrackingId(value: string): TrackingId {
  return value as TrackingId;
}

export function asTrackingIntervalId(value: string): TrackingIntervalId {
  return value as TrackingIntervalId;
}

export function asApiKeyId(value: string): ApiKeyId {
  return value as ApiKeyId;
}
