import { PrismaClient, Role, TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============================================================
  // 1. System Owner
  // ============================================================
  const ownerHash = await bcrypt.hash('SystemOwner@2024!', 12);
  const existingOwner = await prisma.user.findFirst({
    where: { email: 'owner@fnbsaas.com', tenantId: null }
  });
  let systemOwner;
  if (!existingOwner) {
    systemOwner = await prisma.user.create({
      data: {
        tenantId: null,
        email: 'owner@fnbsaas.com',
        passwordHash: ownerHash,
        fullName: 'System Owner',
        role: Role.SYSTEM_OWNER,
        mustChangePass: false,
        isActive: true,
      },
    });
  } else {
    systemOwner = existingOwner;
  }
  console.log(`✅ System Owner: ${systemOwner.email}`);

  // ============================================================
  // 2. Demo Tenant: Café Bình Minh
  // ============================================================
  const tenant1 = await prisma.tenant.upsert({
    where: { slug: 'cafe-binh-minh' },
    update: {},
    create: {
      name: 'Café Bình Minh',
      slug: 'cafe-binh-minh',
      primaryColor: '#f59e0b',
      brandName: 'Café Bình Minh',
      status: TenantStatus.ACTIVE,
      plan: 'PRO',
      serviceStartAt: new Date(),
      serviceEndAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      vatRate: 0.1,
      serviceCharge: 0.05,
    },
  });
  console.log(`✅ Tenant: ${tenant1.name}`);

  // ============================================================
  // 3. Users for Tenant 1
  // ============================================================
  const adminHash = await bcrypt.hash('Admin@123456', 12);
  const admin1 = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'admin@binhminh.com' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'admin@binhminh.com',
      phone: '0901000001',
      passwordHash: adminHash,
      fullName: 'Nguyễn Văn Admin',
      role: Role.ADMIN,
      mustChangePass: false,
      isActive: true,
      startDate: new Date('2024-01-01'),
    },
  });

  const managerHash = await bcrypt.hash('Manager@123456', 12);
  const manager1 = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'manager@binhminh.com' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'manager@binhminh.com',
      phone: '0901000002',
      passwordHash: managerHash,
      fullName: 'Trần Thị Manager',
      role: Role.MANAGER,
      mustChangePass: false,
      isActive: true,
      hourlyRate: 35000,
      startDate: new Date('2024-02-01'),
    },
  });

  const staffHash = await bcrypt.hash('Staff@123456', 12);
  const staff1 = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'staff1@binhminh.com' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'staff1@binhminh.com',
      phone: '0901000003',
      passwordHash: staffHash,
      fullName: 'Lê Văn Staff',
      role: Role.STAFF,
      mustChangePass: false,
      isActive: true,
      hourlyRate: 25000,
      startDate: new Date('2024-03-01'),
    },
  });

  const kitchenHash = await bcrypt.hash('Kitchen@123456', 12);
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'kitchen@binhminh.com' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'kitchen@binhminh.com',
      phone: '0901000004',
      passwordHash: kitchenHash,
      fullName: 'Phạm Bếp Kitchen',
      role: Role.KITCHEN,
      mustChangePass: false,
      isActive: true,
      startDate: new Date('2024-01-15'),
    },
  });
  console.log(`✅ Users created for ${tenant1.name}`);

  // ============================================================
  // 4. Tables
  // ============================================================
  const tableNames = ['Bàn 1', 'Bàn 2', 'Bàn 3', 'Bàn VIP', 'Bàn Sân Thượng', 'Bàn Ngoài Trời'];
  for (const name of tableNames) {
    await prisma.table.upsert({
      where: { qrToken: `${tenant1.slug}-${name.toLowerCase().replace(/ /g, '-')}` },
      update: {},
      create: {
        tenantId: tenant1.id,
        name,
        location: name.includes('Sân') ? 'Sân thượng' : name.includes('Ngoài') ? 'Sân vườn' : 'Trong nhà',
        capacity: name.includes('VIP') ? 8 : 4,
        status: 'EMPTY',
        qrToken: `${tenant1.slug}-${name.toLowerCase().replace(/ /g, '-')}`,
      },
    });
  }
  console.log(`✅ ${tableNames.length} tables created`);

  // ============================================================
  // 5. Menu Categories & Items
  // ============================================================
  const categories = [
    { name: 'Cà phê', items: [
      { name: 'Cà phê đen', price: 25000, costPrice: 5000 },
      { name: 'Cà phê sữa', price: 30000, costPrice: 7000 },
      { name: 'Cappuccino', price: 55000, costPrice: 15000 },
      { name: 'Latte', price: 60000, costPrice: 18000 },
    ]},
    { name: 'Trà', items: [
      { name: 'Trà đào cam sả', price: 45000, costPrice: 10000 },
      { name: 'Trà vải', price: 45000, costPrice: 10000 },
      { name: 'Matcha latte', price: 65000, costPrice: 20000 },
    ]},
    { name: 'Nước ép', items: [
      { name: 'Nước ép cam', price: 40000, costPrice: 12000 },
      { name: 'Nước ép dưa hấu', price: 35000, costPrice: 8000 },
      { name: 'Sinh tố bơ', price: 55000, costPrice: 18000 },
    ]},
    { name: 'Đồ ăn nhẹ', items: [
      { name: 'Bánh mì bơ tỏi', price: 35000, costPrice: 12000 },
      { name: 'Mì Ý', price: 85000, costPrice: 30000 },
      { name: 'Bánh waffle', price: 55000, costPrice: 15000 },
    ]},
  ];

  for (const cat of categories) {
    const category = await prisma.menuCategory.upsert({
      where: { id: `${tenant1.id}-${cat.name}` },
      update: {},
      create: {
        id: `${tenant1.id}-${cat.name}`,
        tenantId: tenant1.id,
        name: cat.name,
        isActive: true,
      },
    });

    for (const item of cat.items) {
      await prisma.menuItem.upsert({
        where: { id: `${tenant1.id}-${item.name}` },
        update: {},
        create: {
          id: `${tenant1.id}-${item.name}`,
          tenantId: tenant1.id,
          categoryId: category.id,
          name: item.name,
          price: item.price,
          costPrice: item.costPrice,
          isAvailable: true,
          isHidden: false,
        },
      });
    }
  }
  console.log(`✅ Menu seeded`);

  // ============================================================
  // 6. Shifts
  // ============================================================
  await prisma.shift.upsert({
    where: { id: `${tenant1.id}-sang` },
    update: {},
    create: { id: `${tenant1.id}-sang`, tenantId: tenant1.id, name: 'Ca sáng', startTime: '07:00', endTime: '14:00' },
  });
  await prisma.shift.upsert({
    where: { id: `${tenant1.id}-chieu` },
    update: {},
    create: { id: `${tenant1.id}-chieu`, tenantId: tenant1.id, name: 'Ca chiều', startTime: '14:00', endTime: '22:00' },
  });
  console.log(`✅ Shifts seeded`);

  // ============================================================
  // 7. Tenant 2 (Demo)
  // ============================================================
  const tenant2 = await prisma.tenant.upsert({
    where: { slug: 'nha-hang-hai-san-thanh-long' },
    update: {},
    create: {
      name: 'Nhà Hàng Hải Sản Thanh Long',
      slug: 'nha-hang-hai-san-thanh-long',
      primaryColor: '#0ea5e9',
      status: TenantStatus.ACTIVE,
      plan: 'ENTERPRISE',
      serviceStartAt: new Date(),
      serviceEndAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      vatRate: 0.1,
    },
  });

  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant2.id, email: 'admin@thanh-long.com' } },
    update: {},
    create: {
      tenantId: tenant2.id,
      email: 'admin@thanh-long.com',
      phone: '0902000001',
      passwordHash: adminHash,
      fullName: 'Chủ Nhà Hàng Thanh Long',
      role: Role.ADMIN,
      mustChangePass: false,
      isActive: true,
    },
  });
  console.log(`✅ Tenant 2: ${tenant2.name}`);

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Login credentials:');
  console.log('System Owner: owner@fnbsaas.com / SystemOwner@2024!');
  console.log('Admin (Café Bình Minh): admin@binhminh.com / Admin@123456');
  console.log('Manager: manager@binhminh.com / Manager@123456');
  console.log('Staff: staff1@binhminh.com / Staff@123456');
  console.log('Kitchen: kitchen@binhminh.com / Kitchen@123456');
  console.log('Admin (Nhà hàng TL): admin@thanh-long.com / Admin@123456');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
