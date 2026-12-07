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
};

@Injectable()
export class EmployersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: UserId): Promise<EmployerView[]> {
    const rows = await this.prisma.employer.findMany({
      where: { userId, isSystem: false },
      orderBy: { name: "asc" },
    });
    return rows.map(toView);
  }

  async get(userId: UserId, id: EmployerId): Promise<EmployerView> {
    return toView(await this.findOwned(userId, id));
  }

  async create(userId: UserId, name: string): Promise<EmployerView> {
    const row = await this.prisma.employer.create({
      data: { userId, name, isSystem: false },
    });
    return toView(row);
  }

  async update(
    userId: UserId,
    id: EmployerId,
    name: string,
  ): Promise<EmployerView> {
    await this.findOwned(userId, id);
    const row = await this.prisma.employer.update({
      where: { id },
      data: { name },
    });
    return toView(row);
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

function toView(row: Employer): EmployerView {
  return { id: asEmployerId(row.id), name: row.name };
}
