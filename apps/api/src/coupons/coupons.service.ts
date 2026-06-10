import { BadRequestException, Injectable } from "@nestjs/common";
import { Coupon, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCouponDto, UpdateCouponDto } from "./dto/coupon.dto";

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.coupon.findMany({ orderBy: { code: "asc" } });
  }

  async validate(code: string, subtotal: number | Prisma.Decimal) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    const subtotalNumber = Number(subtotal);
    this.assertValid(coupon);
    const discountAmount = this.calculateDiscount(coupon, subtotalNumber);
    return {
      valid: true,
      coupon,
      discountAmount,
      total: Math.max(0, subtotalNumber - discountAmount)
    };
  }

  async consume(code: string, tx: Prisma.TransactionClient = this.prisma) {
    const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    this.assertValid(coupon);
    return tx.coupon.update({
      where: { id: coupon.id },
      data: { usedCount: { increment: 1 } }
    });
  }

  create(dto: CreateCouponDto) {
    return this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        discountType: dto.discountType,
        discountValue: new Prisma.Decimal(dto.discountValue),
        maxUsage: dto.maxUsage,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined
      }
    });
  }

  update(id: string, dto: UpdateCouponDto) {
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...dto,
        discountValue: dto.discountValue === undefined ? undefined : new Prisma.Decimal(dto.discountValue),
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined
      }
    });
  }

  archive(id: string) {
    return this.prisma.coupon.update({ where: { id }, data: { status: "ARCHIVED" } });
  }

  private assertValid(coupon: Coupon | null): asserts coupon is Coupon {
    if (!coupon || coupon.status !== "ACTIVE") throw new BadRequestException("Coupon is invalid.");
    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) throw new BadRequestException("Coupon is not active yet.");
    if (coupon.expiresAt && coupon.expiresAt < now) throw new BadRequestException("Coupon has expired.");
    if (coupon.maxUsage !== null && coupon.usedCount >= coupon.maxUsage) throw new BadRequestException("Coupon usage limit has been reached.");
  }

  private calculateDiscount(coupon: Coupon, subtotal: number) {
    if (coupon.discountType === "PERCENTAGE") {
      return Math.min(subtotal, subtotal * (Number(coupon.discountValue) / 100));
    }
    return Math.min(subtotal, Number(coupon.discountValue));
  }
}
