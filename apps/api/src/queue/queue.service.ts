import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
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

type MemoryJob =
  | { queue: typeof SHEETS_SYNC_QUEUE; payload: SheetsSyncJobPayload }
  | { queue: typeof SHEETS_CREATE_QUEUE; payload: SheetsCreateJobPayload }
  | { queue: typeof SHEETS_DELETE_QUEUE; payload: SheetsDeleteJobPayload }
  | { queue: typeof SHEETS_UPDATE_QUEUE; payload: SheetsUpdateRowJobPayload }
  | {
      queue: typeof SHEETS_DELETE_ROW_QUEUE;
      payload: SheetsDeleteRowJobPayload;
    }
  | {
      queue: typeof SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE;
      payload: SheetsUpdateSpreadsheetTitleJobPayload;
    };

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private boss: PgBoss | null = null;
  private readonly memoryJobs: MemoryJob[] = [];
  private readonly useMemory: boolean;

  constructor(private readonly config: ConfigService) {
    this.useMemory = this.config.get<string>("QUEUE_DRIVER") === "memory";
  }

  async onModuleInit(): Promise<void> {
    if (this.useMemory) {
      this.logger.warn("QUEUE_DRIVER=memory — jobs stay in-process");
      return;
    }
    const connectionString = this.config.get<string>("DATABASE_URL");
    if (!connectionString) {
      throw new Error("DATABASE_URL is required for pg-boss");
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
    const jobId = await this.send(SHEETS_SYNC_QUEUE, payload);
    this.logger.log(
      `Enqueued ${SHEETS_SYNC_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
    );
    return jobId;
  }

  async enqueueSheetsCreate(projectId: string): Promise<string | null> {
    const payload: SheetsCreateJobPayload = { projectId };
    const jobId = await this.send(SHEETS_CREATE_QUEUE, payload);
    this.logger.log(
      `Enqueued ${SHEETS_CREATE_QUEUE} jobId=${jobId ?? "null"} projectId=${projectId}`,
    );
    return jobId;
  }

  async enqueueSheetsDelete(input: {
    sheetId: string;
    spreadsheetId: string;
    userId: string;
    projectId?: string;
  }): Promise<string | null> {
    const payload: SheetsDeleteJobPayload = {
      sheetId: input.sheetId,
      spreadsheetId: input.spreadsheetId,
      userId: input.userId,
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
    };
    const jobId = await this.send(SHEETS_DELETE_QUEUE, payload);
    this.logger.log(
      `Enqueued ${SHEETS_DELETE_QUEUE} jobId=${jobId ?? "null"} sheetId=${input.sheetId} spreadsheetId=${input.spreadsheetId}`,
    );
    return jobId;
  }

  async enqueueSheetsUpdateRow(trackingId: string): Promise<string | null> {
    const payload: SheetsUpdateRowJobPayload = { trackingId };
    const jobId = await this.send(SHEETS_UPDATE_QUEUE, payload);
    this.logger.log(
      `Enqueued ${SHEETS_UPDATE_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
    );
    return jobId;
  }

  async enqueueSheetsDeleteRow(
    trackingId: string,
    spreadsheetId: string,
  ): Promise<string | null> {
    const payload: SheetsDeleteRowJobPayload = { trackingId, spreadsheetId };
    const jobId = await this.send(SHEETS_DELETE_ROW_QUEUE, payload);
    this.logger.log(
      `Enqueued ${SHEETS_DELETE_ROW_QUEUE} jobId=${jobId ?? "null"} trackingId=${trackingId}`,
    );
    return jobId;
  }

  async enqueueSheetsUpdateSpreadsheetTitle(
    projectId: string,
  ): Promise<string | null> {
    const payload: SheetsUpdateSpreadsheetTitleJobPayload = { projectId };
    const jobId = await this.send(
      SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE,
      payload,
    );
    this.logger.log(
      `Enqueued ${SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE} jobId=${jobId ?? "null"} projectId=${projectId}`,
    );
    return jobId;
  }

  private async send(
    queue:
      | typeof SHEETS_SYNC_QUEUE
      | typeof SHEETS_CREATE_QUEUE
      | typeof SHEETS_DELETE_QUEUE
      | typeof SHEETS_UPDATE_QUEUE
      | typeof SHEETS_DELETE_ROW_QUEUE
      | typeof SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE,
    payload:
      | SheetsSyncJobPayload
      | SheetsCreateJobPayload
      | SheetsDeleteJobPayload
      | SheetsUpdateRowJobPayload
      | SheetsDeleteRowJobPayload
      | SheetsUpdateSpreadsheetTitleJobPayload,
  ): Promise<string | null> {
    if (this.useMemory || !this.boss) {
      this.memoryJobs.push({ queue, payload } as MemoryJob);
      return `memory-${this.memoryJobs.length}`;
    }
    return this.boss.send(queue, payload, { ...SHEETS_JOB_RETRY });
  }

  /** Test helper — memory driver only. */
  drainMemoryJobs(): SheetsSyncJobPayload[] {
    const sync: SheetsSyncJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_SYNC_QUEUE) {
        sync.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return sync;
  }

  /** Test helper — memory driver only. */
  drainMemoryCreateJobs(): SheetsCreateJobPayload[] {
    const matched: SheetsCreateJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_CREATE_QUEUE) {
        matched.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return matched;
  }

  /** Test helper — memory driver only. */
  drainMemoryDeleteJobs(): SheetsDeleteJobPayload[] {
    const matched: SheetsDeleteJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_DELETE_QUEUE) {
        matched.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return matched;
  }

  /** Test helper — memory driver only. */
  drainMemoryUpdateRowJobs(): SheetsUpdateRowJobPayload[] {
    const matched: SheetsUpdateRowJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_UPDATE_QUEUE) {
        matched.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return matched;
  }

  /** Test helper — memory driver only. */
  drainMemoryDeleteRowJobs(): SheetsDeleteRowJobPayload[] {
    const matched: SheetsDeleteRowJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_DELETE_ROW_QUEUE) {
        matched.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return matched;
  }

  /** Test helper — memory driver only. */
  drainMemoryUpdateSpreadsheetTitleJobs(): SheetsUpdateSpreadsheetTitleJobPayload[] {
    const matched: SheetsUpdateSpreadsheetTitleJobPayload[] = [];
    const rest: MemoryJob[] = [];
    for (const job of this.memoryJobs) {
      if (job.queue === SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE) {
        matched.push(job.payload);
      } else {
        rest.push(job);
      }
    }
    this.memoryJobs.length = 0;
    this.memoryJobs.push(...rest);
    return matched;
  }

  jobRetryLimit(): number {
    return SHEETS_JOB_RETRY.retryLimit;
  }
}
