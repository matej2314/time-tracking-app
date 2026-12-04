import { Controller, Sse, UseGuards, type MessageEvent } from "@nestjs/common";
import type { Observable } from "rxjs";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { DayFeedHub } from "./day-feed.hub";

@Controller("events")
@UseGuards(AuthGuard)
export class DayFeedController {
  constructor(private readonly hub: DayFeedHub) {}

  @Sse("day-feed")
  dayFeed(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.hub.stream(user.id);
  }
}
