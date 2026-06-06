import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = 'hung1@gmail.com';
  const password = '123123';
  const role = Role.ADMIN;

  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.error('No tenant found. Please register a tenant first.');
    return;
  }

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    console.log('User already exists. Updating role and password...');
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: existing.id },
      data: { role, passwordHash: hash, isActive: true },
    });
    console.log('User updated successfully.');
  } else {
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email,
        fullName: 'Hung Admin',
        passwordHash: hash,
        role,
        isActive: true,
      },
    });
    console.log('User created successfully:', user.email);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
