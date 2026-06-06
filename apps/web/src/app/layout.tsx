import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'FNB SaaS', template: '%s | FNB SaaS' },
  description: 'Hệ thống quản lý nhà hàng & quán café đa doanh nghiệp',
  keywords: ['nhà hàng', 'quán café', 'quản lý', 'POS', 'SaaS'],
  authors: [{ name: 'FNB SaaS Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#0f0f23',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-[#0a0a1a] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
