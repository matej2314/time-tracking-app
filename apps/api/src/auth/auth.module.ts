import { Module, forwardRef } from "@nestjs/common";
import { ApiKeysModule } from "../api-keys/api-keys.module";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import { GoogleLoginService } from "./google-login.service";

@Module({
  imports: [forwardRef(() => ApiKeysModule)],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, GoogleLoginService],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
