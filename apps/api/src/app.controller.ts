import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";

@ApiTags("System")
@Controller()
export class AppController {
  @Get()
  root() {
    return {
      name: "BarberBook API",
      status: "ok",
      docs: "/api/docs",
      health: "/health",
      web: "http://localhost:3001"
    };
  }

  @Get("health")
  health() {
    return {
      status: "ok",
      timestamp: new Date().toISOString()
    };
  }
}
