import { Controller, Get } from "@nestjs/common";
import { PING } from "@time-tracking/shared";

@Controller()
export class HealthController {
  @Get("health")
  getHealth(): { status: string; shared: string } {
    return { status: "ok", shared: PING };
  }
}
