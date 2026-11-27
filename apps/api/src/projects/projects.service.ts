import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Project } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

export type ProjectView = {
  id: string;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  employerId: string;
  employerName: string;
};

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  async list(userId: string): Promise<ProjectView[]> {
    const projects = await this.prisma.project.findMany({
      where: { userId },
      include: { employer: true },
      orderBy: { name: "asc" },
    });
    return projects.map((p) => toView(p, p.employer.name));
  }

  async get(userId: string, id: string): Promise<ProjectView> {
    const project = await this.prisma.project.findFirst({
      where: { id, userId },
      include: { employer: true },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }
    return toView(project, project.employer.name);
  }

  async create(
    userId: string,
    input: {
      name: string;
      employerId: string;
      stack?: string;
      githubUrl?: string;
    },
  ): Promise<ProjectView> {
    const employer = await this.prisma.employer.findFirst({
      where: { id: input.employerId, userId },
    });
    if (!employer) {
      throw new NotFoundException("Employer not found");
    }

    const project = await this.prisma.project.create({
      data: {
        userId,
        employerId: input.employerId,
        name: input.name,
        stack: input.stack ?? null,
        githubUrl: input.githubUrl ?? null,
      },
      include: { employer: true },
    });

    await this.queue.enqueueSheetsCreate(project.id);
    return toView(project, project.employer.name);
  }

  async update(
    userId: string,
    id: string,
    input: {
      name?: string;
      employerId?: string;
      stack?: string | null;
      githubUrl?: string | null;
    },
  ): Promise<ProjectView> {
    await this.findOwned(userId, id);

    if (input.employerId !== undefined) {
      const employer = await this.prisma.employer.findFirst({
        where: { id: input.employerId, userId },
      });
      if (!employer) {
        throw new NotFoundException("Employer not found");
      }
    }

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.employerId !== undefined
          ? { employerId: input.employerId }
          : {}),
        ...(input.stack !== undefined ? { stack: input.stack } : {}),
        ...(input.githubUrl !== undefined
          ? { githubUrl: input.githubUrl }
          : {}),
      },
      include: { employer: true },
    });
    return toView(project, project.employer.name);
  }

  async remove(userId: string, id: string): Promise<void> {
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

    if (project.sheet) {
      await this.queue.enqueueSheetsDelete(
        project.id,
        project.sheet.spreadsheetId,
      );
    }

    await this.prisma.project.delete({ where: { id } });
  }

  private async findOwned(userId: string, id: string): Promise<Project> {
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
  employerName: string,
): ProjectView {
  return {
    id: row.id,
    name: row.name,
    stack: row.stack,
    githubUrl: row.githubUrl,
    employerId: row.employerId,
    employerName,
  };
}
