'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';

interface Profile {
  id: string;
  family_id: string;
  display_name: string;
  color: string;
  role: string;
}

interface Family {
  id: string;
  name: string;
  invite_code: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoggedIn } = useAuthStore();
  const [step, setStep] = useState<'code' | 'select'>('code');
  const [inviteCode, setInviteCode] = useState(['', '', '', '']);
  const [family, setFamily] = useState<Family | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // 이미 로그인된 경우 캘린더로 리다이렉트
  useEffect(() => {
    if (isLoggedIn) {
      router.push('/calendar');
    }
  }, [isLoggedIn, router]);

  const handleCodeChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...inviteCode];
    newCode[index] = value.slice(-1);
    setInviteCode(newCode);

    if (value && index < 3) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !inviteCode[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      prevInput?.focus();
    }
  };

  // 코드 입력 완료 시 자동으로 가족 조회
  useEffect(() => {
    const code = inviteCode.join('');
    if (code.length === 4) {
      handleCodeSubmit();
    }
  }, [inviteCode]);

  const handleCodeSubmit = async () => {
    const code = inviteCode.join('');
    if (code.length !== 4) {
      setError('4자리 코드를 입력해주세요');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const supabase = createClient();

      // 1. 초대 코드로 가족 찾기
      const { data: familyData, error: familyError } = await supabase
        .from('families')
        .select('*')
        .eq('invite_code', code)
        .single();

      if (familyError || !familyData) {
        setError('올바르지 않은 가족 코드입니다');
        setIsLoading(false);
        return;
      }

      // 2. 가족 구성원 목록 가져오기
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .eq('family_id', familyData.id)
        .order('created_at', { ascending: true });

      if (profilesError) {
        setError('구성원 정보를 불러오는데 실패했습니다');
        setIsLoading(false);
        return;
      }

      setFamily(familyData);
      setProfiles(profilesData || []);
      setStep('select');
    } catch (err) {
      console.error('Code verification error:', err);
      setError('오류가 발생했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileSelect = (profile: Profile) => {
    if (!family) return;

    // 로그인 처리
    login(profile, family);
    router.push('/calendar');
  };

  const handleBack = () => {
    setStep('code');
    setInviteCode(['', '', '', '']);
    setFamily(null);
    setProfiles([]);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-50 relative overflow-hidden flex items-center justify-center p-4 md:p-6">
      {/* 배경 장식 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255,107,107,0.1) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-[400px] h-[400px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)',
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* 로고 */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, type: 'spring' }}
          className="text-center mb-5 md:mb-8"
        >
          <div className="inline-block">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto rounded-xl md:rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 p-0.5 shadow-lg shadow-primary-500/25">
              <div className="w-full h-full rounded-xl md:rounded-2xl bg-white flex items-center justify-center">
                <span className="text-3xl md:text-4xl">👨‍👩‍👧‍👦</span>
              </div>
            </div>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 mt-4 md:mt-5">
            정호's Family
          </h1>
          <p className="text-gray-500 text-sm md:text-base mt-1.5 md:mt-2">
            {step === 'code' ? '가족 코드로 입장하세요' : '본인을 선택하세요'}
          </p>
        </motion.div>

        {/* 메인 카드 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl md:rounded-3xl shadow-soft-lg border border-gray-100 p-5 md:p-8"
        >
          <AnimatePresence mode="wait">
            {step === 'code' ? (
              <motion.div
                key="code"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                {/* 가족 코드 입력 */}
                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3 text-center">
                    가족 코드 4자리
                  </label>
                  <div className="flex justify-center gap-2 md:gap-3">
                    {inviteCode.map((digit, index) => (
                      <motion.input
                        key={index}
                        id={`code-${index}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleCodeChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        whileFocus={{ scale: 1.05 }}
                        className="w-12 h-14 md:w-14 md:h-16 text-center text-xl md:text-2xl font-bold text-gray-900 border-2 border-gray-200 rounded-lg md:rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all"
                      />
                    ))}
                  </div>
                </div>

                {/* 에러 메시지 */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl"
                  >
                    <span className="text-red-500">⚠️</span>
                    <p className="text-red-600 text-sm font-medium">{error}</p>
                  </motion.div>
                )}

                {/* 로딩 표시 */}
                {isLoading && (
                  <div className="flex justify-center py-4">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-8 h-8 border-3 border-primary-200 border-t-primary-500 rounded-full"
                    />
                  </div>
                )}

                {/* 안내 */}
                <div className="p-3 md:p-4 bg-gray-50 rounded-lg md:rounded-xl">
                  <div className="flex items-start gap-2 md:gap-3">
                    <span className="text-base md:text-lg">💡</span>
                    <p className="text-xs md:text-sm text-gray-600">
                      가족 코드를 입력하면 구성원 목록이 나타납니다.
                      본인을 선택해서 로그인하세요.
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="select"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                {/* 뒤로가기 버튼 */}
                <button
                  onClick={handleBack}
                  className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors text-sm mb-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  코드 다시 입력
                </button>

                {/* 구성원 선택 */}
                <div className="space-y-2 md:space-y-3">
                  <p className="text-xs md:text-sm font-medium text-gray-700 text-center mb-3 md:mb-4">
                    {family?.name}의 구성원
                  </p>
                  {profiles.map((profile, index) => (
                    <motion.button
                      key={profile.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => handleProfileSelect(profile)}
                      whileHover={{ scale: 1.02, x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center gap-3 md:gap-4 p-3 md:p-4 bg-gray-50 hover:bg-gray-100 rounded-xl md:rounded-2xl transition-colors"
                    >
                      <div
                        className="w-11 h-11 md:w-14 md:h-14 rounded-lg md:rounded-xl flex items-center justify-center text-white text-lg md:text-xl font-bold shadow-md"
                        style={{ backgroundColor: profile.color }}
                      >
                        {profile.display_name.charAt(0)}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <p className="font-semibold text-gray-900 text-base md:text-lg truncate">
                          {profile.display_name}
                        </p>
                        <p className="text-xs md:text-sm text-gray-500">
                          {profile.role === 'admin' ? '관리자' : '구성원'}
                        </p>
                      </div>
                      <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </motion.button>
                  ))}
                </div>

                {profiles.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    등록된 구성원이 없습니다
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* 뒤로가기 링크 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center mt-6"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            홈으로 돌아가기
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
