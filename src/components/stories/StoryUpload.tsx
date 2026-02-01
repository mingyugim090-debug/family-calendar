'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';

interface StoryUploadProps {
  isOpen: boolean;
  onClose: () => void;
  familyId: string;
  profileId: string;
  onUploaded: () => void;
}

export function StoryUpload({
  isOpen,
  onClose,
  familyId,
  profileId,
  onUploaded,
}: StoryUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // 이미지: 10MB, 동영상: 50MB
    const isVideo = selectedFile.type.startsWith('video/');
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
      alert(isVideo ? '동영상은 50MB 이하만 가능합니다.' : '이미지는 10MB 이하만 가능합니다.');
      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    try {
      const supabase = createClient();
      const isVideo = file.type.startsWith('video/');
      const fileExt = file.name.split('.').pop();
      const fileName = `stories/${familyId}/${profileId}/${Date.now()}.${fileExt}`;

      // 파일 업로드
      const { error: uploadError } = await supabase.storage
        .from('photos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // URL 가져오기
      const { data: urlData } = supabase.storage.from('photos').getPublicUrl(fileName);

      // 스토리 저장
      const { error: insertError } = await supabase.from('stories').insert({
        family_id: familyId,
        profile_id: profileId,
        media_url: urlData.publicUrl,
        media_type: isVideo ? 'video' : 'image',
        caption: caption.trim() || null,
      });

      if (insertError) throw insertError;

      // 초기화 및 닫기
      setFile(null);
      setPreview(null);
      setCaption('');
      onUploaded();
      onClose();
    } catch (err) {
      console.error('Failed to upload story:', err);
      alert('업로드에 실패했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setCaption('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="w-full max-w-md mx-4 bg-zinc-900 rounded-2xl overflow-hidden"
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <button
              onClick={handleClose}
              className="text-white/60 hover:text-white text-sm font-medium"
            >
              취소
            </button>
            <h2 className="text-white font-semibold">새 스토리</h2>
            <button
              onClick={handleUpload}
              disabled={!file || isUploading}
              className="text-blue-500 hover:text-blue-400 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isUploading ? '업로드 중...' : '공유'}
            </button>
          </div>

          {/* 컨텐츠 */}
          <div className="p-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {!preview ? (
              <motion.div
                whileTap={{ scale: 0.98 }}
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[9/16] rounded-xl bg-zinc-800/50 border-2 border-dashed border-zinc-700 hover:border-zinc-500 flex flex-col items-center justify-center cursor-pointer transition-colors"
              >
                <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <p className="text-white font-medium">사진 또는 동영상 추가</p>
                <p className="text-zinc-500 text-sm mt-1">24시간 후 자동 삭제됩니다</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {/* 미리보기 */}
                <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-black">
                  {file?.type.startsWith('video/') ? (
                    <video
                      src={preview}
                      className="w-full h-full object-contain"
                      controls
                      playsInline
                    />
                  ) : (
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                  )}

                  {/* 변경 버튼 */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute top-3 right-3 px-3 py-1.5 bg-black/60 hover:bg-black/80 rounded-full text-white text-xs font-medium transition-colors"
                  >
                    변경
                  </button>
                </div>

                {/* 캡션 입력 */}
                <div>
                  <input
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="캡션 추가..."
                    maxLength={100}
                    className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
                  />
                  <p className="text-zinc-500 text-xs mt-1 text-right">{caption.length}/100</p>
                </div>
              </div>
            )}
          </div>

          {/* 안내 메시지 */}
          <div className="px-4 pb-4">
            <div className="flex items-center gap-2 p-3 bg-zinc-800/50 rounded-lg">
              <svg className="w-4 h-4 text-zinc-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-zinc-400 text-xs">스토리는 24시간 동안만 표시됩니다</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
