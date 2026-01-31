'use client';

import { Navbar, BottomNav, BackToHome } from '@/components/layout';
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
        <main className="pt-4 md:pt-24 pb-28 md:pb-8 px-4">
          <div className="max-w-4xl mx-auto">
            <BackToHome />
            {children}
          </div>
        </main>
        <BottomNav />
      </div>
    </AuthGuard>
  );
}
