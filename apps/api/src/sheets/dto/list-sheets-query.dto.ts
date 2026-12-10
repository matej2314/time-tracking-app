import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, Min } from "class-validator";

export const SHEET_PAGE_SIZES = [10, 25, 50, 100] as const;
export type SheetPageSize = (typeof SHEET_PAGE_SIZES)[number];

export class ListSheetsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn(SHEET_PAGE_SIZES)
  pageSize?: number;
}
