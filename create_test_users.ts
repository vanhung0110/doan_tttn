/**
 * Create test accounts:
 * test1@gmail.com => SYSTEM_OWNER (no tenant)
 * test2@gmail.com => ADMIN (tenant: first active tenant)
 * test3@gmail.com => MANAGER (same tenant)
 * test4@gmail.com => STAFF (same tenant)
 * test5@gmail.com => KITCHEN (same tenant)
 *
 * Run: npx ts-node --project apps/backend/tsconfig.json create_test_users.ts
 * Password for all: Test@123456
 */

import { PrismaClient, Role, TenantStatus, ServicePlan } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function hashPassword(pwd: string) {
  return bcrypt.hash(pwd, 12);
}

async function upsertUser(email: string, tenantId: string | null, role: Role, fullName: string, pwd: string) {
  const existing = await prisma.user.findFirst({ where: { email, tenantId } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { passwordHash: pwd, fullName, role, isActive: true, mustChangePass: false },
    });
  }
  return prisma.user.create({
    data: {
      email,
      passwordHash: pwd,
      fullName,
      role,
      isActive: true,
      mustChangePass: false,
      ...(tenantId ? { tenantId, startDate: new Date('2024-01-01') } : {}),
    },
  });
}

async function main() {
  console.log('🔧 Creating test accounts...\n');
  const pwd = await hashPassword('Test@123456');

  // ─── test1: SYSTEM_OWNER (no tenant) ─────────────────────────────────────
  await upsertUser('test1@gmail.com', null, Role.SYSTEM_OWNER, 'Test1 - System Owner', pwd);
  console.log('✓ test1@gmail.com | Role: SYSTEM_OWNER | Password: Test@123456');

  // ─── Ensure a tenant exists ───────────────────────────────────────────────
  let tenant = await prisma.tenant.findFirst({ where: { status: TenantStatus.ACTIVE } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Demo Restaurant',
        slug: 'demo-restaurant',
        brandName: 'Demo',
        primaryColor: '#7c3aed',
        status: TenantStatus.ACTIVE,
        plan: ServicePlan.PRO,
        serviceStartAt: new Date(),
        serviceEndAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
        vatRate: 0.1,
        serviceCharge: 0.05,
      },
    });
    console.log(`  ✓ Created tenant: ${tenant.name} (${tenant.id})`);
  } else {
    console.log(`  ✓ Using existing tenant: "${tenant.name}" (slug: ${tenant.slug})`);
  }

  const tid = tenant.id;

  // ─── test2: ADMIN ─────────────────────────────────────────────────────────
  await upsertUser('test2@gmail.com', tid, Role.ADMIN, 'Test2 - Admin', pwd);
  console.log(`✓ test2@gmail.com | Role: ADMIN | Tenant: ${tenant.name} | Password: Test@123456`);

  // ─── test3: MANAGER ───────────────────────────────────────────────────────
  await upsertUser('test3@gmail.com', tid, Role.MANAGER, 'Test3 - Manager', pwd);
  console.log(`✓ test3@gmail.com | Role: MANAGER | Tenant: ${tenant.name} | Password: Test@123456`);

  // ─── test4: STAFF ─────────────────────────────────────────────────────────
  await upsertUser('test4@gmail.com', tid, Role.STAFF, 'Test4 - Staff', pwd);
  console.log(`✓ test4@gmail.com | Role: STAFF | Tenant: ${tenant.name} | Password: Test@123456`);

  // ─── test5: KITCHEN ───────────────────────────────────────────────────────
  await upsertUser('test5@gmail.com', tid, Role.KITCHEN, 'Test5 - Kitchen', pwd);
  console.log(`✓ test5@gmail.com | Role: KITCHEN | Tenant: ${tenant.name} | Password: Test@123456`);

  console.log('\n✅ All test accounts created!');
  console.log('\nAccount Summary:');
  console.log('┌─────────────────────┬──────────────┬──────────────────────────────────────┐');
  console.log('│ Email               │ Role         │ Notes                                │');
  console.log('├─────────────────────┼──────────────┼──────────────────────────────────────┤');
  console.log('│ test1@gmail.com     │ SYSTEM_OWNER │ Global system admin, no tenant       │');
  console.log('│ test2@gmail.com     │ ADMIN        │ Tenant admin for ' + tenant.name.padEnd(21) + '│');
  console.log('│ test3@gmail.com     │ MANAGER      │ Manager (under ADMIN)                │');
  console.log('│ test4@gmail.com     │ STAFF        │ Regular staff member                 │');
  console.log('│ test5@gmail.com     │ KITCHEN      │ Kitchen staff                        │');
  console.log('└─────────────────────┴──────────────┴──────────────────────────────────────┘');
  console.log('\nPassword for all accounts: Test@123456');
}

main().catch(console.error).finally(() => prisma.$disconnect());
