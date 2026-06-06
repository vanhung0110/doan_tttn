'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { toast } from 'sonner';

type ViewMode = 'login' | 'forgot';

export default function LoginPage() {
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mode, setMode] = useState<ViewMode>('login');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password states
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { identifier: email, password });
      setAuth(data.user, data.accessToken, data.refreshToken);
      toast.success('Đăng nhập thành công');
      
      if (data.user.role === 'SYSTEM_OWNER') {
        router.push('/system');
      } else {
        router.push('/dashboard');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password/send-otp', { email: forgotEmail });
      toast.success('Mã OTP khôi phục mật khẩu đã được gửi về Email của bạn');
      setForgotStep(2);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gửi OTP thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password/reset', {
        email: forgotEmail,
        otp: otpCode,
        newPasswordHash: newPassword
      });
      toast.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.');
      // Switch back to login
      setMode('login');
      setEmail(forgotEmail);
      setForgotStep(1);
      setForgotEmail('');
      setOtpCode('');
      setNewPassword('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Khôi phục mật khẩu thất bại');
    } finally {
      setLoading(false);
    }
  };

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

        .register-link-btn {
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
        .register-link-btn:hover {
          color: var(--accent2);
          border-color: var(--accent2);
          transform: scale(1.05);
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

        <div className="login-card">
          {mode === 'login' ? (
            <>
              <h3 className="modal-title">Chào mừng trở lại</h3>
              <p className="modal-sub">Nhập thông tin để truy cập hệ thống quản trị</p>

              <form onSubmit={handleSubmit} className="modal-form">
                <div>
                  <label className="form-label" htmlFor="email">Email hoặc Số điện thoại</label>
                  <div style={{ position: 'relative' }}>
                    <i className="ti ti-mail" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                    <input
                      id="email"
                      className="form-input"
                      type="text"
                      style={{ width: '100%', paddingLeft: '38px' }}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" htmlFor="password" style={{ marginBottom: 0 }}>Mật khẩu</label>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => setMode('forgot')}
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <i className="ti ti-lock" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                    <input
                      id="password"
                      className="form-input"
                      type={showPassword ? 'text' : 'password'}
                      style={{ width: '100%', paddingLeft: '38px', paddingRight: '40px' }}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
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
                </div>

                <button className="btn-submit" type="submit" style={{ marginTop: '8px', width: '100%' }} disabled={loading}>
                  {loading ? (
                    <span>Đang xử lý...</span>
                  ) : (
                    <>
                      Đăng nhập <i className="ti ti-arrow-right" aria-hidden="true"></i>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <h3 className="modal-title">Khôi phục mật khẩu</h3>
              <p className="modal-sub">
                {forgotStep === 1 
                  ? 'Nhập email tài khoản để nhận mã OTP xác thực' 
                  : 'Nhập mã OTP đã nhận qua email và đặt mật khẩu mới'}
              </p>

              {forgotStep === 1 ? (
                <form onSubmit={handleSendOtp} className="modal-form">
                  <div>
                    <label className="form-label" htmlFor="forgotEmail">Email tài khoản</label>
                    <div style={{ position: 'relative' }}>
                      <i className="ti ti-mail" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                      <input
                        id="forgotEmail"
                        className="form-input"
                        type="email"
                        style={{ width: '100%', paddingLeft: '38px' }}
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <button className="btn-submit" type="submit" style={{ marginTop: '8px', width: '100%' }} disabled={loading}>
                    {loading ? (
                      <span>Đang gửi mã...</span>
                    ) : (
                      <>
                        Gửi mã OTP <i className="ti ti-send" aria-hidden="true"></i>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn-link"
                    style={{ textAlign: 'center', marginTop: '8px' }}
                    onClick={() => { setMode('login'); setForgotStep(1); }}
                  >
                    <i className="ti ti-arrow-left"></i> Quay lại đăng nhập
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="modal-form">
                  <div>
                    <label className="form-label" htmlFor="otpCode">Mã OTP (6 chữ số)</label>
                    <div style={{ position: 'relative' }}>
                      <i className="ti ti-shield" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                      <input
                        id="otpCode"
                        className="form-input"
                        type="text"
                        maxLength={6}
                        style={{ width: '100%', paddingLeft: '38px', letterSpacing: '4px', fontWeight: 'bold' }}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label" htmlFor="newPassword">Mật khẩu mới</label>
                    <div style={{ position: 'relative' }}>
                      <i className="ti ti-lock" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--fg3)', fontSize: '16px' }}></i>
                      <input
                        id="newPassword"
                        className="form-input"
                        type={showNewPassword ? 'text' : 'password'}
                        style={{ width: '100%', paddingLeft: '38px', paddingRight: '40px' }}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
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
                        aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      >
                        <i className={showNewPassword ? 'ti ti-eye-off' : 'ti ti-eye'} style={{ fontSize: '18px' }}></i>
                      </button>
                    </div>
                  </div>

                  <button className="btn-submit" type="submit" style={{ marginTop: '8px', width: '100%' }} disabled={loading}>
                    {loading ? (
                      <span>Đang lưu mật khẩu...</span>
                    ) : (
                      <>
                        Xác nhận đặt lại mật khẩu <i className="ti ti-check" aria-hidden="true"></i>
                      </>
                    )}
                  </button>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => setForgotStep(1)}
                    >
                      <i className="ti ti-arrow-left"></i> Nhập lại Email
                    </button>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => { setMode('login'); setForgotStep(1); }}
                    >
                      Hủy bỏ
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          <div style={{ textAlign: 'center', marginTop: '28px', borderTop: '1px solid var(--border2)', paddingTop: '20px' }}>
            <span style={{ fontSize: '13.5px', color: 'var(--fg2)' }}>Chưa có tài khoản?</span>
            <Link href="/register" className="register-link-btn">
              Đăng ký ngay
            </Link>
          </div>
        </div>

        <p className="copyright-text">
          &copy; 2026 FnBCloud. All rights reserved.
        </p>
      </div>
    </div>
  );
}
