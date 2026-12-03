import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from "@nestjs/common";
import { asSheetId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { SheetsService, type SheetView } from "./sheets.service";

@Controller("sheets")
@UseGuards(AuthGuard)
export class SheetsController {
  constructor(private readonly sheets: SheetsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<SheetView[]> {
    return this.sheets.list(user.id);
  }

  @Delete(":sheetId")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("sheetId", ParseUUIDPipe) sheetId: string,
  ): Promise<void> {
    await this.sheets.remove(user.id, asSheetId(sheetId));
  }
}
