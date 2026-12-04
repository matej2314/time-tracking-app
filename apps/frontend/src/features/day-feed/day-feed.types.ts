export type DayFeedListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string;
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
