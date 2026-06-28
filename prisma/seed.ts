import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ─── Classes (15 total) ───────────────────────────────────────────────────
  const classes = [
    { name: 'Nursery', order: 1 },
    { name: 'LKG', order: 2 },
    { name: 'UKG', order: 3 },
    { name: 'Class 1', order: 4 },
    { name: 'Class 2', order: 5 },
    { name: 'Class 3', order: 6 },
    { name: 'Class 4', order: 7 },
    { name: 'Class 5', order: 8 },
    { name: 'Class 6', order: 9 },
    { name: 'Class 7', order: 10 },
    { name: 'Class 8', order: 11 },
    { name: 'Class 9', order: 12 },
    { name: 'Class 10', order: 13 },
    { name: 'Class 11', order: 14 },
    { name: 'Class 12', order: 15 },
  ];

  for (const cls of classes) {
    await prisma.class.upsert({
      where: { name: cls.name },
      update: {},
      create: cls,
    });
  }
  console.log(`✓ ${classes.length} classes seeded`);

  // ─── Fee Heads ────────────────────────────────────────────────────────────
  const feeHeads = [
    { name: 'Tuition', description: 'Monthly tuition fee' },
    { name: 'Exam', description: 'Exam fee — flat ₹200 for all classes' },
    { name: 'Transport', description: 'Monthly bus fee based on transport zone' },
    { name: 'Store', description: 'Store/stationery fee (amount TBD)' },
    { name: 'Library', description: 'Library fee (amount TBD)' },
    { name: 'Annual', description: 'Annual fee (amount TBD)' },
  ];

  for (const head of feeHeads) {
    await prisma.feeHead.upsert({
      where: { name: head.name },
      update: {},
      create: head,
    });
  }
  console.log(`✓ ${feeHeads.length} fee heads seeded`);

  // ─── Transport Zones ──────────────────────────────────────────────────────
  const zones = [
    { name: 'Zone A', distanceRange: '0–3 km', monthlyFee: 300 },
    { name: 'Zone B', distanceRange: '3–7 km', monthlyFee: 500 },
    { name: 'Zone C', distanceRange: '7+ km', monthlyFee: 700 },
  ];

  for (const zone of zones) {
    await prisma.transportZone.upsert({
      where: { name: zone.name },
      update: {},
      create: zone,
    });
  }
  console.log(`✓ ${zones.length} transport zones seeded`);

  // ─── Academic Year ────────────────────────────────────────────────────────
  await prisma.academicYear.upsert({
    where: { name: '2026-27' },
    update: {},
    create: {
      name: '2026-27',
      startDate: new Date('2026-04-01'),
      endDate: new Date('2027-03-31'),
      isActive: true,
    },
  });
  console.log('✓ Academic year 2026-27 seeded');

  // ─── Admin Users ──────────────────────────────────────────────────────────
  // Default credentials — CHANGE THESE after first login
  // Principal:       principal@school.edu  /  Admin@1234
  // Accounts Staff:  accounts@school.edu   /  Staff@1234

  const adminUsers = [
    {
      name: 'Principal',
      email: 'principal@school.edu',
      password: 'Admin@1234',
      role: 'PRINCIPAL' as const,
    },
    {
      name: 'Accounts Staff',
      email: 'accounts@school.edu',
      password: 'Staff@1234',
      role: 'ACCOUNTS_STAFF' as const,
    },
  ];

  for (const user of adminUsers) {
    const hashed = await bcrypt.hash(user.password, 12);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        name: user.name,
        email: user.email,
        password: hashed,
        role: user.role,
      },
    });
  }
  console.log(`✓ ${adminUsers.length} admin users seeded`);

  console.log('\nSeed complete.');
  console.log('─────────────────────────────────────────');
  console.log('Default credentials (change after login):');
  console.log('  Principal     → principal@school.edu / Admin@1234');
  console.log('  Accounts Staff → accounts@school.edu  / Staff@1234');
  console.log('─────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
