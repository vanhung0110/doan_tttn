import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listUsers() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      fullName: true,
      tenantId: true,
      createdAt: true
    }
  });
  console.log('--- Current Users in DB ---');
  console.log(users);
}

listUsers().catch(console.error).finally(() => prisma.$disconnect());
