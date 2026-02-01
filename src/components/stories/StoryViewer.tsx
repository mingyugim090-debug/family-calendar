'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { createClient } from '@/lib/supabase/client';

interface Story {
  id: string;
  profile_id: string;
  media_url: string;
  media_type: 'image' | 'video';
  caption?: string | null;
  created_at: string;
  expires_at: string;
}

interface Profile {
  id: string;
  display_name: string;
  color: string;
}

interface StoryView {
  profile_id: string;
  viewed_at: string;
  profiles?: Profile | null;
}

interface StoryViewerProps {
  isOpen: boolean;
  onClose: () => void;
  stories: Story[];
  profile: Profile;
  currentProfileId?: string;
  initialIndex?: number;
  allProfiles: Profile[];
  onStoryViewed?: (storyId: string) => void;
  onNavigateToProfile?: (profileId: string) => void;
}

const STORY_DURATION = 5000; // 5초

export function StoryViewer({
  isOpen,
  onClose,
  stories,
  profile,
  currentProfileId,
  initialIndex = 0,
  allProfiles,
  onStoryViewed,
  onNavigateToProfile,
}: StoryViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewers, setViewers] = useState<StoryView[]>([]);
  const [showViewers, setShowViewers] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressInterval = useRef<NodeJS.Timeout | null>(null);

  const currentStory = stories[currentIndex];
  const isOwnStory = profile.id === currentProfileId;

  // 조회 기록 저장
  const recordView = useCallback(async (storyId: string) => {
    if (!currentProfileId || isOwnStory) return;

    try {
      const supabase = createClient();
      await supabase.from('story_views').upsert(
        { story_id: storyId, profile_id: currentProfileId },
        { onConflict: 'story_id,profile_id' }
      );
      onStoryViewed?.(storyId);
    } catch (err) {
      console.error('Failed to record view:', err);
    }
  }, [currentProfileId, isOwnStory, onStoryViewed]);

  // 조회자 목록 가져오기
  const fetchViewers = useCallback(async (storyId: string) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('story_views')
        .select(`
          profile_id,
          viewed_at,
          profiles:profile_id (id, display_name, color)
        `)
        .eq('story_id', storyId)
        .order('viewed_at', { ascending: false });

      if (data) {
        setViewers(data as unknown as StoryView[]);
      }
    } catch (err) {
      console.error('Failed to fetch viewers:', err);
    }
  }, []);

  // 진행 바 업데이트
  useEffect(() => {
    if (!isOpen || !currentStory || isPaused) return;

    // 스토리 조회 기록
    recordView(currentStory.id);

    // 본인 스토리면 조회자 목록 가져오기
    if (isOwnStory) {
      fetchViewers(currentStory.id);
    }

    const duration = currentStory.media_type === 'video' && videoRef.current
      ? (videoRef.current.duration || 10) * 1000
      : STORY_DURATION;

    const interval = 50; // 50ms마다 업데이트
    const increment = (interval / duration) * 100;

    setProgress(0);
    progressInterval.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          goToNext();
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, [isOpen, currentIndex, isPaused, currentStory, isOwnStory, recordView, fetchViewers]);

  // 다음 스토리
  const goToNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  // 이전 스토리
  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setProgress(0);
    }
  }, [currentIndex]);

  // 터치/클릭 핸들러
  const handleTap = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const width = rect.width;

    if (x < width / 3) {
      goToPrev();
    } else if (x > (width * 2) / 3) {
      goToNext();
    }
  };

  // 키보드 핸들러
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goToPrev();
      if (e.key === 'ArrowRight') goToNext();
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, goToNext, goToPrev, onClose]);

  // 스토리 삭제
  const handleDelete = async () => {
    if (!confirm('이 스토리를 삭제하시겠습니까?')) return;

    try {
      const supabase = createClient();
      await supabase.from('stories').delete().eq('id', currentStory.id);

      if (stories.length === 1) {
        onClose();
      } else if (currentIndex === stories.length - 1) {
        setCurrentIndex(prev => prev - 1);
      }
    } catch (err) {
      console.error('Failed to delete story:', err);
    }
  };

  // 시간 포맷
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return '방금';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    return format(date, 'M월 d일', { locale: ko });
  };

  if (!isOpen || !currentStory) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black z-[60] flex items-center justify-center"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* 메인 컨텐츠 */}
        <div
          className="relative w-full h-full max-w-md mx-auto"
          onClick={handleTap}
        >
          {/* 진행 바 */}
          <div className="absolute top-0 left-0 right-0 z-30 flex gap-1 p-2 pt-12 md:pt-3">
            {stories.map((_, index) => (
              <div key={index} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-white rounded-full"
                  initial={{ width: 0 }}
                  animate={{
                    width: index < currentIndex
                      ? '100%'
                      : index === currentIndex
                        ? `${progress}%`
                        : '0%'
                  }}
                  transition={{ duration: 0.1 }}
                />
              </div>
            ))}
          </div>

          {/* 헤더 */}
          <div className="absolute top-14 md:top-6 left-0 right-0 z-30 px-3 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/30"
                style={{ backgroundColor: profile.color }}
              >
                {profile.display_name.charAt(0)}
              </div>
              <div>
                <p className="text-white font-medium text-sm">{profile.display_name}</p>
                <p className="text-white/60 text-xs">{formatTime(currentStory.created_at)}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isOwnStory && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* 스토리 미디어 */}
          <div className="absolute inset-0 flex items-center justify-center">
            {currentStory.media_type === 'video' ? (
              <video
                ref={videoRef}
                src={currentStory.media_url}
                className="w-full h-full object-contain"
                autoPlay
                playsInline
                muted={false}
              />
            ) : (
              <img
                src={currentStory.media_url}
                alt=""
                className="w-full h-full object-contain"
              />
            )}
          </div>

          {/* 캡션 */}
          {currentStory.caption && (
            <div className="absolute bottom-24 left-0 right-0 z-30 px-4">
              <p className="text-white text-center text-sm bg-black/30 backdrop-blur-sm rounded-lg px-4 py-2">
                {currentStory.caption}
              </p>
            </div>
          )}

          {/* 조회자 수 (본인 스토리일 때만) */}
          {isOwnStory && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowViewers(true);
              }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              {viewers.length}명이 봤어요
            </button>
          )}
        </div>

        {/* 조회자 목록 모달 */}
        <AnimatePresence>
          {showViewers && (
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="absolute bottom-0 left-0 right-0 z-40 bg-zinc-900 rounded-t-3xl max-h-[60vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-semibold">조회한 사람</h3>
                  <button
                    onClick={() => setShowViewers(false)}
                    className="p-1 hover:bg-white/10 rounded-full"
                  >
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="p-4 space-y-3 overflow-y-auto max-h-[40vh]">
                {viewers.length === 0 ? (
                  <p className="text-gray-400 text-center py-4">아직 아무도 보지 않았어요</p>
                ) : (
                  viewers.map((view) => {
                    const viewerProfile = allProfiles.find(p => p.id === view.profile_id);
                    return (
                      <div key={view.profile_id} className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                          style={{ backgroundColor: viewerProfile?.color || '#888' }}
                        >
                          {viewerProfile?.display_name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium text-sm">
                            {viewerProfile?.display_name || '알 수 없음'}
                          </p>
                          <p className="text-gray-400 text-xs">{formatTime(view.viewed_at)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}
