import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get('SMTP_HOST', 'smtp.gmail.com'),
      port: parseInt(this.config.get('SMTP_PORT', '587')),
      secure: this.config.get('SMTP_SECURE', 'false') === 'true',
      auth: {
        user: this.config.get('SMTP_USER'),
        pass: this.config.get('SMTP_PASS'),
      },
    });
  }

  async sendOtpEmail(to: string, fullName: string, otp: string): Promise<void> {
    const from = this.config.get('SMTP_FROM', 'FNB SaaS <noreply@fnbsaas.vn>');

    const html = `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mã xác thực OTP</title></head>
<body style="margin:0;padding:0;background:#0a0a1a;font-family:'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a1a;padding:40px 20px;">
    <tr><td align="center">
      <table width="480" style="background:#12121f;border:1px solid rgba(255,255,255,0.08);border-radius:20px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#6d28d9,#4338ca);padding:32px;text-align:center;">
            <div style="width:56px;height:56px;background:rgba(255,255,255,0.15);border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
              <span style="font-size:28px;">☕</span>
            </div>
            <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">FNB SaaS</h1>
            <p style="color:rgba(255,255,255,0.7);margin:4px 0 0;font-size:13px;">Nền tảng quản lý F&B chuyên nghiệp</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px 32px;">
            <p style="color:#e2e8f0;font-size:15px;margin:0 0 8px;">Xin chào <strong>${fullName}</strong>,</p>
            <p style="color:#94a3b8;font-size:14px;margin:0 0 28px;line-height:1.6;">
              Cảm ơn bạn đã đăng ký tài khoản tại <strong style="color:#a78bfa;">FNB SaaS</strong>. 
              Vui lòng sử dụng mã OTP dưới đây để xác thực email của bạn.
            </p>
            
            <!-- OTP Box -->
            <div style="background:linear-gradient(135deg,rgba(109,40,217,0.2),rgba(67,56,202,0.2));border:1px solid rgba(109,40,217,0.4);border-radius:16px;padding:28px;text-align:center;margin:0 0 28px;">
              <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;">Mã xác thực của bạn</p>
              <div style="letter-spacing:12px;font-size:42px;font-weight:800;color:#a78bfa;font-family:monospace;">${otp}</div>
              <p style="color:#64748b;font-size:12px;margin:12px 0 0;">⏱ Mã có hiệu lực trong <strong>5 phút</strong></p>
            </div>

            <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:14px 16px;margin:0 0 24px;">
              <p style="color:#fca5a5;font-size:13px;margin:0;">
                ⚠️ <strong>Lưu ý bảo mật:</strong> Không chia sẻ mã OTP này với bất kỳ ai. 
                Nếu bạn không thực hiện đăng ký, hãy bỏ qua email này.
              </p>
            </div>

            <p style="color:#64748b;font-size:13px;margin:0;line-height:1.6;">
              Nếu bạn gặp khó khăn, hãy liên hệ với chúng tôi qua email hỗ trợ.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0d1a;padding:20px 32px;border-top:1px solid rgba(255,255,255,0.05);text-align:center;">
            <p style="color:#475569;font-size:12px;margin:0;">© 2026 FNB SaaS Platform. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    try {
      await this.transporter.sendMail({
        from,
        to,
        subject: `[FNB SaaS] Mã xác thực OTP: ${otp}`,
        html,
      });
      this.logger.log(`OTP email sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send OTP email to ${to}`, error);
      throw error;
    }
  }

  async sendResetPasswordOtpEmail(to: string, fullName: string, otp: string): Promise<void> {
    const from = this.config.get('SMTP_FROM', 'FNB SaaS <noreply@fnbsaas.vn>');

    const html = `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Khôi phục mật khẩu</title></head>
<body style="margin:0;padding:0;background:#0a0a1a;font-family:'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a1a;padding:40px 20px;">
    <tr><td align="center">
      <table width="480" style="background:#12121f;border:1px solid rgba(255,255,255,0.08);border-radius:20px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#6d28d9,#4338ca);padding:32px;text-align:center;">
            <div style="width:56px;height:56px;background:rgba(255,255,255,0.15);border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
              <span style="font-size:28px;">☕</span>
            </div>
            <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">FNB SaaS</h1>
            <p style="color:rgba(255,255,255,0.7);margin:4px 0 0;font-size:13px;">Nền tảng quản lý F&B chuyên nghiệp</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px 32px;">
            <p style="color:#e2e8f0;font-size:15px;margin:0 0 8px;">Xin chào <strong>${fullName}</strong>,</p>
            <p style="color:#94a3b8;font-size:14px;margin:0 0 28px;line-height:1.6;">
              Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản của bạn tại <strong style="color:#a78bfa;">FNB SaaS</strong>. 
              Vui lòng sử dụng mã OTP dưới đây để tiến hành thiết lập mật khẩu mới.
            </p>
            
            <!-- OTP Box -->
            <div style="background:linear-gradient(135deg,rgba(109,40,217,0.2),rgba(67,56,202,0.2));border:1px solid rgba(109,40,217,0.4);border-radius:16px;padding:28px;text-align:center;margin:0 0 28px;">
              <p style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;">Mã xác thực khôi phục mật khẩu</p>
              <div style="letter-spacing:12px;font-size:42px;font-weight:800;color:#a78bfa;font-family:monospace;">${otp}</div>
              <p style="color:#64748b;font-size:12px;margin:12px 0 0;">⏱ Mã có hiệu lực trong <strong>5 phút</strong></p>
            </div>

            <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:14px 16px;margin:0 0 24px;">
              <p style="color:#fca5a5;font-size:13px;margin:0;">
                ⚠️ <strong>Lưu ý bảo mật:</strong> Không chia sẻ mã OTP này với bất kỳ ai. 
                Nếu bạn không yêu cầu khôi phục mật khẩu, hãy bỏ qua email này hoặc liên hệ ngay với quản trị viên.
              </p>
            </div>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0d1a;padding:20px 32px;border-top:1px solid rgba(255,255,255,0.05);text-align:center;">
            <p style="color:#475569;font-size:12px;margin:0;">© 2026 FNB SaaS Platform. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    try {
      await this.transporter.sendMail({
        from,
        to,
        subject: `[FNB SaaS] Khôi phục mật khẩu: ${otp}`,
        html,
      });
      this.logger.log(`Password reset OTP email sent to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send password reset OTP email to ${to}`, error);
      throw error;
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch {
      this.logger.warn('SMTP connection failed — emails may not send in dev mode');
      return false;
    }
  }
}
