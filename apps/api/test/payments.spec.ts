import { PaymentsService } from "../src/payments/payments.service";

describe("PaymentsService", () => {
  it("treats duplicate webhook events as idempotent", async () => {
    const prisma = {
      webhookEvent: {
        create: jest.fn().mockRejectedValue({ code: "P2002" })
      }
    };
    const config = { get: jest.fn().mockReturnValue("whsec_mock") };
    const payments = new PaymentsService(prisma as any, config as any, {} as any);

    await expect(
      payments.handleStripeWebhook(undefined, {
        id: "evt_1",
        type: "checkout.session.completed",
        data: { object: { metadata: {} } }
      })
    ).resolves.toEqual({ received: true, duplicate: true });
  });
});
