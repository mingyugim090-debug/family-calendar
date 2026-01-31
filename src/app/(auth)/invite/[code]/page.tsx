'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';

export default function InvitePage() {
  const params = useParams();
  const inviteCode = params.code as string;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="text-5xl">🎉</span>
          <h1 className="text-2xl font-bold text-gray-800 mt-4">
            초대를 받으셨군요!
          </h1>
          <p className="text-gray-500 mt-2">가족과 함께 일정을 공유해보세요</p>
        </div>

        {/* Invite Card */}
        <div className="bg-white rounded-3xl shadow-lg p-8">
          {/* Invite Code Display */}
          <div className="text-center mb-6">
            <p className="text-sm text-gray-500 mb-2">초대 코드</p>
            <div className="inline-block px-6 py-3 bg-gray-100 rounded-xl">
              <span className="text-2xl font-mono font-bold text-gray-800 tracking-wider">
                {inviteCode}
              </span>
            </div>
          </div>

          {/* Family Info Placeholder */}
          <div className="bg-gray-50 rounded-2xl p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-xl">
                👨‍👩‍👧‍👦
              </div>
              <div>
                <p className="font-semibold text-gray-800">가족 정보</p>
                <p className="text-sm text-gray-500">로그인 후 확인 가능</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              className="w-full flex items-center justify-center gap-3 py-4 bg-[#FEE500] text-[#000000D9] rounded-2xl font-semibold hover:bg-[#FDD800] transition-colors"
              onClick={() => {
                alert('카카오 로그인 후 가족 참여는 Phase 2에서 구현됩니다');
              }}
            >
              카카오로 로그인하고 참여하기
            </button>

            <Link
              href="/login"
              className="block w-full py-3 border border-gray-200 text-gray-600 rounded-xl font-medium text-center hover:bg-gray-50 transition-colors"
            >
              다른 방법으로 로그인
            </Link>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center mt-6">
          <Link
            href="/"
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            ← 홈으로 돌아가기
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
