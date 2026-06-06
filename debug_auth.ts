import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function check() {
  const email = 'owner@fnbsaas.vn';
  const password = 'Admin@123456';
  
  const user = await prisma.user.findFirst({
    where: { email, tenantId: null }
  });
  
  if (!user) {
    console.log('User not found');
    return;
  }
  
  const match = await bcrypt.compare(password, user.passwordHash);
  console.log(`User: ${user.email}`);
  console.log(`Role: ${user.role}`);
  console.log(`Password match: ${match}`);
  console.log(`Hash in DB: ${user.passwordHash}`);
}

check().catch(console.error).finally(() => prisma.$disconnect());
