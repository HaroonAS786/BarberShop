import { Module } from "@nestjs/common";
import { AppointmentsModule } from "../appointments/appointments.module";
import { AuthModule } from "../auth/auth.module";
import { AdminController } from "./admin.controller";

@Module({
  imports: [AuthModule, AppointmentsModule],
  controllers: [AdminController]
})
export class AdminModule {}
