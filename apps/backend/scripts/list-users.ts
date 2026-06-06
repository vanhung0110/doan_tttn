import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      passwordText: true,
    },
  });
  console.log('Users in database:');
  users.forEach((u) => {
    console.log(`- ${u.email} | ${u.role} | ${u.fullName} | Pass: ${u.passwordText || '123123 (default?)'}`);
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
