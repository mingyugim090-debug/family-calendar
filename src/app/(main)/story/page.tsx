'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/stores/authStore';
import { StoryCircle, StoryViewer, StoryUpload } from '@/components/stories';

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

export default function StoryPage() {
  const { family, profile } = useAuthStore();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [viewedStoryIds, setViewedStoryIds] = useState<Set<string>>(new Set());
  const [isStoryUploadOpen, setIsStoryUploadOpen] = useState(false);
  const [isStoryViewerOpen, setIsStoryViewerOpen] = useState(false);
  const [selectedStoryProfile, setSelectedStoryProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 프로필 및 스토리 가져오기
  const fetchData = useCallback(async () => {
    if (!family?.id || !profile?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();

      // 프로필 가져오기
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, color')
        .eq('family_id', family.id);

      if (profilesData) setProfiles(profilesData);

      // 만료되지 않은 스토리만 가져오기
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('family_id', family.id)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (!error && data) {
        setStories(data);

        // 내가 본 스토리 ID 가져오기
        const { data: viewsData } = await supabase
          .from('story_views')
          .select('story_id')
          .eq('profile_id', profile.id)
          .in('story_id', data.map(s => s.id));

        if (viewsData) {
          setViewedStoryIds(new Set(viewsData.map(v => v.story_id)));
        }
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [family?.id, profile?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 프로필별 스토리 그룹화
  const getStoriesByProfile = useCallback(() => {
    const grouped = new Map<string, Story[]>();

    stories.forEach(story => {
      if (!grouped.has(story.profile_id)) {
        grouped.set(story.profile_id, []);
      }
      grouped.get(story.profile_id)!.push(story);
    });

    return grouped;
  }, [stories]);

  // 프로필에 미확인 스토리가 있는지 확인
  const hasUnviewedStories = useCallback((profileId: string) => {
    const profileStories = stories.filter(s => s.profile_id === profileId);
    return profileStories.some(s => !viewedStoryIds.has(s.id));
  }, [stories, viewedStoryIds]);

  // 스토리 뷰어 열기
  const openStoryViewer = (profileData: Profile) => {
    setSelectedStoryProfile(profileData);
    setIsStoryViewerOpen(true);
  };

  const storiesByProfile = getStoriesByProfile();

  // 스토리가 있는 프로필들 (내 프로필 제외)
  const profilesWithStories = profiles.filter(
    p => p.id !== profile?.id && storiesByProfile.has(p.id)
  );

  // 스토리가 없는 프로필들 (내 프로필 제외)
  const profilesWithoutStories = profiles.filter(
    p => p.id !== profile?.id && !storiesByProfile.has(p.id)
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center -mx-4 md:-mx-6 -mt-4 md:-mt-0">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-pink-50/30 to-white -mx-4 md:-mx-6 -mt-4 md:-mt-0">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl md:text-4xl font-bold mb-2">스토리</h1>
          <p className="text-white/80 text-sm md:text-base">24시간 동안 가족과 일상을 공유하세요</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-8">
        {/* 내 스토리 섹션 */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">내 스토리</h2>
          <div className="flex gap-4">
            {profile && (
              <div className="flex flex-col items-center">
                <StoryCircle
                  profile={profile}
                  stories={storiesByProfile.get(profile.id) || []}
                  hasUnviewed={false}
                  onClick={() => {
                    const myStories = storiesByProfile.get(profile.id);
                    if (myStories && myStories.length > 0) {
                      openStoryViewer(profile);
                    }
                  }}
                  isAddButton
                  onAddClick={() => setIsStoryUploadOpen(true)}
                  currentProfileId={profile.id}
                />
              </div>
            )}

            {/* 내 스토리가 없을 때 안내 */}
            {profile && !storiesByProfile.has(profile.id) && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-800 font-medium text-sm">오늘의 순간을 공유해보세요</p>
                  <p className="text-gray-500 text-xs">스토리는 24시간 후 자동으로 사라집니다</p>
                </div>
              </motion.div>
            )}
          </div>
        </section>

        {/* 가족 스토리 섹션 */}
        {profilesWithStories.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-4">가족 스토리</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {profilesWithStories.map(p => {
                const profileStories = storiesByProfile.get(p.id) || [];
                const hasUnviewed = hasUnviewedStories(p.id);
                const latestStory = profileStories[0];

                return (
                  <motion.div
                    key={p.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => openStoryViewer(p)}
                    className="relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer group"
                  >
                    {/* 배경 이미지/비디오 */}
                    {latestStory.media_type === 'video' ? (
                      <video
                        src={latestStory.media_url}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={latestStory.media_url}
                        alt=""
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}

                    {/* 그라데이션 오버레이 */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    {/* 미확인 표시 */}
                    {hasUnviewed && (
                      <div className="absolute top-3 right-3">
                        <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse" />
                      </div>
                    )}

                    {/* 프로필 정보 */}
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ring-2 ${
                            hasUnviewed ? 'ring-purple-400' : 'ring-white/30'
                          }`}
                          style={{ backgroundColor: p.color }}
                        >
                          {p.display_name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-white font-medium text-sm">{p.display_name}</p>
                          <p className="text-white/70 text-xs">{profileStories.length}개의 스토리</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* 스토리가 없는 가족 */}
        {profilesWithoutStories.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-4">가족 구성원</h2>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {profilesWithoutStories.map(p => (
                <div key={p.id} className="flex flex-col items-center min-w-[64px]">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg ring-2 ring-gray-200"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.display_name.charAt(0)}
                  </div>
                  <span className="text-xs text-gray-500 mt-2 text-center truncate w-full">
                    {p.display_name}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 스토리가 하나도 없을 때 */}
        {stories.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 8l6 4-6 4V8z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">아직 스토리가 없어요</h3>
            <p className="text-gray-500 text-sm mb-6">첫 번째 스토리를 공유해보세요!</p>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsStoryUploadOpen(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-medium text-sm shadow-lg"
            >
              스토리 만들기
            </motion.button>
          </motion.div>
        )}
      </div>

      {/* 플로팅 업로드 버튼 */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsStoryUploadOpen(true)}
        className="fixed right-4 bottom-24 md:hidden w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full shadow-lg flex items-center justify-center z-40"
        style={{ boxShadow: '0 4px 20px rgba(168, 85, 247, 0.4)' }}
      >
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </motion.button>

      {/* 스토리 업로드 모달 */}
      {family && profile && (
        <StoryUpload
          isOpen={isStoryUploadOpen}
          onClose={() => setIsStoryUploadOpen(false)}
          familyId={family.id}
          profileId={profile.id}
          onUploaded={fetchData}
        />
      )}

      {/* 스토리 뷰어 */}
      {selectedStoryProfile && (
        <StoryViewer
          isOpen={isStoryViewerOpen}
          onClose={() => {
            setIsStoryViewerOpen(false);
            setSelectedStoryProfile(null);
            fetchData();
          }}
          stories={storiesByProfile.get(selectedStoryProfile.id) || []}
          profile={selectedStoryProfile}
          currentProfileId={profile?.id}
          allProfiles={profiles}
          onStoryViewed={(storyId) => {
            setViewedStoryIds(prev => new Set([...prev, storyId]));
          }}
        />
      )}
    </div>
  );
}
