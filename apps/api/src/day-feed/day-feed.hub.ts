import { Injectable, type MessageEvent } from "@nestjs/common";
import { filter, interval, map, merge, Subject, type Observable } from "rxjs";
import type { DayFeedEvent, UserId } from "@time-tracking/shared";

type BusItem = {
  userId: UserId;
  event: DayFeedEvent;
};

/** Proxies drop silent SSE; Nest comment keep-alive keeps the pipe open. */
const KEEP_ALIVE_MS = 20_000;

@Injectable()
export class DayFeedHub {
  private readonly bus = new Subject<BusItem>();

  publish(userId: UserId, event: DayFeedEvent): void {
    this.bus.next({ userId, event });
  }

  stream(userId: UserId): Observable<MessageEvent> {
    return merge(
      this.bus.pipe(
        filter((item) => item.userId === userId),
        map((item) => ({
          type: "day-feed",
          data: item.event,
        })),
      ),
      interval(KEEP_ALIVE_MS).pipe(map(() => ({ comment: "keep-alive" }))),
    );
  }
}
