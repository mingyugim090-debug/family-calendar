'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/stores/authStore';

const navItems = [
  { href: '/calendar', label: '캘린더', icon: '📅' },
  { href: '/gallery', label: '앨범', icon: '📸' },
  { href: '/settings', label: '설정', icon: '⚙️' },
];

export function Navbar() {
  const pathname = usePathname();
  const { profile } = useAuthStore();

  return (
    <header className="hidden md:block fixed top-0 left-0 right-0 z-50">
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="mx-auto mt-4 max-w-4xl px-4"
      >
        <div
          className={cn(
            'flex items-center justify-between px-5 py-2.5',
            'bg-white/70 backdrop-blur-2xl',
            'rounded-2xl shadow-soft-lg',
            'border border-white/50'
          )}
        >
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
          >
            <motion.div
              whileHover={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.5 }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-md shadow-primary-500/20"
            >
              <span className="text-lg">👨‍👩‍👧‍👦</span>
            </motion.div>
            <span className="text-gradient font-bold text-lg">
              정호's Family
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center bg-gray-100/80 rounded-xl p-1">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative px-4 py-2 rounded-lg text-sm font-medium',
                    'transition-all duration-200',
                    isActive
                      ? 'text-gray-900'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNavTab"
                      className="absolute inset-0 bg-white rounded-lg shadow-sm"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Profile */}
          <Link href="/settings">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                'w-10 h-10 rounded-xl',
                'flex items-center justify-center',
                'text-white font-semibold text-sm',
                'shadow-md',
                'transition-shadow duration-200',
                'hover:shadow-lg cursor-pointer'
              )}
              style={{ backgroundColor: profile?.color || '#FF6B6B' }}
            >
              {profile?.display_name?.charAt(0) || '?'}
            </motion.div>
          </Link>
        </div>
      </motion.nav>
    </header>
  );
}
