import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import PgBoss from "pg-boss";
import {
  SHEETS_CREATE_QUEUE,
  SHEETS_DELETE_QUEUE,
  SHEETS_JOB_RETRY,
  SHEETS_SYNC_QUEUE,
  type SheetsCreateJobPayload,
  type SheetsDeleteJobPayload,
  type SheetsSyncJobPayload,
} from "@time-tracking/shared";
import { CreateSpreadsheetHandler } from "../sheets/create-spreadsheet.handler";
import { DeleteSpreadsheetHandler } from "../sheets/delete-spreadsheet.handler";
import { SyncRowHandler } from "../sync/sync-row.handler";
import { SyncSweeper } from "../sync/sync-sweeper";

const DEFAULT_SWEEPER_INTERVAL_MS = 60_000;

@Injectable()
export class BossService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BossService.name);
  private boss: PgBoss | null = null;
  private sweeperTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly syncRow: SyncRowHandler,
    private readonly createSheet: CreateSpreadsheetHandler,
    private readonly deleteSheet: DeleteSpreadsheetHandler,
    private readonly sweeper: SyncSweeper,
  ) {}

  async onModuleInit(): Promise<void> {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required for worker pg-boss");
    }
    const boss = new PgBoss(connectionString);
    boss.on("error", (err: Error) => this.logger.error(err));
    await boss.start();

    await boss.createQueue(SHEETS_SYNC_QUEUE, {
      name: SHEETS_SYNC_QUEUE,
      ...SHEETS_JOB_RETRY,
    });
    await boss.createQueue(SHEETS_CREATE_QUEUE, {
      name: SHEETS_CREATE_QUEUE,
      ...SHEETS_JOB_RETRY,
    });
    await boss.createQueue(SHEETS_DELETE_QUEUE, {
      name: SHEETS_DELETE_QUEUE,
      ...SHEETS_JOB_RETRY,
    });

    await boss.work(SHEETS_SYNC_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsSyncJobPayload;
      await this.syncRow.handle(data);
    });
    await boss.work(SHEETS_CREATE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsCreateJobPayload;
      await this.createSheet.handle(data);
    });
    await boss.work(SHEETS_DELETE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsDeleteJobPayload;
      await this.deleteSheet.handle(data);
    });

    this.boss = boss;
    this.startSweeper();
    this.logger.log(
      `Listening on ${SHEETS_SYNC_QUEUE}, ${SHEETS_CREATE_QUEUE}, ${SHEETS_DELETE_QUEUE}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.sweeperTimer) {
      clearInterval(this.sweeperTimer);
      this.sweeperTimer = null;
    }
    if (this.boss) {
      await this.boss.stop({ graceful: true, timeout: 10_000 });
      this.boss = null;
    }
  }

  private startSweeper(): void {
    const raw = process.env.SYNC_SWEEPER_INTERVAL_MS;
    const parsed = raw !== undefined ? Number.parseInt(raw, 10) : NaN;
    const intervalMs =
      Number.isFinite(parsed) && parsed > 0
        ? parsed
        : DEFAULT_SWEEPER_INTERVAL_MS;

    this.sweeperTimer = setInterval(() => {
      void this.sweeper.sweepUnsynced().catch((err: unknown) => {
        this.logger.error(
          "Sweeper tick failed",
          err instanceof Error ? err.stack : undefined,
        );
      });
    }, intervalMs);
  }
}
