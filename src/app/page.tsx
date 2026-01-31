'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';

export default function LandingPage() {
  const router = useRouter();
  const { isLoggedIn } = useAuthStore();

  const handleEnterFamily = () => {
    if (isLoggedIn) {
      router.push('/calendar');
    } else {
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] relative overflow-hidden">
      {/* 미니멀 배경 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-bl from-gray-100 to-transparent rounded-full blur-3xl opacity-60" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-gray-100 to-transparent rounded-full blur-3xl opacity-40" />
      </div>

      {/* 메인 컨텐츠 */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* 헤더 */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="px-8 py-6"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-900 to-gray-700 flex items-center justify-center">
                <span className="text-lg">👨‍👩‍👧‍👦</span>
              </div>
              <span className="font-semibold text-gray-900 tracking-tight">Family</span>
            </div>
          </div>
        </motion.header>

        {/* 히어로 섹션 */}
        <main className="flex-1 flex items-center justify-center px-8 py-12">
          <div className="max-w-4xl mx-auto text-center">
            {/* 메인 타이틀 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
            >
              <p className="text-sm font-medium text-gray-400 tracking-[0.2em] uppercase mb-6">
                Family Calendar
              </p>
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-gray-900 tracking-tight leading-[0.9] mb-8">
                정호's
                <br />
                <span className="text-gray-400">Family</span>
              </h1>
              <p className="text-lg md:text-xl text-gray-500 max-w-lg mx-auto leading-relaxed font-light">
                가족의 일정과 소중한 순간들을
                <br className="hidden md:block" />
                한 곳에서 함께 관리하세요
              </p>
            </motion.div>

            {/* CTA 버튼 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-12"
            >
              <motion.button
                onClick={handleEnterFamily}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group relative px-8 py-4 bg-gray-900 text-white rounded-full font-medium text-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-gray-900/20"
              >
                <span className="relative z-10 flex items-center gap-3">
                  시작하기
                  <motion.svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </motion.svg>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-gray-800 to-gray-900 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </motion.button>
            </motion.div>

            {/* 기능 카드 */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto"
            >
              <Link href="/calendar" className="group">
                <motion.div
                  whileHover={{ y: -4 }}
                  className="relative p-8 bg-white rounded-3xl border border-gray-100 transition-all duration-300 hover:border-gray-200 hover:shadow-xl hover:shadow-gray-100"
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                      <span className="text-2xl">📅</span>
                    </div>
                    <svg className="w-5 h-5 text-gray-300 group-hover:text-gray-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 17L17 7M17 7H7M17 7V17" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">캘린더</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    가족 모두의 일정을 한눈에 확인하고 공유하세요
                  </p>
                </motion.div>
              </Link>

              <Link href="/gallery" className="group">
                <motion.div
                  whileHover={{ y: -4 }}
                  className="relative p-8 bg-white rounded-3xl border border-gray-100 transition-all duration-300 hover:border-gray-200 hover:shadow-xl hover:shadow-gray-100"
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                      <span className="text-2xl">📸</span>
                    </div>
                    <svg className="w-5 h-5 text-gray-300 group-hover:text-gray-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 17L17 7M17 7H7M17 7V17" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">갤러리</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    소중한 추억을 사진으로 기록하고 함께 감상하세요
                  </p>
                </motion.div>
              </Link>
            </motion.div>
          </div>
        </main>

        {/* 푸터 */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="px-8 py-8"
        >
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-400 text-sm">
              © 2024 정호's Family
            </p>
            <div className="flex items-center gap-6">
              <Link href="/calendar" className="text-gray-400 hover:text-gray-600 text-sm transition-colors">
                캘린더
              </Link>
              <Link href="/gallery" className="text-gray-400 hover:text-gray-600 text-sm transition-colors">
                갤러리
              </Link>
              <Link href="/settings" className="text-gray-400 hover:text-gray-600 text-sm transition-colors">
                설정
              </Link>
            </div>
          </div>
        </motion.footer>
      </div>
    </div>
  );
}
