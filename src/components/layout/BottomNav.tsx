'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils/cn';

const navItems = [
  {
    href: '/calendar',
    label: '캘린더',
    icon: CalendarIcon,
    gradient: 'from-primary-500 to-primary-600',
  },
  {
    href: '/gallery',
    label: '앨범',
    icon: GalleryIcon,
    gradient: 'from-secondary-500 to-secondary-600',
  },
  {
    href: '/story',
    label: '스토리',
    icon: StoryIcon,
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    href: '/settings',
    label: '설정',
    icon: SettingsIcon,
    gradient: 'from-gray-600 to-gray-700',
  },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden pb-safe-area-inset-bottom">
      <div className="px-4 pb-3">
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={cn(
            'flex items-center justify-around py-2 px-3',
            'bg-white/95 backdrop-blur-2xl',
            'rounded-2xl shadow-lg',
            'border border-gray-200/50'
          )}
        >
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex-1 flex justify-center"
              >
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    'relative flex flex-col items-center gap-1 py-2 px-4 rounded-xl',
                    'transition-all duration-200',
                    isActive ? 'text-white' : 'text-gray-400'
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTabMobile"
                      className={cn(
                        'absolute inset-0 rounded-xl',
                        `bg-gradient-to-r ${item.gradient}`,
                        'shadow-lg'
                      )}
                      style={{
                        boxShadow: isActive ? '0 8px 20px -4px rgba(255, 107, 107, 0.4)' : 'none'
                      }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">
                    <Icon className={cn('w-6 h-6', isActive && 'drop-shadow-sm')} filled={isActive} />
                  </span>
                  <span className={cn(
                    'relative z-10 text-xs font-semibold',
                    isActive ? 'text-white' : 'text-gray-500'
                  )}>
                    {item.label}
                  </span>
                </motion.div>
              </Link>
            );
          })}
        </motion.div>
      </div>
    </nav>
  );
}

function CalendarIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
      {filled ? (
        <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v14a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h12a1 1 0 100-2H6z" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      )}
    </svg>
  );
}

function GalleryIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
      {filled ? (
        <path d="M4 3a2 2 0 00-2 2v14a2 2 0 002 2h16a2 2 0 002-2V5a2 2 0 00-2-2H4zm16 14.414l-4.707-4.707a1 1 0 00-1.414 0L11 15.586l-2.293-2.293a1 1 0 00-1.414 0L4 16.586V5h16v12.414zM8 9a2 2 0 11-4 0 2 2 0 014 0z" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      )}
    </svg>
  );
}

function StoryIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
      {filled ? (
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-2-3.5l6-4.5-6-4.5v9z" />
      ) : (
        <>
          <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 8l6 4-6 4V8z" />
        </>
      )}
    </svg>
  );
}

function SettingsIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
      {filled ? (
        <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
      ) : (
        <>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </>
      )}
    </svg>
  );
}
