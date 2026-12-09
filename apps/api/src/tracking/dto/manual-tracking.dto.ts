import { IsISO8601, IsNotEmpty, IsUUID } from "class-validator";

export class ManualTrackingDto {
  @IsUUID()
  @IsNotEmpty()
  projectId!: string;

  @IsISO8601()
  startedAt!: string;

  @IsISO8601()
  stoppedAt!: string;

  /** Granice bieżącej doby lokalnej klienta — jak `localDayBounds()` / stats. */
  @IsISO8601()
  from!: string;

  @IsISO8601()
  to!: string;
}
