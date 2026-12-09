import { jest } from "@jest/globals";
import { SHEETS_JOB_RETRY, SHEETS_SYNC_QUEUE } from "@time-tracking/shared";
import { QueueService } from "./queue.service";

describe("sheets_job_retry_limit_configured", () => {
  it("exposes retryLimit >= 2 for PoC", () => {
    process.env.QUEUE_DRIVER = "memory";
    const queue = new QueueService();
    expect(queue.jobRetryLimit()).toBeGreaterThanOrEqual(2);
    expect(SHEETS_JOB_RETRY.retryLimit).toBeGreaterThanOrEqual(2);
  });
});

describe("memory_queue_create_and_delete_jobs", () => {
  it("drains create and delete payloads", async () => {
    process.env.QUEUE_DRIVER = "memory";
    const queue = new QueueService();
    await queue.onModuleInit();
    await queue.enqueueSheetsCreate("proj-1");
    await queue.enqueueSheetsDelete({
      sheetId: "sheet-row-1",
      spreadsheetId: "ss-1",
      userId: "user-1",
      projectId: "proj-1",
    });
    expect(queue.drainMemoryCreateJobs()).toEqual([{ projectId: "proj-1" }]);
    expect(queue.drainMemoryDeleteJobs()).toEqual([
      {
        sheetId: "sheet-row-1",
        spreadsheetId: "ss-1",
        userId: "user-1",
        projectId: "proj-1",
      },
    ]);
  });
});

describe("memory_queue_update_and_delete_row_jobs", () => {
  it("drains update-row and delete-row payloads", async () => {
    process.env.QUEUE_DRIVER = "memory";
    const queue = new QueueService();
    await queue.onModuleInit();
    await queue.enqueueSheetsUpdateRow("tracking-1");
    await queue.enqueueSheetsDeleteRow("tracking-1", "ss-1");
    expect(queue.drainMemoryUpdateRowJobs()).toEqual([
      { trackingId: "tracking-1" },
    ]);
    expect(queue.drainMemoryDeleteRowJobs()).toEqual([
      { trackingId: "tracking-1", spreadsheetId: "ss-1" },
    ]);
  });
});

describe("memory_queue_update_spreadsheet_title_jobs", () => {
  it("drains update-spreadsheet-title payloads", async () => {
    process.env.QUEUE_DRIVER = "memory";
    const queue = new QueueService();
    await queue.onModuleInit();
    await queue.enqueueSheetsUpdateSpreadsheetTitle("proj-1");
    expect(queue.drainMemoryUpdateSpreadsheetTitleJobs()).toEqual([
      { projectId: "proj-1" },
    ]);
  });
});

describe("queue_sync_send_uses_sheets_job_retry", () => {
  it("passes SHEETS_JOB_RETRY options to boss.send", async () => {
    const prev = process.env.QUEUE_DRIVER;
    process.env.QUEUE_DRIVER = "pg-boss";
    try {
      const queue = new QueueService();
      const send = jest.fn(async () => "job-1");
      (
        queue as unknown as {
          boss: { send: typeof send };
        }
      ).boss = { send };

      await queue.enqueueSheetsSync("tracking-1");

      expect(send).toHaveBeenCalledWith(
        SHEETS_SYNC_QUEUE,
        { trackingId: "tracking-1" },
        {
          retryLimit: SHEETS_JOB_RETRY.retryLimit,
          retryDelay: SHEETS_JOB_RETRY.retryDelay,
          retryBackoff: SHEETS_JOB_RETRY.retryBackoff,
        },
      );
    } finally {
      if (prev === undefined) {
        delete process.env.QUEUE_DRIVER;
      } else {
        process.env.QUEUE_DRIVER = prev;
      }
    }
  });
});
