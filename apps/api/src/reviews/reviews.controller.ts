import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { CreateReviewDto, UpdateReviewStatusDto } from "./dto/review.dto";
import { ReviewsService } from "./reviews.service";

@ApiTags("Reviews")
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post("reviews")
  create(@Body() dto: CreateReviewDto, @CurrentUser() user: { sub: string; role: Role }) {
    return this.reviews.create(dto, user);
  }

  @Get("reviews/barber/:barberId")
  byBarber(@Param("barberId") barberId: string) {
    return this.reviews.listByBarber(barberId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get("admin/reviews")
  adminList() {
    return this.reviews.listAdmin();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch("admin/reviews/:id/status")
  status(@Param("id") id: string, @Body() dto: UpdateReviewStatusDto) {
    return this.reviews.updateStatus(id, dto);
  }
}
