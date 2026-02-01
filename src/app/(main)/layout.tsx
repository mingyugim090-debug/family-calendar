'use client';

import { Navbar, BottomNav } from '@/components/layout';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="pt-4 md:pt-24 pb-20 md:pb-8 px-4 md:px-6">
          <div className="max-w-4xl mx-auto">
            {children}
          </div>
        </main>
        <BottomNav />
      </div>
    </AuthGuard>
  );
}
