import { PrismaClient, OrderStatus, OrderType, OrderItemStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { slug: 'caphe-saigon' } });
  if (!tenant) throw new Error('Tenant not found');

  const table = await prisma.table.findFirst({ where: { tenantId: tenant.id, name: 'Bàn 01' } });
  if (!table) throw new Error('Table not found');

  const staff = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: 'STAFF' } });
  if (!staff) throw new Error('Staff not found');

  const menuItems = await prisma.menuItem.findMany({ where: { tenantId: tenant.id }, take: 3 });

  // Create a pending order
  const order = await prisma.order.create({
    data: {
      tenantId: tenant.id,
      tableId: table.id,
      status: OrderStatus.PENDING_CONFIRMATION,
      type: OrderType.QR_ORDER,
      customerName: 'Test Customer',
      subtotal: menuItems.reduce((acc, item) => acc + item.price, 0),
      vatAmount: menuItems.reduce((acc, item) => acc + item.price, 0) * 0.1,
      totalAmount: menuItems.reduce((acc, item) => acc + item.price, 0) * 1.1,
      createdById: staff.id,
      items: {
        create: menuItems.map(item => ({
          menuItemId: item.id,
          menuItemName: item.name,
          menuItemPrice: item.price,
          quantity: 1,
          status: OrderItemStatus.PENDING,
        })),
      },
    },
  });

  console.log(`Created test pending order: ${order.id}`);
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
