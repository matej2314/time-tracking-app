import { plainToInstance } from "class-transformer";
import {
  IsBooleanString,
  IsNotEmpty,
  IsOptional,
  IsString,
  validateSync,
} from "class-validator";

class ApiEnv {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  @IsOptional()
  @IsString()
  PORT?: string;

  @IsOptional()
  @IsBooleanString()
  COOKIE_SECURE?: string;

  @IsOptional()
  @IsString()
  LOG_LEVEL?: string;

  /** `memory` = kolejka in-process; brak / inna wartość = pg-boss. */
  @IsOptional()
  @IsString()
  QUEUE_DRIVER?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_SECRET?: string;

  @IsOptional()
  @IsString()
  GOOGLE_REDIRECT_URI?: string;

  @IsOptional()
  @IsString()
  GOOGLE_LOGIN_REDIRECT_URI?: string;

  @IsOptional()
  @IsString()
  GOOGLE_TOKEN_ENCRYPTION_KEY?: string;

  /** Nieustawiona lub pusta → nikt nie jest adminem. */
  @IsOptional()
  @IsString()
  ADMIN_EMAIL_ADDRESS?: string;
}

export function validateApiEnv(config: Record<string, unknown>): ApiEnv {
  const parsed = plainToInstance(ApiEnv, config, {
    enableImplicitConversion: false,
  });
  const errors = validateSync(parsed, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid API env: ${errors.map((e) => Object.values(e.constraints ?? {}).join(", ")).join("; ")}`,
    );
  }
  return parsed;
}
