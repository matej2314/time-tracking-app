import { SHEETS_JOB_RETRY } from "@time-tracking/shared";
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
    await queue.enqueueSheetsDelete("proj-1", "sheet-1");
    expect(queue.drainMemoryCreateJobs()).toEqual([{ projectId: "proj-1" }]);
    expect(queue.drainMemoryDeleteJobs()).toEqual([
      { projectId: "proj-1", spreadsheetId: "sheet-1" },
    ]);
  });
});
