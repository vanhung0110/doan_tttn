import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chủ hệ thống — FNB SaaS',
  description: 'Quản trị toàn bộ nền tảng SaaS đa doanh nghiệp',
};

export default function SystemLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
