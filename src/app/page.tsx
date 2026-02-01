'use client';

import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';
import { useState, useEffect } from 'react';

export default function LandingPage() {
  const router = useRouter();
  const { isLoggedIn } = useAuthStore();
  const [isEntering, setIsEntering] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // 초기 로딩 후 콘텐츠 표시
    const timer = setTimeout(() => setShowContent(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const handleEnterFamily = () => {
    setIsEntering(true);
    setTimeout(() => {
      if (isLoggedIn) {
        router.push('/calendar');
      } else {
        router.push('/login');
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* 배경 효과 - 은은한 빛 */}
      <div className="absolute inset-0 overflow-hidden">
        {/* 상단 광원 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{ duration: 2 }}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-radial from-amber-900/30 via-transparent to-transparent blur-3xl"
        />

        {/* 바닥 반사광 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.2 }}
          transition={{ duration: 2, delay: 0.5 }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-[300px] bg-gradient-to-t from-amber-950/20 to-transparent"
        />

        {/* 미세한 파티클 효과 */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{
              opacity: 0,
              y: Math.random() * 100 + 50,
              x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1000)
            }}
            animate={{
              opacity: [0, 0.3, 0],
              y: -100,
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              delay: Math.random() * 5,
              ease: "linear"
            }}
            className="absolute w-1 h-1 bg-amber-200/50 rounded-full"
          />
        ))}
      </div>

      {/* 전시관 입구 프레임 */}
      <div className="absolute inset-0 pointer-events-none">
        {/* 상단 프레임 */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-600/50 to-transparent origin-center"
        />
        {/* 하단 프레임 */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-600/50 to-transparent origin-center"
        />
        {/* 좌측 프레임 */}
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-0 bottom-0 left-4 md:left-8 w-[1px] bg-gradient-to-b from-transparent via-amber-600/30 to-transparent origin-center"
        />
        {/* 우측 프레임 */}
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 1.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-0 bottom-0 right-4 md:right-8 w-[1px] bg-gradient-to-b from-transparent via-amber-600/30 to-transparent origin-center"
        />
      </div>

      {/* 메인 컨텐츠 */}
      <AnimatePresence>
        {showContent && !isEntering && (
          <motion.div
            className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6"
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 0.8 }}
          >
            {/* 메인 타이틀 영역 */}
            <div className="text-center">
              {/* 상단 장식선 */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: 120 }}
                transition={{ duration: 1, delay: 0.8 }}
                className="h-[1px] bg-gradient-to-r from-transparent via-amber-500 to-transparent mx-auto mb-12"
              />

              {/* 서브 타이틀 */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 1 }}
                className="text-amber-500/80 text-xs md:text-sm tracking-[0.4em] uppercase mb-8 font-light"
              >
                Private Collection
              </motion.p>

              {/* 메인 타이틀 */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.2, delay: 1.2 }}
              >
                <motion.h1
                  className="text-6xl md:text-8xl lg:text-9xl font-extralight text-white tracking-tight leading-none"
                  initial={{ y: 40 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1, delay: 1.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="block">정호's</span>
                  <motion.span
                    className="block text-amber-100/90 mt-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: 1.6 }}
                  >
                    Family
                  </motion.span>
                </motion.h1>
              </motion.div>

              {/* 설명 텍스트 */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 2 }}
                className="text-gray-500 text-sm md:text-base mt-10 tracking-wide font-light"
              >
                우리 가족의 소중한 순간들
              </motion.p>

              {/* 하단 장식선 */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: 60 }}
                transition={{ duration: 1, delay: 2.2 }}
                className="h-[1px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent mx-auto mt-12"
              />
            </div>

            {/* 입장 버튼 */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 2.5 }}
              className="mt-16 md:mt-20"
            >
              <motion.button
                onClick={handleEnterFamily}
                className="group relative px-12 py-5 overflow-hidden"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {/* 버튼 배경 */}
                <div className="absolute inset-0 border border-amber-600/30 group-hover:border-amber-500/50 transition-colors duration-500" />
                <div className="absolute inset-0 bg-amber-900/0 group-hover:bg-amber-900/10 transition-colors duration-500" />

                {/* 버튼 텍스트 */}
                <span className="relative z-10 flex items-center gap-4 text-amber-100/90 group-hover:text-amber-50 transition-colors duration-300">
                  <span className="text-sm md:text-base tracking-[0.2em] uppercase font-light">Enter</span>
                  <motion.svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    animate={{ x: [0, 6, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </motion.svg>
                </span>
              </motion.button>
            </motion.div>

            {/* 하단 안내 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 3 }}
              className="absolute bottom-8 left-0 right-0 text-center"
            >
              <p className="text-gray-600 text-xs tracking-widest">
                © 2026 정호's Family
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 입장 트랜지션 효과 */}
      <AnimatePresence>
        {isEntering && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black"
          >
            {/* 중앙으로 확장되는 빛 */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 20, opacity: [0, 1, 1] }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-20 h-20 rounded-full bg-gradient-radial from-amber-100 via-amber-200/50 to-transparent"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
