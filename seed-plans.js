const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.subscriptionPlan.createMany({
    data: [
      {
        code: 'FREE',
        name: 'Gói Trải Nghiệm',
        price: 0,
        description: 'Dành cho các quán nhỏ mới bắt đầu kinh doanh.',
        maxTables: 10,
        hasAiChatbot: false,
        hasAiDocuMind: false,
        hasMiniApp: false,
        isActive: true,
      },
      {
        code: 'BASIC',
        name: 'Gói Tiêu Chuẩn',
        price: 199000,
        description: 'Đầy đủ tính năng quản lý cơ bản, quản lý kho, nhân sự.',
        maxTables: 50,
        hasAiChatbot: false,
        hasAiDocuMind: false,
        hasMiniApp: false,
        isActive: true,
      },
      {
        code: 'PRO',
        name: 'Gói Chuyên Nghiệp',
        price: 499000,
        description: 'Tối ưu vận hành với chuỗi quán, tích hợp CRM nâng cao.',
        maxTables: 150,
        hasAiChatbot: false,
        hasAiDocuMind: true,
        hasMiniApp: true,
        isActive: true,
      },
      {
        code: 'ENTERPRISE',
        name: 'Gói Không Giới Hạn',
        price: 999000,
        description: 'Trải nghiệm đỉnh cao với trợ lý ảo AI và Mini App độc quyền.',
        maxTables: 999,
        hasAiChatbot: true,
        hasAiDocuMind: true,
        hasMiniApp: true,
        isActive: true,
      }
    ],
    skipDuplicates: true
  });
  console.log('Seeded subscription plans successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
