/**
 * FNB SaaS — Database Seeder
 * Seeds: System Owner + 2 Tenants + Full data for each tenant
 * Run: npx ts-node --project tsconfig.json src/seed.ts
 */

import { PrismaClient, Role, TenantStatus, ServicePlan, TableStatus, OrderStatus, OrderType, InventoryStatus, OrderItemStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';

const prisma = new PrismaClient();

async function hashPassword(pwd: string) {
  return bcrypt.hash(pwd, 12);
}

async function main() {
  console.log('🌱 Starting FNB SaaS seed...\n');

  // ========== SYSTEM OWNER ==========
  console.log('Creating System Owner...');
  const ownerHash = await hashPassword('Admin@123456');
  const existingOwner = await prisma.user.findFirst({
    where: { email: 'owner@fnbsaas.vn', tenantId: null }
  });

  let systemOwner;
  if (!existingOwner) {
    systemOwner = await prisma.user.create({
      data: {
        email: 'owner@fnbsaas.vn',
        passwordHash: ownerHash,
        fullName: 'System Administrator',
        role: Role.SYSTEM_OWNER,
        isActive: true,
        mustChangePass: false,
      },
    });
  } else {
    systemOwner = existingOwner;
  }
  console.log(`  ✓ System Owner: ${systemOwner.email} / Admin@123456`);

  // ========== TENANT 1: Cà phê Sài Gòn ==========
  console.log('\nCreating Tenant 1: Cà phê Sài Gòn...');
  const tenant1 = await prisma.tenant.upsert({
    where: { slug: 'caphe-saigon' },
    update: {},
    create: {
      name: 'Cà phê Sài Gòn',
      slug: 'caphe-saigon',
      brandName: 'SAIGON CAFÉ',
      primaryColor: '#7c3aed',
      status: TenantStatus.ACTIVE,
      plan: ServicePlan.PRO,
      serviceStartAt: new Date(),
      serviceEndAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      vatRate: 0.1,
      serviceCharge: 0.05,
    },
  });

  // Staff for tenant 1
  const adminHash = await hashPassword('Admin@123456');
  const staffHash = await hashPassword('Staff@123456');

  const t1Admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'admin@caphe-saigon.vn' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'admin@caphe-saigon.vn',
      passwordHash: adminHash,
      fullName: 'Nguyễn Văn An',
      role: Role.ADMIN,
      isActive: true,
      mustChangePass: false,
      startDate: new Date('2024-01-01'),
      baseSalary: 15000000,
    },
  });

  const t1Manager = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'manager@caphe-saigon.vn' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'manager@caphe-saigon.vn',
      passwordHash: staffHash,
      fullName: 'Trần Thị Bình',
      role: Role.MANAGER,
      isActive: true,
      mustChangePass: false,
      startDate: new Date('2024-02-01'),
      hourlyRate: 45000,
    },
  });

  const t1Staff1 = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'staff1@caphe-saigon.vn' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'staff1@caphe-saigon.vn',
      passwordHash: staffHash,
      fullName: 'Lê Văn Cường',
      role: Role.STAFF,
      isActive: true,
      mustChangePass: false,
      startDate: new Date('2024-03-01'),
      hourlyRate: 35000,
    },
  });

  const t1Kitchen = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant1.id, email: 'kitchen@caphe-saigon.vn' } },
    update: {},
    create: {
      tenantId: tenant1.id,
      email: 'kitchen@caphe-saigon.vn',
      passwordHash: staffHash,
      fullName: 'Phạm Thị Dung',
      role: Role.KITCHEN,
      isActive: true,
      mustChangePass: false,
      startDate: new Date('2024-03-15'),
      hourlyRate: 38000,
    },
  });

  console.log(`  ✓ Admin: admin@caphe-saigon.vn / Admin@123456`);
  console.log(`  ✓ Manager: manager@caphe-saigon.vn / Staff@123456`);
  console.log(`  ✓ Staff & Kitchen created`);

  // Shift
  const shift1 = await prisma.shift.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: 'Ca sáng' } },
    update: {},
    create: { tenantId: tenant1.id, name: 'Ca sáng', startTime: '07:00', endTime: '14:00' },
  });
  const shift2 = await prisma.shift.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: 'Ca chiều' } },
    update: {},
    create: { tenantId: tenant1.id, name: 'Ca chiều', startTime: '14:00', endTime: '22:00' },
  });

  // Tables
  const tables = await Promise.all([
    { name: 'Bàn 01', location: 'Tầng 1 - Trong nhà', capacity: 4 },
    { name: 'Bàn 02', location: 'Tầng 1 - Trong nhà', capacity: 4 },
    { name: 'Bàn 03', location: 'Tầng 1 - Trong nhà', capacity: 6 },
    { name: 'Bàn 04', location: 'Tầng 1 - Trong nhà', capacity: 2 },
    { name: 'Bàn 05', location: 'Tầng 1 - Ngoài trời', capacity: 4 },
    { name: 'Bàn 06', location: 'Tầng 1 - Ngoài trời', capacity: 4 },
    { name: 'Bàn VIP 1', location: 'Tầng 2', capacity: 8 },
    { name: 'Bàn VIP 2', location: 'Tầng 2', capacity: 6 },
  ].map(t => prisma.table.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: t.name } },
    update: {},
    create: { tenantId: tenant1.id, ...t, qrToken: uuid() },
  })));

  console.log(`  ✓ ${tables.length} tables created`);

  // Menu categories
  const catDrink = await prisma.menuCategory.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: 'Đồ uống' } },
    update: {},
    create: { tenantId: tenant1.id, name: 'Đồ uống', sortOrder: 1, isActive: true },
  });
  const catFood = await prisma.menuCategory.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: 'Đồ ăn nhẹ' } },
    update: {},
    create: { tenantId: tenant1.id, name: 'Đồ ăn nhẹ', sortOrder: 2, isActive: true },
  });
  const catDessert = await prisma.menuCategory.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: 'Tráng miệng' } },
    update: {},
    create: { tenantId: tenant1.id, name: 'Tráng miệng', sortOrder: 3, isActive: true },
  });

  // Menu items
  const menuItems = await Promise.all([
    // Drinks
    { name: 'Cà phê đen đá', category: catDrink.id, price: 29000, costPrice: 8000, desc: 'Cà phê nguyên chất, pha phin truyền thống' },
    { name: 'Cà phê sữa đá', category: catDrink.id, price: 35000, costPrice: 10000, desc: 'Cà phê phin + sữa đặc' },
    { name: 'Bạc xỉu', category: catDrink.id, price: 39000, costPrice: 12000, desc: 'Sữa nhiều, cà phê ít, đá bào' },
    { name: 'Cà phê trứng', category: catDrink.id, price: 55000, costPrice: 18000, desc: 'Đặc sản Hà Nội' },
    { name: 'Matcha latte', category: catDrink.id, price: 65000, costPrice: 22000, desc: 'Trà xanh Nhật pha sữa' },
    { name: 'Trà đào cam sả', category: catDrink.id, price: 55000, costPrice: 15000, desc: 'Nước ép đào, cam và sả tươi' },
    { name: 'Nước ép cam', category: catDrink.id, price: 45000, costPrice: 15000, desc: 'Cam tươi vắt nguyên chất' },
    { name: 'Sinh tố bơ', category: catDrink.id, price: 60000, costPrice: 20000, desc: 'Bơ tươi + sữa' },
    // Food
    { name: 'Bánh mì que', category: catFood.id, price: 25000, costPrice: 8000, desc: 'Giòn, nóng ấm' },
    { name: 'Bánh croissant', category: catFood.id, price: 35000, costPrice: 12000, desc: 'Nhập từ lò bánh Pháp' },
    { name: 'Gà chiên mắm', category: catFood.id, price: 75000, costPrice: 30000, desc: '5 miếng gà giòn' },
    { name: 'Khoai tây chiên', category: catFood.id, price: 45000, costPrice: 15000, desc: 'Phục vụ với tương ớt' },
    // Dessert
    { name: 'Tiramisu', category: catDessert.id, price: 75000, costPrice: 25000, desc: 'Tự làm mỗi ngày' },
    { name: 'Cheesecake dâu', category: catDessert.id, price: 70000, costPrice: 22000, desc: 'Cheesecake New York style' },
    { name: 'Bánh flan', category: catDessert.id, price: 35000, costPrice: 8000, desc: 'Flan trứng truyền thống' },
  ].map((item, i) => prisma.menuItem.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: item.name } },
    update: {},
    create: {
      tenantId: tenant1.id,
      categoryId: item.category,
      name: item.name,
      description: item.desc,
      price: item.price,
      costPrice: item.costPrice,
      isAvailable: true,
      isHidden: false,
      sortOrder: i,
    },
  })));

  console.log(`  ✓ ${menuItems.length} menu items created`);

  // Inventory items
  const invItems = await Promise.all([
    { name: 'Cà phê robusta', unit: 'kg', minQty: 5, qty: 20, cost: 85000 },
    { name: 'Sữa tươi', unit: 'lít', minQty: 10, qty: 35, cost: 25000 },
    { name: 'Sữa đặc', unit: 'lon', minQty: 10, qty: 50, cost: 20000 },
    { name: 'Đường cát', unit: 'kg', minQty: 5, qty: 15, cost: 18000 },
    { name: 'Bơ', unit: 'kg', minQty: 3, qty: 8, cost: 120000 },
    { name: 'Trứng gà', unit: 'quả', minQty: 20, qty: 100, cost: 5000 },
    { name: 'Matcha powder', unit: 'kg', minQty: 1, qty: 3, cost: 450000 },
    { name: 'Cốc giấy', unit: 'cái', minQty: 100, qty: 500, cost: 1500 },
    { name: 'Ống hút', unit: 'cái', minQty: 200, qty: 1000, cost: 500 },
  ].map(i => prisma.inventoryItem.upsert({
    where: { tenantId_name: { tenantId: tenant1.id, name: i.name } },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: i.name,
      unit: i.unit,
      category: 'Nguyên liệu',
      avgCostPrice: i.cost,
      currentStock: i.qty,
      minStockAlert: i.minQty,
      status: i.qty <= i.minQty ? InventoryStatus.LOW_STOCK : InventoryStatus.IN_STOCK,
    },
  })));

  console.log(`  ✓ ${invItems.length} inventory items created`);

  // Sample completed orders (for analytics charts to have data)
  const today = new Date();
  let orderCount = 0;

  for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
    const date = new Date(today);
    date.setDate(date.getDate() - dayOffset);
    const ordersPerDay = 8 + Math.floor(Math.random() * 15);

    for (let o = 0; o < ordersPerDay; o++) {
      const table = tables[Math.floor(Math.random() * tables.length)];
      const itemsCount = 1 + Math.floor(Math.random() * 4);
      const selectedItems = [...menuItems].sort(() => Math.random() - 0.5).slice(0, itemsCount);
      const subtotal = selectedItems.reduce((s, i) => s + i.price * (1 + Math.floor(Math.random() * 2)), 0);
      const vatAmount = Math.round(subtotal * 0.1);
      const totalAmount = subtotal + vatAmount;

      const orderDate = new Date(date);
      orderDate.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));

      const order = await prisma.order.create({
        data: {
          tenantId: tenant1.id,
          tableId: table.id,
          status: OrderStatus.COMPLETED,
          type: Math.random() > 0.4 ? OrderType.QR_ORDER : OrderType.MANUAL,
          customerName: ['Khách vãng lai', 'Nguyễn Văn A', 'Trần Thị B', 'Lê Văn C', null][Math.floor(Math.random() * 5)] || undefined,
          customerPhone: Math.random() > 0.7 ? `09${Math.floor(Math.random() * 100000000).toString().padStart(8, '0')}` : undefined,
          subtotal,
          vatAmount,
          discountAmount: 0,
          totalAmount,
          createdAt: orderDate,
          updatedAt: orderDate,
          confirmedAt: orderDate,
          completedAt: orderDate,
          createdById: t1Staff1.id,
          items: {
            create: selectedItems.map(item => ({
              menuItemId: item.id,
              menuItemName: item.name,
              menuItemPrice: item.price,
              quantity: 1 + Math.floor(Math.random() * 2),
              status: OrderItemStatus.DONE,
            })),
          },
        },
      });
      orderCount++;
    }
  }

  console.log(`  ✓ ${orderCount} historical orders created for analytics`);

  // ========== TENANT 2: Nhà hàng Phố Cổ ==========
  console.log('\nCreating Tenant 2: Nhà hàng Phố Cổ...');
  const tenant2 = await prisma.tenant.upsert({
    where: { slug: 'nha-hang-pho-co' },
    update: {},
    create: {
      name: 'Nhà hàng Phố Cổ',
      slug: 'nha-hang-pho-co',
      brandName: 'PHỐ CỔ RESTAURANT',
      primaryColor: '#dc2626',
      status: TenantStatus.ACTIVE,
      plan: ServicePlan.BASIC,
      serviceStartAt: new Date(),
      serviceEndAt: new Date(Date.now() + 90 * 24 * 3600 * 1000), // 3 months
      vatRate: 0.1,
    },
  });

  const t2Admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant2.id, email: 'admin@phoco.vn' } },
    update: {},
    create: {
      tenantId: tenant2.id,
      email: 'admin@phoco.vn',
      passwordHash: adminHash,
      fullName: 'Hoàng Minh Đức',
      role: Role.ADMIN,
      isActive: true,
      mustChangePass: false,
      startDate: new Date('2024-01-15'),
    },
  });

  console.log(`  ✓ Admin: admin@phoco.vn / Admin@123456`);

  // Tables for tenant 2
  await Promise.all([
    'Bàn 1', 'Bàn 2', 'Bàn 3', 'Bàn 4', 'Bàn 5', 'Bàn VIP',
  ].map(name => prisma.table.upsert({
    where: { tenantId_name: { tenantId: tenant2.id, name } },
    update: {},
    create: { tenantId: tenant2.id, name, capacity: 4, qrToken: uuid() },
  })));

  console.log(`  ✓ Tenant 2 tables and admin created`);

  // ========== SUMMARY ==========
  console.log('\n' + '='.repeat(50));
  console.log('✅ Seed complete! Login credentials:\n');
  console.log('🔑 SYSTEM OWNER:');
  console.log('   Email: owner@fnbsaas.vn');
  console.log('   Password: Admin@123456\n');
  console.log('☕ CÀ PHÊ SÀI GÒN:');
  console.log('   Admin: admin@caphe-saigon.vn / Admin@123456');
  console.log('   Manager: manager@caphe-saigon.vn / Staff@123456');
  console.log('   Staff: staff1@caphe-saigon.vn / Staff@123456');
  console.log('   Kitchen: kitchen@caphe-saigon.vn / Staff@123456\n');
  console.log('🍽️  NHÀ HÀNG PHỐ CỔ:');
  console.log('   Admin: admin@phoco.vn / Admin@123456');
  console.log('='.repeat(50));
}

main()
  .catch(e => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
