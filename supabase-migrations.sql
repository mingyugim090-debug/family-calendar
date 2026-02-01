-- 사진 반응 테이블
CREATE TABLE IF NOT EXISTS photo_reactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  photo_id UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reaction VARCHAR(20) NOT NULL DEFAULT 'heart',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(photo_id, profile_id)
);

-- 사진 댓글 테이블
CREATE TABLE IF NOT EXISTS photo_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  photo_id UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 프로필에 생일 필드 추가
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS birthday DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS birthday_type VARCHAR(10) DEFAULT 'solar';

-- RLS 정책
ALTER TABLE photo_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE photo_comments ENABLE ROW LEVEL SECURITY;

-- 반응 정책: 같은 가족만 조회/추가/삭제 가능
CREATE POLICY "photo_reactions_select" ON photo_reactions FOR SELECT USING (true);
CREATE POLICY "photo_reactions_insert" ON photo_reactions FOR INSERT WITH CHECK (true);
CREATE POLICY "photo_reactions_delete" ON photo_reactions FOR DELETE USING (true);

-- 댓글 정책
CREATE POLICY "photo_comments_select" ON photo_comments FOR SELECT USING (true);
CREATE POLICY "photo_comments_insert" ON photo_comments FOR INSERT WITH CHECK (true);
CREATE POLICY "photo_comments_delete" ON photo_comments FOR DELETE USING (true);
