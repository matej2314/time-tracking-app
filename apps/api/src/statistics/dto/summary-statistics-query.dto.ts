import { IsIn, IsISO8601, IsOptional, IsUUID } from "class-validator";

/** Query treściowe jak lista `/intervals`, bez paginacji. */
export class SummaryStatisticsQueryDto {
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
}
