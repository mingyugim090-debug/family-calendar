'use client';

import { motion } from 'framer-motion';

export default function ProfilePage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* 프로필 카드 */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col items-center">
          {/* 아바타 */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-3xl font-bold mb-4">
            나
          </div>

          {/* 이름 */}
          <h1 className="text-xl font-bold text-gray-800">내 프로필</h1>
          <p className="text-gray-500 text-sm">가족: 우리가족</p>

          {/* 색상 표시 */}
          <div className="flex items-center gap-2 mt-4">
            <div className="w-4 h-4 rounded-full bg-primary-500" />
            <span className="text-sm text-gray-600">내 캘린더 색상</span>
          </div>
        </div>
      </div>

      {/* 프로필 수정 폼 (추후 구현) */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">프로필 수정</h2>
        <div className="space-y-4 text-center text-gray-400">
          <p>프로필 수정 기능은 인증 구현 후 활성화됩니다</p>
          <p className="text-sm">Phase 2에서 구현 예정</p>
        </div>
      </div>
    </motion.div>
  );
}
