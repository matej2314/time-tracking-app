import { Injectable, type MessageEvent } from "@nestjs/common";
import { filter, map, Subject, type Observable } from "rxjs";
import type { DayFeedEvent, UserId } from "@time-tracking/shared";

type BusItem = {
  userId: UserId;
  event: DayFeedEvent;
};

@Injectable()
export class DayFeedHub {
  private readonly bus = new Subject<BusItem>();

  publish(userId: UserId, event: DayFeedEvent): void {
    this.bus.next({ userId, event });
  }

  stream(userId: UserId): Observable<MessageEvent> {
    return this.bus.pipe(
      filter((item) => item.userId === userId),
      map((item) => ({
        type: "day-feed",
        data: item.event,
      })),
    );
  }
}
