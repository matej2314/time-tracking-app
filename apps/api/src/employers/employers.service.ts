import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Employer } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";

export type EmployerView = {
  id: string;
  name: string;
};

@Injectable()
export class EmployersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<EmployerView[]> {
    const rows = await this.prisma.employer.findMany({
      where: { userId },
      orderBy: { name: "asc" },
    });
    return rows.map(toView);
  }

  async get(userId: string, id: string): Promise<EmployerView> {
    return toView(await this.findOwned(userId, id));
  }

  async create(userId: string, name: string): Promise<EmployerView> {
    const row = await this.prisma.employer.create({
      data: { userId, name },
    });
    return toView(row);
  }

  async update(
    userId: string,
    id: string,
    name: string,
  ): Promise<EmployerView> {
    await this.findOwned(userId, id);
    const row = await this.prisma.employer.update({
      where: { id },
      data: { name },
    });
    return toView(row);
  }

  async remove(userId: string, id: string): Promise<void> {
    const employer = await this.prisma.employer.findFirst({
      where: { id, userId },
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

  private async findOwned(userId: string, id: string): Promise<Employer> {
    const employer = await this.prisma.employer.findFirst({
      where: { id, userId },
    });
    if (!employer) {
      throw new NotFoundException("Employer not found");
    }
    return employer;
  }
}

function toView(row: Employer): EmployerView {
  return { id: row.id, name: row.name };
}
