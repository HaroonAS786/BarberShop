import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UsersService } from "../../users/users.service";

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly users: UsersService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>("JWT_SECRET") ?? "dev-secret-change-me"
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.users.findForAuth(payload.sub);
    if (!user || user.status !== "ACTIVE") {
      throw new UnauthorizedException("Your account is not active.");
    }
    return {
      sub: user.id,
      email: user.email,
      role: user.role,
      status: user.status
    };
  }
}
