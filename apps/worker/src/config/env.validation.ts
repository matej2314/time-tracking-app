import { plainToInstance } from "class-transformer";
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  validateSync,
} from "class-validator";

class WorkerEnv {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  PORT?: string;

  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  @IsOptional()
  @IsString()
  SYNC_SWEEPER_INTERVAL_MS?: string;

  @IsOptional()
  @IsIn(["mock", "google"])
  SHEETS_ADAPTER?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  @IsOptional()
  @IsString()
  GOOGLE_REFRESH_TOKEN?: string;
}

export function validateWorkerEnv(config: Record<string, unknown>): WorkerEnv {
  const parsed = plainToInstance(WorkerEnv, config, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(parsed, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid worker env: ${errors.map((e) => Object.values(e.constraints ?? {}).join(", ")).join("; ")}`,
    );
  }
  const adapter = (parsed.SHEETS_ADAPTER ?? "mock").toLowerCase();
  if (adapter === "google") {
    // GOOGLE_REFRESH_TOKEN comes from OAuth into `.env.google` after boot — checked at call time.
    if (!parsed.GOOGLE_CLIENT_ID || !parsed.GOOGLE_CLIENT_SECRET) {
      throw new Error(
        "Invalid worker env: SHEETS_ADAPTER=google requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET",
      );
    }
  }
  return parsed;
}
