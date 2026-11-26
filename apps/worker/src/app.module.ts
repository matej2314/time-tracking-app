import { Module } from "@nestjs/common";
import { PING } from "@time-tracking/shared";

@Module({})
export class AppModule {
  constructor() {
    // Touch shared package so workspace resolve is exercised at boot.
    void PING;
  }
}
