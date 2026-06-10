import { BarberProfile, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const images = {
  hero: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1600&q=80",
  beard: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1200&q=80",
  cut: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80",
  shave: "https://images.unsplash.com/photo-1622296089863-eb7fc530daa8?auto=format&fit=crop&w=1200&q=80",
  color: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80"
};

async function main() {
  await prisma.webhookEvent.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.appointmentService.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.timeOff.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.barberAvailability.deleteMany();
  await prisma.businessHour.deleteMany();
  await prisma.barberService.deleteMany();
  await prisma.service.deleteMany();
  await prisma.serviceCategory.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.barberProfile.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.bookingSetting.deleteMany();
  await prisma.user.deleteMany();

  await prisma.bookingSetting.create({
    data: {
      guestBookingEnabled: true,
      minimumNoticeMinutes: 120,
      maxAdvanceBookingDays: 30,
      cancellationWindowMinutes: 240,
      rescheduleWindowMinutes: 240,
      depositPercentage: 25
    }
  });

  const passwordHash = await bcrypt.hash("Password123", 12);
  const superAdmin = await user("Super Admin", "super@barberbook.dev", "+15550000001", "SUPER_ADMIN", passwordHash);
  const admin = await user("Avery Manager", "admin@barberbook.dev", "+15550000002", "ADMIN", passwordHash);
  const customer = await user("Jordan Client", "customer@barberbook.dev", "+15550000003", "CUSTOMER", passwordHash, true);

  const branches = await Promise.all([
    branch("Downtown Studio", "18 King Street", "New York", "+15551110001", 40.7128, -74.006),
    branch("West Loop Lounge", "440 Madison Avenue", "Chicago", "+15551110002", 41.8781, -87.6298),
    branch("Harbor Chair", "77 Pier Avenue", "Boston", "+15551110003", 42.3601, -71.0589)
  ]);

  const categories = await Promise.all([
    prisma.serviceCategory.create({ data: { name: "Haircuts", description: "Precision cuts and styling", sortOrder: 1 } }),
    prisma.serviceCategory.create({ data: { name: "Beard & Shave", description: "Classic shaves and beard care", sortOrder: 2 } }),
    prisma.serviceCategory.create({ data: { name: "Color & Treatments", description: "Color, texture, and care", sortOrder: 3 } })
  ]);

  const services = await Promise.all([
    service(categories[0].id, "Signature Haircut", "Consultation, wash, precision cut, and style finish.", 45, 10, 45, images.cut, true),
    service(categories[0].id, "Skin Fade", "Detailed fade with blade work and styled finish.", 50, 10, 52, images.cut, true),
    service(categories[0].id, "Kids Cut", "Friendly, quick cut for young clients.", 30, 5, 28, images.cut, false),
    service(categories[1].id, "Royal Hot Towel Shave", "Steam towel, straight razor shave, and cooling balm.", 40, 10, 42, images.shave, true),
    service(categories[1].id, "Beard Trim & Shape", "Beard sculpting, neckline cleanup, and conditioning oil.", 30, 5, 32, images.beard, false),
    service(categories[1].id, "Haircut & Beard Combo", "Complete haircut paired with beard shaping.", 75, 15, 75, images.beard, true),
    service(categories[2].id, "Grey Blending", "Subtle color blending for a natural finish.", 45, 15, 58, images.color, false),
    service(categories[2].id, "Scalp Treatment", "Deep cleanse, massage, and restorative scalp care.", 35, 10, 38, images.color, false)
  ]);

  const barberUsers = [
    ["Mateo Rivera", "mateo@barberbook.dev", "+15552220001", branches[0].id, ["Fades", "Classic cuts"], 9, "4.9", images.cut],
    ["Noah Bennett", "noah@barberbook.dev", "+15552220002", branches[0].id, ["Beards", "Straight razor"], 7, "4.8", images.shave],
    ["Elijah Stone", "elijah@barberbook.dev", "+15552220003", branches[1].id, ["Texture", "Long cuts"], 11, "4.7", images.beard],
    ["Mason Brooks", "mason@barberbook.dev", "+15552220004", branches[1].id, ["Color", "Grey blending"], 6, "4.6", images.color],
    ["Luca Hayes", "luca@barberbook.dev", "+15552220005", branches[2].id, ["Skin fades", "Scalp care"], 8, "4.9", images.hero]
  ] as const;

  const barbers: BarberProfile[] = [];
  for (const [fullName, email, phone, branchId, specialties, experienceYears, rating, profileImage] of barberUsers) {
    const created = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        role: "BARBER",
        emailVerified: true,
        passwordHash,
        barberProfile: {
          create: {
            bio: `${fullName.split(" ")[0]} brings polished technique and calm chair-side service to every appointment.`,
            branchId,
            specialties: [...specialties],
            experienceYears,
            rating,
            profileImage,
            availability: {
              create: [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, startTime: "09:00", endTime: "18:00" })).concat([
                { dayOfWeek: 6, startTime: "10:00", endTime: "16:00" }
              ])
            }
          }
        }
      },
      include: { barberProfile: true }
    });
    barbers.push(created.barberProfile!);
  }

  for (const barber of barbers) {
    await prisma.barberService.createMany({
      data: services
        .filter((serviceItem, index) => index % 2 === barbers.indexOf(barber) % 2 || serviceItem.isFeatured)
        .map((serviceItem) => ({ barberId: barber.id, serviceId: serviceItem.id })),
      skipDuplicates: true
    });
  }

  const nextFriday = futureWeekday(5);
  const appointment = await prisma.appointment.create({
    data: {
      customerId: customer.id,
      barberId: barbers[0].id,
      branchId: branches[0].id,
      status: "CONFIRMED",
      appointmentDate: dateOnly(nextFriday),
      startTime: withTime(nextFriday, "10:00"),
      endTime: withTime(nextFriday, "10:55"),
      totalDurationMinutes: 55,
      subtotal: 45,
      discountAmount: 0,
      totalAmount: 45,
      paymentStatus: "UNPAID",
      paymentMethod: "PAY_AT_SHOP",
      bookingReference: "BB-SEED-1001",
      services: { create: [{ serviceId: services[0].id, price: 45, durationMinutes: 45 }] }
    }
  });

  await prisma.review.create({
    data: {
      appointmentId: appointment.id,
      customerId: customer.id,
      barberId: barbers[0].id,
      rating: 5,
      comment: "Sharp cut, easy booking, and no wait.",
      status: "PUBLISHED"
    }
  });

  await prisma.coupon.createMany({
    data: [
      { code: "WELCOME10", discountType: "PERCENTAGE", discountValue: 10, maxUsage: 100 },
      { code: "VIP25", discountType: "FIXED", discountValue: 25, maxUsage: 20 }
    ]
  });

  await prisma.holiday.create({
    data: {
      branchId: branches[0].id,
      date: dateOnly(new Date(Date.now() + 1000 * 60 * 60 * 24 * 14)),
      reason: "Staff training day",
      isClosed: true
    }
  });

  await prisma.notification.create({
    data: {
      userId: customer.id,
      title: "Welcome to BarberBook",
      message: "Your next appointment is confirmed in your dashboard.",
      type: "BOOKING_CONFIRMATION"
    }
  });

  await prisma.auditLog.create({
    data: {
      actorId: superAdmin.id,
      action: "SEED_DATABASE",
      entityType: "System",
      metadata: { users: 8, services: services.length, branches: branches.length }
    }
  });

  console.info("Seed complete");
  console.table([
    { role: "Super Admin", email: superAdmin.email, password: "Password123" },
    { role: "Admin", email: admin.email, password: "Password123" },
    { role: "Customer", email: customer.email, password: "Password123" },
    { role: "Barber", email: "mateo@barberbook.dev", password: "Password123" }
  ]);
}

async function user(fullName: string, email: string, phone: string, role: Role, passwordHash: string, profile = false) {
  return prisma.user.create({
    data: {
      fullName,
      email,
      phone,
      role,
      emailVerified: true,
      passwordHash,
      customerProfile: profile ? { create: {} } : undefined
    }
  });
}

async function branch(name: string, address: string, city: string, phone: string, latitude: number, longitude: number) {
  return prisma.branch.create({
    data: {
      name,
      address,
      city,
      phone,
      email: `${name.toLowerCase().replaceAll(" ", ".")}@barberbook.dev`,
      latitude,
      longitude,
      businessHours: {
        create: [
          ...[1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, openTime: "09:00", closeTime: "19:00", isClosed: false })),
          { dayOfWeek: 6, openTime: "10:00", closeTime: "17:00", isClosed: false },
          { dayOfWeek: 0, openTime: "00:00", closeTime: "00:00", isClosed: true }
        ]
      }
    }
  });
}

async function service(
  categoryId: string,
  name: string,
  description: string,
  durationMinutes: number,
  bufferMinutes: number,
  price: number,
  image: string,
  isFeatured: boolean
) {
  return prisma.service.create({
    data: { categoryId, name, description, durationMinutes, bufferMinutes, price, image, isFeatured }
  });
}

function futureWeekday(dayOfWeek: number) {
  const date = new Date();
  const diff = (dayOfWeek + 7 - date.getUTCDay()) % 7 || 7;
  date.setUTCDate(date.getUTCDate() + diff);
  return date;
}

function dateOnly(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function withTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hours, minutes));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
