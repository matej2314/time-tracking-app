import { Module, type DynamicModule } from "@nestjs/common";

/** Breaks Jest ESM require-cycle with real @nestjs/throttler while AppModule still loads. */
@Module({})
export class ThrottlerModule {
  static forRoot(_options?: unknown): DynamicModule {
    return { module: ThrottlerModule };
  }

  static forRootAsync(_options?: unknown): DynamicModule {
    return { module: ThrottlerModule };
  }
}

export function Throttle(_options?: unknown): MethodDecorator {
  return () => undefined;
}

export function SkipThrottle(
  _skip?: boolean,
): ClassDecorator & MethodDecorator {
  return () => undefined;
}

export class ThrottlerGuard {}
