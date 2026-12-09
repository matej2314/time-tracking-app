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
  SHEETS_DELETE_ROW_QUEUE,
  SHEETS_JOB_RETRY,
  SHEETS_SYNC_QUEUE,
  SHEETS_UPDATE_QUEUE,
  SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE,
  type SheetsCreateJobPayload,
  type SheetsDeleteJobPayload,
  type SheetsDeleteRowJobPayload,
  type SheetsSyncJobPayload,
  type SheetsUpdateRowJobPayload,
  type SheetsUpdateSpreadsheetTitleJobPayload,
} from "@time-tracking/shared";
import { CreateSpreadsheetHandler } from "../sheets/create-spreadsheet.handler";
import { DeleteRowHandler } from "../sheets/delete-row.handler";
import { DeleteSpreadsheetHandler } from "../sheets/delete-spreadsheet.handler";
import { UpdateRowHandler } from "../sheets/update-row.handler";
import { UpdateSpreadsheetTitleHandler } from "../sheets/update-spreadsheet-title.handler";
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
    private readonly updateRow: UpdateRowHandler,
    private readonly deleteRow: DeleteRowHandler,
    private readonly updateSpreadsheetTitle: UpdateSpreadsheetTitleHandler,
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
    await boss.createQueue(SHEETS_UPDATE_QUEUE, {
      name: SHEETS_UPDATE_QUEUE,
      ...SHEETS_JOB_RETRY,
    });
    await boss.createQueue(SHEETS_DELETE_ROW_QUEUE, {
      name: SHEETS_DELETE_ROW_QUEUE,
      ...SHEETS_JOB_RETRY,
    });
    await boss.createQueue(SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE, {
      name: SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE,
      ...SHEETS_JOB_RETRY,
    });

    await boss.work(SHEETS_SYNC_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsSyncJobPayload;
      this.logger.log(
        `Received ${SHEETS_SYNC_QUEUE} jobId=${job.id} trackingId=${data.trackingId}`,
      );
      try {
        await this.syncRow.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_SYNC_QUEUE} jobId=${job.id} trackingId=${data.trackingId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });
    await boss.work(SHEETS_CREATE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsCreateJobPayload;
      this.logger.log(
        `Received ${SHEETS_CREATE_QUEUE} jobId=${job.id} projectId=${data.projectId}`,
      );
      try {
        await this.createSheet.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_CREATE_QUEUE} jobId=${job.id} projectId=${data.projectId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });
    await boss.work(SHEETS_DELETE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsDeleteJobPayload;
      this.logger.log(
        `Received ${SHEETS_DELETE_QUEUE} jobId=${job.id} sheetId=${data.sheetId} spreadsheetId=${data.spreadsheetId}`,
      );
      try {
        await this.deleteSheet.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_DELETE_QUEUE} jobId=${job.id} sheetId=${data.sheetId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });
    await boss.work(SHEETS_UPDATE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsUpdateRowJobPayload;
      this.logger.log(
        `Received ${SHEETS_UPDATE_QUEUE} jobId=${job.id} trackingId=${data.trackingId}`,
      );
      try {
        await this.updateRow.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_UPDATE_QUEUE} jobId=${job.id} trackingId=${data.trackingId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });
    await boss.work(SHEETS_DELETE_ROW_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsDeleteRowJobPayload;
      this.logger.log(
        `Received ${SHEETS_DELETE_ROW_QUEUE} jobId=${job.id} trackingId=${data.trackingId} spreadsheetId=${data.spreadsheetId}`,
      );
      try {
        await this.deleteRow.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_DELETE_ROW_QUEUE} jobId=${job.id} trackingId=${data.trackingId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });
    await boss.work(SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE, async ([job]) => {
      if (!job) return;
      const data = job.data as SheetsUpdateSpreadsheetTitleJobPayload;
      this.logger.log(
        `Received ${SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE} jobId=${job.id} projectId=${data.projectId}`,
      );
      try {
        await this.updateSpreadsheetTitle.handle(data);
      } catch (err: unknown) {
        this.logger.error(
          `Failed ${SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE} jobId=${job.id} projectId=${data.projectId}: ${err instanceof Error ? err.message : String(err)}`,
          err instanceof Error ? err.stack : undefined,
        );
        throw err;
      }
    });

    this.boss = boss;
    this.startSweeper();
    this.logger.log(
      `Listening on ${SHEETS_SYNC_QUEUE}, ${SHEETS_CREATE_QUEUE}, ${SHEETS_DELETE_QUEUE}, ${SHEETS_UPDATE_QUEUE}, ${SHEETS_DELETE_ROW_QUEUE}, ${SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE}`,
    );
    this.logGoogleCredentialPresence();
  }

  /** Presence only — never log secret values. */
  private logGoogleCredentialPresence(): void {
    const adapter = (process.env.SHEETS_ADAPTER ?? "mock").toLowerCase();
    if (adapter !== "google") {
      return;
    }
    const flags = {
      GOOGLE_CLIENT_ID: Boolean(process.env.GOOGLE_CLIENT_ID),
      GOOGLE_CLIENT_SECRET: Boolean(process.env.GOOGLE_CLIENT_SECRET),
      GOOGLE_TOKEN_ENCRYPTION_KEY: Boolean(
        process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
      ),
    };
    this.logger.log(
      `SHEETS_ADAPTER=google credential presence: ${JSON.stringify(flags)}`,
    );
    if (
      !flags.GOOGLE_CLIENT_ID ||
      !flags.GOOGLE_CLIENT_SECRET ||
      !flags.GOOGLE_TOKEN_ENCRYPTION_KEY
    ) {
      this.logger.warn(
        "SHEETS_ADAPTER=google missing CLIENT_ID/SECRET or GOOGLE_TOKEN_ENCRYPTION_KEY — Google jobs will fail until env is complete",
      );
    }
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
