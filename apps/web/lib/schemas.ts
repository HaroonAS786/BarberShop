import { bookingSchema, loginSchema, registerSchema } from "@barberbook/shared";
import { z } from "zod";

export { bookingSchema, loginSchema, registerSchema };

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Email is required"),
  message: z.string().min(10, "Message must be at least 10 characters")
});
