export type DayFeedListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string | null;
  employerName: string;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string;
  durationMs: number;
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
