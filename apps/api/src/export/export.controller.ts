import {
  Controller,
  Get,
  Query,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import { asEmployerId, asProjectId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { ExportQueryDto } from "./dto/export-query.dto";
import { ExportService } from "./export.service";

@Controller("export")
@UseGuards(AuthGuard)
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get()
  async export(
    @CurrentUser() user: AuthUser,
    @Query() query: ExportQueryDto,
  ): Promise<StreamableFile> {
    const buffer = await this.exportService.buildXlsx(user.id, {
      ...(query.projectId !== undefined
        ? { projectId: asProjectId(query.projectId) }
        : {}),
      ...(query.employerId !== undefined
        ? { employerId: asEmployerId(query.employerId) }
        : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
    });

    return new StreamableFile(buffer, {
      type: this.exportService.mimeType(),
      disposition: 'attachment; filename="intervals-export.xlsx"',
      length: buffer.byteLength,
    });
  }
}
