import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { asEmployerId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { CreateEmployerDto } from "./dto/create-employer.dto";
import { UpdateEmployerDto } from "./dto/update-employer.dto";
import { EmployersService, type EmployerView } from "./employers.service";

@Controller("employers")
@UseGuards(AuthGuard)
export class EmployersController {
  constructor(private readonly employers: EmployersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<EmployerView[]> {
    return this.employers.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateEmployerDto,
  ): Promise<EmployerView> {
    return this.employers.create(user.id, body.name, body.note);
  }

  @Get(":id")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<EmployerView> {
    return this.employers.get(user.id, asEmployerId(id));
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateEmployerDto,
  ): Promise<EmployerView> {
    return this.employers.update(
      user.id,
      asEmployerId(id),
      body.name,
      body.note,
    );
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.employers.remove(user.id, asEmployerId(id));
  }
}
