const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst({
    where: { email: 'hung5@gmail.com' },
    include: { tenant: true }
  });
  if (!user) {
    console.log('User not found');
    return;
  }
  console.log('User:', {
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    isLocked: user.isLocked
  });
  console.log('Tenant:', user.tenant ? {
    id: user.tenant.id,
    name: user.tenant.name,
    status: user.tenant.status,
    serviceEndAt: user.tenant.serviceEndAt,
    serviceStartAt: user.tenant.serviceStartAt
  } : 'No tenant');
}

main()
  .catch(e => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
