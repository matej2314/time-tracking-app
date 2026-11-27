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
import { SyncRowHandler } from "../sync/sync-row.handler";

@Injectable()
export class BossService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BossService.name);
  private boss: PgBoss | null = null;

  constructor(private readonly syncRow: SyncRowHandler) {}

  async onModuleInit(): Promise<void> {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required for worker pg-boss");
    }
    const boss = new PgBoss(connectionString);
    boss.on("error", (err: Error) => this.logger.error(err));
    await boss.start();
    await boss.createQueue(SHEETS_SYNC_QUEUE);
    await boss.work(SHEETS_SYNC_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsSyncJobPayload;
      await this.syncRow.handle(data);
    });
    this.boss = boss;
    this.logger.log(`Listening on ${SHEETS_SYNC_QUEUE}`);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.boss) {
      await this.boss.stop({ graceful: true, timeout: 10_000 });
      this.boss = null;
    }
  }
}
