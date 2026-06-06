import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PlanService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.subscriptionPlan.findMany({
      orderBy: { price: 'asc' },
    });
  }

  async findActive() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
  }

  async create(data: any) {
    return this.prisma.subscriptionPlan.create({
      data: {
        name: data.name,
        code: data.code,
        price: data.price,
        description: data.description,
        hasAiChatbot: data.hasAiChatbot,
        hasAiDocuMind: data.hasAiDocuMind,
        hasMiniApp: data.hasMiniApp,
        maxTables: data.maxTables,
        isActive: data.isActive,
      },
    });
  }

  async update(id: string, data: any) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');

    return this.prisma.subscriptionPlan.update({
      where: { id },
      data: {
        name: data.name,
        code: data.code,
        price: data.price,
        description: data.description,
        hasAiChatbot: data.hasAiChatbot,
        hasAiDocuMind: data.hasAiDocuMind,
        hasMiniApp: data.hasMiniApp,
        maxTables: data.maxTables,
        isActive: data.isActive,
      },
    });
  }

  async delete(id: string) {
    // Soft delete or just check if it's in use
    const inUse = await this.prisma.tenant.count({ where: { plan: id } }); // Wait, tenant.plan stores the 'code', not 'id'
    // Actually, if we delete a plan, we shouldn't really delete it from DB if it's tied to billing history.
    // Let's just set isActive to false
    return this.prisma.subscriptionPlan.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
