import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

const employeeId = process.env.ADMIN_EMPLOYEE_ID || 'ADMIN001';
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || 'System Admin';
const phone = process.env.ADMIN_PHONE || '0000000000';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required.');
  process.exit(1);
}

if (!password || password.length < 8) {
  console.error('ADMIN_PASSWORD is required and must be at least 8 characters.');
  process.exit(1);
}

const hashedPassword = await bcrypt.hash(password, 12);

const admin = await db.user.upsert({
  where: { employeeId },
  update: {
    name,
    phone,
    password: hashedPassword,
    role: 'ADMIN',
    isActive: true,
  },
  create: {
    name,
    employeeId,
    phone,
    password: hashedPassword,
    role: 'ADMIN',
    hq: 'HQ Office',
    isActive: true,
    isCreatedByAdmin: false,
  },
});

console.log(`Admin ready: ${admin.employeeId}`);

await db.$disconnect();
