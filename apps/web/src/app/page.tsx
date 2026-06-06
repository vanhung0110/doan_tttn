'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';

export default function LandingPage() {
  const router = useRouter();
  const [isDark, setIsDark] = useState(false);
  const [c1, setC1] = useState(0);
  const [c2, setC2] = useState(0);
  const [c3, setC3] = useState(0);

  // Animation logic
  useEffect(() => {
    const animCount = (target: number, setter: any, dur: number) => {
      let start = 0;
      const step = target / 60;
      const interval = setInterval(() => {
        start = Math.min(start + step, target);
        setter(Math.round(start));
        if (start >= target) clearInterval(interval);
      }, dur / 60);
    };

    setTimeout(() => {
      animCount(200, setC1, 1200);
      animCount(5000, setC2, 1200);
      animCount(99, setC3, 1400); // We'll add .5% manually in the JSX
    }, 600);
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const goToLogin = () => {
    router.push('/login');
  };

  return (
    <div className="landing-wrapper" data-theme={isDark ? 'dark' : ''}>
      <Head>
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=Space+Grotesk:wght@300;400;500;600&display=swap" rel="stylesheet" />
      </Head>
      
      {/* Tabler icons link */}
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
        .landing-wrapper .sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); }

        /* NAV */
        .landing-wrapper nav {
          position: sticky; top: 0; z-index: 100;
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 32px;
          background: var(--bg);
          border-bottom: 0.5px solid var(--border2);
          backdrop-filter: blur(0px);
          transition: background 0.4s;
        }
        .landing-wrapper .nav-logo {
          display: flex; align-items: center; gap: 10px;
          font-family: 'Sora', sans-serif;
          font-weight: 700; font-size: 18px; color: var(--fg);
          text-decoration: none;
        }
        .landing-wrapper .logo-dot {
          width: 28px; height: 28px; border-radius: 8px;
          background: var(--accent);
          display: flex; align-items: center; justify-content: center;
        }
        .landing-wrapper .logo-dot i { color: #fff; font-size: 15px; }
        .landing-wrapper .nav-links { display: flex; align-items: center; gap: 8px; }
        .landing-wrapper .nav-link {
          padding: 7px 14px; border-radius: 8px;
          font-size: 13.5px; font-weight: 400; color: var(--fg2);
          cursor: pointer; transition: all 0.2s; background: none; border: none;
          font-family: inherit;
        }
        .landing-wrapper .nav-link:hover { background: var(--bg2); color: var(--fg); }
        .landing-wrapper .btn-nav-login {
          padding: 7px 16px; border-radius: 8px;
          font-size: 13.5px; font-weight: 500; color: var(--fg);
          cursor: pointer; transition: all 0.2s;
          background: none; border: 1px solid var(--border);
          font-family: inherit;
        }
        .landing-wrapper .btn-nav-login:hover { background: var(--bg2); }
        .landing-wrapper .btn-nav-signup {
          padding: 7px 16px; border-radius: 8px;
          font-size: 13.5px; font-weight: 500; color: #fff;
          cursor: pointer; transition: all 0.2s;
          background: var(--accent); border: none;
          font-family: inherit;
        }
        .landing-wrapper .btn-nav-signup:hover { background: var(--accent2); transform: translateY(-1px); }
        .landing-wrapper .theme-btn {
          width: 36px; height: 36px; border-radius: 8px; border: 1px solid var(--border);
          background: none; cursor: pointer; color: var(--fg2);
          display: flex; align-items: center; justify-content: center;
          transition: all 0.2s; font-size: 16px;
        }
        .landing-wrapper .theme-btn:hover { background: var(--bg2); color: var(--fg); }

        /* HERO */
        .landing-wrapper .hero {
          padding: 80px 32px 60px;
          max-width: 900px; margin: 0 auto; text-align: center;
        }
        .landing-wrapper .hero-tag {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 5px 12px; border-radius: 100px;
          border: 1px solid var(--border);
          background: var(--bg2);
          font-size: 12px; color: var(--fg2); margin-bottom: 28px;
          animation: fadeUp 0.6s ease both;
        }
        .landing-wrapper .tag-dot { width:6px;height:6px;border-radius:50%;background:var(--accent);animation:pulse 2s infinite; }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.85)} }
        .landing-wrapper h1.hero-title {
          font-family: 'Sora', sans-serif;
          font-size: clamp(32px, 5vw, 52px);
          font-weight: 700; line-height: 1.15;
          color: var(--fg); margin-bottom: 20px;
          animation: fadeUp 0.7s 0.1s ease both;
        }
        .landing-wrapper .accent-word { color: var(--accent); }
        .landing-wrapper .hero-sub {
          font-size: 16px; color: var(--fg2); line-height: 1.7;
          max-width: 560px; margin: 0 auto 36px;
          animation: fadeUp 0.7s 0.2s ease both;
        }
        .landing-wrapper .hero-ctas {
          display: flex; align-items: center; justify-content: center; gap: 12px;
          flex-wrap: wrap;
          animation: fadeUp 0.7s 0.3s ease both;
        }
        .landing-wrapper .btn-primary {
          padding: 12px 24px; border-radius: 10px;
          background: var(--accent); color: #fff;
          font-size: 14.5px; font-weight: 500;
          border: none; cursor: pointer; font-family: inherit;
          transition: all 0.25s; display: flex; align-items: center; gap: 8px;
        }
        .landing-wrapper .btn-primary:hover { background: var(--accent2); transform: translateY(-2px); box-shadow: 0 8px 24px var(--glow); }
        .landing-wrapper .btn-secondary {
          padding: 12px 24px; border-radius: 10px;
          background: var(--bg2); color: var(--fg);
          font-size: 14.5px; font-weight: 500;
          border: 1px solid var(--border); cursor: pointer; font-family: inherit;
          transition: all 0.25s; display: flex; align-items: center; gap: 8px;
        }
        .landing-wrapper .btn-secondary:hover { background: var(--bg3); transform: translateY(-2px); }
        
        .landing-wrapper .btn-apk {
          padding: 12px 24px; border-radius: 10px;
          background: #3ddc84; color: #000;
          font-size: 14.5px; font-weight: 600;
          border: none; cursor: pointer; font-family: inherit;
          transition: all 0.25s; display: flex; align-items: center; gap: 8px;
          text-decoration: none;
        }
        .landing-wrapper .btn-apk:hover { background: #35c073; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(61,220,132,0.3); }

        @keyframes fadeUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }

        /* STATS STRIP */
        .landing-wrapper .stats-strip {
          display: flex; justify-content: center; gap: 0;
          max-width: 640px; margin: 48px auto 0;
          border: 0.5px solid var(--border);
          border-radius: 14px; overflow: hidden;
          animation: fadeUp 0.7s 0.4s ease both;
        }
        .landing-wrapper .stat-item {
          flex: 1; padding: 18px 0; text-align: center;
          border-right: 0.5px solid var(--border);
          background: var(--card);
        }
        .landing-wrapper .stat-item:last-child { border-right: none; }
        .landing-wrapper .stat-num { font-family:'Sora',sans-serif; font-size:22px; font-weight:700; color:var(--fg); }
        .landing-wrapper .stat-label { font-size:11.5px; color:var(--fg3); margin-top:2px; }

        /* DASHBOARD PREVIEW */
        .landing-wrapper .preview-section {
          padding: 40px 32px 60px;
          max-width: 860px; margin: 0 auto;
          animation: fadeUp 0.8s 0.5s ease both;
        }
        .landing-wrapper .dashboard-mock {
          background: var(--card);
          border: 0.5px solid var(--border);
          border-radius: 16px; overflow: hidden;
        }
        .landing-wrapper .mock-bar {
          padding: 10px 16px; background: var(--bg2);
          border-bottom: 0.5px solid var(--border);
          display: flex; align-items: center; gap: 6px;
        }
        .landing-wrapper .mock-dot { width:9px;height:9px;border-radius:50%; }
        .landing-wrapper .mock-content { padding: 20px; display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; }
        .landing-wrapper .mock-card {
          background: var(--bg2); border-radius: 10px; padding: 14px 12px;
          display: flex; flex-direction: column; gap: 6px;
        }
        .landing-wrapper .mock-label { font-size:10.5px; color:var(--fg3); }
        .landing-wrapper .mock-val { font-family:'Sora',sans-serif; font-size:18px; font-weight:700; color:var(--fg); }
        .landing-wrapper .mock-change { font-size:10px; color:#3b9c5a; display:flex;align-items:center;gap:2px; }
        .landing-wrapper .mock-chart-row { grid-column:1/-1; background:var(--bg2); border-radius:10px; padding:14px; }
        .landing-wrapper .mock-chart-label { font-size:11px; color:var(--fg3); margin-bottom:10px; }
        .landing-wrapper .bars { display:flex; align-items:flex-end; gap:5px; height:54px; }
        .landing-wrapper .bar {
          flex:1; border-radius:4px 4px 0 0; background:var(--accent);
          opacity:0.3; animation:growBar 1s 0.8s ease both;
          transform-origin: bottom;
        }
        .landing-wrapper .bar.active { opacity:1; }
        @keyframes growBar { from{transform:scaleY(0)} to{transform:scaleY(1)} }
        .landing-wrapper .mock-orders { grid-column:1/3; background:var(--bg2); border-radius:10px; padding:14px; }
        .landing-wrapper .mock-order-title { font-size:11px; color:var(--fg3); margin-bottom:8px; }
        .landing-wrapper .order-row { display:flex; justify-content:space-between; align-items:center; padding:5px 0; border-bottom:0.5px solid var(--border2); }
        .landing-wrapper .order-row:last-child { border:none; }
        .landing-wrapper .order-info { font-size:11.5px; color:var(--fg); }
        .landing-wrapper .order-sub { font-size:10px; color:var(--fg3); }
        .landing-wrapper .order-badge { font-size:10px; padding:2px 7px; border-radius:20px; font-weight:500; }
        .landing-wrapper .badge-green { background:#e8f5ec; color:#2d7a47; }
        .landing-wrapper .badge-amber { background:#fff3e0; color:#b85c00; }
        .landing-wrapper .badge-blue { background:#e8f0fe; color:#1a4ba8; }
        .landing-wrapper[data-theme="dark"] .badge-green { background:#1a3326; color:#5fcb88; }
        .landing-wrapper[data-theme="dark"] .badge-amber { background:#2e1f00; color:#f9a825; }
        .landing-wrapper[data-theme="dark"] .badge-blue { background:#0d1f42; color:#7baef8; }
        .landing-wrapper .mock-qr { grid-column:3/5; background:var(--bg2); border-radius:10px; padding:14px; display:flex;flex-direction:column;gap:8px; }
        .landing-wrapper .qr-title { font-size:11px; color:var(--fg3); }
        .landing-wrapper .qr-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
        .landing-wrapper .qr-table {
          background:var(--card); border-radius:7px; padding:8px;
          font-size:10.5px; text-align:center;
          border: 0.5px solid var(--border2);
        }
        .landing-wrapper .qr-num { font-family:'Sora',sans-serif; font-size:13px; font-weight:700; color:var(--fg); }
        .landing-wrapper .qr-status { font-size:9px; margin-top:2px; }
        .landing-wrapper .status-busy { color:#c8501a; }
        .landing-wrapper .status-free { color:#3b9c5a; }

        /* FEATURES */
        .landing-wrapper .section { padding: 60px 32px; max-width: 900px; margin: 0 auto; }
        .landing-wrapper .section-tag {
          font-size:11px; text-transform:uppercase; letter-spacing:0.12em;
          color:var(--accent); font-weight:600; margin-bottom:12px;
        }
        .landing-wrapper .section-title {
          font-family:'Sora',sans-serif; font-size:clamp(22px,3.5vw,34px);
          font-weight:700; line-height:1.25; color:var(--fg); margin-bottom:10px;
        }
        .landing-wrapper .section-sub { font-size:15px; color:var(--fg2); line-height:1.7; max-width:540px; }
        .landing-wrapper .features-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:36px; }
        
        @media (max-width: 768px) {
          .landing-wrapper .features-grid { grid-template-columns: 1fr; }
          .landing-wrapper .mock-content { grid-template-columns: 1fr 1fr; }
          .landing-wrapper .mock-orders { grid-column: 1/-1; }
          .landing-wrapper .mock-qr { grid-column: 1/-1; }
          .landing-wrapper .security-grid { grid-template-columns: 1fr; }
        }

        .landing-wrapper .feat-card {
          background:var(--card); border:0.5px solid var(--border);
          border-radius:14px; padding:24px;
          transition:all 0.3s; position:relative; overflow:hidden;
        }
        .landing-wrapper .feat-card::before {
          content:''; position:absolute; top:-40px; right:-40px;
          width:100px; height:100px; border-radius:50%;
          background:var(--glow); opacity:0;
          transition: opacity 0.3s;
        }
        .landing-wrapper .feat-card:hover { transform:translateY(-3px); border-color:rgba(200,80,26,0.25); }
        .landing-wrapper .feat-card:hover::before { opacity:1; }
        .landing-wrapper .feat-icon {
          width:40px; height:40px; border-radius:10px;
          background:var(--bg2); display:flex; align-items:center;
          justify-content:center; margin-bottom:14px;
          border:1px solid var(--border2);
        }
        .landing-wrapper .feat-icon i { font-size:19px; color:var(--accent); }
        .landing-wrapper .feat-title { font-size:14.5px; font-weight:600; color:var(--fg); margin-bottom:6px; }
        .landing-wrapper .feat-desc { font-size:13px; color:var(--fg2); line-height:1.6; }

        /* FLOW */
        .landing-wrapper .flow-section { padding:60px 32px; max-width:900px; margin:0 auto; overflow: hidden; }
        .landing-wrapper .flow-steps { display:flex; align-items:flex-start; gap:0; margin-top:36px; position:relative; flex-wrap: wrap; }
        .landing-wrapper .flow-steps::before {
          content:''; position:absolute; top:20px; left:20px; right:20px;
          height:1px; background:linear-gradient(90deg, var(--accent) 0%, var(--border) 100%);
        }
        @media (max-width: 768px) {
          .landing-wrapper .flow-steps::before { display: none; }
          .landing-wrapper .flow-steps { flex-direction: column; gap: 20px; }
          .landing-wrapper .flow-step { flex-direction: row; text-align: left; align-items: center; }
        }
        .landing-wrapper .flow-step { flex:1; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; position:relative; padding:0 10px; }
        .landing-wrapper .flow-circle {
          width:40px; height:40px; border-radius:50%;
          border:2px solid var(--border);
          background:var(--card);
          display:flex; align-items:center; justify-content:center;
          font-family:'Sora',sans-serif; font-size:14px; font-weight:700; color:var(--fg3);
          position:relative; z-index:1; transition:all 0.3s;
          flex-shrink: 0;
        }
        .landing-wrapper .flow-step.active .flow-circle { background:var(--accent); border-color:var(--accent); color:#fff; }
        .landing-wrapper .flow-name { font-size:12px; font-weight:500; color:var(--fg2); }
        .landing-wrapper .flow-sub { font-size:11px; color:var(--fg3); }

        /* SECURITY */
        .landing-wrapper .security-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; margin-top:36px; }
        .landing-wrapper .sec-card {
          background:var(--card); border:0.5px solid var(--border);
          border-radius:14px; padding:20px;
          transition:all 0.3s;
        }
        .landing-wrapper .sec-card:hover { transform:translateY(-3px); }
        .landing-wrapper .sec-icon { font-size:24px; color:var(--accent); margin-bottom:10px; }
        .landing-wrapper .sec-title { font-size:13.5px; font-weight:600; color:var(--fg); margin-bottom:5px; }
        .landing-wrapper .sec-desc { font-size:12px; color:var(--fg2); line-height:1.6; }

        /* CTA SECTION */
        .landing-wrapper .cta-section {
          padding:60px 32px 80px;
          text-align:center;
        }
        .landing-wrapper .cta-box {
          max-width:600px; margin:0 auto;
          background:var(--card); border:0.5px solid var(--border);
          border-radius:20px; padding:48px 40px;
          position:relative; overflow:hidden;
        }
        .landing-wrapper .cta-box::before {
          content:''; position:absolute;
          top:-80px; left:50%; transform:translateX(-50%);
          width:300px; height:200px; border-radius:50%;
          background:var(--glow); pointer-events:none;
        }
        .landing-wrapper .cta-title {
          font-family:'Sora',sans-serif; font-size:28px; font-weight:700;
          color:var(--fg); margin-bottom:12px; position:relative;
        }
        .landing-wrapper .cta-sub { font-size:14.5px; color:var(--fg2); margin-bottom:28px; position:relative; }
        .landing-wrapper .btn-submit {
          padding:13px 24px; border-radius:10px;
          background:var(--accent); color:#fff;
          font-size:14.5px; font-weight:600;
          border:none; cursor:pointer; font-family:inherit;
          transition:all 0.25s; display:inline-flex; align-items:center; justify-content:center; gap:8px;
        }
        .landing-wrapper .btn-submit:hover { background:var(--accent2); transform:translateY(-2px); box-shadow:0 8px 28px var(--glow); }

        /* FOOTER */
        .landing-wrapper footer {
          border-top:0.5px solid var(--border2);
          padding:24px 32px;
          display:flex; justify-content:space-between; align-items:center;
        }
        .landing-wrapper .footer-logo { font-family:'Sora',sans-serif; font-weight:700; font-size:15px; color:var(--fg2); }
        .landing-wrapper .footer-links { display:flex; gap:20px; flex-wrap: wrap; }
        .landing-wrapper .footer-link { font-size:12.5px; color:var(--fg3); cursor:pointer; transition:color 0.2s; text-decoration:none; }
        .landing-wrapper .footer-link:hover { color:var(--fg); }
        .landing-wrapper .footer-copy { font-size:12px; color:var(--fg3); }
      `}} />

      <h2 className="sr-only">Trang giới thiệu hệ thống quản lý nhà hàng và quán cà phê SaaS đa doanh nghiệp</h2>

      <nav>
        <div className="nav-logo">
          <span className="logo-dot"><i className="ti ti-tools-kitchen-2" aria-hidden="true"></i></span>
          FnB<span style={{ color: 'var(--accent)' }}>Cloud</span>
        </div>
        <div className="nav-links hidden sm:flex">
          <button className="nav-link" onClick={() => scrollToSection('features')}>Tính năng</button>
          <button className="nav-link" onClick={() => scrollToSection('flow')}>Quy trình</button>
          <button className="nav-link" onClick={() => scrollToSection('security')}>Bảo mật</button>
          <button className="nav-link" onClick={() => scrollToSection('register')}>Bảng giá</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="theme-btn" onClick={toggleTheme} aria-label="Chuyển giao diện">
            <i className={isDark ? 'ti ti-sun' : 'ti ti-moon'}></i>
          </button>
          <button className="btn-nav-login" onClick={goToLogin}>Đăng nhập</button>
          <button className="btn-nav-signup" onClick={goToLogin}>Dùng thử miễn phí</button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-tag">
          <span className="tag-dot"></span>
          Nền tảng SaaS đa doanh nghiệp F&B
        </div>
        <h1 className="hero-title">Quản lý nhà hàng &<br />quán cà phê <span className="accent-word">toàn diện</span></h1>
        <p className="hero-sub">Số hóa toàn bộ vận hành từ QR order đến bếp, kho, điểm danh và lương — tất cả trên một nền tảng duy nhất.</p>
        <div className="hero-ctas">
          <button className="btn-primary" onClick={goToLogin}>
            <i className="ti ti-rocket" aria-hidden="true"></i> Bắt đầu miễn phí
          </button>
          <button className="btn-secondary" onClick={() => scrollToSection('features')}>
            <i className="ti ti-player-play" aria-hidden="true"></i> Xem demo
          </button>
          <a href="/apk/fnbcloud-v1.0.apk" download className="btn-apk">
            <i className="ti ti-brand-android" aria-hidden="true"></i> Tải App Android
          </a>
        </div>
        <div className="stats-strip">
          <div className="stat-item">
            <div className="stat-num">{c1}+</div>
            <div className="stat-label">Doanh nghiệp</div>
          </div>
          <div className="stat-item">
            <div className="stat-num">{c2}+</div>
            <div className="stat-label">Đơn hàng / ngày</div>
          </div>
          <div className="stat-item">
            <div className="stat-num">{c3}.5%</div>
            <div className="stat-label">Thời gian uptime</div>
          </div>
        </div>
      </section>

      <section className="preview-section">
        <div className="dashboard-mock">
          <div className="mock-bar">
            <span className="mock-dot" style={{ background: '#ff5f57' }}></span>
            <span className="mock-dot" style={{ background: '#febc2e' }}></span>
            <span className="mock-dot" style={{ background: '#28c840' }}></span>
            <span style={{ flex: 1, textAlign: 'center', fontSize: '11px', color: 'var(--fg3)' }}>FnBCloud — Dashboard hôm nay</span>
          </div>
          <div className="mock-content">
            <div className="mock-card">
              <div className="mock-label">Doanh thu hôm nay</div>
              <div className="mock-val">4.8M</div>
              <div className="mock-change"><i className="ti ti-trending-up" style={{ fontSize: '11px' }}></i> +12.4%</div>
            </div>
            <div className="mock-card">
              <div className="mock-label">Đơn hoàn thành</div>
              <div className="mock-val">136</div>
              <div className="mock-change"><i className="ti ti-trending-up" style={{ fontSize: '11px' }}></i> +8 đơn</div>
            </div>
            <div className="mock-card">
              <div className="mock-label">Bàn đang phục vụ</div>
              <div className="mock-val">9/12</div>
              <div className="mock-change" style={{ color: 'var(--accent)' }}><i className="ti ti-clock" style={{ fontSize: '11px' }}></i> Cao điểm</div>
            </div>
            <div className="mock-card">
              <div className="mock-label">Nhân viên online</div>
              <div className="mock-val">7</div>
              <div className="mock-change"><i className="ti ti-check" style={{ fontSize: '11px' }}></i> Đủ ca</div>
            </div>
            <div className="mock-chart-row">
              <div className="mock-chart-label">Doanh thu theo giờ</div>
              <div className="bars">
                <div className="bar" style={{ height: '35%' }}></div>
                <div className="bar" style={{ height: '50%' }}></div>
                <div className="bar" style={{ height: '70%' }}></div>
                <div className="bar active" style={{ height: '90%' }}></div>
                <div className="bar active" style={{ height: '100%' }}></div>
                <div className="bar active" style={{ height: '85%' }}></div>
                <div className="bar" style={{ height: '60%' }}></div>
                <div className="bar" style={{ height: '45%' }}></div>
                <div className="bar" style={{ height: '55%' }}></div>
                <div className="bar" style={{ height: '40%' }}></div>
                <div className="bar" style={{ height: '30%' }}></div>
                <div className="bar" style={{ height: '25%' }}></div>
              </div>
            </div>
            <div className="mock-orders">
              <div className="mock-order-title">Đơn hàng gần đây</div>
              <div className="order-row">
                <div><div className="order-info">Bàn 5 — Nguyễn Văn A</div><div className="order-sub">Cà phê x2, Bánh mì x1</div></div>
                <span className="order-badge badge-green">Xong</span>
              </div>
              <div className="order-row">
                <div><div className="order-info">Bàn 8 — Trần Thị B</div><div className="order-sub">Trà đào x3, Trứng muối x2</div></div>
                <span className="order-badge badge-amber">Đang làm</span>
              </div>
              <div className="order-row">
                <div><div className="order-info">Bàn 2 — QR Order</div><div className="order-sub">Latte x1, Croissant x2</div></div>
                <span className="order-badge badge-blue">Chờ xác nhận</span>
              </div>
            </div>
            <div className="mock-qr">
              <div className="qr-title">Trạng thái bàn</div>
              <div className="qr-grid">
                <div className="qr-table"><div className="qr-num">Bàn 1</div><div className="qr-status status-busy">Đang phục vụ</div></div>
                <div className="qr-table"><div className="qr-num">Bàn 2</div><div className="qr-status status-busy">Chờ xác nhận</div></div>
                <div className="qr-table"><div className="qr-num">Bàn 3</div><div className="qr-status status-free">Trống</div></div>
                <div className="qr-table"><div className="qr-num">Bàn 4</div><div className="qr-status status-busy">Đang TT</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="section-tag">Tính năng</div>
        <h2 className="section-title">Mọi thứ bạn cần để vận hành</h2>
        <p className="section-sub">Từ QR gọi món đến bếp, kho và bảng lương — được thiết kế cho cả nhà hàng lẫn quán cà phê.</p>
        <div className="features-grid">
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-qrcode" aria-hidden="true"></i></div>
            <div className="feat-title">QR Order không cần app</div>
            <div className="feat-desc">Khách quét QR, tự gọi món trên trình duyệt. Không cần cài đặt, không cần tài khoản — đơn gửi thẳng đến nhân viên.</div>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-tools-kitchen-2" aria-hidden="true"></i></div>
            <div className="feat-title">Màn hình bếp thời gian thực</div>
            <div className="feat-desc">Bếp nhận đơn ngay sau khi xác nhận, cập nhật trạng thái từng món và thông báo nhân viên mang ra bàn tức thì.</div>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-building-store" aria-hidden="true"></i></div>
            <div className="feat-title">Quản lý kho tự động</div>
            <div className="feat-desc">Liên kết menu-kho, tự trừ tồn khi order xác nhận. Cảnh báo hết hàng trước khi xảy ra sự cố.</div>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-clock" aria-hidden="true"></i></div>
            <div className="feat-title">Điểm danh & tính lương</div>
            <div className="feat-desc">Check-in bằng app, kiểm soát WiFi/IP chống gian lận. Tính lương theo giờ hoặc theo ca, xuất bảng lương Excel.</div>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-chart-bar" aria-hidden="true"></i></div>
            <div className="feat-title">Báo cáo & phân tích</div>
            <div className="feat-desc">Biểu đồ doanh thu theo giờ, ngày, tháng. Top món bán chạy, khung giờ cao điểm, lợi nhuận thực tế.</div>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><i className="ti ti-message-circle" aria-hidden="true"></i></div>
            <div className="feat-title">Chat nội bộ tích hợp</div>
            <div className="feat-desc">Nhóm chat theo ca, DM trực tiếp, thông báo đẩy cho toàn bộ sự kiện vận hành từ đơn mới đến kho sắp hết.</div>
          </div>
        </div>
      </section>

      <section className="flow-section" id="flow">
        <div className="section-tag">Quy trình</div>
        <h2 className="section-title">Từ order đến bàn — trong vài giây</h2>
        <div className="flow-steps">
          <div className="flow-step active">
            <div className="flow-circle">1</div>
            <div className="flow-name">Khách quét QR</div>
            <div className="flow-sub">Chọn món, gửi đơn</div>
          </div>
          <div className="flow-step active">
            <div className="flow-circle">2</div>
            <div className="flow-name">Nhân viên xác nhận</div>
            <div className="flow-sub">Nhận push notification</div>
          </div>
          <div className="flow-step active">
            <div className="flow-circle">3</div>
            <div className="flow-name">Bếp nhận đơn</div>
            <div className="flow-sub">Chế biến, đánh dấu xong</div>
          </div>
          <div className="flow-step">
            <div className="flow-circle">4</div>
            <div className="flow-name">Mang ra bàn</div>
            <div className="flow-sub">Nhân viên nhận thông báo</div>
          </div>
          <div className="flow-step">
            <div className="flow-circle">5</div>
            <div className="flow-name">Thanh toán</div>
            <div className="flow-sub">Tính bill, đóng bàn</div>
          </div>
        </div>
      </section>

      <section className="section" id="security">
        <div className="section-tag">Bảo mật</div>
        <h2 className="section-title">Kiểm soát 5 lớp, không lo rủi ro</h2>
        <div className="security-grid">
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-wifi" aria-hidden="true"></i></div>
            <div className="sec-title">Kiểm soát WiFi/IP</div>
            <div className="sec-desc">Nhân viên chỉ thao tác được khi kết nối mạng quán. Không thể gian lận từ xa.</div>
          </div>
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-device-mobile" aria-hidden="true"></i></div>
            <div className="sec-title">Quản lý thiết bị</div>
            <div className="sec-desc">Ghi nhớ thiết bị tin cậy. Đăng nhập thiết bị mới yêu cầu OTP nội bộ từ Admin.</div>
          </div>
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-users" aria-hidden="true"></i></div>
            <div className="sec-title">Phân quyền RBAC</div>
            <div className="sec-desc">5 cấp quyền, dữ liệu phân vùng tuyệt đối giữa các doanh nghiệp trên cùng nền tảng.</div>
          </div>
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-lock" aria-hidden="true"></i></div>
            <div className="sec-title">JWT + 2FA</div>
            <div className="sec-desc">Token ngắn hạn, tự động đăng xuất khi không hoạt động, tùy chọn bật xác thực 2 yếu tố.</div>
          </div>
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-file-text" aria-hidden="true"></i></div>
            <div className="sec-title">Audit Log đầy đủ</div>
            <div className="sec-desc">Ghi lại mọi thao tác quan trọng: ai làm, lúc nào, IP nào. Lưu 90 ngày tra cứu bất kỳ lúc nào.</div>
          </div>
          <div className="sec-card">
            <div className="sec-icon"><i className="ti ti-building" aria-hidden="true"></i></div>
            <div className="sec-title">Multi-tenant riêng biệt</div>
            <div className="sec-desc">Mỗi doanh nghiệp là một tenant độc lập. Dữ liệu không bao giờ bị truy vấn chéo.</div>
          </div>
        </div>
      </section>

      <section className="cta-section" id="register">
        <div className="cta-box">
          <h2 className="cta-title">Bắt đầu ngay hôm nay</h2>
          <p className="cta-sub">Không cần thiết lập phức tạp. Đăng nhập để truy cập vào hệ thống quản lý của doanh nghiệp bạn.</p>
          <button className="btn-submit" onClick={goToLogin} style={{ margin: '0 auto', padding: '14px 32px' }}>
            <i className="ti ti-login" aria-hidden="true"></i> Đăng nhập hệ thống
          </button>
        </div>
      </section>

      <footer>
        <span className="footer-logo">FnB<span style={{ color: 'var(--accent)' }}>Cloud</span></span>
        <div className="footer-links">
          <a className="footer-link" href="#">Chính sách</a>
          <a className="footer-link" href="#">Điều khoản</a>
          <a className="footer-link" href="#">Liên hệ</a>
          <a className="footer-link" href="#">Tài liệu</a>
        </div>
        <span className="footer-copy">© 2026 FnBCloud</span>
      </footer>

    </div>
  );
}
