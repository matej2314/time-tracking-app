import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";

export class ProjectTaskItemDto {
  @IsOptional()
  @IsUUID()
  taskId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  taskName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  taskDescription?: string | null;
}
