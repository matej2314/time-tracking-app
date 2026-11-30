import { register } from "prom-client";
import { MetricsService } from "./metrics.service";

describe("worker_metrics_exposition", () => {
  it("returns prometheus text with default metrics", async () => {
    register.clear();
    const service = new MetricsService();
    service.onModuleInit();
    const body = await service.exposition();
    expect(body).toContain("#");
    expect(body.length).toBeGreaterThan(0);
  });
});
