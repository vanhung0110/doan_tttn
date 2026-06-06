'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { toast } from 'sonner';

// ── Types ─────────────────────────────────────────────────
type Step = 'form' | 'otp' | 'success';

interface FormData {
  fullName: string;
  phone: string;
  email: string;
  password: string;
}

// ── Validation ────────────────────────────────────────────
const validateForm = (data: FormData): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!data.fullName.trim() || data.fullName.trim().length < 2) {
    errors.fullName = 'Họ tên phải có ít nhất 2 ký tự';
  }
  if (!/^(\+84|84|0)[3|5|7|8|9][0-9]{8}$/.test(data.phone)) {
    errors.phone = 'Số điện thoại không hợp lệ (VD: 0987654321)';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Địa chỉ email không hợp lệ';
  }
  if (!data.password || data.password.length < 6) {
    errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
  }
  return errors;
};

// ── OTP Input Component ───────────────────────────────────
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(6, '').split('').slice(0, 6);

  const handleChange = (i: number, v: string) => {
    const newVal = v.replace(/\D/g, '').slice(0, 1);
    const arr = [...digits];
    arr[i] = newVal;
    onChange(arr.join(''));
    if (newVal && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text) { onChange(text); inputs.current[Math.min(text.length, 5)]?.focus(); }
    e.preventDefault();
  };

  return (
    <div className="flex gap-3 justify-center">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className="otp-digit-input"
        />
      ))}
    </div>
  );
}

// ── Countdown ─────────────────────────────────────────────
function useCountdown(initialSeconds: number) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) { setRunning(false); return; }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, running]);

  const restart = useCallback(() => { setSeconds(initialSeconds); setRunning(true); }, [initialSeconds]);

  return { seconds, canResend: seconds <= 0, restart };
}

// ── Main Page ─────────────────────────────────────────────
export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({ fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [otp, setOtp] = useState('');
  const [isDark, setIsDark] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { seconds, canResend, restart } = useCountdown(60);

  // ── Step 1: Submit form → send OTP ────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateForm(formData);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await api.post('/auth/register/send-otp', formData);
      toast.success(`Mã OTP đã gửi tới ${formData.email}!`);
      setStep('otp');
    } catch (err: any) {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Gửi OTP thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ────────────────────────────────
  const handleVerify = async () => {
    if (otp.length !== 6) { toast.error('Vui lòng nhập đủ 6 chữ số'); return; }
    setLoading(true);
    try {
      await api.post('/auth/register/verify-otp', { email: formData.email, otp });
      setStep('success');
    } catch (err: any) {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'OTP không đúng hoặc đã hết hạn.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Resend OTP ────────────────────────────────
  const handleResend = async () => {
    if (!canResend) return;
    setLoading(true);
    try {
      await api.post('/auth/register/resend-otp', { email: formData.email });
      toast.success('Mã OTP mới đã được gửi!');
      setOtp('');
      restart();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Gửi lại thất bại.');
    } finally {
      setLoading(false);
    }
  };

  // ── Field helper ──────────────────────────────────────
  const field = (key: keyof FormData) => ({
    value: formData[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((p) => ({ ...p, [key]: e.target.value }));
      if (errors[key]) setErrors((p) => { const n = { ...p }; delete n[key]; return n; });
    },
  });

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  return (
    <div className="landing-wrapper" data-theme={isDark ? 'dark' : ''}>
      <link href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=Space+Grotesk:wght@300;400;500;600&display=swap" rel="stylesheet" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css" />
      
      <style dangerouslySetInnerHTML={{ __html: `
        .landing-wrapper {
          --bg: #f8f5f0;
          --bg2: #eeeae3;
          --bg3: #e4dfd6;
          --fg: #1a1714;
          --fg2: #4a4540;
          --fg3: #8a8480;
          --accent: #c8501a;
          --accent2: #e8713a;
          --card: #ffffff;
          --border: rgba(26,23,20,0.1);
          --border2: rgba(26,23,20,0.06);
          --glow: rgba(200,80,26,0.15);

          font-family: 'Space Grotesk', sans-serif;
          background: var(--bg);
          color: var(--fg);
          min-height: 100vh;
          transition: background 0.4s, color 0.4s;
          overflow-x: hidden;
        }
        .landing-wrapper[data-theme="dark"] {
          --bg: #0f0e0c;
          --bg2: #1a1815;
          --bg3: #252220;
          --fg: #f0ece6;
          --fg2: #b0aaa4;
          --fg3: #6a6560;
          --card: #1e1c19;
          --border: rgba(240,236,230,0.1);
          --border2: rgba(240,236,230,0.05);
          --glow: rgba(200,80,26,0.2);
        }

        .landing-wrapper * { margin:0; padding:0; box-sizing:border-box; }

        .login-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 24px;
          position: relative;
          background: var(--bg);
          transition: background 0.4s, color 0.4s;
        }

        .theme-toggle-btn {
          position: absolute;
          top: 24px;
          right: 24px;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: none;
          cursor: pointer;
          color: var(--fg2);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          font-size: 16px;
        }
        .theme-toggle-btn:hover {
          background: var(--bg2);
          color: var(--fg);
        }

        .nav-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Sora', sans-serif;
          font-weight: 700;
          font-size: 20px;
          color: var(--fg);
          text-decoration: none;
          margin-bottom: 24px;
        }
        .logo-dot {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-dot i { color: #fff; font-size: 15px; }

        .login-card {
          background: var(--card);
          border-radius: 18px;
          padding: 36px;
          max-width: 440px;
          width: 100%;
          border: 0.5px solid var(--border);
          box-shadow: 0 10px 30px rgba(0,0,0,0.03);
          transition: all 0.3s;
        }
        .landing-wrapper[data-theme="dark"] .login-card {
          box-shadow: 0 10px 30px rgba(0,0,0,0.25);
        }

        .modal-title {
          font-family: 'Sora', sans-serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--fg);
          margin-bottom: 6px;
          text-align: center;
        }
        .modal-sub {
          font-size: 13.5px;
          color: var(--fg2);
          margin-bottom: 24px;
          text-align: center;
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .form-label {
          font-size: 12px;
          color: var(--fg2);
          margin-bottom: 6px;
          font-weight: 500;
          display: block;
        }
        .form-input {
          flex: 1;
          padding: 11px 14px;
          border-radius: 9px;
          border: 1px solid var(--border);
          background: var(--bg2);
          color: var(--fg);
          font-size: 13.5px;
          font-family: inherit;
          transition: all 0.2s;
          outline: none;
        }
        .form-input:focus {
          border-color: var(--accent);
          background: var(--card);
          box-shadow: 0 0 0 3px var(--glow);
        }

        .btn-submit {
          padding: 13px;
          border-radius: 10px;
          background: var(--accent);
          color: #fff;
          font-size: 14.5px;
          font-weight: 600;
          border: none;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.25s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
        }
        .btn-submit:hover {
          background: var(--accent2);
          transform: translateY(-2px);
          box-shadow: 0 8px 28px var(--glow);
        }
        .btn-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .btn-secondary {
          padding: 13px;
          border-radius: 10px;
          background: var(--bg2);
          color: var(--fg);
          font-size: 14.5px;
          font-weight: 500;
          border: 1px solid var(--border);
          cursor: pointer;
          font-family: inherit;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
        }
        .btn-secondary:hover {
          background: var(--bg3);
          transform: translateY(-1px);
        }

        .btn-link {
          background: none;
          border: none;
          color: var(--accent);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          transition: color 0.2s;
          text-decoration: none;
          font-family: inherit;
          display: inline-block;
        }
        .btn-link:hover {
          color: var(--accent2);
          text-decoration: underline;
        }

        .login-link-btn {
          color: var(--accent);
          text-decoration: none;
          font-weight: 700;
          font-size: 15px;
          border-bottom: 2px solid var(--accent);
          padding-bottom: 2px;
          margin-left: 6px;
          transition: all 0.2s;
          display: inline-block;
        }
        .login-link-btn:hover {
          color: var(--accent2);
          border-color: var(--accent2);
          transform: scale(1.05);
        }

        .welcome-banner {
          margin-bottom: 20px;
          padding: 16px;
          border-radius: 14px;
          background: var(--bg2);
          border: 0.5px solid var(--border);
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }
        .banner-icon {
          font-size: 18px;
          color: var(--accent);
          margin-top: 2px;
          flex-shrink: 0;
        }
        .banner-text {
          font-size: 13.5px;
          color: var(--fg2);
          line-height: 1.6;
        }
        .banner-highlight {
          color: var(--accent);
          font-weight: 600;
        }

        .error-text {
          color: #e53e3e;
          font-size: 11.5px;
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .form-note-info {
          font-size: 11.5px;
          color: var(--fg3);
          margin-top: 4px;
        }

        .info-card-otp {
          padding: 14px;
          border-radius: 10px;
          background: var(--bg2);
          border: 0.5px solid var(--border);
          font-size: 12px;
          color: var(--fg3);
          line-height: 1.6;
        }

        .otp-digit-input {
          width: 48px;
          height: 56px;
          text-align: center;
          font-size: 20px;
          font-weight: 700;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: var(--bg2);
          color: var(--fg);
          outline: none;
          transition: all 0.2s;
          font-family: inherit;
        }
        .otp-digit-input:focus {
          border-color: var(--accent);
          background: var(--card);
          box-shadow: 0 0 0 3px var(--glow);
        }

        .success-circle-icon {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: rgba(59, 156, 90, 0.1);
          border: 2px solid rgba(59, 156, 90, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 24px;
          font-size: 32px;
          color: #3b9c5a;
        }

        .info-chip-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          border-radius: 10px;
          background: var(--bg2);
          border: 0.5px solid var(--border);
        }
        .chip-label {
          font-size: 12px;
          color: var(--fg3);
        }
        .chip-val {
          font-size: 12.5px;
          color: var(--fg);
          font-weight: 500;
        }

        .copyright-text {
          text-align: center;
          margin-top: 32px;
          font-size: 11.5px;
          color: var(--fg3);
        }
      `}} />

      <div className="login-container">
        <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Chuyển giao diện">
          <i className={isDark ? 'ti ti-sun' : 'ti ti-moon'}></i>
        </button>

        <a className="nav-logo" href="/">
          <span className="logo-dot"><i className="ti ti-tools-kitchen-2" aria-hidden="true"></i></span>
          FnB<span style={{ color: 'var(--accent)' }}>Cloud</span>
        </a>

        {step === 'form' && (
          <div className="login-card" style={{ maxWidth: '480px' }}>
            <div className="welcome-banner">
              <i className="ti ti-sparkles banner-icon"></i>
              <p className="banner-text">
                <span className="banner-highlight">Chào mừng và cảm ơn</span> bạn đã quan tâm đến dịch vụ của chúng tôi. Chúc quý khách có một trải nghiệm sản phẩm hài lòng!
              </p>
            </div>

            <h3 className="modal-title">Tạo tài khoản mới</h3>
            <p className="modal-sub" style={{ marginBottom: '20px' }}>Điền thông tin bên dưới để đăng ký sử dụng dịch vụ</p>

            <form onSubmit={handleSubmit} className="modal-form">
              {/* Họ tên */}
              <div>
                <label className="form-label" htmlFor="fullName">Họ và tên <span style={{ color: '#e53e3e' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <i className="ti ti-user" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                  <input
                    id="fullName"
                    className="form-input"
                    type="text"
                    style={{ width: '100%', paddingLeft: '38px' }}
                    {...field('fullName')}
                    required
                    disabled={loading}
                  />
                </div>
                {errors.fullName && (
                  <div className="error-text">
                    <i className="ti ti-alert-circle"></i> {errors.fullName}
                  </div>
                )}
              </div>

              {/* Số điện thoại */}
              <div>
                <label className="form-label" htmlFor="phone">Số điện thoại <span style={{ color: '#e53e3e' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <i className="ti ti-phone" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                  <input
                    id="phone"
                    className="form-input"
                    type="tel"
                    style={{ width: '100%', paddingLeft: '38px' }}
                    {...field('phone')}
                    required
                    disabled={loading}
                  />
                </div>
                {errors.phone && (
                  <div className="error-text">
                    <i className="ti ti-alert-circle"></i> {errors.phone}
                  </div>
                )}
              </div>

              {/* Gmail */}
              <div>
                <label className="form-label" htmlFor="email">Gmail (Email) <span style={{ color: '#e53e3e' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <i className="ti ti-mail" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                  <input
                    id="email"
                    className="form-input"
                    type="email"
                    style={{ width: '100%', paddingLeft: '38px' }}
                    {...field('email')}
                    required
                    disabled={loading}
                  />
                </div>
                {errors.email && (
                  <div className="error-text">
                    <i className="ti ti-alert-circle"></i> {errors.email}
                  </div>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="form-label" htmlFor="password">Mật khẩu <span style={{ color: '#e53e3e' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <i className="ti ti-lock" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                  <input
                    id="password"
                    className="form-input"
                    type={showPassword ? 'text' : 'password'}
                    style={{ width: '100%', paddingLeft: '38px', paddingRight: '40px' }}
                    {...field('password')}
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--fg3)',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      zIndex: 10
                    }}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  >
                    <i className={showPassword ? 'ti ti-eye-off' : 'ti ti-eye'} style={{ fontSize: '18px' }}></i>
                  </button>
                </div>
                {errors.password && (
                  <div className="error-text">
                    <i className="ti ti-alert-circle"></i> {errors.password}
                  </div>
                )}
                <p className="form-note-info">Mã OTP sẽ được gửi tới email để xác thực.</p>
              </div>

              <button className="btn-submit" type="submit" style={{ marginTop: '8px' }} disabled={loading}>
                {loading ? (
                  <span>Đang gửi OTP...</span>
                ) : (
                  <>
                    Tiếp tục — Gửi mã OTP <i className="ti ti-arrow-right" aria-hidden="true"></i>
                  </>
                )}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '28px', borderTop: '1px solid var(--border2)', paddingTop: '20px' }}>
              <span style={{ fontSize: '13.5px', color: 'var(--fg2)' }}>Đã có tài khoản?</span>
              <Link href="/login" className="login-link-btn">
                Đăng nhập ngay
              </Link>
            </div>
          </div>
        )}

        {step === 'otp' && (
          <div className="login-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <button
                onClick={() => setStep('form')}
                className="btn-secondary"
                style={{ width: '36px', height: '36px', padding: 0, borderRadius: '8px', flexShrink: 0 }}
                disabled={loading}
              >
                <i className="ti ti-arrow-left" style={{ fontSize: '16px' }}></i>
              </button>
              <div>
                <h3 className="modal-title" style={{ textAlign: 'left', fontSize: '18px', marginBottom: 0 }}>Xác thực email</h3>
                <p className="modal-sub" style={{ textAlign: 'left', marginBottom: 0, fontSize: '12px' }}>
                  Nhập mã 6 chữ số gửi tới <span style={{ color: 'var(--fg)', fontWeight: '600' }}>{formData.email}</span>
                </p>
              </div>
            </div>

            <div className="modal-form">
              <OtpInput value={otp} onChange={setOtp} />

              <div style={{ textAlign: 'center', margin: '8px 0' }}>
                {canResend ? (
                  <button
                    onClick={handleResend}
                    disabled={loading}
                    className="btn-link"
                    style={{ fontSize: '13.5px' }}
                  >
                    <i className="ti ti-refresh"></i> Gửi lại mã OTP
                  </button>
                ) : (
                  <p style={{ fontSize: '13px', color: 'var(--fg3)' }}>
                    Gửi lại mã sau <span style={{ fontFamily: 'monospace', fontWeight: 'bold', color: 'var(--fg2)' }}>
                      {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
                    </span>
                  </p>
                )}
              </div>

              <div className="info-card-otp">
                <i className="ti ti-info-circle"></i> Không thấy email? Hãy kiểm tra thư mục <strong>Spam/Junk</strong>. Mã OTP có hiệu lực trong <strong>5 phút</strong>.
              </div>

              <button
                onClick={handleVerify}
                className="btn-submit"
                disabled={loading || otp.length !== 6}
                style={{ marginTop: '8px' }}
              >
                {loading ? (
                  <span>Đang xác thực...</span>
                ) : (
                  <>
                    Xác thực & Tạo tài khoản <i className="ti ti-shield-check" aria-hidden="true"></i>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="login-card" style={{ textAlign: 'center' }}>
            <div className="success-circle-icon">
              <i className="ti ti-circle-check"></i>
            </div>

            <h3 className="modal-title" style={{ marginBottom: '10px' }}>Đăng ký thành công!</h3>
            <p style={{ fontSize: '14px', color: 'var(--fg2)', lineHeight: '1.6', marginBottom: '8px' }}>
              Tài khoản của <strong style={{ color: 'var(--fg)', fontWeight: '600' }}>{formData.fullName}</strong> đã được tạo thành công.
            </p>
            <p style={{ fontSize: '13px', color: 'var(--fg3)', lineHeight: '1.6', marginBottom: '24px' }}>
              Chúng tôi sẽ liên hệ tư vấn và cấp quyền truy cập đầy đủ trong vòng 24 giờ làm việc.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
              <div className="info-chip-row">
                <span className="chip-label">Email</span>
                <span className="chip-val">{formData.email}</span>
              </div>
              <div className="info-chip-row">
                <span className="chip-label">Số điện thoại</span>
                <span className="chip-val">{formData.phone}</span>
              </div>
              <div className="info-chip-row">
                <span className="chip-label">Trạng thái</span>
                <span className="chip-val" style={{ color: 'var(--accent)' }}>⏳ Chờ xét duyệt</span>
              </div>
            </div>

            <button className="btn-submit" onClick={() => router.push('/login')} style={{ marginBottom: '12px' }}>
              Đăng nhập ngay <i className="ti ti-login" aria-hidden="true"></i>
            </button>
            <button
              onClick={() => router.push('/')}
              className="btn-link"
              style={{ fontSize: '13px', color: 'var(--fg3)' }}
            >
              ← Quay về trang chủ
            </button>
          </div>
        )}

        <p className="copyright-text">
          &copy; 2026 FnBCloud. All rights reserved.
        </p>
      </div>
    </div>
  );
}
