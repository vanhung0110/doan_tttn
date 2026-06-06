import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) return console.error('No tenant');
  
  const table = await prisma.table.findFirst({
    where: { tenantId: tenant.id }
  });
  if (!table) return console.error('No tables found for this tenant');

  const menuItem = await prisma.menuItem.findFirst({
    where: { tenantId: tenant.id }
  });
  if (!menuItem) return console.error('No menu items found');

  const order = await prisma.order.create({
    data: {
      tenantId: tenant.id,
      tableId: table.id,
      customerName: 'Test Customer',
      status: 'CONFIRMED',
      totalAmount: 150000,
      subtotal: 136364,
      vatAmount: 13636,
      items: {
        create: [
          {
            menuItemId: menuItem.id,
            menuItemName: menuItem.name,
            menuItemPrice: menuItem.price,
            quantity: 2,
            status: 'PENDING'
          }
        ]
      }
    }
  });

  await prisma.table.update({
    where: { id: table.id },
    data: { status: 'SERVING' }
  });

  console.log('Created test order:', order.id);
}

main().catch(console.error).finally(() => prisma.$disconnect());
