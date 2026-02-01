'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Media {
  id: string;
  url: string;
  caption: string | null;
  created_at: string;
  media_type?: 'image' | 'video';
}

const isVideoFile = (url: string): boolean => {
  const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.m4v'];
  const lowerUrl = url.toLowerCase();
  return videoExtensions.some(ext => lowerUrl.includes(ext));
};

const isVideo = (media: Media): boolean => {
  return media.media_type === 'video' || isVideoFile(media.url);
};

interface PhotoSlideshowProps {
  photos: Media[];
  isOpen: boolean;
  onClose: () => void;
  autoPlayInterval?: number; // ms
}

export function PhotoSlideshow({
  photos,
  isOpen,
  onClose,
  autoPlayInterval = 4000,
}: PhotoSlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [direction, setDirection] = useState(0);

  // 동영상 제외한 사진만 필터링
  const photoOnly = photos.filter(p => !isVideo(p));

  const goToNext = useCallback(() => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % photoOnly.length);
  }, [photoOnly.length]);

  const goToPrev = useCallback(() => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + photoOnly.length) % photoOnly.length);
  }, [photoOnly.length]);

  // 자동 재생
  useEffect(() => {
    if (!isOpen || !isPlaying || photoOnly.length <= 1) return;

    const timer = setInterval(goToNext, autoPlayInterval);
    return () => clearInterval(timer);
  }, [isOpen, isPlaying, autoPlayInterval, goToNext, photoOnly.length]);

  // 키보드 네비게이션
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setIsPlaying(false);
        goToPrev();
      } else if (e.key === 'ArrowRight') {
        setIsPlaying(false);
        goToNext();
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, goToNext, goToPrev, onClose]);

  // 리셋
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setIsPlaying(true);
    }
  }, [isOpen]);

  if (photoOnly.length === 0) return null;

  const currentPhoto = photoOnly[currentIndex];

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0,
      scale: 0.9,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0,
      scale: 0.9,
    }),
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black flex flex-col"
        >
          {/* 헤더 */}
          <div className="absolute top-0 left-0 right-0 z-20 p-4 md:p-6 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </motion.button>
              <div className="text-white">
                <h3 className="font-semibold">슬라이드쇼</h3>
                <p className="text-sm text-white/60">{currentIndex + 1} / {photoOnly.length}</p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsPlaying(!isPlaying)}
              className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              {isPlaying ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </motion.button>
          </div>

          {/* 슬라이드 영역 */}
          <div className="flex-1 flex items-center justify-center relative overflow-hidden">
            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={currentPhoto.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: 'spring', stiffness: 300, damping: 30 },
                  opacity: { duration: 0.3 },
                  scale: { duration: 0.3 },
                }}
                className="absolute inset-0 flex items-center justify-center p-4 md:p-12"
              >
                <img
                  src={currentPhoto.url}
                  alt=""
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                />
              </motion.div>
            </AnimatePresence>

            {/* 네비게이션 버튼 */}
            {photoOnly.length > 1 && (
              <>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    goToPrev();
                  }}
                  className="absolute left-4 md:left-8 z-10 w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    goToNext();
                  }}
                  className="absolute right-4 md:right-8 z-10 w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* 프로그레스 바 */}
          <div className="absolute bottom-0 left-0 right-0 z-20 p-4 md:p-6 bg-gradient-to-t from-black/80 to-transparent">
            {/* 진행 표시기 */}
            <div className="flex gap-1 mb-4 max-w-2xl mx-auto">
              {photoOnly.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => {
                    setDirection(index > currentIndex ? 1 : -1);
                    setCurrentIndex(index);
                    setIsPlaying(false);
                  }}
                  className="flex-1 h-1 rounded-full overflow-hidden bg-white/20"
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: index === currentIndex ? '100%' : index < currentIndex ? '100%' : '0%',
                    }}
                    transition={
                      index === currentIndex && isPlaying
                        ? { duration: autoPlayInterval / 1000, ease: 'linear' }
                        : { duration: 0.3 }
                    }
                    className="h-full bg-white"
                  />
                </motion.button>
              ))}
            </div>

            {/* 안내 */}
            <p className="text-center text-white/50 text-sm hidden md:block">
              Space: 재생/일시정지 • ← → 이동 • ESC 닫기
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
