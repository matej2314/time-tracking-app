import { Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@time-tracking/db";
import { SyncRowHandler } from "./sync-row.handler";

const DEFAULT_BATCH = 20;

@Injectable()
export class SyncSweeper {
  private readonly logger = new Logger(SyncSweeper.name);

  constructor(
    private readonly prisma: PrismaClient,
    private readonly syncRow: SyncRowHandler,
  ) {}

  /** Recover stopped rows that never got a successful sync (lost enqueue / crash). */
  async sweepUnsynced(): Promise<number> {
    const rows = await this.prisma.tracking.findMany({
      where: { stoppedAt: { not: null }, isSynced: false },
      select: { id: true },
      orderBy: { stoppedAt: "asc" },
      take: DEFAULT_BATCH,
    });

    let attempted = 0;
    for (const row of rows) {
      attempted += 1;
      try {
        await this.syncRow.handle({ trackingId: row.id });
      } catch (err) {
        this.logger.error(
          `Sweeper failed for tracking ${row.id}`,
          err instanceof Error ? err.stack : undefined,
        );
      }
    }
    return attempted;
  }
}
