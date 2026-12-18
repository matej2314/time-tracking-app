import { IsIn, IsISO8601, IsOptional, IsUUID } from "class-validator";

export class StatsStatisticsQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  employerId?: string;

  @IsOptional()
  @IsUUID()
  taskId?: string;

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
  @IsIn(["true"])
  noEmployer?: "true";

  @IsOptional()
  @IsIn(["true"])
  noTask?: "true";
}
