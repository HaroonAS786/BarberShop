import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

const safeUserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
  customerProfile: true,
  barberProfile: { include: { branch: true } }
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findForAuth(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: safeUserSelect });
    if (!user) throw new NotFoundException("User not found.");
    return user;
  }

  updateProfile(id: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: safeUserSelect
    });
  }

  listCustomers() {
    return this.prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: safeUserSelect,
      orderBy: { createdAt: "desc" }
    });
  }
}
