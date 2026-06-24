import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OpsPulse | Real-Time DevOps Health Monitor',
  description: 'Next.js, Tailwind, Redis, and PostgreSQL incident dashboard.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
