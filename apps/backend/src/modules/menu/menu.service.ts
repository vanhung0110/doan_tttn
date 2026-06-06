import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMenuCategoryDto, UpdateMenuCategoryDto } from './dto/menu-category.dto';
import { CreateMenuItemDto, UpdateMenuItemDto } from './dto/menu-item.dto';

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  // ============= CATEGORIES =============

  async getCategories(tenantId: string) {
    return this.prisma.menuCategory.findMany({
      where: { tenantId, isActive: true },
      include: { _count: { select: { items: true } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createCategory(tenantId: string, dto: CreateMenuCategoryDto) {
    return this.prisma.menuCategory.create({
      data: { tenantId, name: dto.name, sortOrder: dto.sortOrder ?? 0, isActive: true },
    });
  }

  async updateCategory(tenantId: string, id: string, dto: UpdateMenuCategoryDto) {
    await this.getCategoryOrFail(tenantId, id);
    return this.prisma.menuCategory.update({ where: { id }, data: dto });
  }

  async deleteCategory(tenantId: string, id: string) {
    await this.getCategoryOrFail(tenantId, id);
    const itemCount = await this.prisma.menuItem.count({ where: { categoryId: id, tenantId } });
    if (itemCount > 0) throw new BadRequestException('Cannot delete category with existing items');
    await this.prisma.menuCategory.delete({ where: { id } });
    return { message: 'Category deleted' };
  }

  // ============= ITEMS =============

  async getItems(tenantId: string, filters: any) {
    const { categoryId, available, hidden, page = 1, limit = 50 } = filters;
    const where: any = { tenantId };
    if (categoryId) where.categoryId = categoryId;
    if (available !== undefined) where.isAvailable = available === 'true';
    if (hidden !== undefined) where.isHidden = hidden === 'true';
    else where.isHidden = false;

    const [total, items] = await Promise.all([
      this.prisma.menuItem.count({ where }),
      this.prisma.menuItem.findMany({
        where,
        include: { category: { select: { name: true } }, recipeIngredients: true },
        orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
        skip: (page - 1) * limit,
        take: Number(limit),
      }),
    ]);
    return { total, page, limit, items };
  }

  async getDashboardMenu(tenantId: string) {
    const categories = await this.getCategories(tenantId);
    const { items } = await this.getItems(tenantId, { limit: 1000 });
    return { categories, items };
  }

  async getPublicMenu(qrToken: string) {
    // For QR order — only available, non-hidden items
    const table = await this.prisma.table.findUnique({
      where: { qrToken },
      select: { tenantId: true },
    });
    if (!table) throw new NotFoundException('Invalid QR token');

    const categories = await this.prisma.menuCategory.findMany({
      where: { tenantId: table.tenantId, isActive: true },
      include: {
        items: {
          where: { isAvailable: true, isHidden: false },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    const allItems = categories.flatMap(c =>
      c.items.map(i => ({ ...i, category: { name: c.name } })),
    );

    return { categories, items: allItems };
  }

  async createItem(tenantId: string, dto: CreateMenuItemDto) {
    let finalCategoryId = dto.categoryId;

    if (!finalCategoryId && dto.customCategoryName) {
      // Find existing category or create a new one
      let cat = await this.prisma.menuCategory.findFirst({
        where: { tenantId, name: dto.customCategoryName }
      });
      if (!cat) {
        cat = await this.prisma.menuCategory.create({
          data: { tenantId, name: dto.customCategoryName, sortOrder: 99, isActive: true }
        });
      }
      finalCategoryId = cat.id;
    }

    if (finalCategoryId) {
      await this.getCategoryOrFail(tenantId, finalCategoryId);
    } else {
      throw new BadRequestException('categoryId or customCategoryName is required');
    }

    return this.prisma.menuItem.create({
      data: {
        tenantId,
        categoryId: finalCategoryId,
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        price: dto.price,
        costPrice: dto.costPrice ?? 0,
        isAvailable: dto.isAvailable ?? true,
        isHidden: false,
        sortOrder: dto.sortOrder ?? 0,
        recipeIngredients: dto.recipe?.length ? {
          create: dto.recipe.map(r => ({
            inventoryItemId: r.inventoryItemId,
            quantity: r.quantity
          }))
        } : undefined,
      },
      include: { category: { select: { name: true } }, recipeIngredients: true },
    });
  }

  async updateItem(tenantId: string, id: string, dto: UpdateMenuItemDto) {
    await this.getItemOrFail(tenantId, id);
    return this.prisma.menuItem.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        price: dto.price,
        costPrice: dto.costPrice,
        isAvailable: dto.isAvailable,
        isHidden: dto.isHidden,
        sortOrder: dto.sortOrder,
        categoryId: dto.categoryId,
        recipeIngredients: dto.recipe ? {
          deleteMany: {},
          create: dto.recipe.map(r => ({
            inventoryItemId: r.inventoryItemId,
            quantity: r.quantity
          }))
        } : undefined,
      },
      include: { category: { select: { name: true } }, recipeIngredients: true },
    });
  }

  async toggleAvailability(tenantId: string, id: string) {
    const item = await this.getItemOrFail(tenantId, id);
    return this.prisma.menuItem.update({
      where: { id },
      data: { isAvailable: !item.isAvailable },
    });
  }

  async deleteItem(tenantId: string, id: string) {
    await this.getItemOrFail(tenantId, id);
    // Soft delete — just hide
    await this.prisma.menuItem.update({ where: { id }, data: { isHidden: true, isAvailable: false } });
    return { message: 'Item hidden from menu' };
  }

  async reorderItems(tenantId: string, items: { id: string; sortOrder: number }[]) {
    await Promise.all(
      items.map(({ id, sortOrder }) =>
        this.prisma.menuItem.updateMany({ where: { id, tenantId }, data: { sortOrder } }),
      ),
    );
    return { message: 'Order updated' };
  }

  private async getCategoryOrFail(tenantId: string, id: string) {
    const cat = await this.prisma.menuCategory.findFirst({ where: { id, tenantId } });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  private async getItemOrFail(tenantId: string, id: string) {
    const item = await this.prisma.menuItem.findFirst({ where: { id, tenantId } });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }
}
