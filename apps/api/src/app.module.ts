import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { AdminModule } from "./admin/admin.module";
import { AppointmentsModule } from "./appointments/appointments.module";
import { AuditLogsModule } from "./audit-logs/audit-logs.module";
import { AuthModule } from "./auth/auth.module";
import { AvailabilityModule } from "./availability/availability.module";
import { BarbersModule } from "./barbers/barbers.module";
import { BranchesModule } from "./branches/branches.module";
import { CategoriesModule } from "./categories/categories.module";
import { CouponsModule } from "./coupons/coupons.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PaymentsModule } from "./payments/payments.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ReportsModule } from "./reports/reports.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { ServicesModule } from "./services/services.module";
import { UploadsModule } from "./uploads/uploads.module";
import { UsersModule } from "./users/users.module";
import { AppController } from "./app.controller";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 80 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    ServicesModule,
    BranchesModule,
    BarbersModule,
    AvailabilityModule,
    AppointmentsModule,
    PaymentsModule,
    CouponsModule,
    ReviewsModule,
    NotificationsModule,
    AdminModule,
    ReportsModule,
    UploadsModule,
    AuditLogsModule
  ],
  controllers: [AppController]
})
export class AppModule {}
