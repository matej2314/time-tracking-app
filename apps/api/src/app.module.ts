import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProjectsModule } from "./projects/projects.module";
import { QueueModule } from "./queue/queue.module";
import { TrackingModule } from "./tracking/tracking.module";

@Module({
  imports: [
    PrismaModule,
    QueueModule,
    AuthModule,
    TrackingModule,
    ProjectsModule,
    HealthModule,
  ],
})
export class AppModule {}
