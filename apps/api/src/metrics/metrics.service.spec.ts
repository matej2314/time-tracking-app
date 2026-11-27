import { register } from "prom-client";
import { MetricsService } from "./metrics.service";

describe("metrics_endpoint_exposes_prometheus_text", () => {
  afterEach(() => {
    register.clear();
  });

  it("exposes prometheus text with TYPE and app counter", async () => {
    register.clear();
    const service = new MetricsService();
    service.recordRequest("GET", "/health");
    const body = await service.exposition();
    expect(body).toContain("# TYPE");
    expect(body).toContain("http_requests_total");
  });
});
