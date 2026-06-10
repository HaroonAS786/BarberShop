import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Role } from "@prisma/client";
import { RolesGuard } from "../src/common/guards/roles.guard";

describe("RolesGuard", () => {
  it("allows users with required roles", () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue([Role.ADMIN]);
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(context(Role.ADMIN) as any)).toBe(true);
  });

  it("rejects users without required roles", () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue([Role.SUPER_ADMIN]);
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(context(Role.CUSTOMER) as any)).toThrow(ForbiddenException);
  });
});

function context(role: Role) {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { role } })
    })
  };
}
