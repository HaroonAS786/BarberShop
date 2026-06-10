import { Injectable } from "@nestjs/common";
import { NotificationType, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ConsoleEmailProvider, ConsoleSmsProvider, EmailProvider, SmsProvider } from "./notification-providers";

@Injectable()
export class NotificationsService {
  private readonly emailProvider: EmailProvider = new ConsoleEmailProvider();
  private readonly smsProvider: SmsProvider = new ConsoleSmsProvider();

  constructor(private readonly prisma: PrismaService) {}

  listForUser(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });
  }

  async notifyUser(input: {
    userId?: string | null;
    email?: string | null;
    phone?: string | null;
    title: string;
    message: string;
    type?: NotificationType;
  }) {
    if (input.userId) {
      await this.prisma.notification.create({
        data: {
          userId: input.userId,
          title: input.title,
          message: input.message,
          type: input.type ?? "SYSTEM"
        }
      });
    }
    if (input.email) await this.emailProvider.sendEmail(input.email, input.title, input.message);
    if (input.phone) await this.smsProvider.sendSms(input.phone, input.message);
  }

  async markRead(userId: string, id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() }
    });
  }

  async log(data: Prisma.AuditLogCreateInput) {
    return this.prisma.auditLog.create({ data });
  }
}
