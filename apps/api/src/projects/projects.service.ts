import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTaskId,
  employerPresentationLabel,
  SYSTEM_SELF_EMPLOYER_NAME,
  type EmployerId,
  type ProjectId,
  type TaskId,
  type UserId,
} from "@time-tracking/shared";
import type { Project, Task } from "@time-tracking/db";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

export type ProjectTaskView = {
  taskId: TaskId;
  taskName: string;
  taskDescription: string | null;
};

export type ProjectView = {
  id: ProjectId;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: EmployerId | null;
  employerName: string;
  employerIsSystem: boolean;
  tasks: ProjectTaskView[];
};

type ProjectTaskInput = {
  taskId?: TaskId;
  taskName: string;
  taskDescription?: string | null;
};

type ProjectWithRelations = Project & {
  employer: { isSystem: boolean; name: string } | null;
  tasks: Task[];
};

const activeTasksInclude = {
  where: { deletedAt: null },
  orderBy: { createdAt: "asc" as const },
};

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  async list(userId: UserId): Promise<ProjectView[]> {
    const projects = await this.prisma.project.findMany({
      where: { userId, deletedAt: null },
      include: { employer: true, tasks: activeTasksInclude },
      orderBy: { name: "asc" },
    });
    return projects.map((p) => toView(p));
  }

  async get(userId: UserId, id: ProjectId): Promise<ProjectView> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
      include: { employer: true, tasks: activeTasksInclude },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }
    return toView(project);
  }

  async create(
    userId: UserId,
    input: {
      name: string;
      employerId?: EmployerId;
      self?: boolean;
      stack?: string;
      githubUrl?: string;
      tasks?: ProjectTaskInput[];
    },
  ): Promise<ProjectView> {
    const employerId = await this.resolveEmployerId(userId, {
      self: input.self === true,
      ...(input.employerId !== undefined
        ? { employerId: input.employerId }
        : {}),
    });

    const project = await this.prisma.project.create({
      data: {
        userId,
        employerId,
        name: input.name,
        stack: input.stack ?? null,
        githubUrl: input.githubUrl ?? null,
        ...(input.tasks !== undefined && input.tasks.length > 0
          ? {
              tasks: {
                create: input.tasks.map((t) => ({
                  taskName: t.taskName,
                  taskDescription: t.taskDescription ?? null,
                })),
              },
            }
          : {}),
      },
      include: { employer: true, tasks: activeTasksInclude },
    });

    const jobId = await this.queue.enqueueSheetsCreate(project.id);
    this.logger.log(
      `Project created id=${project.id} name=${project.name} — sheets create jobId=${jobId ?? "null"}`,
    );
    return toView(project);
  }

  async update(
    userId: UserId,
    id: ProjectId,
    input: {
      name?: string;
      employerId?: EmployerId;
      self?: boolean;
      stack?: string | null;
      githubUrl?: string | null;
      tasks?: ProjectTaskInput[];
    },
  ): Promise<ProjectView> {
    const previous = await this.findOwned(userId, id);

    const employerTouched =
      input.self === true ||
      input.employerId !== undefined ||
      input.self === false;

    let employerIdPatch: string | null | undefined;
    if (employerTouched) {
      employerIdPatch = await this.resolveEmployerId(userId, {
        self: input.self === true,
        ...(input.employerId !== undefined
          ? { employerId: input.employerId }
          : {}),
      });
    }

    const project = await this.prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(employerTouched ? { employerId: employerIdPatch ?? null } : {}),
          ...(input.stack !== undefined ? { stack: input.stack } : {}),
          ...(input.githubUrl !== undefined
            ? { githubUrl: input.githubUrl }
            : {}),
        },
      });

      if (input.tasks !== undefined) {
        await this.syncTasks(tx, id, input.tasks);
      }

      return tx.project.findFirstOrThrow({
        where: { id },
        include: { employer: true, tasks: activeTasksInclude },
      });
    });

    const nameChanged =
      input.name !== undefined && input.name !== previous.name;
    if (nameChanged) {
      const activeSheet = await this.prisma.sheet.findFirst({
        where: { projectId: id, status: "active" },
      });
      if (activeSheet) {
        const jobId = await this.queue.enqueueSheetsUpdateSpreadsheetTitle(
          project.id,
        );
        this.logger.log(
          `Project renamed id=${project.id} name=${project.name} — sheets title jobId=${jobId ?? "null"}`,
        );
      }
    }

    return toView(project);
  }

  async remove(userId: UserId, id: ProjectId): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
      include: { sheet: true },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }

    const active = await this.prisma.tracking.findFirst({
      where: { projectId: id, stoppedAt: null },
    });
    if (active) {
      throw new ConflictException("Project has an active tracking session");
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      if (project.sheet) {
        await tx.sheet.update({
          where: { id: project.sheet.id },
          data: {
            status: "archived",
            projectId: null,
            projectName: project.name,
          },
        });
        this.logger.log(
          `Project remove id=${project.id} — sheet archived id=${project.sheet.id} spreadsheetId=${project.sheet.spreadsheetId}`,
        );
      }
      await tx.task.updateMany({
        where: { projectId: id, deletedAt: null },
        data: { deletedAt: now },
      });
      await tx.project.update({
        where: { id },
        data: { deletedAt: now },
      });
    });
  }

  private async syncTasks(
    tx: Prisma.TransactionClient,
    projectId: ProjectId,
    tasks: ProjectTaskInput[],
  ): Promise<void> {
    const active = await tx.task.findMany({
      where: { projectId, deletedAt: null },
    });
    const keepIds = new Set(
      tasks.flatMap((t) => (t.taskId !== undefined ? [String(t.taskId)] : [])),
    );
    const now = new Date();

    for (const item of tasks) {
      if (item.taskId !== undefined) {
        const existing = active.find((t) => t.id === item.taskId);
        if (!existing) {
          throw new NotFoundException("Task not found");
        }
        await tx.task.update({
          where: { id: item.taskId },
          data: {
            taskName: item.taskName,
            taskDescription: item.taskDescription ?? null,
          },
        });
      } else {
        await tx.task.create({
          data: {
            projectId,
            taskName: item.taskName,
            taskDescription: item.taskDescription ?? null,
          },
        });
      }
    }

    for (const old of active) {
      if (!keepIds.has(old.id)) {
        await tx.task.update({
          where: { id: old.id },
          data: { deletedAt: now },
        });
      }
    }
  }

  private async resolveEmployerId(
    userId: UserId,
    input: { self?: boolean; employerId?: EmployerId },
  ): Promise<string | null> {
    if (input.self === true) {
      // self: true → ignoruj employerId (nawet gdy podany)
      const selfEmployer = await this.ensureSystemSelf(userId);
      return selfEmployer.id;
    }
    if (input.employerId !== undefined) {
      const row = await this.prisma.employer.findFirst({
        where: { id: input.employerId, userId, isSystem: false },
      });
      if (!row) {
        throw new NotFoundException("Employer not found");
      }
      return row.id;
    }
    return null;
  }

  private async ensureSystemSelf(
    userId: UserId,
  ): Promise<{ id: string; isSystem: boolean; name: string }> {
    const existing = await this.prisma.employer.findFirst({
      where: { userId, isSystem: true },
    });
    if (existing) {
      return existing;
    }
    try {
      return await this.prisma.employer.create({
        data: {
          userId,
          name: SYSTEM_SELF_EMPLOYER_NAME,
          isSystem: true,
        },
      });
    } catch {
      // race na partial unique — drugi create wygrał
      const again = await this.prisma.employer.findFirst({
        where: { userId, isSystem: true },
      });
      if (!again) {
        throw new ConflictException("System self employer unavailable");
      }
      return again;
    }
  }

  private async findOwned(userId: UserId, id: ProjectId): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }
    return project;
  }
}

function toView(row: ProjectWithRelations): ProjectView {
  return {
    id: asProjectId(row.id),
    name: row.name,
    stack: row.stack,
    githubUrl: row.githubUrl,
    employerId: row.employerId ? asEmployerId(row.employerId) : null,
    employerName: employerPresentationLabel(row.employer),
    employerIsSystem: row.employer?.isSystem ?? false,
    tasks: row.tasks.map((t) => ({
      taskId: asTaskId(t.id),
      taskName: t.taskName,
      taskDescription: t.taskDescription,
    })),
  };
}
