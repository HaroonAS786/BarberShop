import { z } from "zod";

export const roles = ["CUSTOMER", "BARBER", "ADMIN", "SUPER_ADMIN"] as const;
export const appointmentStatuses = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED_BY_CUSTOMER",
  "CANCELLED_BY_ADMIN",
  "RESCHEDULED",
  "COMPLETED",
  "NO_SHOW"
] as const;
export const paymentStatuses = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"] as const;
export const paymentMethods = ["STRIPE", "PAY_AT_SHOP"] as const;

export type Role = (typeof roles)[number];
export type AppointmentStatus = (typeof appointmentStatuses)[number];
export type PaymentStatus = (typeof paymentStatuses)[number];
export type PaymentMethod = (typeof paymentMethods)[number];

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(7, "Enter a valid phone number"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required")
});

export const bookingSchema = z.object({
  serviceIds: z.array(z.string()).min(1, "Select at least one service"),
  branchId: z.string().min(1, "Select a branch"),
  barberId: z.string().optional().nullable(),
  date: z.string().min(1, "Select a date"),
  startTime: z.string().min(1, "Select a time"),
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().min(7, "Phone is required"),
  email: z.string().email("Email is required"),
  customerNotes: z.string().max(500).optional(),
  paymentMethod: z.enum(paymentMethods),
  couponCode: z.string().optional()
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;

export interface ServiceSummary {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  bufferMinutes: number;
  price: string | number;
  image?: string | null;
  category?: { id: string; name: string };
  isFeatured: boolean;
}

export interface BarberSummary {
  id: string;
  userId: string;
  fullName: string;
  bio?: string | null;
  profileImage?: string | null;
  specialties: string[];
  experienceYears: number;
  rating: string | number;
  branch?: { id: string; name: string; city: string };
}

export interface BranchSummary {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  email?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
}

export interface AvailabilitySlot {
  barberId: string;
  barberName: string;
  startTime: string;
  endTime: string;
  label: string;
}

export const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

export function minutesToLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (!hours) return `${mins} min`;
  if (!mins) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}
