const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmpxx94li000u13ttluu1i65n';

  // 1. Verify tenant exists
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId }
  });
  if (!tenant) {
    console.error(`Tenant with ID ${tenantId} not found!`);
    process.exit(1);
  }
  console.log(`Found tenant: ${tenant.name} (${tenant.slug})`);

  // 2. Create target table
  const tableId = 'cmpxx9foc000v13ttwplpljbe';
  const qrToken = 'qr_cmpxx9foc000v13ttwplpljbe';
  
  const table = await prisma.table.upsert({
    where: { id: tableId },
    update: {
      qrToken,
      name: 'Bàn 01',
      location: 'Khu vực chung',
      capacity: 4,
      status: 'EMPTY',
      isHidden: false
    },
    create: {
      id: tableId,
      tenantId,
      name: 'Bàn 01',
      location: 'Khu vực chung',
      capacity: 4,
      status: 'EMPTY',
      isHidden: false,
      qrToken
    }
  });
  console.log(`Upserted Table: ${table.name} (ID: ${table.id}, qrToken: ${table.qrToken})`);

  // 3. Create categories
  const catFood = await prisma.menuCategory.upsert({
    where: { tenantId_name: { tenantId, name: 'Món nhắm' } },
    update: { isActive: true },
    create: {
      tenantId,
      name: 'Món nhắm',
      sortOrder: 1,
      isActive: true
    }
  });
  console.log(`Category: ${catFood.name} (ID: ${catFood.id})`);

  const catDrink = await prisma.menuCategory.upsert({
    where: { tenantId_name: { tenantId, name: 'Bia & Đồ uống' } },
    update: { isActive: true },
    create: {
      tenantId,
      name: 'Bia & Đồ uống',
      sortOrder: 2,
      isActive: true
    }
  });
  console.log(`Category: ${catDrink.name} (ID: ${catDrink.id})`);

  // 4. Create menu items
  const foodItems = [
    { name: 'Lẩu Thái Hải Sản', price: 250000, costPrice: 90000, description: 'Lẩu chua cay đầy đặn hải sản tươi sống và rau nấm ăn kèm.' },
    { name: 'Sụn Gà Rang Muối', price: 85000, costPrice: 30000, description: 'Sụn gà giòn sần sật rang với muối khô thơm thảo mộc.' },
    { name: 'Bò Lúc Lắc Khoai Tây', price: 120000, costPrice: 45000, description: 'Thịt bò mềm đậm vị xào cùng hành tây, ớt chuông và khoai tây chiên.' },
    { name: 'Chân Gà Quái Thú', price: 75000, costPrice: 25000, description: 'Chân gà chiên giòn đẫm sốt chua ngọt cay xè.' }
  ];

  for (const item of foodItems) {
    const dbItem = await prisma.menuItem.upsert({
      where: { tenantId_name: { tenantId, name: item.name } },
      update: {
        price: item.price,
        costPrice: item.costPrice,
        description: item.description,
        isAvailable: true,
        isHidden: false,
        categoryId: catFood.id
      },
      create: {
        tenantId,
        categoryId: catFood.id,
        name: item.name,
        price: item.price,
        costPrice: item.costPrice,
        description: item.description,
        isAvailable: true,
        isHidden: false
      }
    });
    console.log(`- Food Item: ${dbItem.name} (${dbItem.price} VND)`);
  }

  const drinkItems = [
    { name: 'Bia Heineken (Lon)', price: 22000, costPrice: 15000, description: 'Bia lon 330ml ướp lạnh siêu đã.' },
    { name: 'Bia Tiger (Lon)', price: 18000, costPrice: 12000, description: 'Bia Tiger bạc lon 330ml.' },
    { name: 'Coca Cola', price: 15000, costPrice: 8000, description: 'Nước ngọt lon mát lạnh.' },
    { name: 'Trà Đá', price: 5000, costPrice: 500, description: 'Trà nhài thanh mát giải nhiệt.' }
  ];

  for (const item of drinkItems) {
    const dbItem = await prisma.menuItem.upsert({
      where: { tenantId_name: { tenantId, name: item.name } },
      update: {
        price: item.price,
        costPrice: item.costPrice,
        description: item.description,
        isAvailable: true,
        isHidden: false,
        categoryId: catDrink.id
      },
      create: {
        tenantId,
        categoryId: catDrink.id,
        name: item.name,
        price: item.price,
        costPrice: item.costPrice,
        description: item.description,
        isAvailable: true,
        isHidden: false
      }
    });
    console.log(`- Drink Item: ${dbItem.name} (${dbItem.price} VND)`);
  }

  console.log('\n✅ Seeding for test tenant completed successfully!');
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
