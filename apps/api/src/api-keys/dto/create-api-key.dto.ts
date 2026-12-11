import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(120)
  keyName!: string;
}
