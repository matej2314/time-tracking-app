import { Injectable, OnModuleInit } from "@nestjs/common";
import {
  Counter,
  collectDefaultMetrics,
  register,
} from "prom-client";

@Injectable()
export class MetricsService implements OnModuleInit {
  private readonly httpRequests: Counter<"method" | "route">;

  constructor() {
    const existing = register.getSingleMetric("http_requests_total");
    this.httpRequests =
      existing instanceof Counter
        ? (existing as Counter<"method" | "route">)
        : new Counter({
            name: "http_requests_total",
            help: "Total number of HTTP requests handled by the API",
            labelNames: ["method", "route"] as const,
          });
  }

  onModuleInit(): void {
    collectDefaultMetrics({ register });
  }

  recordRequest(method: string, route: string): void {
    this.httpRequests.inc({ method, route });
  }

  async exposition(): Promise<string> {
    return register.metrics();
  }
}
