'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';

interface Profile {
  id: string;
  display_name: string;
  color: string;
  role: string;
  birthday?: string;
  birthday_type?: 'solar' | 'lunar';
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F8B500', '#00CED1',
];

export default function SettingsPage() {
  const router = useRouter();
  const { profile, family, logout, login } = useAuthStore();
  const [familyMembers, setFamilyMembers] = useState<Profile[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editBirthday, setEditBirthday] = useState('');
  const [editBirthdayType, setEditBirthdayType] = useState<'solar' | 'lunar'>('solar');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // 가족 구성원 조회
  const fetchFamilyMembers = useCallback(async () => {
    if (!family?.id) return;

    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, color, role, birthday, birthday_type')
        .eq('family_id', family.id)
        .order('created_at', { ascending: true });

      if (data) {
        setFamilyMembers(data);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchFamilyMembers();
  }, [fetchFamilyMembers]);

  const handleLogout = () => {
    if (confirm('로그아웃 하시겠습니까?')) {
      logout();
      router.push('/');
    }
  };

  const handleCopyCode = async () => {
    if (family?.invite_code) {
      await navigator.clipboard.writeText(family.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openEditModal = () => {
    if (profile) {
      setEditName(profile.display_name);
      setEditColor(profile.color);
      setEditBirthday(profile.birthday || '');
      setEditBirthdayType(profile.birthday_type || 'solar');
      setIsEditModalOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile || !family || !editName.trim()) return;

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: editName.trim(),
          color: editColor,
          birthday: editBirthday || null,
          birthday_type: editBirthdayType,
        })
        .eq('id', profile.id);

      if (error) throw error;

      // 로컬 상태 업데이트
      login(
        {
          ...profile,
          display_name: editName.trim(),
          color: editColor,
          birthday: editBirthday || undefined,
          birthday_type: editBirthdayType,
        },
        family
      );

      setIsEditModalOpen(false);
      fetchFamilyMembers();
    } catch (err) {
      console.error('Profile update failed:', err);
      alert('프로필 수정에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3 md:space-y-5"
    >
      {/* 헤더 */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">설정</h1>
        <p className="text-gray-500 text-xs md:text-sm">앱 설정 및 가족 관리</p>
      </div>

      {/* 프로필 카드 */}
      <motion.div
        variants={item}
        initial="hidden"
        animate="show"
        className="bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl md:rounded-3xl p-4 md:p-6 text-white shadow-lg shadow-primary-500/25"
      >
        <div className="flex items-center gap-3 md:gap-4">
          <div
            className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl flex items-center justify-center text-xl md:text-2xl font-bold shadow-lg"
            style={{ backgroundColor: profile?.color || '#FF6B6B' }}
          >
            {profile?.display_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg md:text-xl font-bold truncate">{profile?.display_name || '게스트'}</h2>
            <p className="text-white/80 text-xs md:text-sm truncate">{family?.name || '가족 없음'}</p>
            <p className="text-white/60 text-[10px] md:text-xs mt-0.5">
              {profile?.role === 'admin' ? '관리자' : '구성원'}
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={openEditModal}
            className="px-3 md:px-4 py-1.5 md:py-2 bg-white/20 backdrop-blur rounded-lg md:rounded-xl text-xs md:text-sm font-medium hover:bg-white/30 transition-colors flex-shrink-0"
          >
            수정
          </motion.button>
        </div>
      </motion.div>

      {/* 설정 목록 */}
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-3">
        {/* 가족 구성원 섹션 */}
        <motion.div
          variants={item}
          className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden"
        >
          <div className="px-4 md:px-5 py-2.5 md:py-3 border-b border-gray-100">
            <h3 className="text-[10px] md:text-xs font-semibold text-gray-400 uppercase tracking-wider">
              가족 구성원
            </h3>
          </div>
          <div className="p-3 md:p-4 space-y-2 md:space-y-3">
            {familyMembers.map((member) => (
              <div
                key={member.id}
                className={`flex items-center gap-2.5 md:gap-3 p-2.5 md:p-3 rounded-lg md:rounded-xl ${
                  member.id === profile?.id ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50'
                }`}
              >
                <div
                  className="w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center text-white text-sm md:text-base font-bold shadow"
                  style={{ backgroundColor: member.color }}
                >
                  {member.display_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 text-sm md:text-base truncate">
                    {member.display_name}
                    {member.id === profile?.id && (
                      <span className="ml-1.5 text-[10px] md:text-xs text-primary-500">(나)</span>
                    )}
                  </p>
                  <div className="flex items-center gap-1.5 md:gap-2 text-[10px] md:text-xs text-gray-500">
                    <span>{member.role === 'admin' ? '관리자' : '구성원'}</span>
                    {member.birthday && (
                      <>
                        <span>•</span>
                        <span className="truncate">
                          {member.birthday_type === 'lunar' ? '음력 ' : ''}
                          {member.birthday.split('-').slice(1).join('월 ')}일 생
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 가족 정보 섹션 */}
        <motion.div
          variants={item}
          className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden"
        >
          <div className="px-4 md:px-5 py-2.5 md:py-3 border-b border-gray-100">
            <h3 className="text-[10px] md:text-xs font-semibold text-gray-400 uppercase tracking-wider">
              가족 정보
            </h3>
          </div>
          <SettingItem
            icon="👨‍👩‍👧‍👦"
            iconBg="bg-blue-100"
            title="가족 이름"
            subtitle={family?.name || '가족 없음'}
            noArrow
          />
          <SettingItem
            icon="🔗"
            iconBg="bg-green-100"
            title="초대 코드"
            subtitle={family?.invite_code || '없음'}
            badge={copied ? '복사됨!' : '복사'}
            badgeColor={copied ? 'bg-green-100 text-green-600' : undefined}
            onBadgeClick={handleCopyCode}
          />
        </motion.div>

        {/* 정보 섹션 */}
        <motion.div
          variants={item}
          className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden"
        >
          <div className="px-4 md:px-5 py-2.5 md:py-3 border-b border-gray-100">
            <h3 className="text-[10px] md:text-xs font-semibold text-gray-400 uppercase tracking-wider">정보</h3>
          </div>
          <SettingItem
            icon="📱"
            iconBg="bg-gray-100"
            title="버전"
            subtitle="1.0.0"
            noArrow
          />
        </motion.div>

        {/* 로그아웃 */}
        <motion.div variants={item}>
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleLogout}
            className="w-full bg-white rounded-xl md:rounded-2xl shadow-soft border border-gray-100 px-4 md:px-5 py-3 md:py-4 flex items-center gap-3 md:gap-4 hover:bg-red-50 hover:border-red-100 transition-colors group"
          >
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-red-100 flex items-center justify-center text-lg md:text-xl group-hover:bg-red-200 transition-colors">
              🚪
            </div>
            <span className="font-medium text-red-500 text-sm md:text-base">로그아웃</span>
          </motion.button>
        </motion.div>
      </motion.div>

      {/* 프로필 수정 모달 */}
      <AnimatePresence>
        {isEditModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-3 top-[15%] md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-md bg-white rounded-2xl md:rounded-3xl shadow-2xl z-50 overflow-hidden max-h-[75vh] overflow-y-auto"
            >
              {/* 모달 헤더 */}
              <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-gray-100">
                <h2 className="text-base md:text-lg font-bold text-gray-900">프로필 수정</h2>
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                >
                  <svg
                    className="w-5 h-5 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* 모달 내용 */}
              <div className="p-4 md:p-6 space-y-4 md:space-y-6">
                {/* 미리보기 */}
                <div className="flex justify-center">
                  <div
                    className="w-16 h-16 md:w-20 md:h-20 rounded-xl md:rounded-2xl flex items-center justify-center text-2xl md:text-3xl font-bold text-white shadow-lg"
                    style={{ backgroundColor: editColor }}
                  >
                    {editName.charAt(0) || '?'}
                  </div>
                </div>

                {/* 이름 입력 */}
                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
                    이름
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="이름을 입력하세요"
                    className="w-full px-3 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-lg md:rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                  />
                </div>

                {/* 색상 선택 */}
                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2 md:mb-3">
                    프로필 색상
                  </label>
                  <div className="grid grid-cols-6 gap-1.5 md:gap-2">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setEditColor(color)}
                        className={`w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl transition-all ${
                          editColor === color
                            ? 'ring-2 ring-offset-2 ring-gray-400 scale-110'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                {/* 생일 입력 */}
                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
                    생일
                  </label>
                  <div className="flex gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setEditBirthdayType('solar')}
                      className={`flex-1 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                        editBirthdayType === 'solar'
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      양력
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditBirthdayType('lunar')}
                      className={`flex-1 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                        editBirthdayType === 'lunar'
                          ? 'bg-purple-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      음력
                    </button>
                  </div>
                  <input
                    type="date"
                    value={editBirthday}
                    onChange={(e) => setEditBirthday(e.target.value)}
                    className="w-full px-3 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-lg md:rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                  />
                  {editBirthdayType === 'lunar' && (
                    <p className="text-[10px] md:text-xs text-purple-600 mt-1">
                      음력 생일은 캘린더에 올해 양력 날짜로 표시됩니다
                    </p>
                  )}
                </div>

                {/* 버튼 */}
                <motion.button
                  onClick={handleSaveProfile}
                  disabled={isLoading || !editName.trim()}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-2.5 md:py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-lg md:rounded-xl font-semibold text-sm md:text-base shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 transition-all disabled:opacity-70"
                >
                  {isLoading ? '저장 중...' : '저장하기'}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SettingItem({
  icon,
  iconBg,
  title,
  subtitle,
  badge,
  badgeColor,
  noArrow,
  onBadgeClick,
}: {
  icon: string;
  iconBg: string;
  title: string;
  subtitle: string;
  badge?: string;
  badgeColor?: string;
  noArrow?: boolean;
  onBadgeClick?: () => void;
}) {
  return (
    <motion.div
      whileHover={{ backgroundColor: 'rgba(0,0,0,0.02)' }}
      className="w-full flex items-center gap-3 md:gap-4 px-4 md:px-5 py-3 md:py-4 transition-colors"
    >
      <div className={`w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl ${iconBg} flex items-center justify-center text-lg md:text-xl`}>
        {icon}
      </div>
      <div className="flex-1 text-left min-w-0">
        <div className="font-medium text-gray-900 text-sm md:text-base">{title}</div>
        <div className="text-xs md:text-sm text-gray-500 truncate">{subtitle}</div>
      </div>
      {badge && (
        <button
          onClick={onBadgeClick}
          className={`px-2.5 md:px-3 py-1 rounded-full text-[10px] md:text-xs font-medium transition-colors flex-shrink-0 ${
            badgeColor || 'bg-primary-100 text-primary-600 hover:bg-primary-200'
          }`}
        >
          {badge}
        </button>
      )}
      {!badge && !noArrow && (
        <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      )}
    </motion.div>
  );
}
