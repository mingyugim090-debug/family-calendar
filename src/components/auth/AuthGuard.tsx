'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isLoggedIn } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Zustand persist가 로드될 때까지 잠시 대기
    const timer = setTimeout(() => {
      setIsChecking(false);
      if (!isLoggedIn) {
        router.push('/login');
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isLoggedIn, router]);

  // 로딩 중
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-10 h-10 border-3 border-primary-200 border-t-primary-500 rounded-full mx-auto"
          />
          <p className="mt-4 text-gray-500 text-sm">로딩 중...</p>
        </motion.div>
      </div>
    );
  }

  // 로그인 안 됨
  if (!isLoggedIn) {
    return null;
  }

  return <>{children}</>;
}
