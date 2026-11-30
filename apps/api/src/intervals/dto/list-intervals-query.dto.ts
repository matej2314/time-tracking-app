import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Min,
} from "class-validator";

export const INTERVAL_PAGE_SIZES = [10, 25, 50, 100] as const;
export type IntervalPageSize = (typeof INTERVAL_PAGE_SIZES)[number];

export class ListIntervalsQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsIn(["work", "pause"])
  type?: "work" | "pause";

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn(INTERVAL_PAGE_SIZES)
  pageSize?: number = 25;
}
