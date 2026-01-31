'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';

interface Event {
  id?: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  is_all_day: boolean;
  color: string;
}

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  selectedDate: Date;
  event?: Event | null;
}

export function EventModal({ isOpen, onClose, onSave, selectedDate, event }: EventModalProps) {
  const { profile, family } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isAllDay, setIsAllDay] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('10:00');

  const isEditing = !!event?.id;

  useEffect(() => {
    if (isOpen) {
      if (event) {
        // 수정 모드
        setTitle(event.title);
        setDescription(event.description || '');
        setIsAllDay(event.is_all_day);
        const start = new Date(event.start_time);
        const end = new Date(event.end_time);
        setStartDate(format(start, 'yyyy-MM-dd'));
        setEndDate(format(end, 'yyyy-MM-dd'));
        setStartTime(format(start, 'HH:mm'));
        setEndTime(format(end, 'HH:mm'));
      } else {
        // 새로 만들기
        setTitle('');
        setDescription('');
        setIsAllDay(true);
        const dateStr = format(selectedDate, 'yyyy-MM-dd');
        setStartDate(dateStr);
        setEndDate(dateStr);
        setStartTime('09:00');
        setEndTime('10:00');
      }
      setError('');
    }
  }, [isOpen, event, selectedDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('제목을 입력해주세요');
      return;
    }

    if (!family?.id || !profile?.id) {
      setError('로그인이 필요합니다');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const startDateTime = isAllDay
        ? `${startDate}T00:00:00`
        : `${startDate}T${startTime}:00`;
      const endDateTime = isAllDay
        ? `${endDate}T23:59:59`
        : `${endDate}T${endTime}:00`;

      const eventData = {
        family_id: family.id,
        created_by: profile.id,
        title: title.trim(),
        description: description.trim() || null,
        start_time: startDateTime,
        end_time: endDateTime,
        is_all_day: isAllDay,
        color: profile.color,
      };

      if (isEditing && event?.id) {
        const { error: updateError } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', event.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('events')
          .insert(eventData);

        if (insertError) throw insertError;
      }

      onSave();
      onClose();
    } catch (err) {
      console.error('Event save error:', err);
      setError('저장 중 오류가 발생했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!event?.id || !confirm('이 일정을 삭제하시겠습니까?')) return;

    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from('events')
        .delete()
        .eq('id', event.id);

      if (deleteError) throw deleteError;

      onSave();
      onClose();
    } catch (err) {
      console.error('Event delete error:', err);
      setError('삭제 중 오류가 발생했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 배경 오버레이 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          {/* 모달 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-3 top-[5%] bottom-[5%] md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-md md:max-h-[90vh] bg-white rounded-2xl md:rounded-3xl shadow-2xl z-50 flex flex-col"
          >
            {/* 헤더 */}
            <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-gray-100 flex-shrink-0">
              <h2 className="text-base md:text-lg font-bold text-gray-900">
                {isEditing ? '일정 수정' : '새 일정'}
              </h2>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 폼 */}
            <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4 md:space-y-5 overflow-y-auto flex-1">
              {/* 제목 */}
              <div>
                <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                  제목 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="일정 제목"
                  className="w-full px-3 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 placeholder:text-gray-400 text-sm md:text-base"
                />
              </div>

              {/* 종일 토글 */}
              <div className="flex items-center justify-between">
                <span className="text-xs md:text-sm font-medium text-gray-700">종일</span>
                <button
                  type="button"
                  onClick={() => setIsAllDay(!isAllDay)}
                  className={`w-11 h-6 md:w-12 md:h-7 rounded-full relative transition-colors ${
                    isAllDay ? 'bg-primary-500' : 'bg-gray-200'
                  }`}
                >
                  <motion.div
                    animate={{ x: isAllDay ? 18 : 0 }}
                    className="absolute left-1 top-1 w-4 h-4 md:w-5 md:h-5 bg-white rounded-full shadow"
                  />
                </button>
              </div>

              {/* 날짜/시간 */}
              <div className="space-y-2 md:space-y-3">
                <div className="flex gap-2 md:gap-3">
                  <div className="flex-1">
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      시작
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                    />
                  </div>
                  {!isAllDay && (
                    <div className="w-24 md:w-28">
                      <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                        시간
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-2 md:px-3 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                      />
                    </div>
                  )}
                </div>

                <div className="flex gap-2 md:gap-3">
                  <div className="flex-1">
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      종료
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                    />
                  </div>
                  {!isAllDay && (
                    <div className="w-24 md:w-28">
                      <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                        시간
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-2 md:px-3 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 text-sm md:text-base"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 메모 */}
              <div>
                <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                  메모
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="상세 내용 (선택)"
                  rows={2}
                  className="w-full px-3 md:px-4 py-2.5 md:py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-gray-900 placeholder:text-gray-400 resize-none text-sm md:text-base"
                />
              </div>

              {/* 에러 메시지 */}
              {error && (
                <div className="flex items-center gap-2 p-2.5 md:p-3 bg-red-50 border border-red-100 rounded-xl">
                  <span className="text-red-500 text-sm">⚠️</span>
                  <p className="text-red-600 text-xs md:text-sm font-medium">{error}</p>
                </div>
              )}

              {/* 버튼 */}
              <div className="flex gap-2 md:gap-3 pt-1 md:pt-2">
                {isEditing && (
                  <motion.button
                    type="button"
                    onClick={handleDelete}
                    disabled={isLoading}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-4 md:px-5 py-2.5 md:py-3 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition-colors disabled:opacity-50 text-sm md:text-base"
                  >
                    삭제
                  </motion.button>
                )}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-2.5 md:py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30 transition-all disabled:opacity-70 text-sm md:text-base"
                >
                  {isLoading ? '저장 중...' : isEditing ? '수정하기' : '저장하기'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
