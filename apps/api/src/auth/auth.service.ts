import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto, VerifyEmailDto } from "./dto/auth.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService
  ) {}

  async register(dto: RegisterDto, role: Role = "CUSTOMER") {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new BadRequestException("An account with this email already exists.");

    const verificationToken = this.secureToken();
    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email.toLowerCase(),
        phone: dto.phone,
        role,
        passwordHash: await bcrypt.hash(dto.password, 12),
        emailVerificationHash: await bcrypt.hash(verificationToken, 12),
        emailVerificationExpires: new Date(Date.now() + 1000 * 60 * 60 * 24),
        customerProfile: role === "CUSTOMER" ? { create: {} } : undefined
      }
    });

    await this.notifications.notifyUser({
      userId: user.id,
      email: user.email,
      phone: user.phone,
      title: "Verify your BarberBook email",
      message: `Use this local verification token: ${verificationToken}`,
      type: "SYSTEM"
    });

    const tokens = await this.issueTokens(user.id, user.email, user.role);
    return { user: this.safeUser(user), ...tokens, verificationToken };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user) throw new UnauthorizedException("Invalid email or password.");
    if (user.status !== "ACTIVE") throw new UnauthorizedException("Your account is not active.");

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid email or password.");
    const tokens = await this.issueTokens(user.id, user.email, user.role);
    return { user: this.safeUser(user), ...tokens };
  }

  async logout(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
    return { success: true };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(refreshToken, {
        secret: this.config.get<string>("JWT_REFRESH_SECRET") ?? "dev-refresh-secret-change-me"
      });
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user?.refreshTokenHash || user.status !== "ACTIVE") throw new UnauthorizedException("Invalid refresh token.");
      const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!valid) throw new UnauthorizedException("Invalid refresh token.");
      return this.issueTokens(user.id, user.email, user.role);
    } catch {
      throw new UnauthorizedException("Invalid refresh token.");
    }
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user) return { success: true };
    const token = this.secureToken();
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: await bcrypt.hash(token, 12),
        resetTokenExpiresAt: new Date(Date.now() + 1000 * 60 * 30)
      }
    });
    await this.notifications.notifyUser({
      userId: user.id,
      email: user.email,
      title: "Reset your BarberBook password",
      message: `Use this local reset token: ${token}`,
      type: "SYSTEM"
    });
    return { success: true, resetToken: token };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const candidates = await this.prisma.user.findMany({
      where: { resetTokenHash: { not: null }, resetTokenExpiresAt: { gt: new Date() } }
    });
    const user = await this.findTokenOwner(candidates, dto.token, "resetTokenHash");
    if (!user) throw new BadRequestException("Password reset token is invalid or expired.");
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.password, 12),
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        refreshTokenHash: null
      }
    });
    return { success: true };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const candidates = await this.prisma.user.findMany({
      where: { emailVerificationHash: { not: null }, emailVerificationExpires: { gt: new Date() } }
    });
    const user = await this.findTokenOwner(candidates, dto.token, "emailVerificationHash");
    if (!user) throw new BadRequestException("Email verification token is invalid or expired.");
    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, emailVerificationHash: null, emailVerificationExpires: null }
    });
    return { success: true };
  }

  private async issueTokens(userId: string, email: string, role: Role) {
    const payload = { sub: userId, email, role };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>("JWT_SECRET") ?? "dev-secret-change-me",
      expiresIn: "15m"
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>("JWT_REFRESH_SECRET") ?? "dev-refresh-secret-change-me",
      expiresIn: "7d"
    });
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 12) }
    });
    return { accessToken, refreshToken };
  }

  private secureToken() {
    return crypto.randomBytes(32).toString("hex");
  }

  private safeUser<T extends { passwordHash: string; refreshTokenHash?: string | null; resetTokenHash?: string | null }>(user: T) {
    const safe = { ...user } as Partial<T>;
    delete safe.passwordHash;
    delete safe.refreshTokenHash;
    delete safe.resetTokenHash;
    return safe;
  }

  private async findTokenOwner<T extends { id: string }>(users: T[], token: string, field: keyof T) {
    for (const user of users) {
      const hash = user[field];
      if (typeof hash === "string" && (await bcrypt.compare(token, hash))) return user;
    }
    return null;
  }
}
