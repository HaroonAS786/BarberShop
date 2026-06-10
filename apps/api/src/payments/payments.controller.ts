import { Body, Controller, Get, Headers, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { Request } from "express";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { CreateCheckoutSessionDto, RefundDto } from "./dto/payment.dto";
import { PaymentsService } from "./payments.service";

type RawBodyRequest = Request & { rawBody?: Buffer };

@ApiTags("Payments")
@Controller("payments")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post("create-checkout-session")
  createCheckout(@Body() dto: CreateCheckoutSessionDto) {
    return this.payments.createCheckoutSession(dto.appointmentId, dto.type);
  }

  @Post("webhook/stripe")
  webhook(@Headers("stripe-signature") signature: string | undefined, @Body() body: unknown, @Req() request: RawBodyRequest) {
    return this.payments.handleStripeWebhook(signature, body, request.rawBody);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get("my")
  my(@CurrentUser() user: { sub: string; role: Role }) {
    return this.payments.listMine(user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Post("refund")
  refund(@Body() dto: RefundDto) {
    return this.payments.refund(dto);
  }
}
