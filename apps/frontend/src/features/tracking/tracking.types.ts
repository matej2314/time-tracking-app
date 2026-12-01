export type TrackingProjectOption = {
  id: string;
  name: string;
  stack: string | null;
  employerName: string;
};

export type TrackingAction = "start" | "pause" | "resume" | "stop";
