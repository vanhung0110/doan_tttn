import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as ExcelJS from 'exceljs';
import * as dayjs from 'dayjs';

@Injectable()
export class ExportService {
  constructor(private prisma: PrismaService) {}

  async exportAttendanceExcel(tenantId: string, month: number, year: number): Promise<Buffer> {
    const start = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).endOf('month').toDate();

    const records = await this.prisma.attendance.findMany({
      where: { tenantId, date: { gte: start, lte: end } },
      include: {
        user: { select: { fullName: true, role: true } },
        shift: { select: { name: true } },
      },
      orderBy: [{ date: 'asc' }, { checkInAt: 'asc' }],
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(`Tháng ${month}-${year}`);

    ws.columns = [
      { header: 'Họ tên', key: 'name', width: 25 },
      { header: 'Ngày', key: 'date', width: 14 },
      { header: 'Ca', key: 'shift', width: 14 },
      { header: 'Giờ vào', key: 'checkIn', width: 12 },
      { header: 'Giờ ra', key: 'checkOut', width: 12 },
      { header: 'Tổng giờ', key: 'hours', width: 12 },
      { header: 'Phút trễ', key: 'lateMin', width: 12 },
      { header: 'Trạng thái', key: 'status', width: 16 },
    ];

    // Bold header
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    const statusMap: Record<string, string> = {
      ON_TIME: 'Đúng giờ', LATE: 'Trễ', ABSENT: 'Vắng', EXCUSED: 'Có phép', AUTO_CHECKOUT: 'Tự động ra',
    };

    records.forEach(r => {
      ws.addRow({
        name: r.user.fullName,
        date: dayjs(r.date).format('DD/MM/YYYY'),
        shift: r.shift?.name || '--',
        checkIn: r.checkInAt ? dayjs(r.checkInAt).format('HH:mm') : '--',
        checkOut: r.checkOutAt ? dayjs(r.checkOutAt).format('HH:mm') : '--',
        hours: r.totalMinutes ? `${Math.floor(r.totalMinutes / 60)}h${r.totalMinutes % 60}m` : '--',
        lateMin: r.lateMinutes || 0,
        status: statusMap[r.status] || r.status,
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }

  async exportPayrollExcel(tenantId: string, month: number, year: number): Promise<Buffer> {
    const period = `${year}-${String(month).padStart(2, '0')}`;

    const payrolls = await this.prisma.payroll.findMany({
      where: { tenantId, period },
      include: { user: { select: { fullName: true, role: true } } },
      orderBy: { user: { fullName: 'asc' } },
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(`Lương tháng ${month}-${year}`);

    ws.columns = [
      { header: 'Họ tên', key: 'name', width: 25 },
      { header: 'Vai trò', key: 'role', width: 14 },
      { header: 'Tổng giờ', key: 'hours', width: 14 },
      { header: 'Lương CB', key: 'base', width: 16 },
      { header: 'Phụ cấp', key: 'allowances', width: 16 },
      { header: 'Khấu trừ', key: 'deductions', width: 16 },
      { header: 'Thực nhận', key: 'net', width: 18 },
      { header: 'Trạng thái', key: 'status', width: 16 },
    ];

    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };

    const statusMap: Record<string, string> = { DRAFT: 'Nháp', CONFIRMED: 'Đã xác nhận', PAID: 'Đã trả' };

    payrolls.forEach(p => {
      ws.addRow({
        name: p.user.fullName,
        role: p.user.role,
        hours: p.totalHours,
        base: p.baseSalary,
        allowances: p.allowances,
        deductions: p.deductions,
        net: p.netSalary,
        status: statusMap[p.status] || p.status,
      });
    });

    // Total row
    const totalRow = ws.addRow({
      name: 'TỔNG CỘNG', role: '', hours: '', base: '',
      allowances: payrolls.reduce((s, p) => s + p.allowances, 0),
      deductions: payrolls.reduce((s, p) => s + p.deductions, 0),
      net: payrolls.reduce((s, p) => s + p.netSalary, 0),
      status: '',
    });
    totalRow.font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }

  async exportRevenueExcel(tenantId: string, startDate: string, endDate: string): Promise<Buffer> {
    const orders = await this.prisma.order.findMany({
      where: { tenantId, status: 'COMPLETED', createdAt: { gte: new Date(startDate), lte: new Date(endDate) } },
      include: {
        table: { select: { name: true } },
        items: { select: { menuItemName: true, quantity: true, menuItemPrice: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Báo cáo doanh thu');

    ws.columns = [
      { header: 'Ngày', key: 'date', width: 18 },
      { header: 'Bàn', key: 'table', width: 14 },
      { header: 'Khách', key: 'customer', width: 20 },
      { header: 'Số món', key: 'items', width: 10 },
      { header: 'Tạm tính', key: 'subtotal', width: 16 },
      { header: 'VAT', key: 'vat', width: 14 },
      { header: 'Giảm giá', key: 'discount', width: 14 },
      { header: 'Tổng cộng', key: 'total', width: 18 },
    ];

    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };

    orders.forEach(o => {
      ws.addRow({
        date: dayjs(o.createdAt).format('DD/MM/YYYY HH:mm'),
        table: o.table.name,
        customer: o.customerName || 'Khách vãng lai',
        items: o.items.length,
        subtotal: o.subtotal,
        vat: o.vatAmount,
        discount: o.discountAmount,
        total: o.totalAmount,
      });
    });

    const totalRow = ws.addRow({
      date: 'TỔNG', table: '', customer: '', items: orders.length,
      subtotal: orders.reduce((s, o) => s + o.subtotal, 0),
      vat: orders.reduce((s, o) => s + o.vatAmount, 0),
      discount: orders.reduce((s, o) => s + o.discountAmount, 0),
      total: orders.reduce((s, o) => s + o.totalAmount, 0),
    });
    totalRow.font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }

  async exportPaymentHistory(): Promise<Buffer> {
    const history = await this.prisma.paymentHistory.findMany({
      include: { tenant: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Lịch sử thanh toán');
    ws.columns = [
      { header: 'Doanh nghiệp', key: 'tenant', width: 30 },
      { header: 'Slug', key: 'slug', width: 20 },
      { header: 'Gói dịch vụ', key: 'plan', width: 15 },
      { header: 'Kỳ dịch vụ', key: 'period', width: 15 },
      { header: 'Số tiền', key: 'amount', width: 20 },
      { header: 'Trạng thái', key: 'status', width: 15 },
      { header: 'Ngày tạo', key: 'createdAt', width: 20 },
      { header: 'Ghi chú', key: 'note', width: 30 },
    ];

    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };

    history.forEach(h => ws.addRow({
      tenant: h.tenant?.name || h.tenantId,
      slug: h.tenant?.slug || '',
      plan: h.plan,
      period: h.period,
      amount: h.amount,
      status: h.status,
      createdAt: new Date(h.createdAt).toLocaleDateString('vi-VN'),
      note: h.note || '',
    }));

    const buffer = await wb.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }

  async exportInvoicePdf(tenantId: string, tableId: string): Promise<Buffer> {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId },
      include: { tenant: true },
    });
    if (!table) throw new Error('Table not found');

    const activeOrders = await this.prisma.order.findMany({
      where: {
        tableId,
        tenantId,
        status: { in: ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS'] },
      },
      include: { items: { where: { status: { not: 'CANCELLED' } } } },
    });

    if (activeOrders.length === 0) {
      throw new Error('No active orders for this table');
    }

    const billItems: Record<string, { name: string; quantity: number; price: number; subtotal: number }> = {};
    activeOrders.forEach(order => {
      order.items.forEach(item => {
        if (!billItems[item.menuItemId]) {
          billItems[item.menuItemId] = {
            name: item.menuItemName,
            quantity: 0,
            price: item.menuItemPrice,
            subtotal: 0,
          };
        }
        billItems[item.menuItemId].quantity += item.quantity;
        billItems[item.menuItemId].subtotal += item.menuItemPrice * item.quantity;
      });
    });

    const subtotal = Object.values(billItems).reduce((sum, item) => sum + item.subtotal, 0);
    const vatRate = table.tenant.vatRate || 0.1;
    const vatAmount = subtotal * vatRate;
    const serviceCharge = subtotal * (table.tenant.serviceCharge || 0);
    const totalAmount = subtotal + vatAmount + serviceCharge;

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 40, size: 'A5' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    doc.fontSize(16).text(table.tenant.name.toUpperCase(), { align: 'center' });
    if (table.tenant.brandName) {
      doc.fontSize(10).fillColor('gray').text(table.tenant.brandName, { align: 'center' });
    }
    doc.fontSize(8).fillColor('gray').text('HÓA ĐƠN THANH TOÁN', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(10).fillColor('black').text(`Bàn: ${table.name}`);
    doc.text(`Thời gian: ${dayjs().format('DD/MM/YYYY HH:mm')}`);
    doc.moveDown(0.5);

    doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(0.5);

    const colNameX = 40;
    const colQtyX = doc.page.width - 120;
    const colPriceX = doc.page.width - 40;

    doc.fontSize(9).text('Tên món', colNameX, doc.y, { continued: true });
    doc.text('SL', colQtyX, doc.y, { continued: true });
    doc.text('T.Tiền', colPriceX, doc.y);
    doc.moveDown(0.2);

    Object.values(billItems).forEach(item => {
      doc.fontSize(9).text(item.name, colNameX, doc.y, { width: colQtyX - colNameX - 10, lineBreak: true });
      const currentY = doc.y - doc.currentLineHeight();
      doc.text(`x${item.quantity}`, colQtyX, currentY);
      doc.text(`${item.subtotal.toLocaleString('vi-VN')} đ`, colPriceX, currentY, { align: 'right' });
      doc.moveDown(0.2);
    });

    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(0.5);

    const rightAlignX = doc.page.width - 140;
    doc.fontSize(9).text('Tạm tính:', rightAlignX, doc.y, { continued: true });
    doc.text(`${subtotal.toLocaleString('vi-VN')} đ`, colPriceX, doc.y, { align: 'right' });
    doc.moveDown(0.2);

    doc.text(`VAT (${(vatRate * 100).toFixed(0)}%):`, rightAlignX, doc.y, { continued: true });
    doc.text(`${vatAmount.toLocaleString('vi-VN')} đ`, colPriceX, doc.y, { align: 'right' });
    doc.moveDown(0.2);

    if (serviceCharge > 0) {
      doc.text(`Phí phục vụ (${((table.tenant.serviceCharge || 0) * 100).toFixed(0)}%):`, rightAlignX, doc.y, { continued: true });
      doc.text(`${serviceCharge.toLocaleString('vi-VN')} đ`, colPriceX, doc.y, { align: 'right' });
      doc.moveDown(0.2);
    }

    doc.fontSize(11).text('TỔNG CỘNG:', rightAlignX, doc.y, { continued: true });
    doc.text(`${totalAmount.toLocaleString('vi-VN')} đ`, colPriceX, doc.y, { align: 'right' });
    
    doc.moveDown(1);
    doc.fontSize(8).fillColor('gray').text('Cảm ơn Quý khách - Hẹn gặp lại!', { align: 'center' });
    
    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  async exportMonthlySummaryPdf(tenantId: string, month: number, year: number): Promise<Buffer> {
    const start = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${String(month).padStart(2, '0')}-01`).endOf('month').toDate();

    const [tenant, orders, payrolls, attendance] = await Promise.all([
      this.prisma.tenant.findUnique({ where: { id: tenantId } }),
      this.prisma.order.findMany({
        where: { tenantId, status: 'COMPLETED', createdAt: { gte: start, lte: end } },
        include: { items: true },
      }),
      this.prisma.payroll.findMany({
        where: { tenantId, period: `${year}-${String(month).padStart(2, '0')}` },
      }),
      this.prisma.attendance.findMany({
        where: { tenantId, date: { gte: start, lte: end } },
      }),
    ]);

    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalSalaries = payrolls.reduce((sum, p) => sum + p.netSalary, 0);
    const avgOrder = orders.length > 0 ? totalRevenue / orders.length : 0;

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    doc.fontSize(22).text('BÁO CÁO HOẠT ĐỘNG THÁNG', { align: 'center' });
    doc.fontSize(14).text(`Tháng ${month}/${year}`, { align: 'center' });
    doc.fontSize(10).fillColor('gray').text(`Doanh nghiệp: ${tenant?.name || tenantId}`, { align: 'center' });
    doc.moveDown(2);

    doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1.5);

    doc.fontSize(12).fillColor('black').text('TỔNG QUAN TÀI CHÍNH');
    doc.moveDown(0.5);

    doc.fontSize(10);
    doc.text(`Tổng doanh thu tháng: ${totalRevenue.toLocaleString('vi-VN')} đ`);
    doc.text(`Tổng chi phí lương nhân viên: ${totalSalaries.toLocaleString('vi-VN')} đ`);
    doc.text(`Lợi nhuận gộp ước tính (Doanh thu - Lương): ${(totalRevenue - totalSalaries).toLocaleString('vi-VN')} đ`);
    doc.moveDown(1.5);

    doc.fontSize(12).text('HOẠT ĐỘNG VẬN HÀNH');
    doc.moveDown(0.5);

    doc.fontSize(10);
    doc.text(`Số lượng đơn hàng thành công: ${orders.length}`);
    doc.text(`Giá trị đơn hàng trung bình: ${avgOrder.toLocaleString('vi-VN')} đ`);
    doc.text(`Tổng số lượt chấm công nhân viên: ${attendance.length}`);
    doc.text(`Số nhân viên được tính lương: ${payrolls.length}`);
    doc.moveDown(2);

    doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1.5);

    doc.fontSize(8).fillColor('gray').text(`Báo cáo được tạo tự động vào ngày ${dayjs().format('DD/MM/YYYY HH:mm')}`, { align: 'center' });

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }
}

