'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';
import { PhotoSlideshow } from '@/components/gallery';

interface Media {
  id: string;
  url: string;
  caption: string | null;
  category: string;
  trip_name: string | null;
  created_at: string;
  uploaded_by: string;
  media_type?: 'image' | 'video';
}

// 파일 확장자로 비디오 여부 확인
const isVideoFile = (url: string): boolean => {
  const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.m4v'];
  const lowerUrl = url.toLowerCase();
  return videoExtensions.some(ext => lowerUrl.includes(ext));
};

// 미디어가 비디오인지 확인 (media_type 또는 URL 확장자로)
const isVideo = (media: Media): boolean => {
  return media.media_type === 'video' || isVideoFile(media.url);
};

// 미디어 썸네일 렌더링 컴포넌트
const MediaThumbnail = ({ media, className, showPlayIcon = true }: { media: Media; className?: string; showPlayIcon?: boolean }) => {
  const videoMedia = isVideo(media);

  if (videoMedia) {
    return (
      <div className={`relative ${className}`}>
        <video
          src={media.url}
          className="w-full h-full object-cover"
          muted
          playsInline
          preload="metadata"
        />
        {showPlayIcon && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="w-12 h-12 bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}
      </div>
    );
  }

  return <img src={media.url} alt="" className={className} />;
};

interface Profile {
  id: string;
  display_name: string;
  color: string;
}

type Category = 'travel' | 'studio' | 'daily';

const CATEGORIES = [
  { id: 'travel' as Category, label: '여행', icon: '✈️', gradient: 'from-blue-600 via-cyan-500 to-teal-400', bgImage: 'https://images.unsplash.com/photo-1488085061387-422e29b40080?w=1920&q=80' },
  { id: 'studio' as Category, label: '스튜디오', icon: '📸', gradient: 'from-purple-600 via-pink-500 to-rose-400', bgImage: 'https://images.unsplash.com/photo-1604537466158-719b1972feb8?w=1920&q=80' },
  { id: 'daily' as Category, label: '일상', icon: '🏠', gradient: 'from-amber-500 via-orange-500 to-red-400', bgImage: 'https://images.unsplash.com/photo-1606567595334-d39972c85dfd?w=1920&q=80' },
];

// 여행 테마 프리셋
const TRAVEL_PRESETS = [
  { name: '제주도', icon: '🏝️' },
  { name: '일본', icon: '🗾' },
  { name: '유럽', icon: '🏰' },
  { name: '동남아', icon: '🌴' },
  { name: '미국', icon: '🗽' },
  { name: '국내여행', icon: '🚗' },
];

export default function GalleryPage() {
  const { family, profile } = useAuthStore();
  const [photos, setPhotos] = useState<Media[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<Media | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
  const [viewingTrip, setViewingTrip] = useState<string | null>(null);

  // 업로드 모달
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<Category>('daily');
  const [uploadTripName, setUploadTripName] = useState('');
  const [showTripInput, setShowTripInput] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 슬라이드쇼
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [slideshowCategory, setSlideshowCategory] = useState<Category | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const getProfile = (profileId: string) => profiles.find((p) => p.id === profileId);

  const fetchPhotos = useCallback(async () => {
    if (!family?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, color')
        .eq('family_id', family.id);

      if (profilesData) setProfiles(profilesData);

      const { data, error } = await supabase
        .from('photos')
        .select('*')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });

      if (!error) setPhotos(data || []);
    } catch (err) {
      console.error('Failed to fetch photos:', err);
    } finally {
      setIsLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  const getPhotosByCategory = (category: Category) =>
    photos.filter((p) => (p.category || 'daily') === category);

  const getTravelTrips = () => {
    const travelPhotos = getPhotosByCategory('travel');
    const trips = new Map<string, Media[]>();

    travelPhotos.forEach((photo) => {
      const tripName = photo.trip_name || '기타 여행';
      if (!trips.has(tripName)) {
        trips.set(tripName, []);
      }
      trips.get(tripName)!.push(photo);
    });

    return trips;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    // 이미지: 10MB, 동영상: 100MB 제한
    const validFiles = files.filter((f) => {
      const isImage = f.type.startsWith('image/');
      const isVideo = f.type.startsWith('video/');
      const maxSize = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
      return (isImage || isVideo) && f.size <= maxSize;
    });
    setUploadFiles(validFiles);
    const previews = validFiles.map((file) => URL.createObjectURL(file));
    setUploadPreviews(previews);
  };

  const handleUpload = async () => {
    if (!uploadFiles.length || !family?.id || !profile?.id) return;

    setIsUploading(true);
    try {
      const supabase = createClient();

      for (const file of uploadFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${family.id}/${profile.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const isVideo = file.type.startsWith('video/');

        const { error: uploadError } = await supabase.storage
          .from('photos')
          .upload(fileName, file);

        if (uploadError) continue;

        const { data: urlData } = supabase.storage.from('photos').getPublicUrl(fileName);

        await supabase.from('photos').insert({
          family_id: family.id,
          uploaded_by: profile.id,
          url: urlData.publicUrl,
          category: uploadCategory,
          trip_name: uploadCategory === 'travel' ? uploadTripName || null : null,
          caption: null,
          media_type: isVideo ? 'video' : 'image',
        });
      }

      setUploadFiles([]);
      setUploadPreviews([]);
      setUploadTripName('');
      setShowTripInput(false);
      setIsUploadModalOpen(false);
      fetchPhotos();
    } catch (err) {
      console.error('Upload failed:', err);
      alert('업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (photo: Media) => {
    const mediaType = isVideo(photo) ? '동영상' : '사진';
    if (!confirm(`이 ${mediaType}을 삭제하시겠습니까?`)) return;

    try {
      const supabase = createClient();
      const urlParts = photo.url.split('/photos/');
      if (urlParts.length > 1) {
        await supabase.storage.from('photos').remove([urlParts[1]]);
      }
      await supabase.from('photos').delete().eq('id', photo.id);
      setSelectedPhoto(null);
      fetchPhotos();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const openUploadModal = (category?: Category) => {
    setUploadFiles([]);
    setUploadPreviews([]);
    setUploadCategory(category || 'daily');
    setUploadTripName('');
    setShowTripInput(false);
    setIsUploadModalOpen(true);
  };

  const navigatePhoto = (direction: 'prev' | 'next') => {
    const currentPhotos = viewingTrip
      ? photos.filter(p => p.trip_name === viewingTrip)
      : viewingCategory
        ? getPhotosByCategory(viewingCategory)
        : photos;

    const currentIndex = currentPhotos.findIndex(p => p.id === selectedPhoto?.id);
    let newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;

    if (newIndex < 0) newIndex = currentPhotos.length - 1;
    if (newIndex >= currentPhotos.length) newIndex = 0;

    setSelectedPhoto(currentPhotos[newIndex]);
    setPhotoIndex(newIndex);
  };

  // 키보드 네비게이션
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedPhoto) return;
      if (e.key === 'ArrowLeft') navigatePhoto('prev');
      if (e.key === 'ArrowRight') navigatePhoto('next');
      if (e.key === 'Escape') setSelectedPhoto(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPhoto, viewingCategory, viewingTrip]);

  // 사진 뷰어 열릴 때 body 스크롤 잠금
  useEffect(() => {
    if (selectedPhoto) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${window.scrollY}px`;
    } else {
      const scrollY = document.body.style.top;
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
      window.scrollTo(0, parseInt(scrollY || '0') * -1);
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
    };
  }, [selectedPhoto]);

  const travelTrips = getTravelTrips();

  // 히어로 미디어: 스튜디오 카테고리의 동영상 우선
  const getHeroMedia = () => {
    const studioMedia = photos.filter(p => p.category === 'studio');
    const studioVideo = studioMedia.find(p => isVideo(p));
    if (studioVideo) return studioVideo;
    if (studioMedia.length > 0) return studioMedia[0];
    return photos[0];
  };
  const heroMedia = getHeroMedia();

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-amber-50/30 to-stone-100 text-stone-800 -mx-4 md:-mx-6 -mt-4 md:-mt-0">
      <div ref={containerRef} className="min-h-screen overflow-y-auto">
        {/* 히어로 섹션 - 모바일 컴팩트 */}
        <section className="min-h-[35vh] md:min-h-[70vh] relative flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute inset-0 bg-gradient-to-b from-stone-900/70 via-stone-800/50 to-stone-50 z-10" />
            {heroMedia && (
              isVideo(heroMedia) ? (
                <video
                  src={heroMedia.url}
                  className="w-full h-full object-cover"
                  autoPlay
                  loop
                  muted
                  playsInline
                />
              ) : (
                <img
                  src={heroMedia.url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              )
            )}
          </div>

          <div className="relative z-20 text-center px-4 md:px-6 py-8 md:py-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-2xl md:text-5xl lg:text-7xl font-bold tracking-tight mb-2 md:mb-4">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300">
                  Family Gallery
                </span>
              </h1>
              <p className="text-xs md:text-lg text-gray-300 font-light">
                우리 가족의 소중한 순간들
              </p>

              {/* 통계 - 모바일에서 간소화 */}
              <div className="flex items-center justify-center gap-4 md:gap-8 mt-4 md:mt-8">
                <div className="text-center">
                  <div className="text-lg md:text-3xl font-bold text-white">{photos.length}</div>
                  <div className="text-[9px] md:text-xs text-gray-400 uppercase tracking-wider">Media</div>
                </div>
                <div className="w-px h-8 md:h-10 bg-white/20" />
                <div className="text-center">
                  <div className="text-lg md:text-3xl font-bold text-white">{travelTrips.size}</div>
                  <div className="text-[9px] md:text-xs text-gray-400 uppercase tracking-wider">Trips</div>
                </div>
                <div className="w-px h-8 md:h-10 bg-white/20" />
                <div className="text-center">
                  <div className="text-lg md:text-3xl font-bold text-white">{profiles.length}</div>
                  <div className="text-[9px] md:text-xs text-gray-400 uppercase tracking-wider">Members</div>
                </div>
              </div>

              {/* 업로드 버튼 */}
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                onClick={() => openUploadModal()}
                whileTap={{ scale: 0.95 }}
                className="mt-5 md:mt-8 px-5 md:px-6 py-2.5 md:py-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-full text-white text-sm md:text-base font-medium hover:bg-white/30 transition-all inline-flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                업로드
              </motion.button>
            </motion.div>
          </div>
        </section>

        {/* 여행 섹션 */}
        <section className="relative py-6 md:py-16">
          <div className="absolute inset-0 bg-gradient-to-b from-stone-100 via-blue-50/50 to-stone-50" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-5 md:mb-12"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 md:gap-4">
                  <span className="text-2xl md:text-4xl">✈️</span>
                  <div>
                    <h2 className="text-xl md:text-4xl font-bold tracking-tight">여행</h2>
                    <p className="text-gray-500 text-[11px] md:text-base">Travel Memories</p>
                  </div>
                </div>
                {getPhotosByCategory('travel').filter(p => !isVideo(p)).length > 0 && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setSlideshowCategory('travel');
                      setIsSlideshowOpen(true);
                    }}
                    className="px-3 md:px-4 py-1.5 md:py-2 bg-blue-500 text-white rounded-full text-xs md:text-sm font-medium flex items-center gap-1.5 shadow-lg flex-shrink-0"
                  >
                    <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    <span className="hidden md:inline">슬라이드쇼</span>
                    <span className="md:hidden">재생</span>
                  </motion.button>
                )}
              </div>
              <div className="h-0.5 w-16 md:w-24 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full mt-3 md:mt-4" />
            </motion.div>

            {travelTrips.size === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                onClick={() => openUploadModal('travel')}
                className="aspect-[4/3] max-w-sm mx-auto rounded-2xl border border-stone-200 bg-white/80 backdrop-blur shadow-sm flex flex-col items-center justify-center cursor-pointer hover:bg-white hover:shadow-md transition-all p-6"
              >
                <div className="text-4xl md:text-5xl mb-3">✈️</div>
                <p className="text-stone-600 text-sm md:text-lg text-center">첫 번째 여행 사진을 추가해보세요</p>
                <p className="text-stone-400 mt-1 text-xs md:text-sm">탭하여 업로드</p>
              </motion.div>
            ) : (
              <div className="space-y-8 md:space-y-16">
                {Array.from(travelTrips.entries()).map(([tripName, tripPhotos], tripIndex) => (
                  <motion.div
                    key={tripName}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: tripIndex * 0.1 }}
                  >
                    {/* 여행 제목 */}
                    <div className="flex items-center justify-between gap-3 mb-4 md:mb-6">
                      <div className="flex items-center gap-3 md:gap-4 min-w-0">
                        <div className="w-11 h-11 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-lg md:text-2xl flex-shrink-0 shadow-md">
                          {TRAVEL_PRESETS.find(p => tripName.includes(p.name))?.icon || '🌍'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg md:text-2xl font-bold truncate">{tripName}</h3>
                          <p className="text-gray-500 text-xs md:text-sm">{tripPhotos.length}장의 추억</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setViewingCategory('travel');
                          setViewingTrip(tripName);
                          setSelectedPhoto(tripPhotos[0]);
                          setPhotoIndex(0);
                        }}
                        className="px-3 md:px-4 py-1.5 md:py-2 border border-stone-300 rounded-full text-xs md:text-sm text-stone-600 hover:bg-stone-100 transition-all flex-shrink-0 font-medium"
                      >
                        전체보기
                      </button>
                    </div>

                    {/* 여행 사진 그리드 */}
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-1.5 md:gap-4">
                      {tripPhotos.slice(0, 4).map((photo, index) => {
                        const isFeature = index === 0;
                        return (
                          <motion.div
                            key={photo.id}
                            whileHover={{ scale: 1.02, zIndex: 10 }}
                            onClick={() => {
                              setViewingCategory('travel');
                              setViewingTrip(tripName);
                              setSelectedPhoto(photo);
                              setPhotoIndex(index);
                            }}
                            className={`relative overflow-hidden rounded-xl md:rounded-2xl cursor-pointer group ${
                              isFeature ? 'col-span-2 row-span-2 aspect-square' : 'aspect-square'
                            }`}
                          >
                            {isVideo(photo) ? (
                              <>
                                <video
                                  src={photo.url}
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-14 h-14 bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                                    <svg className="w-7 h-7 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z" />
                                    </svg>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <img
                                src={photo.url}
                                alt=""
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300" />

                            {/* 확대 아이콘 */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                                </svg>
                              </div>
                            </div>

                            {isFeature && (
                              <div className="absolute bottom-6 left-6 right-6 opacity-0 group-hover:opacity-100 transition-all">
                                <p className="text-white text-lg font-medium drop-shadow-lg">
                                  {format(new Date(photo.created_at), 'yyyy년 M월 d일', { locale: ko })}
                                </p>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}

                      {tripPhotos.length > 4 && (
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          onClick={() => {
                            setViewingCategory('travel');
                            setViewingTrip(tripName);
                            setSelectedPhoto(tripPhotos[4]);
                            setPhotoIndex(4);
                          }}
                          className="aspect-square rounded-xl md:rounded-2xl bg-gradient-to-br from-blue-600/30 to-cyan-600/30 backdrop-blur flex flex-col items-center justify-center cursor-pointer border border-stone-200 hover:border-stone-300 shadow-sm transition-all"
                        >
                          <span className="text-2xl md:text-4xl font-bold">+{tripPhotos.length - 4}</span>
                          <span className="text-gray-400 text-[10px] md:text-sm mt-0.5">더보기</span>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* 새 여행 추가 버튼 */}
            <motion.button
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              onClick={() => openUploadModal('travel')}
              className="mt-6 md:mt-16 w-full py-4 md:py-8 border border-dashed border-stone-300 rounded-2xl md:rounded-3xl text-stone-500 hover:text-stone-700 hover:border-stone-400 hover:bg-stone-50 transition-all flex items-center justify-center gap-2 md:gap-3 text-sm md:text-base"
            >
              <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              새로운 여행 추가
            </motion.button>
          </div>
        </section>

        {/* 스튜디오 섹션 */}
        <section className="relative py-6 md:py-16">
          <div className="absolute inset-0 bg-gradient-to-b from-stone-50 via-purple-50/50 to-stone-100" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-5 md:mb-12"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 md:gap-4">
                  <span className="text-2xl md:text-4xl">📸</span>
                  <div>
                    <h2 className="text-xl md:text-4xl font-bold tracking-tight">스튜디오</h2>
                    <p className="text-gray-500 text-[11px] md:text-base">Studio Portraits</p>
                  </div>
                </div>
                {getPhotosByCategory('studio').filter(p => !isVideo(p)).length > 0 && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setSlideshowCategory('studio');
                      setIsSlideshowOpen(true);
                    }}
                    className="px-3 md:px-4 py-1.5 md:py-2 bg-purple-500 text-white rounded-full text-xs md:text-sm font-medium flex items-center gap-1.5 shadow-lg flex-shrink-0"
                  >
                    <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    <span className="hidden md:inline">슬라이드쇼</span>
                    <span className="md:hidden">재생</span>
                  </motion.button>
                )}
              </div>
              <div className="h-0.5 w-16 md:w-24 bg-gradient-to-r from-purple-500 to-pink-400 rounded-full mt-3 md:mt-4" />
            </motion.div>

            {(() => {
              const studioPhotos = getPhotosByCategory('studio');

              if (studioPhotos.length === 0) {
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    onClick={() => openUploadModal('studio')}
                    className="aspect-video max-w-2xl mx-auto rounded-3xl border border-stone-200 bg-white/80 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:bg-white hover:shadow-md transition-all"
                  >
                    <div className="text-6xl mb-4">📸</div>
                    <p className="text-stone-600 text-xl">스튜디오 사진을 추가해보세요</p>
                    <p className="text-stone-400 mt-2">클릭하여 업로드</p>
                  </motion.div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {studioPhotos.slice(0, 6).map((photo, index) => {
                    const isFeature = index === 0;
                    const uploader = getProfile(photo.uploaded_by);

                    return (
                      <motion.div
                        key={photo.id}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ y: -10 }}
                        onClick={() => {
                          setViewingCategory('studio');
                          setViewingTrip(null);
                          setSelectedPhoto(photo);
                          setPhotoIndex(index);
                        }}
                        className={`relative overflow-hidden rounded-3xl cursor-pointer group ${
                          isFeature ? 'md:col-span-2 md:row-span-2' : ''
                        }`}
                      >
                        <div className={`${isFeature ? 'aspect-[4/3]' : 'aspect-[3/4]'} relative`}>
                          {isVideo(photo) ? (
                            <>
                              <video
                                src={photo.url}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                muted
                                playsInline
                                preload="metadata"
                              />
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-16 h-16 bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                                  <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M8 5v14l11-7z" />
                                  </svg>
                                </div>
                              </div>
                            </>
                          ) : (
                            <img
                              src={photo.url}
                              alt=""
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          )}
                        </div>

                        {/* 오버레이 */}
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent opacity-60" />

                        {/* 정보 */}
                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <div className="flex items-center gap-3">
                            {uploader && (
                              <div
                                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ring-2 ring-white/30"
                                style={{ backgroundColor: uploader.color }}
                              >
                                {uploader.display_name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <p className="text-white font-medium">{uploader?.display_name}</p>
                              <p className="text-gray-400 text-sm">
                                {format(new Date(photo.created_at), 'yyyy.M.d')}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 호버 효과 */}
                        <div className="absolute inset-0 border-4 border-white/0 group-hover:border-white/30 rounded-3xl transition-all duration-300" />
                      </motion.div>
                    );
                  })}

                  {studioPhotos.length > 6 && (
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      onClick={() => {
                        setViewingCategory('studio');
                        setViewingTrip(null);
                        setSelectedPhoto(studioPhotos[6]);
                        setPhotoIndex(6);
                      }}
                      className="aspect-[3/4] rounded-3xl bg-gradient-to-br from-purple-600/30 to-pink-600/30 backdrop-blur flex flex-col items-center justify-center cursor-pointer border border-stone-200 hover:border-stone-300 shadow-sm transition-all"
                    >
                      <span className="text-5xl font-bold">+{studioPhotos.length - 6}</span>
                      <span className="text-gray-400 mt-2">더보기</span>
                    </motion.div>
                  )}

                  {/* 추가 버튼 */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => openUploadModal('studio')}
                    className="aspect-[3/4] rounded-3xl border border-dashed border-stone-300 hover:border-stone-400 hover:bg-stone-50 flex flex-col items-center justify-center cursor-pointer transition-all"
                  >
                    <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <span className="text-gray-500">사진 추가</span>
                  </motion.div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* 일상 섹션 */}
        <section className="relative py-6 md:py-16">
          <div className="absolute inset-0 bg-gradient-to-b from-stone-100 via-amber-50/50 to-stone-50" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-5 md:mb-12"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 md:gap-4">
                  <span className="text-2xl md:text-4xl">🏠</span>
                  <div>
                    <h2 className="text-xl md:text-4xl font-bold tracking-tight">일상</h2>
                    <p className="text-gray-500 text-[11px] md:text-base">Daily Moments</p>
                  </div>
                </div>
                {getPhotosByCategory('daily').filter(p => !isVideo(p)).length > 0 && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setSlideshowCategory('daily');
                      setIsSlideshowOpen(true);
                    }}
                    className="px-3 md:px-4 py-1.5 md:py-2 bg-amber-500 text-white rounded-full text-xs md:text-sm font-medium flex items-center gap-1.5 shadow-lg flex-shrink-0"
                  >
                    <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    <span className="hidden md:inline">슬라이드쇼</span>
                    <span className="md:hidden">재생</span>
                  </motion.button>
                )}
              </div>
              <div className="h-0.5 w-16 md:w-24 bg-gradient-to-r from-amber-500 to-orange-400 rounded-full mt-3 md:mt-4" />
            </motion.div>

            {(() => {
              const dailyPhotos = getPhotosByCategory('daily');

              if (dailyPhotos.length === 0) {
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    onClick={() => openUploadModal('daily')}
                    className="aspect-video max-w-2xl mx-auto rounded-3xl border border-stone-200 bg-white/80 shadow-sm backdrop-blur flex flex-col items-center justify-center cursor-pointer hover:bg-stone-50 transition-all"
                  >
                    <div className="text-6xl mb-4">🏠</div>
                    <p className="text-stone-600 text-xl">일상 사진을 추가해보세요</p>
                    <p className="text-stone-400 mt-2">클릭하여 업로드</p>
                  </motion.div>
                );
              }

              return (
                <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                  {dailyPhotos.map((photo, index) => {
                    const uploader = getProfile(photo.uploaded_by);

                    return (
                      <motion.div
                        key={photo.id}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: (index % 8) * 0.05 }}
                        whileHover={{ scale: 1.02, zIndex: 10 }}
                        onClick={() => {
                          setViewingCategory('daily');
                          setViewingTrip(null);
                          setSelectedPhoto(photo);
                          setPhotoIndex(index);
                        }}
                        className="relative overflow-hidden rounded-2xl cursor-pointer group break-inside-avoid mb-4"
                      >
                        {isVideo(photo) ? (
                          <>
                            <video
                              src={photo.url}
                              className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              muted
                              playsInline
                              preload="metadata"
                            />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="w-12 h-12 bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                                <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </div>
                            </div>
                          </>
                        ) : (
                          <img
                            src={photo.url}
                            alt=""
                            className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all" />

                        {/* 호버 정보 */}
                        <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                          <div className="flex items-center gap-2">
                            {uploader && (
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ring-2 ring-white/30"
                                style={{ backgroundColor: uploader.color }}
                              >
                                {uploader.display_name.charAt(0)}
                              </div>
                            )}
                            <span className="text-white text-sm">{uploader?.display_name}</span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}

                  {/* 추가 버튼 */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => openUploadModal('daily')}
                    className="aspect-square rounded-2xl border border-dashed border-stone-300 hover:border-stone-400 hover:bg-stone-50 flex flex-col items-center justify-center cursor-pointer transition-all break-inside-avoid"
                  >
                    <svg className="w-8 h-8 text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-gray-500 text-sm">추가</span>
                  </motion.div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* 푸터 */}
        <footer className="py-8 md:py-16 text-center pb-20 md:pb-16">
          <p className="text-gray-500 text-xs md:text-sm">© 2026 {family?.name || "Family"} Gallery</p>
        </footer>
      </div>

      {/* 업로드 모달 - 깔끔한 스텝 기반 UI */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUploadModalOpen(false)}
              className="fixed inset-0 bg-black/90 z-50"
            />
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-x-2 bottom-2 md:left-1/2 md:bottom-auto md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-md bg-zinc-900 rounded-2xl md:rounded-3xl shadow-2xl z-50 overflow-hidden border border-white/5 max-h-[80vh] flex flex-col"
            >
              {/* 헤더 - 심플하게 */}
              <div className="relative px-4 md:px-5 pt-4 md:pt-5 pb-3 md:pb-4 flex-shrink-0">
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="absolute right-3 md:right-4 top-3 md:top-4 w-7 h-7 md:w-8 md:h-8 rounded-full bg-white/5 hover:bg-stone-50 flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <h2 className="text-base md:text-lg font-semibold text-white">새 미디어</h2>
              </div>

              {/* 컨텐츠 - 스크롤 가능 */}
              <div className="px-4 md:px-5 pb-2 space-y-3 md:space-y-4 overflow-y-auto flex-1">
                {/* 파일 선택 영역 - 메인 */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />

                {uploadPreviews.length === 0 ? (
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-[4/3] rounded-xl md:rounded-2xl bg-zinc-800/50 border border-dashed border-zinc-700 hover:border-zinc-500 flex flex-col items-center justify-center cursor-pointer transition-all"
                  >
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-zinc-800 flex items-center justify-center mb-2 md:mb-3">
                      <svg className="w-6 h-6 md:w-7 md:h-7 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <p className="text-white font-medium text-xs md:text-sm">사진 또는 동영상 추가</p>
                    <p className="text-zinc-500 text-[10px] md:text-xs mt-1">최대 10MB / 동영상 100MB</p>
                  </motion.div>
                ) : (
                  <div className="space-y-3">
                    {/* 선택된 파일 그리드 */}
                    <div className={`grid gap-2 ${uploadPreviews.length === 1 ? 'grid-cols-1' : uploadPreviews.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                      {uploadPreviews.slice(0, 6).map((preview, index) => {
                        const file = uploadFiles[index];
                        const isVideoFile = file?.type.startsWith('video/');
                        return (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className={`relative rounded-xl overflow-hidden bg-zinc-800 ${uploadPreviews.length === 1 ? 'aspect-video' : 'aspect-square'}`}
                          >
                            {isVideoFile ? (
                              <>
                                <video src={preview} className="w-full h-full object-cover" muted playsInline />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center">
                                    <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M8 5v14l11-7z" />
                                    </svg>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <img src={preview} alt="" className="w-full h-full object-cover" />
                            )}
                            <button
                              onClick={() => {
                                setUploadFiles((prev) => prev.filter((_, i) => i !== index));
                                setUploadPreviews((prev) => prev.filter((_, i) => i !== index));
                              }}
                              className="absolute top-2 right-2 w-6 h-6 bg-black/60 hover:bg-red-500 rounded-full flex items-center justify-center transition-colors"
                            >
                              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </motion.div>
                        );
                      })}
                      {uploadPreviews.length < 9 && (
                        <motion.div
                          whileTap={{ scale: 0.95 }}
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square rounded-xl bg-zinc-800/50 border border-dashed border-zinc-700 hover:border-zinc-500 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <svg className="w-6 h-6 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                          </svg>
                        </motion.div>
                      )}
                    </div>
                    {uploadPreviews.length > 6 && (
                      <p className="text-zinc-400 text-xs text-center">+{uploadPreviews.length - 6}개 더</p>
                    )}
                  </div>
                )}

                {/* 카테고리 선택 - 심플한 버튼 그룹 */}
                <div>
                  <label className="block text-[10px] md:text-xs font-medium text-zinc-400 mb-1.5 md:mb-2">카테고리</label>
                  <div className="flex gap-1.5 md:gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setUploadCategory(cat.id);
                          if (cat.id !== 'travel') {
                            setUploadTripName('');
                            setShowTripInput(false);
                          }
                        }}
                        className={`flex-1 py-2 md:py-2.5 rounded-lg md:rounded-xl text-xs md:text-sm font-medium transition-all ${
                          uploadCategory === cat.id
                            ? 'bg-white text-zinc-900'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        <span className="mr-1">{cat.icon}</span>
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 여행 선택 - 여행 카테고리일 때만 */}
                <AnimatePresence>
                  {uploadCategory === 'travel' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <label className="block text-[10px] md:text-xs font-medium text-zinc-400 mb-1.5 md:mb-2">여행 이름</label>

                      {/* 기존 여행이 있으면 빠른 선택 */}
                      {travelTrips.size > 0 && (
                        <div className="flex flex-wrap gap-1 md:gap-1.5 mb-2">
                          {Array.from(travelTrips.keys()).slice(0, 4).map((trip) => (
                            <button
                              key={trip}
                              type="button"
                              onClick={() => setUploadTripName(trip)}
                              className={`px-2.5 md:px-3 py-1 md:py-1.5 rounded-lg text-[10px] md:text-xs transition-all ${
                                uploadTripName === trip
                                  ? 'bg-blue-500 text-white'
                                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                              }`}
                            >
                              {trip}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* 직접 입력 */}
                      <input
                        type="text"
                        value={uploadTripName}
                        onChange={(e) => setUploadTripName(e.target.value)}
                        placeholder="예: 제주도 여행"
                        className="w-full px-3 md:px-4 py-2.5 md:py-3 bg-zinc-800 border border-zinc-700 rounded-lg md:rounded-xl text-white text-xs md:text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>

              {/* 업로드 버튼 - 하단 고정 */}
              <div className="px-4 md:px-5 pb-4 md:pb-5 pt-2 flex-shrink-0 bg-zinc-900 border-t border-zinc-800">
                <motion.button
                  onClick={handleUpload}
                  disabled={isUploading || uploadFiles.length === 0}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 md:py-3.5 bg-white text-zinc-900 rounded-lg md:rounded-xl font-semibold text-xs md:text-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-opacity"
                >
                  {isUploading ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-4 h-4 border-2 border-zinc-400 border-t-zinc-900 rounded-full"
                      />
                      업로드 중...
                    </>
                  ) : (
                    uploadFiles.length > 0 ? `${uploadFiles.length}개 업로드` : '파일을 선택하세요'
                  )}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 전체화면 사진 뷰어 */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex items-center justify-center touch-none overscroll-none"
          >
            {/* 배경 블러 이미지 */}
            <div className="absolute inset-0 overflow-hidden">
              {isVideo(selectedPhoto) ? (
                <video
                  src={selectedPhoto.url}
                  className="w-full h-full object-cover blur-3xl opacity-20 scale-110"
                  muted
                  playsInline
                />
              ) : (
                <img
                  src={selectedPhoto.url}
                  alt=""
                  className="w-full h-full object-cover blur-3xl opacity-20 scale-110"
                />
              )}
            </div>

            {/* 메인 미디어 */}
            <motion.div
              key={selectedPhoto.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 25 }}
              className="relative z-10 w-full h-full flex items-center justify-center px-10 md:px-16 py-20 md:py-8"
            >
              {isVideo(selectedPhoto) ? (
                <video
                  src={selectedPhoto.url}
                  className="max-w-full max-h-[50vh] md:max-h-[70vh] object-contain rounded-lg shadow-2xl"
                  controls
                  autoPlay
                  playsInline
                />
              ) : (
                <img
                  src={selectedPhoto.url}
                  alt=""
                  className="max-w-full max-h-[50vh] md:max-h-[70vh] object-contain rounded-lg shadow-2xl"
                />
              )}
            </motion.div>

            {/* 상단 컨트롤 영역 - safe area 고려 */}
            <div className="absolute top-0 left-0 right-0 pt-10 md:pt-6 px-3 md:px-6 pb-3 z-30 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
              <div className="flex items-center justify-between gap-2">
                {/* 왼쪽: 업로더 정보 */}
                <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                  {(() => {
                    const uploader = getProfile(selectedPhoto.uploaded_by);
                    const cat = CATEGORIES.find(c => c.id === (selectedPhoto.category || 'daily'));
                    return (
                      <>
                        {uploader && (
                          <div
                            className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-bold text-xs md:text-sm ring-2 ring-white/30 flex-shrink-0"
                            style={{ backgroundColor: uploader.color }}
                          >
                            {uploader.display_name.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-white font-medium text-xs md:text-sm truncate">{uploader?.display_name}</p>
                          <p className="text-gray-400 text-[10px] md:text-xs truncate">
                            {cat?.icon} {cat?.label}
                            {selectedPhoto.trip_name && ` • ${selectedPhoto.trip_name}`}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* 오른쪽: 액션 버튼들 */}
                <div className="flex items-center gap-1.5 md:gap-2 flex-shrink-0">
                  {selectedPhoto.uploaded_by === profile?.id && (
                    <button
                      onClick={() => handleDelete(selectedPhoto)}
                      className="px-3 md:px-4 py-1.5 md:py-2.5 bg-red-500/90 hover:bg-red-500 text-white rounded-full text-xs md:text-sm font-medium transition-colors"
                    >
                      삭제
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedPhoto(null);
                      setViewingCategory(null);
                      setViewingTrip(null);
                    }}
                    className="w-9 h-9 md:w-11 md:h-11 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center transition-colors"
                  >
                    <svg className="w-5 h-5 md:w-6 md:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* 네비게이션 - 모바일에서 작게 */}
            <button
              onClick={() => navigatePhoto('prev')}
              className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 w-10 h-10 md:w-14 md:h-14 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-20"
            >
              <svg className="w-5 h-5 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={() => navigatePhoto('next')}
              className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 w-10 h-10 md:w-14 md:h-14 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-20"
            >
              <svg className="w-5 h-5 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>

            {/* 하단 썸네일 - 모바일 최적화 */}
            <div className="absolute bottom-2 md:bottom-6 left-0 right-0 z-20 pb-safe-area-inset-bottom">
              <div className="flex justify-center gap-1.5 md:gap-2 px-3 md:px-6 overflow-x-auto pb-1">
                {(viewingTrip
                  ? photos.filter(p => p.trip_name === viewingTrip)
                  : viewingCategory
                    ? getPhotosByCategory(viewingCategory)
                    : photos
                ).slice(0, 6).map((photo, index) => (
                  <motion.button
                    key={photo.id}
                    onClick={() => {
                      setSelectedPhoto(photo);
                      setPhotoIndex(index);
                    }}
                    whileTap={{ scale: 0.95 }}
                    className={`w-11 h-11 md:w-14 md:h-14 rounded-lg overflow-hidden flex-shrink-0 transition-all relative ${
                      selectedPhoto.id === photo.id ? 'ring-2 ring-white scale-105' : 'opacity-50'
                    }`}
                  >
                    {isVideo(photo) ? (
                      <>
                        <video src={photo.url} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </>
                    ) : (
                      <img src={photo.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* 키보드 힌트 - 모바일에서 숨김 */}
            <div className="hidden md:block absolute bottom-20 left-1/2 -translate-x-1/2 text-gray-400 text-xs z-20">
              ← → 키로 이동 • ESC로 닫기
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 슬라이드쇼 */}
      <PhotoSlideshow
        photos={slideshowCategory ? getPhotosByCategory(slideshowCategory) : photos}
        isOpen={isSlideshowOpen}
        onClose={() => {
          setIsSlideshowOpen(false);
          setSlideshowCategory(null);
        }}
      />

      {/* 모바일 플로팅 업로드 버튼 - 더 눈에 띄게 */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.5 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => openUploadModal()}
        className="fixed right-4 bottom-24 md:hidden w-16 h-16 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full shadow-2xl flex flex-col items-center justify-center z-40 border-4 border-white"
        style={{ boxShadow: '0 8px 30px rgba(245, 158, 11, 0.5)' }}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
        <span className="text-[9px] font-bold mt-0.5">사진</span>
      </motion.button>
    </div>
  );
}
