import { PrismaClient } from '@prisma/client';
import * as bcryptjs from 'bcryptjs';
import * as bcryptNative from 'bcrypt';

const prisma = new PrismaClient();

async function test() {
  const email = 'adhung1@gmail.com';
  const password = '123123';

  const user = await prisma.user.findFirst({
    where: { email }
  });

  if (!user) {
    console.log(`User ${email} NOT found in database!`);
    return;
  }

  console.log('User found:', user.email);
  console.log('Role:', user.role);
  console.log('TenantId:', user.tenantId);
  console.log('IsActive:', user.isActive);
  console.log('IsLocked:', user.isLocked);
  console.log('Password hash in DB:', user.passwordHash);

  const matchJs = await bcryptjs.compare(password, user.passwordHash);
  const matchNative = await bcryptNative.compare(password, user.passwordHash);

  console.log('Compare with bcryptjs:', matchJs);
  console.log('Compare with bcrypt (native):', matchNative);
}

test().catch(console.error).finally(() => prisma.$disconnect());
