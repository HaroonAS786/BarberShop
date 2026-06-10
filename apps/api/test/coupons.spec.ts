import { BadRequestException } from "@nestjs/common";
import { CouponsService } from "../src/coupons/coupons.service";

describe("CouponsService", () => {
  it("calculates percentage discounts and caps totals", async () => {
    const service = new CouponsService({
      coupon: {
        findUnique: jest.fn().mockResolvedValue({
          id: "c1",
          code: "WELCOME10",
          discountType: "PERCENTAGE",
          discountValue: 10,
          maxUsage: 5,
          usedCount: 0,
          startsAt: null,
          expiresAt: null,
          status: "ACTIVE"
        })
      }
    } as any);

    await expect(service.validate("welcome10", 100)).resolves.toMatchObject({ valid: true, discountAmount: 10, total: 90 });
  });

  it("rejects exhausted coupons", async () => {
    const service = new CouponsService({
      coupon: {
        findUnique: jest.fn().mockResolvedValue({
          id: "c1",
          code: "VIP25",
          discountType: "FIXED",
          discountValue: 25,
          maxUsage: 1,
          usedCount: 1,
          startsAt: null,
          expiresAt: null,
          status: "ACTIVE"
        })
      }
    } as any);

    await expect(service.validate("VIP25", 100)).rejects.toBeInstanceOf(BadRequestException);
  });
});
