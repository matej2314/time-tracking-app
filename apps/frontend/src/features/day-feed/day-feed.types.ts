export type DayFeedListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string | null;
  employerName: string;
  employerIsSystem: boolean;
  taskId: string | null;
  taskName: string | null;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string;
  durationMs: number;
};

export type DayFeedOpenSegment = {
  id: string;
  type: "work" | "pause";
  startedAt: Date;
  projectName: string;
  employerName: string;
  employerIsSystem: boolean;
  taskName: string;
};

export type DayFeedUpsertEvent = {
  op: "upsert";
  interval: DayFeedListItem;
};

export type DayFeedRemoveEvent = {
  op: "remove";
  intervalId: string;
};

export type DayFeedClientEvent = DayFeedUpsertEvent | DayFeedRemoveEvent;
