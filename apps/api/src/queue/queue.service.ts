import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import PgBoss from "pg-boss";
import {
  SHEETS_SYNC_QUEUE,
  type SheetsSyncJobPayload,
} from "@time-tracking/shared";

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private boss: PgBoss | null = null;
  private readonly memoryJobs: SheetsSyncJobPayload[] = [];
  private readonly useMemory: boolean;

  constructor() {
    this.useMemory = process.env.QUEUE_DRIVER === "memory";
  }

  async onModuleInit(): Promise<void> {
    if (this.useMemory) {
      this.logger.warn("QUEUE_DRIVER=memory — jobs stay in-process");
      return;
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required for pg-boss");
    }
    const boss = new PgBoss(connectionString);
    boss.on("error", (err: Error) => this.logger.error(err));
    await boss.start();
    await boss.createQueue(SHEETS_SYNC_QUEUE);
    this.boss = boss;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.boss) {
      await this.boss.stop({ graceful: true, timeout: 5_000 });
      this.boss = null;
    }
  }

  async enqueueSheetsSync(trackingId: string): Promise<string | null> {
    const payload: SheetsSyncJobPayload = { trackingId };
    if (this.useMemory || !this.boss) {
      this.memoryJobs.push(payload);
      return `memory-${this.memoryJobs.length}`;
    }
    return this.boss.send(SHEETS_SYNC_QUEUE, payload);
  }

  /** Test helper — memory driver only. */
  drainMemoryJobs(): SheetsSyncJobPayload[] {
    return this.memoryJobs.splice(0, this.memoryJobs.length);
  }
}
