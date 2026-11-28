import { Injectable, Module } from "@nestjs/common";

@Injectable()
export class HealthCheckService {
  check(indicators: Array<() => unknown>): Promise<{ status: string }> {
    for (const indicator of indicators) {
      indicator();
    }
    return Promise.resolve({ status: "ok" });
  }
}

@Injectable()
export class PrismaHealthIndicator {
  pingCheck(key: string, _client: unknown): Promise<Record<string, unknown>> {
    return Promise.resolve({ [key]: { status: "up" } });
  }
}

/** Breaks Jest ESM require-cycle with real @nestjs/terminus while AppModule still loads. */
@Module({
  providers: [HealthCheckService, PrismaHealthIndicator],
  exports: [HealthCheckService, PrismaHealthIndicator],
})
export class TerminusModule {}

export function HealthCheck(): MethodDecorator {
  return () => undefined;
}
