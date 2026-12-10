import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from "@nestjs/common";
import { asSheetId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import {
  ListSheetsQueryDto,
  type SheetPageSize,
} from "./dto/list-sheets-query.dto";
import {
  SheetsService,
  type SheetView,
  type SheetsListResult,
} from "./sheets.service";

@Controller("sheets")
@UseGuards(AuthGuard)
export class SheetsController {
  constructor(private readonly sheets: SheetsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListSheetsQueryDto,
  ): Promise<SheetView[] | SheetsListResult> {
    const hasPage = query.page !== undefined;
    const hasPageSize = query.pageSize !== undefined;
    if (hasPage !== hasPageSize) {
      throw new BadRequestException(
        "page and pageSize must both be provided or both omitted",
      );
    }
    if (hasPage && hasPageSize) {
      return this.sheets.list(user.id, {
        page: query.page as number,
        pageSize: query.pageSize as SheetPageSize,
      });
    }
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
