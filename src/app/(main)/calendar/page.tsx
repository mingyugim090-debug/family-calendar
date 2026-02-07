'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { ko } from 'date-fns/locale';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';
import { EventModal } from '@/components/calendar';
import { getBirthdayThisYear } from '@/lib/lunarConverter';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  is_all_day: boolean;
  color: string;
  created_by: string;
  is_birthday?: boolean;
}

interface Profile {
  id: string;
  display_name: string;
  color: string;
  birthday?: string;
  birthday_type?: 'solar' | 'lunar';
}

export default function CalendarPage() {
  const { family } = useAuthStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 모달 상태
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startDayOfWeek = monthStart.getDay();
  const emptyDays = Array(startDayOfWeek).fill(null);

  const goToPrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  // 일정 및 프로필 조회
  const fetchEvents = useCallback(async () => {
    if (!family?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();

      // 프로필 목록 조회 (생일 정보 포함)
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, color, birthday, birthday_type')
        .eq('family_id', family.id);

      if (profilesData) {
        setProfiles(profilesData);
      }

      // 이벤트 조회
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('family_id', family.id)
        .order('start_time', { ascending: true });

      if (error) {
        console.error('Supabase error:', error.message, error.code, error.details);
        return;
      }

      // 클라이언트에서 현재 월 필터링
      const filteredData = (data || []).filter((event) => {
        const eventDate = new Date(event.start_time);
        return (
          eventDate.getMonth() === currentDate.getMonth() &&
          eventDate.getFullYear() === currentDate.getFullYear()
        );
      });

      // 생일 이벤트 생성
      const birthdayEvents: CalendarEvent[] = [];
      const targetYear = currentDate.getFullYear();

      profilesData?.forEach((profile) => {
        if (profile.birthday) {
          const isLunar = profile.birthday_type === 'lunar';
          const birthdayDate = getBirthdayThisYear(profile.birthday, isLunar, targetYear);

          if (birthdayDate &&
              birthdayDate.getMonth() === currentDate.getMonth() &&
              birthdayDate.getFullYear() === targetYear) {
            birthdayEvents.push({
              id: `birthday-${profile.id}`,
              title: `🎂 ${profile.display_name} 생일`,
              description: isLunar ? '음력 생일' : null,
              start_time: birthdayDate.toISOString(),
              end_time: birthdayDate.toISOString(),
              is_all_day: true,
              color: profile.color,
              created_by: profile.id,
              is_birthday: true,
            });
          }
        }
      });

      setEvents([...filteredData, ...birthdayEvents]);
    } catch (err: unknown) {
      const error = err as Error;
      console.error('Failed to fetch events:', error.message || err);
    } finally {
      setIsLoading(false);
    }
  }, [family?.id, currentDate]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // 날짜 클릭 핸들러
  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  // 일정 클릭 핸들러
  const handleEventClick = (event: CalendarEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    // 생일 이벤트는 모달 열지 않음
    if (event.is_birthday) return;
    setSelectedDate(new Date(event.start_time));
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  // 일정 추가 버튼 핸들러
  const handleAddEvent = () => {
    setSelectedDate(new Date());
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3 md:space-y-4 pb-4"
    >
      {/* 헤더 - 모바일에서 숨김, 데스크톱에서만 표시 */}
      <div className="hidden md:flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">캘린더</h1>
        <motion.button
          onClick={handleAddEvent}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl font-medium shadow-lg shadow-primary-500/25"
        >
          <span className="text-lg">+</span>
          <span>일정 추가</span>
        </motion.button>
      </div>

      {/* 캘린더 카드 */}
      <div className="bg-white rounded-2xl md:rounded-3xl shadow-soft-lg border border-gray-100 overflow-hidden">
        {/* 월 네비게이션 - 모바일에서 더 넓은 터치 영역 */}
        <div className="flex items-center justify-between px-4 md:px-6 py-4 md:py-5 border-b border-gray-100">
          <div className="flex items-center gap-2 md:gap-3">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goToPrevMonth}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors active:bg-gray-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </motion.button>
            <h2 className="text-lg md:text-xl font-bold text-gray-900 min-w-[110px] md:min-w-[140px] text-center">
              {format(currentDate, 'yyyy년 M월', { locale: ko })}
            </h2>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goToNextMonth}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600 transition-colors active:bg-gray-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </motion.button>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={goToToday}
            className="px-4 py-2 text-sm font-semibold text-primary-600 bg-primary-50 rounded-full hover:bg-primary-100 transition-colors active:bg-primary-200"
          >
            오늘
          </motion.button>
        </div>

        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 border-b border-gray-100">
          {WEEKDAYS.map((day, i) => (
            <div
              key={day}
              className={`py-3 text-center text-xs md:text-sm font-semibold ${
                i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-500' : 'text-gray-500'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* 날짜 그리드 - 모바일에서 화면에 맞게 조정 */}
        <div className="grid grid-cols-7">
          {emptyDays.map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square md:min-h-[120px] border-b border-r border-gray-50" />
          ))}
          {days.map((day) => {
            const dayEvents = events.filter((event) =>
              isSameDay(new Date(event.start_time), day)
            );
            const dayOfWeek = day.getDay();

            return (
              <motion.div
                key={day.toISOString()}
                onClick={() => handleDateClick(day)}
                whileTap={{ scale: 0.98, backgroundColor: 'rgba(0,0,0,0.04)' }}
                className={`min-h-[75px] md:min-h-[120px] p-1 md:p-1.5 border-b border-r border-gray-50 cursor-pointer transition-colors active:bg-gray-50 ${
                  !isSameMonth(day, currentDate) ? 'opacity-30' : ''
                }`}
              >
                <div className={`h-full rounded-lg md:rounded-xl p-1 md:p-1.5 ${isToday(day) ? 'bg-primary-50/70' : ''}`}>
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-full text-sm md:text-base font-semibold ${
                      isToday(day)
                        ? 'bg-primary-500 text-white shadow-sm'
                        : dayOfWeek === 0
                        ? 'text-red-500'
                        : dayOfWeek === 6
                        ? 'text-blue-500'
                        : 'text-gray-800'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                  {/* 이벤트 표시 - 모바일/데스크톱 모두 텍스트로 */}
                  <div className="mt-1 space-y-0.5">
                    {/* 모바일: 작은 텍스트로 일정 표시 */}
                    <div className="md:hidden space-y-0.5">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          onClick={(e) => handleEventClick(event, e)}
                          className={`text-[9px] leading-tight px-1 py-0.5 rounded truncate text-white font-medium ${
                            event.is_birthday
                              ? 'bg-gradient-to-r from-pink-400 to-purple-400 cursor-default'
                              : 'cursor-pointer'
                          }`}
                          style={event.is_birthday ? {} : { backgroundColor: event.color }}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[8px] text-gray-400 pl-1">+{dayEvents.length - 2}</span>
                      )}
                    </div>
                    {/* 데스크톱: 텍스트 표시 */}
                    <div className="hidden md:block space-y-0.5">
                      {dayEvents.slice(0, 3).map((event) => (
                        <motion.div
                          key={event.id}
                          onClick={(e) => handleEventClick(event, e)}
                          whileHover={{ scale: 1.02 }}
                          className={`text-xs px-1.5 py-0.5 rounded truncate font-medium ${
                            event.is_birthday
                              ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white cursor-default'
                              : 'text-white cursor-pointer'
                          }`}
                          style={event.is_birthday ? {} : { backgroundColor: event.color }}
                        >
                          {event.title}
                        </motion.div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-gray-400 px-0.5">
                          +{dayEvents.length - 3}개
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* 모바일 플로팅 일정 추가 버튼 */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleAddEvent}
        className="fixed right-4 bottom-24 md:hidden w-14 h-14 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-full shadow-lg flex items-center justify-center z-40"
        style={{ boxShadow: '0 4px 20px rgba(255, 107, 107, 0.4)' }}
      >
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </motion.button>

      {/* 일정 모달 */}
      <EventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={fetchEvents}
        selectedDate={selectedDate}
        event={selectedEvent}
      />
    </motion.div>
  );
}
