import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  employerPresentationLabel,
  SYSTEM_SELF_EMPLOYER_NAME,
  type EmployerId,
  type ProjectId,
  type UserId,
} from "@time-tracking/shared";
import type { Project } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

export type ProjectView = {
  id: ProjectId;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: EmployerId | null;
  employerName: string;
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
      where: { userId },
      include: { employer: true },
      orderBy: { name: "asc" },
    });
    return projects.map((p) => toView(p, p.employer));
  }

  async get(userId: UserId, id: ProjectId): Promise<ProjectView> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId },
      include: { employer: true },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }
    return toView(project, project.employer);
  }

  async create(
    userId: UserId,
    input: {
      name: string;
      employerId?: EmployerId;
      self?: boolean;
      stack?: string;
      githubUrl?: string;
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
      },
      include: { employer: true },
    });

    const jobId = await this.queue.enqueueSheetsCreate(project.id);
    this.logger.log(
      `Project created id=${project.id} name=${project.name} — sheets create jobId=${jobId ?? "null"}`,
    );
    return toView(project, project.employer);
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

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(employerTouched ? { employerId: employerIdPatch ?? null } : {}),
        ...(input.stack !== undefined ? { stack: input.stack } : {}),
        ...(input.githubUrl !== undefined
          ? { githubUrl: input.githubUrl }
          : {}),
      },
      include: { employer: true },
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

    return toView(project, project.employer);
  }

  async remove(userId: UserId, id: ProjectId): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId },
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
      await tx.project.delete({ where: { id } });
    });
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
      where: { id, userId },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }
    return project;
  }
}

function toView(
  row: Project,
  employer: { isSystem: boolean; name: string } | null,
): ProjectView {
  return {
    id: asProjectId(row.id),
    name: row.name,
    stack: row.stack,
    githubUrl: row.githubUrl,
    employerId: row.employerId ? asEmployerId(row.employerId) : null,
    employerName: employerPresentationLabel(employer),
  };
}
