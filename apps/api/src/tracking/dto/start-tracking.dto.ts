import { IsNotEmpty, IsOptional, IsUUID } from "class-validator";

export class StartTrackingDto {
  @IsUUID()
  @IsNotEmpty()
  projectId!: string;

  @IsOptional()
  @IsUUID()
  taskId?: string;
}
