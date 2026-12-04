/** Lokalna doba kalendarzowa przeglądarki → ISO bounds pod GET /intervals. */
export function localDayBounds(now: Date = new Date()): {
  from: string;
  to: string;
  dayKey: string;
} {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  end.setMilliseconds(end.getMilliseconds() - 1);
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, "0");
  const d = String(start.getDate()).padStart(2, "0");
  return {
    from: start.toISOString(),
    to: end.toISOString(),
    dayKey: `${y}-${m}-${d}`,
  };
}

export function isInLocalDay(
  item: { startedAt: string; endedAt: string },
  bounds: { from: string; to: string },
): boolean {
  const startMs = Date.parse(item.startedAt);
  const endMs = Date.parse(item.endedAt);
  const fromMs = Date.parse(bounds.from);
  const toMs = Date.parse(bounds.to);
  if (
    Number.isNaN(startMs) ||
    Number.isNaN(endMs) ||
    Number.isNaN(fromMs) ||
    Number.isNaN(toMs)
  ) {
    return false;
  }
  // overlap z lokalną dobą
  return startMs <= toMs && endMs >= fromMs;
}
