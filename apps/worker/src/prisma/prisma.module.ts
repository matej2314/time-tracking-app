import { Global, Module } from "@nestjs/common";
import { PrismaClient } from "@time-tracking/db";

export const PRISMA = PrismaClient;

@Global()
@Module({
  providers: [
    {
      provide: PrismaClient,
      useFactory: (): PrismaClient => new PrismaClient(),
    },
  ],
  exports: [PrismaClient],
})
export class PrismaModule {}
