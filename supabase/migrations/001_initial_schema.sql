-- =============================================
-- 정호's Family 캘린더 - 초기 스키마
-- =============================================

-- 1. families: 가족 그룹
CREATE TABLE families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    invite_code VARCHAR(8) UNIQUE NOT NULL,
    cover_image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. profiles: 가족 구성원
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID REFERENCES families(id) ON DELETE SET NULL,
    display_name VARCHAR(30) NOT NULL,
    avatar_url TEXT,
    color VARCHAR(7) NOT NULL DEFAULT '#FF6B6B',
    role VARCHAR(10) DEFAULT 'member',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. events: 캘린더 일정
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    is_all_day BOOLEAN DEFAULT FALSE,
    location VARCHAR(200),
    color VARCHAR(7),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. photos: 가족 사진 (추후 사용)
CREATE TABLE photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    caption VARCHAR(200),
    taken_at DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 초기 데이터: 정호's Family
-- =============================================

-- 가족 생성 (초대 코드: 3798)
INSERT INTO families (name, invite_code)
VALUES ('정호''s Family', '3798');

-- 가족 구성원 추가
INSERT INTO profiles (family_id, display_name, color, role)
SELECT
    id,
    '정호',
    '#FF6B6B',
    'admin'
FROM families WHERE invite_code = '3798';

INSERT INTO profiles (family_id, display_name, color, role)
SELECT
    id,
    '영미',
    '#4DABF7',
    'member'
FROM families WHERE invite_code = '3798';

INSERT INTO profiles (family_id, display_name, color, role)
SELECT
    id,
    '인서',
    '#51CF66',
    'member'
FROM families WHERE invite_code = '3798';

INSERT INTO profiles (family_id, display_name, color, role)
SELECT
    id,
    '민재',
    '#FFD43B',
    'member'
FROM families WHERE invite_code = '3798';

-- =============================================
-- RLS (Row Level Security) - 모든 사용자 읽기 허용 (간편 인증용)
-- =============================================

ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- 모든 테이블 읽기 허용 (anon 키로 접근 가능)
CREATE POLICY "Allow public read families" ON families FOR SELECT USING (true);
CREATE POLICY "Allow public read profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Allow public read events" ON events FOR SELECT USING (true);
CREATE POLICY "Allow public read photos" ON photos FOR SELECT USING (true);

-- 쓰기도 허용 (간편 인증이므로)
CREATE POLICY "Allow public insert profiles" ON profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update profiles" ON profiles FOR UPDATE USING (true);
CREATE POLICY "Allow public insert events" ON events FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update events" ON events FOR UPDATE USING (true);
CREATE POLICY "Allow public delete events" ON events FOR DELETE USING (true);
CREATE POLICY "Allow public insert photos" ON photos FOR INSERT WITH CHECK (true);
