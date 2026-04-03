import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.financialRecord.deleteMany({});
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash,
      name: "Admin User",
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: "analyst@example.com" },
    update: {},
    create: {
      email: "analyst@example.com",
      passwordHash,
      name: "Analyst User",
      role: "ANALYST",
      status: "ACTIVE",
    },
  });

  const viewer = await prisma.user.upsert({
    where: { email: "viewer@example.com" },
    update: {},
    create: {
      email: "viewer@example.com",
      passwordHash,
      name: "Viewer User",
      role: "VIEWER",
      status: "ACTIVE",
    },
  });

  const sample = [
    {
      amount: 5000,
      type: "INCOME" as const,
      category: "Salary",
      date: new Date("2026-01-15"),
      notes: "Monthly salary",
    },
    {
      amount: 1200,
      type: "EXPENSE" as const,
      category: "Rent",
      date: new Date("2026-01-16"),
      notes: null as string | null,
    },
    {
      amount: 350,
      type: "EXPENSE" as const,
      category: "Utilities",
      date: new Date("2026-01-20"),
      notes: "Electricity",
    },
    {
      amount: 800,
      type: "INCOME" as const,
      category: "Freelance",
      date: new Date("2026-02-01"),
      notes: "Side project",
    },
    {
      amount: 200,
      type: "EXPENSE" as const,
      category: "Food",
      date: new Date("2026-02-05"),
      notes: null as string | null,
    },
  ];

  for (const row of sample) {
    await prisma.financialRecord.create({
      data: {
        ...row,
        createdById: admin.id,
      },
    });
  }

  console.log("Seed complete.");
  console.log("Users (password for all: password123):");
  console.log(`  ADMIN   ${admin.email}`);
  console.log(`  ANALYST ${analyst.email}`);
  console.log(`  VIEWER  ${viewer.email}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
