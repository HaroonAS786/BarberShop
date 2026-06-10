import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PaymentStatus, Prisma, Role } from "@prisma/client";
import Stripe from "stripe";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { CheckoutType, RefundDto } from "./dto/payment.dto";

@Injectable()
export class PaymentsService {
  private readonly stripe?: Stripe;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService
  ) {
    const key = this.config.get<string>("STRIPE_SECRET_KEY");
    if (key && key.startsWith("sk_") && key !== "sk_test_mock") {
      this.stripe = new Stripe(key, { apiVersion: "2024-06-20" });
    }
  }

  async createCheckoutSession(appointmentId: string, type: CheckoutType = CheckoutType.FULL) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { customer: true, services: { include: { service: true } } }
    });
    if (!appointment) throw new NotFoundException("Appointment not found.");
    if (appointment.paymentStatus === "PAID") throw new BadRequestException("Appointment is already paid.");
    if (appointment.paymentMethod !== "STRIPE") throw new BadRequestException("This appointment is configured for pay-at-shop.");

    const amount = Number(appointment.totalAmount);
    const payment = await this.prisma.payment.create({
      data: {
        appointmentId,
        userId: appointment.customerId,
        amount: new Prisma.Decimal(amount),
        status: "PENDING",
        provider: "STRIPE",
        type
      }
    });

    const frontendUrl = this.config.get<string>("FRONTEND_URL") ?? "http://localhost:3000";
    if (!this.stripe) {
      return {
        payment,
        checkoutUrl: `${frontendUrl}/book/confirmation?appointmentId=${appointmentId}&mockPayment=1`,
        mock: true
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: appointment.customer?.email ?? appointment.guestEmail ?? undefined,
      success_url: `${frontendUrl}/book/confirmation?appointmentId=${appointmentId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/book?appointmentId=${appointmentId}&payment=cancelled`,
      metadata: { appointmentId, paymentId: payment.id },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(amount * 100),
            product_data: {
              name: `BarberBook appointment ${appointment.bookingReference}`,
              description: appointment.services.map((item) => item.service.name).join(", ")
            }
          }
        }
      ]
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { providerSessionId: session.id }
    });

    return { paymentId: payment.id, checkoutUrl: session.url, sessionId: session.id };
  }

  async listMine(user: { sub: string; role: Role }) {
    return this.prisma.payment.findMany({
      where: user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? {} : { userId: user.sub },
      include: { appointment: true },
      orderBy: { createdAt: "desc" }
    });
  }

  async handleStripeWebhook(signature: string | undefined, body: unknown, rawBody?: Buffer) {
    const secret = this.config.get<string>("STRIPE_WEBHOOK_SECRET");
    let event: Stripe.Event | { id: string; type: string; data: { object: any } };

    if (this.stripe && secret && secret !== "whsec_mock") {
      if (!signature || !rawBody) throw new BadRequestException("Missing Stripe signature.");
      event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    } else {
      event = body as Stripe.Event;
    }

    if (!event?.id || !event.type) throw new BadRequestException("Invalid webhook event.");

    try {
      await this.prisma.webhookEvent.create({ data: { provider: "STRIPE", providerEventId: event.id } });
    } catch (error) {
      if (this.isUniqueConstraint(error)) return { received: true, duplicate: true };
      throw error;
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      await this.markPayment(session.metadata?.paymentId, session.metadata?.appointmentId, "PAID", session.payment_intent?.toString());
    }

    if (event.type === "checkout.session.async_payment_failed" || event.type === "payment_intent.payment_failed") {
      const object = event.data.object as any;
      await this.markPayment(object.metadata?.paymentId, object.metadata?.appointmentId, "FAILED", object.payment_intent?.toString() ?? object.id);
    }

    return { received: true };
  }

  async refund(dto: RefundDto) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: dto.appointmentId },
      include: { payments: { where: { status: "PAID" }, orderBy: { createdAt: "desc" } } }
    });
    if (!appointment) throw new NotFoundException("Appointment not found.");
    if (appointment.paymentStatus !== "PAID" || !appointment.payments.length) {
      throw new BadRequestException("Cannot refund an unpaid appointment.");
    }

    const payment = appointment.payments[0];
    const amount = dto.amount ?? Number(payment.amount);
    if (this.stripe && payment.providerPaymentIntentId) {
      await this.stripe.refunds.create({
        payment_intent: payment.providerPaymentIntentId,
        amount: Math.round(amount * 100)
      });
    }

    await this.prisma.payment.create({
      data: {
        appointmentId: appointment.id,
        userId: appointment.customerId,
        amount: new Prisma.Decimal(amount),
        provider: "STRIPE",
        status: "REFUNDED",
        type: "REFUND"
      }
    });
    return this.prisma.appointment.update({
      where: { id: appointment.id },
      data: { paymentStatus: amount >= Number(appointment.totalAmount) ? "REFUNDED" : "PARTIALLY_REFUNDED" },
      include: { payments: true }
    });
  }

  private async markPayment(paymentId: string | undefined, appointmentId: string | undefined, status: PaymentStatus, paymentIntentId?: string) {
    const payment = paymentId
      ? await this.prisma.payment.findUnique({ where: { id: paymentId }, include: { appointment: { include: { customer: true } } } })
      : appointmentId
        ? await this.prisma.payment.findFirst({ where: { appointmentId }, include: { appointment: { include: { customer: true } } } })
        : null;
    if (!payment) return;

    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status,
        paidAt: status === "PAID" ? new Date() : undefined,
        providerPaymentIntentId: paymentIntentId
      },
      include: { appointment: { include: { customer: true } } }
    });

    const appointment = await this.prisma.appointment.update({
      where: { id: updated.appointmentId },
      data: {
        paymentStatus: status,
        status: status === "PAID" ? "CONFIRMED" : undefined
      },
      include: { customer: true }
    });

    await this.notifications.notifyUser({
      userId: appointment.customerId,
      email: appointment.customer?.email ?? appointment.guestEmail,
      phone: appointment.customer?.phone ?? appointment.guestPhone,
      title: status === "PAID" ? "Payment confirmed" : "Payment failed",
      message: `Payment for appointment ${appointment.bookingReference} is ${status.toLowerCase()}.`,
      type: status === "PAID" ? "PAYMENT_SUCCESS" : "PAYMENT_FAILURE"
    });
  }

  private isUniqueConstraint(error: unknown) {
    return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
  }
}
