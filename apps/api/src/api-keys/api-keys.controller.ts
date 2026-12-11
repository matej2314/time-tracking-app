import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { asApiKeyId } from "@time-tracking/shared";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { CookieAuthGuard } from "./cookie-auth.guard";
import { CreateApiKeyDto } from "./dto/create-api-key.dto";
import {
  ApiKeysService,
  type ApiKeyCreated,
  type ApiKeyListItem,
} from "./api-keys.service";

@Controller("api-keys")
@UseGuards(CookieAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<ApiKeyListItem[]> {
    return this.apiKeys.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateApiKeyDto,
  ): Promise<ApiKeyCreated> {
    return this.apiKeys.create(user.id, body.keyName);
  }

  @Delete(":keyId")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("keyId", ParseUUIDPipe) keyId: string,
  ): Promise<void> {
    await this.apiKeys.remove(user.id, asApiKeyId(keyId));
  }
}
