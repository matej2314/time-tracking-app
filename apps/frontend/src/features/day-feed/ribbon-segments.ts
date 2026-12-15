export type RibbonSegment = {
  id: string;
  type: "work" | "pause";
  open: boolean;
  /** minuty od północy lokalnej */
  fromMin: number;
  toMin: number;
  label: string;
};

const WINDOW_START = 6 * 60;
const WINDOW_END = 22 * 60;
const WINDOW_SPAN = WINDOW_END - WINDOW_START;

export function minutesOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function clampPos(minute: number): number {
  const m = Math.min(WINDOW_END, Math.max(WINDOW_START, minute));
  return ((m - WINDOW_START) / WINDOW_SPAN) * 100;
}

export function ribbonTicks(): number[] {
  const ticks: number[] = [];
  for (let m = WINDOW_START; m <= WINDOW_END; m += 120) ticks.push(m);
  return ticks;
}

export function formatHm(minute: number): string {
  const m = Math.floor(minute) % (24 * 60);
  const h = Math.floor(m / 60);
  const min = Math.floor(m % 60);
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export type RibbonSegmentLabels = {
  pauseClosed: (from: string, to: string) => string;
  workClosed: (project: string, from: string, to: string) => string;
  pauseOpen: (from: string) => string;
  workOpen: (project: string, from: string) => string;
};

export function segmentsFromFeed(args: {
  items: readonly {
    id: string;
    type: "work" | "pause";
    startedAt: string;
    endedAt: string;
    projectName: string;
  }[];
  now: Date;
  labels: RibbonSegmentLabels;
  /** otwarty odcinek sesji — gdy running/paused */
  open?: {
    id: string;
    type: "work" | "pause";
    startedAt: Date;
    projectName: string;
  } | null;
}): RibbonSegment[] {
  const nowMin = minutesOfDay(args.now);
  const closed: RibbonSegment[] = args.items.map((item) => {
    const from = minutesOfDay(new Date(item.startedAt));
    const to = minutesOfDay(new Date(item.endedAt));
    return {
      id: item.id,
      type: item.type,
      open: false,
      fromMin: from,
      toMin: to,
      label:
        item.type === "pause"
          ? args.labels.pauseClosed(formatHm(from), formatHm(to))
          : args.labels.workClosed(
              item.projectName,
              formatHm(from),
              formatHm(to),
            ),
    };
  });

  if (args.open == null) return closed;

  const from = minutesOfDay(args.open.startedAt);
  return [
    ...closed,
    {
      id: args.open.id,
      type: args.open.type,
      open: true,
      fromMin: from,
      toMin: nowMin,
      label:
        args.open.type === "pause"
          ? args.labels.pauseOpen(formatHm(from))
          : args.labels.workOpen(args.open.projectName, formatHm(from)),
    },
  ];
}

export function segmentStyle(seg: RibbonSegment): {
  left: string;
  width: string;
} {
  const left = clampPos(seg.fromMin);
  const right = clampPos(seg.toMin);
  return {
    left: `${left}%`,
    width: `${Math.max(0.4, right - left)}%`,
  };
}

export { WINDOW_START, WINDOW_END };
