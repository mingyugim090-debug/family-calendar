'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';

interface Photo {
  id: string;
  url: string;
  caption: string | null;
  category: string;
  trip_name: string | null;
  created_at: string;
  uploaded_by: string;
}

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
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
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

  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: containerRef });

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
    const trips = new Map<string, Photo[]>();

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
    const validFiles = files.filter((f) => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024);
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

  const handleDelete = async (photo: Photo) => {
    if (!confirm('이 사진을 삭제하시겠습니까?')) return;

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

  const travelTrips = getTravelTrips();

  return (
    <div className="min-h-screen bg-black text-white -m-4 md:-m-6">
      {/* 프로그레스 바 */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 z-50 origin-left"
        style={{ scaleX: scrollYProgress }}
      />

      <div ref={containerRef} className="h-screen overflow-y-auto snap-y snap-mandatory">
        {/* 히어로 섹션 */}
        <section className="h-screen snap-start relative flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black z-10" />
            {photos.length > 0 && (
              <motion.img
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse' }}
                src={photos[0]?.url}
                alt=""
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="relative z-20 text-center px-6">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.3 }}
            >
              <h1 className="text-6xl md:text-8xl font-bold tracking-tighter mb-4">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-gray-400">
                  Family
                </span>
                <br />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400">
                  Gallery
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-gray-400 mt-6 font-light">
                우리 가족의 소중한 순간들
              </p>
              <div className="flex items-center justify-center gap-8 mt-10 text-gray-500">
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">{photos.length}</div>
                  <div className="text-sm">PHOTOS</div>
                </div>
                <div className="w-px h-12 bg-gray-700" />
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">{travelTrips.size}</div>
                  <div className="text-sm">TRIPS</div>
                </div>
                <div className="w-px h-12 bg-gray-700" />
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">{profiles.length}</div>
                  <div className="text-sm">MEMBERS</div>
                </div>
              </div>
            </motion.div>

            {/* 스크롤 인디케이터 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="absolute bottom-12 left-1/2 -translate-x-1/2"
            >
              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="flex flex-col items-center gap-2"
              >
                <span className="text-gray-500 text-sm tracking-widest">SCROLL</span>
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </motion.div>
            </motion.div>
          </div>

          {/* 업로드 버튼 */}
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1 }}
            onClick={() => openUploadModal()}
            className="absolute top-6 right-6 z-30 px-6 py-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full text-white font-medium hover:bg-white/20 transition-all flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            업로드
          </motion.button>
        </section>

        {/* 여행 섹션 */}
        <section className="min-h-screen snap-start relative py-20">
          <div className="absolute inset-0 bg-gradient-to-b from-black via-blue-950/30 to-black" />

          <div className="relative z-10 max-w-7xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="mb-16"
            >
              <div className="flex items-center gap-4 mb-4">
                <span className="text-5xl">✈️</span>
                <div>
                  <h2 className="text-5xl md:text-7xl font-bold tracking-tight">여행</h2>
                  <p className="text-gray-500 text-lg mt-2">TRAVEL MEMORIES</p>
                </div>
              </div>
              <div className="h-1 w-32 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full mt-6" />
            </motion.div>

            {travelTrips.size === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                onClick={() => openUploadModal('travel')}
                className="aspect-video max-w-2xl mx-auto rounded-3xl border border-white/10 bg-white/5 backdrop-blur flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-all"
              >
                <div className="text-6xl mb-4">✈️</div>
                <p className="text-gray-400 text-xl">첫 번째 여행 사진을 추가해보세요</p>
                <p className="text-gray-600 mt-2">클릭하여 업로드</p>
              </motion.div>
            ) : (
              <div className="space-y-20">
                {Array.from(travelTrips.entries()).map(([tripName, tripPhotos], tripIndex) => (
                  <motion.div
                    key={tripName}
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    transition={{ delay: tripIndex * 0.1 }}
                  >
                    {/* 여행 제목 */}
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-2xl">
                          {TRAVEL_PRESETS.find(p => tripName.includes(p.name))?.icon || '🌍'}
                        </div>
                        <div>
                          <h3 className="text-3xl font-bold">{tripName}</h3>
                          <p className="text-gray-500">{tripPhotos.length}장의 추억</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setViewingCategory('travel');
                          setViewingTrip(tripName);
                          setSelectedPhoto(tripPhotos[0]);
                          setPhotoIndex(0);
                        }}
                        className="px-5 py-2 border border-white/20 rounded-full text-sm hover:bg-white/10 transition-all"
                      >
                        전체보기
                      </button>
                    </div>

                    {/* 여행 사진 그리드 */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                            className={`relative overflow-hidden rounded-2xl cursor-pointer group ${
                              isFeature ? 'col-span-2 row-span-2 aspect-square' : 'aspect-square'
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt=""
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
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
                          className="aspect-square rounded-2xl bg-gradient-to-br from-blue-600/30 to-cyan-600/30 backdrop-blur flex flex-col items-center justify-center cursor-pointer border border-white/10 hover:border-white/30 transition-all"
                        >
                          <span className="text-4xl font-bold">+{tripPhotos.length - 4}</span>
                          <span className="text-gray-400 text-sm mt-1">더보기</span>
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
              className="mt-16 w-full py-8 border border-dashed border-white/20 rounded-3xl text-gray-500 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all flex items-center justify-center gap-3"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              새로운 여행 추가
            </motion.button>
          </div>
        </section>

        {/* 스튜디오 섹션 */}
        <section className="min-h-screen snap-start relative py-20">
          <div className="absolute inset-0 bg-gradient-to-b from-black via-purple-950/30 to-black" />

          <div className="relative z-10 max-w-7xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="mb-16"
            >
              <div className="flex items-center gap-4 mb-4">
                <span className="text-5xl">📸</span>
                <div>
                  <h2 className="text-5xl md:text-7xl font-bold tracking-tight">스튜디오</h2>
                  <p className="text-gray-500 text-lg mt-2">STUDIO PORTRAITS</p>
                </div>
              </div>
              <div className="h-1 w-32 bg-gradient-to-r from-purple-500 to-pink-400 rounded-full mt-6" />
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
                    className="aspect-video max-w-2xl mx-auto rounded-3xl border border-white/10 bg-white/5 backdrop-blur flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-all"
                  >
                    <div className="text-6xl mb-4">📸</div>
                    <p className="text-gray-400 text-xl">스튜디오 사진을 추가해보세요</p>
                    <p className="text-gray-600 mt-2">클릭하여 업로드</p>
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
                        <div className={`${isFeature ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}>
                          <img
                            src={photo.url}
                            alt=""
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>

                        {/* 오버레이 */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60" />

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
                      className="aspect-[3/4] rounded-3xl bg-gradient-to-br from-purple-600/30 to-pink-600/30 backdrop-blur flex flex-col items-center justify-center cursor-pointer border border-white/10 hover:border-white/30 transition-all"
                    >
                      <span className="text-5xl font-bold">+{studioPhotos.length - 6}</span>
                      <span className="text-gray-400 mt-2">더보기</span>
                    </motion.div>
                  )}

                  {/* 추가 버튼 */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => openUploadModal('studio')}
                    className="aspect-[3/4] rounded-3xl border border-dashed border-white/20 hover:border-white/40 hover:bg-white/5 flex flex-col items-center justify-center cursor-pointer transition-all"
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
        <section className="min-h-screen snap-start relative py-20">
          <div className="absolute inset-0 bg-gradient-to-b from-black via-orange-950/20 to-black" />

          <div className="relative z-10 max-w-7xl mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="mb-16"
            >
              <div className="flex items-center gap-4 mb-4">
                <span className="text-5xl">🏠</span>
                <div>
                  <h2 className="text-5xl md:text-7xl font-bold tracking-tight">일상</h2>
                  <p className="text-gray-500 text-lg mt-2">DAILY MOMENTS</p>
                </div>
              </div>
              <div className="h-1 w-32 bg-gradient-to-r from-amber-500 to-orange-400 rounded-full mt-6" />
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
                    className="aspect-video max-w-2xl mx-auto rounded-3xl border border-white/10 bg-white/5 backdrop-blur flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-all"
                  >
                    <div className="text-6xl mb-4">🏠</div>
                    <p className="text-gray-400 text-xl">일상 사진을 추가해보세요</p>
                    <p className="text-gray-600 mt-2">클릭하여 업로드</p>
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
                        <img
                          src={photo.url}
                          alt=""
                          className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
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
                    className="aspect-square rounded-2xl border border-dashed border-white/20 hover:border-white/40 hover:bg-white/5 flex flex-col items-center justify-center cursor-pointer transition-all break-inside-avoid"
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
        <footer className="py-20 text-center">
          <p className="text-gray-600">© 2024 {family?.name || "Family"} Gallery</p>
        </footer>
      </div>

      {/* 업로드 모달 */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUploadModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-xl bg-gray-900 rounded-3xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[90vh] border border-white/10"
            >
              {/* 모달 헤더 */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
                <div>
                  <h2 className="text-xl font-bold text-white">사진 업로드</h2>
                  <p className="text-gray-500 text-sm mt-0.5">소중한 순간을 갤러리에 추가해요</p>
                </div>
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
                >
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 모달 내용 */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* 카테고리 선택 */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-3">카테고리</label>
                  <div className="grid grid-cols-3 gap-3">
                    {CATEGORIES.map((cat) => (
                      <motion.button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setUploadCategory(cat.id);
                          if (cat.id !== 'travel') {
                            setUploadTripName('');
                            setShowTripInput(false);
                          }
                        }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 rounded-2xl border-2 transition-all ${
                          uploadCategory === cat.id
                            ? 'border-white/50 bg-white/10'
                            : 'border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-xl mx-auto mb-2`}>
                          {cat.icon}
                        </div>
                        <span className={`text-sm font-medium ${
                          uploadCategory === cat.id ? 'text-white' : 'text-gray-400'
                        }`}>
                          {cat.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* 여행 선택 (여행 카테고리일 때만) */}
                {uploadCategory === 'travel' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-semibold text-gray-300 mb-3">어떤 여행인가요?</label>

                    {/* 기존 여행 목록 */}
                    {travelTrips.size > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {Array.from(travelTrips.keys()).map((trip) => (
                          <button
                            key={trip}
                            type="button"
                            onClick={() => {
                              setUploadTripName(trip);
                              setShowTripInput(false);
                            }}
                            className={`px-4 py-2 rounded-full text-sm transition-all ${
                              uploadTripName === trip
                                ? 'bg-blue-500 text-white'
                                : 'bg-white/10 text-gray-400 hover:bg-white/20'
                            }`}
                          >
                            {TRAVEL_PRESETS.find(p => trip.includes(p.name))?.icon || '🌍'} {trip}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 프리셋 */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {TRAVEL_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setUploadTripName(preset.name);
                            setShowTripInput(true);
                          }}
                          className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                            uploadTripName.includes(preset.name)
                              ? 'bg-blue-500/30 text-blue-300 border border-blue-500/50'
                              : 'bg-white/5 text-gray-500 hover:bg-white/10'
                          }`}
                        >
                          {preset.icon} {preset.name}
                        </button>
                      ))}
                    </div>

                    {/* 직접 입력 */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={uploadTripName}
                        onChange={(e) => setUploadTripName(e.target.value)}
                        placeholder="예: 제주도 가족여행 2024"
                        className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-white/30"
                      />
                    </div>
                  </motion.div>
                )}

                {/* 파일 선택 */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-3">사진 선택</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {uploadPreviews.length === 0 ? (
                    <motion.div
                      whileHover={{ scale: 1.01 }}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-white/20 hover:border-white/40 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-white/5 hover:bg-white/10"
                    >
                      <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-white font-medium">클릭하여 사진 선택</p>
                      <p className="text-gray-500 text-sm mt-1">최대 10MB</p>
                    </motion.div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-4 gap-2">
                        {uploadPreviews.map((preview, index) => (
                          <div key={index} className="relative aspect-square rounded-xl overflow-hidden">
                            <img src={preview} alt="" className="w-full h-full object-cover" />
                            <button
                              onClick={() => {
                                setUploadFiles((prev) => prev.filter((_, i) => i !== index));
                                setUploadPreviews((prev) => prev.filter((_, i) => i !== index));
                              }}
                              className="absolute top-1 right-1 w-6 h-6 bg-black/70 hover:bg-red-500 rounded-full flex items-center justify-center transition-colors"
                            >
                              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))}
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square rounded-xl border-2 border-dashed border-white/20 hover:border-white/40 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </motion.div>
                      </div>
                      <p className="text-gray-400 text-sm text-center">{uploadFiles.length}장 선택됨</p>
                    </div>
                  )}
                </div>
              </div>

              {/* 모달 푸터 */}
              <div className="px-6 py-4 border-t border-white/10 bg-black/50">
                <motion.button
                  onClick={handleUpload}
                  disabled={isUploading || uploadFiles.length === 0}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-2xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      />
                      업로드 중...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      {uploadFiles.length}장 업로드
                    </>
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
            className="fixed inset-0 bg-black z-50 flex items-center justify-center"
          >
            {/* 배경 블러 이미지 */}
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={selectedPhoto.url}
                alt=""
                className="w-full h-full object-cover blur-3xl opacity-30 scale-110"
              />
            </div>

            {/* 메인 이미지 */}
            <motion.div
              key={selectedPhoto.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 25 }}
              className="relative z-10 max-w-[90vw] max-h-[85vh]"
            >
              <img
                src={selectedPhoto.url}
                alt=""
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              />
            </motion.div>

            {/* 상단 바 */}
            <div className="absolute top-0 left-0 right-0 p-6 flex items-center justify-between z-20">
              <div className="flex items-center gap-4">
                {(() => {
                  const uploader = getProfile(selectedPhoto.uploaded_by);
                  const cat = CATEGORIES.find(c => c.id === (selectedPhoto.category || 'daily'));
                  return (
                    <>
                      {uploader && (
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ring-2 ring-white/30"
                          style={{ backgroundColor: uploader.color }}
                        >
                          {uploader.display_name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-white font-medium text-lg">{uploader?.display_name}</p>
                        <p className="text-gray-400 text-sm flex items-center gap-2">
                          <span>{cat?.icon} {cat?.label}</span>
                          {selectedPhoto.trip_name && <span>• {selectedPhoto.trip_name}</span>}
                          <span>• {format(new Date(selectedPhoto.created_at), 'yyyy년 M월 d일', { locale: ko })}</span>
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="flex items-center gap-3">
                {selectedPhoto.uploaded_by === profile?.id && (
                  <button
                    onClick={() => handleDelete(selectedPhoto)}
                    className="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-full text-sm transition-colors"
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
                  className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* 네비게이션 */}
            <button
              onClick={() => navigatePhoto('prev')}
              className="absolute left-6 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-20"
            >
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={() => navigatePhoto('next')}
              className="absolute right-6 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors z-20"
            >
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>

            {/* 하단 썸네일 */}
            <div className="absolute bottom-6 left-0 right-0 z-20">
              <div className="flex justify-center gap-2 px-6 overflow-x-auto pb-2">
                {(viewingTrip
                  ? photos.filter(p => p.trip_name === viewingTrip)
                  : viewingCategory
                    ? getPhotosByCategory(viewingCategory)
                    : photos
                ).slice(0, 10).map((photo, index) => (
                  <motion.button
                    key={photo.id}
                    onClick={() => {
                      setSelectedPhoto(photo);
                      setPhotoIndex(index);
                    }}
                    whileHover={{ scale: 1.1 }}
                    className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 transition-all ${
                      selectedPhoto.id === photo.id ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'
                    }`}
                  >
                    <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  </motion.button>
                ))}
              </div>
            </div>

            {/* 키보드 힌트 */}
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2 text-gray-500 text-sm z-20">
              ← → 키로 이동 • ESC로 닫기
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
