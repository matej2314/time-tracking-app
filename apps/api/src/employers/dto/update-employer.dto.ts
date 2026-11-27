import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateEmployerDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(120)
  name!: string;
}
