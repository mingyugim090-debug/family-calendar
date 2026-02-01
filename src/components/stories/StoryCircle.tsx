'use client';

import { motion } from 'framer-motion';

interface Story {
  id: string;
  profile_id: string;
  media_url: string;
  media_type: 'image' | 'video';
  created_at: string;
  expires_at: string;
  viewed?: boolean;
}

interface Profile {
  id: string;
  display_name: string;
  color: string;
}

interface StoryCircleProps {
  profile: Profile;
  stories: Story[];
  hasUnviewed: boolean;
  onClick: () => void;
  isAddButton?: boolean;
  onAddClick?: () => void;
  currentProfileId?: string;
}

export function StoryCircle({
  profile,
  stories,
  hasUnviewed,
  onClick,
  isAddButton,
  onAddClick,
  currentProfileId,
}: StoryCircleProps) {
  const isOwnStory = profile.id === currentProfileId;
  const hasStories = stories.length > 0;

  return (
    <div className="flex flex-col items-center gap-1 min-w-[64px] md:min-w-[76px]">
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={hasStories ? onClick : isOwnStory ? onAddClick : undefined}
        className="relative"
      >
        {/* 스토리 링 */}
        <div
          className={`w-16 h-16 md:w-[72px] md:h-[72px] rounded-full p-[3px] ${
            hasStories
              ? hasUnviewed
                ? 'bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600'
                : 'bg-gray-300'
              : 'bg-transparent'
          }`}
        >
          <div className="w-full h-full rounded-full bg-white p-[2px]">
            <div
              className="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-lg md:text-xl"
              style={{ backgroundColor: profile.color }}
            >
              {profile.display_name.charAt(0)}
            </div>
          </div>
        </div>

        {/* 추가 버튼 (본인 스토리이고 스토리가 없거나 추가 가능할 때) */}
        {isOwnStory && (
          <motion.div
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onAddClick?.();
            }}
            className="absolute -bottom-0.5 -right-0.5 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center border-2 border-white shadow-md cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </motion.div>
        )}
      </motion.button>

      {/* 이름 */}
      <span className={`text-[10px] md:text-xs text-center truncate w-full px-1 ${
        hasStories && hasUnviewed ? 'font-semibold text-gray-900' : 'text-gray-500'
      }`}>
        {isOwnStory ? '내 스토리' : profile.display_name}
      </span>
    </div>
  );
}
