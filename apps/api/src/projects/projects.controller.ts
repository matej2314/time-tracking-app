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
import { asEmployerId, asProjectId, asTaskId } from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";
import { ProjectsService, type ProjectView } from "./projects.service";

function mapTaskItems(
  tasks: CreateProjectDto["tasks"] | UpdateProjectDto["tasks"],
) {
  if (tasks === undefined) return undefined;
  return tasks.map((t) => ({
    taskName: t.taskName,
    ...(t.taskId !== undefined ? { taskId: asTaskId(t.taskId) } : {}),
    ...(t.taskDescription !== undefined
      ? { taskDescription: t.taskDescription }
      : {}),
  }));
}

@Controller("projects")
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<ProjectView[]> {
    return this.projects.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateProjectDto,
  ): Promise<ProjectView> {
    const tasks = mapTaskItems(body.tasks);
    return this.projects.create(user.id, {
      name: body.name,
      self: body.self === true,
      ...(typeof body.employerId === "string"
        ? { employerId: asEmployerId(body.employerId) }
        : {}),
      ...(body.stack !== undefined ? { stack: body.stack } : {}),
      ...(body.githubUrl !== undefined ? { githubUrl: body.githubUrl } : {}),
      ...(tasks !== undefined ? { tasks } : {}),
    });
  }

  @Get(":id")
  get(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<ProjectView> {
    return this.projects.get(user.id, asProjectId(id));
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateProjectDto,
  ): Promise<ProjectView> {
    const tasks = mapTaskItems(body.tasks);
    return this.projects.update(user.id, asProjectId(id), {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.self !== undefined ? { self: body.self } : {}),
      ...(body.employerId !== undefined
        ? { employerId: asEmployerId(body.employerId) }
        : {}),
      ...(body.stack !== undefined ? { stack: body.stack } : {}),
      ...(body.githubUrl !== undefined ? { githubUrl: body.githubUrl } : {}),
      ...(tasks !== undefined ? { tasks } : {}),
    });
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.projects.remove(user.id, asProjectId(id));
  }
}
