import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { PrismaService } from "../prisma/prisma.service";

@Controller("projects")
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser): Promise<
    Array<{
      id: string;
      name: string;
      stack: string | null;
      employerName: string;
    }>
  > {
    const projects = await this.prisma.project.findMany({
      where: { userId: user.id },
      include: { employer: true },
      orderBy: { name: "asc" },
    });
    return projects.map((p) => ({
      id: p.id,
      name: p.name,
      stack: p.stack,
      employerName: p.employer.name,
    }));
  }
}
