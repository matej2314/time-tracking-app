import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  asEmployerId,
  type EmployerId,
  type UserId,
} from "@time-tracking/shared";
import type { Employer } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";

export type EmployerView = {
  id: EmployerId;
  name: string;
  note: string | null;
  /** Liczba projektów przypisanych do pracodawcy (lista UI jak mockup 1). */
  projectCount: number;
};

function normalizeNote(note: string | null | undefined): string | null {
  if (note == null) return null;
  const trimmed = note.trim();
  return trimmed === "" ? null : trimmed;
}

@Injectable()
export class EmployersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: UserId): Promise<EmployerView[]> {
    const rows = await this.prisma.employer.findMany({
      where: { userId, isSystem: false },
      orderBy: { name: "asc" },
      include: { _count: { select: { projects: true } } },
    });
    return rows.map((row) => toView(row, row._count.projects));
  }

  async get(userId: UserId, id: EmployerId): Promise<EmployerView> {
    const row = await this.prisma.employer.findFirst({
      where: { id, userId, isSystem: false },
      include: { _count: { select: { projects: true } } },
    });
    if (!row) {
      throw new NotFoundException("Employer not found");
    }
    return toView(row, row._count.projects);
  }

  async create(
    userId: UserId,
    name: string,
    note?: string | null,
  ): Promise<EmployerView> {
    const row = await this.prisma.employer.create({
      data: {
        userId,
        name,
        note: normalizeNote(note),
        isSystem: false,
      },
    });
    return toView(row, 0);
  }

  async update(
    userId: UserId,
    id: EmployerId,
    name: string,
    note?: string | null,
  ): Promise<EmployerView> {
    await this.findOwned(userId, id);
    const data: { name: string; note?: string | null } = { name };
    if (note !== undefined) {
      data.note = normalizeNote(note);
    }
    const row = await this.prisma.employer.update({
      where: { id },
      data,
      include: { _count: { select: { projects: true } } },
    });
    return toView(row, row._count.projects);
  }

  async remove(userId: UserId, id: EmployerId): Promise<void> {
    const employer = await this.prisma.employer.findFirst({
      where: { id, userId, isSystem: false },
      include: { _count: { select: { projects: true } } },
    });
    if (!employer) {
      throw new NotFoundException("Employer not found");
    }
    if (employer._count.projects > 0) {
      throw new ConflictException("Employer has projects");
    }
    await this.prisma.employer.delete({ where: { id } });
  }

  private async findOwned(userId: UserId, id: EmployerId): Promise<Employer> {
    const employer = await this.prisma.employer.findFirst({
      where: { id, userId, isSystem: false },
    });
    if (!employer) {
      throw new NotFoundException("Employer not found");
    }
    return employer;
  }
}

function toView(
  row: Pick<Employer, "id" | "name" | "note">,
  projectCount: number,
): EmployerView {
  return {
    id: asEmployerId(row.id),
    name: row.name,
    note: row.note ?? null,
    projectCount,
  };
}
