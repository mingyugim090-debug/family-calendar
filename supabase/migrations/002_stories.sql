-- =============================================
-- Stories Feature - Instagram-like Stories
-- =============================================

-- 1. stories: 스토리 (24시간 후 만료)
CREATE TABLE stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    media_url TEXT NOT NULL,
    media_type VARCHAR(10) DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    caption TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
);

-- 2. story_views: 스토리 조회 기록
CREATE TABLE story_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    viewed_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(story_id, profile_id)
);

-- 인덱스
CREATE INDEX idx_stories_family_id ON stories(family_id);
CREATE INDEX idx_stories_profile_id ON stories(profile_id);
CREATE INDEX idx_stories_expires_at ON stories(expires_at);
CREATE INDEX idx_story_views_story_id ON story_views(story_id);
CREATE INDEX idx_story_views_profile_id ON story_views(profile_id);

-- RLS
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_views ENABLE ROW LEVEL SECURITY;

-- 읽기 허용
CREATE POLICY "Allow public read stories" ON stories FOR SELECT USING (true);
CREATE POLICY "Allow public read story_views" ON story_views FOR SELECT USING (true);

-- 쓰기 허용
CREATE POLICY "Allow public insert stories" ON stories FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete stories" ON stories FOR DELETE USING (true);
CREATE POLICY "Allow public insert story_views" ON story_views FOR INSERT WITH CHECK (true);

-- 만료된 스토리 자동 삭제 함수 (선택적 - cron job으로 호출)
CREATE OR REPLACE FUNCTION delete_expired_stories()
RETURNS void AS $$
BEGIN
    DELETE FROM stories WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
