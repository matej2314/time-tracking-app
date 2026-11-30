import { plainToInstance } from "class-transformer";
import {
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
  return parsed;
}
