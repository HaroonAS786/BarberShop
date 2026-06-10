import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCategoryDto, UpdateCategoryDto } from "./dto/category.dto";

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive = false) {
    return this.prisma.serviceCategory.findMany({
      where: includeInactive ? {} : { status: "ACTIVE" },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { services: { where: includeInactive ? {} : { status: "ACTIVE" } } }
    });
  }

  create(dto: CreateCategoryDto) {
    return this.prisma.serviceCategory.create({ data: dto });
  }

  update(id: string, dto: UpdateCategoryDto) {
    return this.prisma.serviceCategory.update({ where: { id }, data: dto });
  }

  archive(id: string) {
    return this.prisma.serviceCategory.update({ where: { id }, data: { status: "ARCHIVED" } });
  }
}
