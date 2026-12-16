import { jest } from "@jest/globals";
import { firstValueFrom, take } from "rxjs";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  asUserId,
  type DayFeedEvent,
} from "@time-tracking/shared";
import { DayFeedHub } from "./day-feed.hub";

const userA = asUserId("00000000-0000-4000-8000-0000000000a1");
const userB = asUserId("00000000-0000-4000-8000-0000000000b2");

function sampleUpsert(): Extract<DayFeedEvent, { op: "upsert" }> {
  return {
    op: "upsert",
    interval: {
      id: asTrackingIntervalId("00000000-0000-4000-8000-0000000000i1"),
      trackingId: asTrackingId("00000000-0000-4000-8000-0000000000t1"),
      projectId: asProjectId("00000000-0000-4000-8000-0000000000p1"),
      projectName: "P",
      employerId: asEmployerId("00000000-0000-4000-8000-0000000000e1"),
      employerName: "E",
      employerIsSystem: false,
      taskId: null,
      taskName: null,
      type: "work",
      startedAt: "2026-12-03T10:00:00.000Z",
      endedAt: "2026-12-03T11:00:00.000Z",
      durationMs: 3_600_000,
    },
  };
}

describe("day_feed_hub_filters_by_user", () => {
  it("delivers event only to matching user stream", async () => {
    const hub = new DayFeedHub();
    const nextA = firstValueFrom(hub.stream(userA).pipe(take(1)));
    const eventA = sampleUpsert();
    const eventB: DayFeedEvent = {
      ...sampleUpsert(),
      interval: { ...sampleUpsert().interval, projectName: "other-user" },
    };
    hub.publish(userB, eventB);
    hub.publish(userA, eventA);
    const msg = await nextA;
    expect(msg.type).toBe("day-feed");
    expect(msg.data).toEqual(eventA);
    expect(msg.data).not.toEqual(eventB);
  });

  it("emits keep-alive comments on interval", () => {
    jest.useFakeTimers();
    try {
      const hub = new DayFeedHub();
      const comments: string[] = [];
      const sub = hub.stream(userA).subscribe((msg) => {
        if (typeof msg.comment === "string") comments.push(msg.comment);
      });
      jest.advanceTimersByTime(20_000);
      expect(comments).toEqual(["keep-alive"]);
      sub.unsubscribe();
    } finally {
      jest.useRealTimers();
    }
  });
});
