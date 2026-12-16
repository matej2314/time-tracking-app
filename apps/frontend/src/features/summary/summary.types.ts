export type IntervalListItem = {
  id: string;
  trackingId: string;
  projectId: string;
  projectName: string;
  employerId: string | null;
  employerName: string;
  employerIsSystem: boolean;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string | null;
  durationMs: number;
};

export type IntervalsListResult = {
  items: IntervalListItem[];
  meta: {
    page: number;
    pageSize: 10 | 25 | 50 | 100;
    totalItems: number;
    totalPages: number;
  };
};
