import { IsNotEmpty, IsUUID } from "class-validator";

export class StartTrackingDto {
  @IsUUID()
  @IsNotEmpty()
  projectId!: string;
}
