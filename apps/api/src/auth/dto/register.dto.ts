import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { IsEmail, IsString, ValidateBy } from "class-validator";

const REGISTER_PASSWORD_MESSAGE =
  "Password must be 12-32 characters with at least one digit, one A-Z letter, and one allowed special character";

function IsRegisterPassword() {
  return ValidateBy({
    name: "isRegisterPassword",
    validator: {
      validate: (value: unknown): boolean =>
        typeof value === "string" && meetsRegisterPasswordPolicy(value),
      defaultMessage: (): string => REGISTER_PASSWORD_MESSAGE,
    },
  });
}

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsRegisterPassword()
  password!: string;
}
