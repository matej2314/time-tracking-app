import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @IsUUID()
  @IsNotEmpty()
  employerId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  stack?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  githubUrl?: string;
}
