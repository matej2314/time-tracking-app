export type TrackingProjectTaskOption = {
  id: string;
  taskName: string;
};

export type TrackingProjectOption = {
  id: string;
  name: string;
  stack: string | null;
  employerName: string;
  employerIsSystem: boolean;
  tasks: TrackingProjectTaskOption[];
};

export type TrackingAction = "start" | "pause" | "resume" | "stop";
