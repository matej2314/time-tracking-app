import { Module, forwardRef } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ApiKeysController } from "./api-keys.controller";
import { ApiKeysService } from "./api-keys.service";
import { CookieAuthGuard } from "./cookie-auth.guard";

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [ApiKeysController],
  providers: [ApiKeysService, CookieAuthGuard],
  exports: [ApiKeysService],
})
export class ApiKeysModule {}
