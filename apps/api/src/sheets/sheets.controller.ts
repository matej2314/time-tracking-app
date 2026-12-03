import { Controller, Get, UseGuards } from "@nestjs/common";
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
}
