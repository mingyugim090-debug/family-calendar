# 우리가족 캘린더 - CLAUDE.md

## 프로젝트 개요

가족 4명(부모 2명 + 자녀 2명)이 함께 사용하는 공유 캘린더 및 가족 앨범 웹서비스

### 핵심 가치
- **간편함**: 복잡한 회원가입 없이 초대 링크로 바로 참여
- **연결**: 가족 일정을 한눈에, 소중한 순간을 함께 공유
- **아름다움**: 화려하고 감성적인 UI로 사용하는 즐거움

### 타겟 사용자
- 부모님 (40-50대): 직관적인 UI, 큰 터치 영역
- 자녀 (10-20대): 트렌디한 디자인, 빠른 인터랙션

---

## 기술 스택

| 영역 | 기술 | 버전 | 선택 이유 |
|------|------|------|----------|
| Frontend | Next.js (App Router) | 14.x | SSR, 빠른 초기 로딩, Vercel 최적화 |
| Styling | Tailwind CSS | 3.x | 빠른 개발, 반응형 용이 |
| Animation | Framer Motion | 10.x | 부드러운 애니메이션, 화려한 UX |
| State | Zustand | 4.x | 간단한 전역 상태 관리 |
| Backend | Next.js API Routes | - | 서버리스, 프론트와 통합 |
| Database | Supabase (PostgreSQL) | - | 무료 티어, 실시간 구독, Storage |
| Auth | Supabase Auth + 카카오 | - | 소셜 로그인, 간편 인증 |
| 알림 | 카카오톡 메시지 API | - | 가족 친화적, 한국 사용자 |
| 배포 | Vercel + Supabase | - | 무료, 자동 배포 |

---

## 폴더 구조

```
family-calendar/
├── CLAUDE.md                 # 이 파일
├── README.md                 # 프로젝트 설명, 실행 방법
├── .env.local                # 환경변수 (커밋 금지)
├── .env.example              # 환경변수 템플릿
│
├── public/
│   ├── fonts/               # 커스텀 폰트
│   └── images/              # 정적 이미지
│
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── layout.tsx       # 루트 레이아웃
│   │   ├── page.tsx         # 랜딩 페이지
│   │   ├── globals.css      # 전역 스타일
│   │   │
│   │   ├── (auth)/          # 인증 관련 (그룹)
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   └── invite/[code]/
│   │   │
│   │   ├── (main)/          # 메인 앱 (인증 필요)
│   │   │   ├── layout.tsx   # 사이드바/네비게이션
│   │   │   ├── calendar/    # 캘린더 페이지
│   │   │   ├── gallery/     # 가족 앨범 페이지
│   │   │   ├── settings/    # 설정 페이지
│   │   │   └── profile/     # 프로필 페이지
│   │   │
│   │   └── api/             # API Routes
│   │       ├── auth/        # 인증 관련
│   │       ├── events/      # 일정 CRUD
│   │       ├── photos/      # 사진 CRUD
│   │       └── kakao/       # 카카오 알림
│   │
│   ├── components/
│   │   ├── ui/              # 재사용 UI 컴포넌트
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   └── Toast.tsx
│   │   │
│   │   ├── calendar/        # 캘린더 전용
│   │   │   ├── CalendarGrid.tsx
│   │   │   ├── CalendarHeader.tsx
│   │   │   ├── DayCell.tsx
│   │   │   ├── EventBadge.tsx
│   │   │   └── EventModal.tsx
│   │   │
│   │   ├── gallery/         # 갤러리 전용
│   │   │   ├── PhotoGrid.tsx
│   │   │   ├── PhotoCard.tsx
│   │   │   ├── PhotoViewer.tsx
│   │   │   └── UploadModal.tsx
│   │   │
│   │   └── layout/          # 레이아웃 컴포넌트
│   │       ├── Navbar.tsx
│   │       ├── BottomNav.tsx    # 모바일 하단 네비게이션
│   │       └── Sidebar.tsx
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        # 브라우저 클라이언트
│   │   │   ├── server.ts        # 서버 클라이언트
│   │   │   └── middleware.ts    # 인증 미들웨어
│   │   │
│   │   ├── kakao/
│   │   │   ├── auth.ts          # 카카오 로그인
│   │   │   └── message.ts       # 카카오톡 메시지
│   │   │
│   │   └── utils/
│   │       ├── date.ts          # 날짜 유틸 (date-fns)
│   │       ├── cn.ts            # className 병합
│   │       └── validation.ts    # 입력 검증
│   │
│   ├── hooks/
│   │   ├── useAuth.ts           # 인증 상태
│   │   ├── useFamily.ts         # 가족 데이터
│   │   ├── useEvents.ts         # 일정 데이터
│   │   ├── usePhotos.ts         # 사진 데이터
│   │   └── useMediaQuery.ts     # 반응형 감지
│   │
│   ├── stores/
│   │   ├── authStore.ts         # 인증 상태
│   │   └── uiStore.ts           # UI 상태 (모달, 토스트)
│   │
│   └── types/
│       ├── database.ts          # Supabase 생성 타입
│       ├── event.ts             # 일정 관련 타입
│       ├── photo.ts             # 사진 관련 타입
│       └── user.ts              # 사용자 관련 타입
│
├── supabase/
│   └── migrations/              # DB 마이그레이션 SQL
│
└── tailwind.config.ts           # Tailwind 설정
```

---

## 데이터베이스 스키마

### ERD 개요
```
families (가족 그룹)
    ├── profiles (가족 구성원) 
    ├── events (일정)
    └── photos (사진)
```

### 테이블 정의

```sql
-- 1. families: 가족 그룹
CREATE TABLE families (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,              -- "정호's Family"
    invite_code VARCHAR(8) UNIQUE NOT NULL, -- 초대 코드 : 3798
    cover_image_url TEXT,                   -- 가족 대표 이미지 (추후 이미지 추가 예정)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. profiles: 가족 구성원 (Supabase Auth 연동)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    family_id UUID REFERENCES families(id) ON DELETE SET NULL,
    display_name VARCHAR(30) NOT NULL,      -- 표시 이름 ("정호", "영미", "인서" , "민재")
    avatar_url TEXT,                        -- 프로필 이미지(추후 추가 예정)
    color VARCHAR(7) NOT NULL DEFAULT '#6366F1', -- 캘린더 색상 (HEX)
    role VARCHAR(10) DEFAULT 'member',      -- 'admin' | 'member'
    kakao_id VARCHAR(50),                   -- 카카오 알림용 ID
    notify_enabled BOOLEAN DEFAULT TRUE,    -- 알림 수신 여부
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
    location VARCHAR(200),                  -- 장소 (선택)
    color VARCHAR(7),                       -- 이벤트 고유 색상 (없으면 생성자 색상)
    notify_before INTEGER DEFAULT 30,       -- 알림 (분 단위, NULL이면 알림 없음)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. photos: 가족 사진
CREATE TABLE photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,                -- Supabase Storage URL
    thumbnail_url TEXT,                     -- 썸네일 URL
    caption VARCHAR(200),                   -- 사진 설명
    taken_at DATE,                          -- 촬영 날짜
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. RLS (Row Level Security) 정책
-- 같은 가족만 데이터 접근 가능

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- profiles: 본인 또는 같은 가족 조회 가능
CREATE POLICY "profiles_select" ON profiles FOR SELECT
    USING (
        id = auth.uid() OR 
        family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
    );

-- events: 같은 가족만 CRUD
CREATE POLICY "events_family_access" ON events FOR ALL
    USING (family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid()));

-- photos: 같은 가족만 CRUD
CREATE POLICY "photos_family_access" ON photos FOR ALL
    USING (family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid()));
```

---

## 핵심 기능 명세

### 1. 인증 플로우

```
[신규 사용자 - 가족 생성]
1. 카카오 로그인 클릭
2. 카카오 인증 완료 → Supabase Auth 계정 생성
3. "새 가족 만들기" 선택
4. 가족 이름 입력 → families 생성 + profiles 연결
5. 초대 코드 표시 → 가족에게 공유

[기존 가족 참여]
1. 초대 링크 클릭 (/invite/[code])
2. 카카오 로그인
3. 초대 코드의 family_id에 profiles 연결
4. 캘린더로 이동
```

### 2. 캘린더 기능

```
[월간 뷰]
- 기본 뷰, 한 달 전체 그리드
- 각 날짜에 이벤트 점(dot) 또는 작은 바 표시
- 이벤트 색상 = 생성자의 프로필 색상

[일정 생성]
- 날짜 탭/클릭 → 모달 오픈
- 필드: 제목*, 시간, 종일여부, 장소, 메모, 알림설정
- 저장 시 가족 전원에게 카카오톡 알림 (옵션)

[일정 수정/삭제]
- 이벤트 탭 → 상세 모달
- 수정/삭제 버튼 (본인 생성 또는 admin만)

[실시간 동기화]
- Supabase Realtime 구독
- 다른 가족이 일정 추가/수정 시 즉시 반영
```

### 3. 가족 앨범 (Gallery) (추후 추가 예정. 기본 구조,틀만 개발)

```
[사진 그리드]
- Pinterest 스타일 Masonry 레이아웃
- 무한 스크롤
- 날짜별 그룹핑 옵션

[사진 업로드]
- 드래그 앤 드롭 또는 파일 선택
- 다중 업로드 지원
- 업로드 중 프로그레스 표시
- Supabase Storage에 저장 (자동 리사이즈)

[사진 뷰어]
- 탭하면 전체화면 뷰어
- 좌우 스와이프로 이동
- 확대/축소 제스처
- 다운로드 버튼
```

### 4. 카카오톡 알림

```
[알림 종류]
1. 일정 등록 알림: "아빠가 새 일정을 등록했어요: 가족 외식"
2. 일정 리마인더: "내일 오후 3시 '병원 예약'이 있어요"
3. 사진 업로드 알림: "엄마가 새 사진 3장을 올렸어요"

[구현 방식]
- 카카오톡 메시지 API (나에게 보내기 / 친구에게 보내기)
- Supabase Edge Functions 또는 Next.js API Route에서 호출
```

---

## 디자인 가이드라인

### 컬러 팔레트

```css
/* Primary - 따뜻한 코랄/피치 계열 */
--primary-50: #FFF5F5;
--primary-100: #FED7D7;
--primary-500: #F56565;  /* 메인 */
--primary-600: #E53E3E;

/* Secondary - 부드러운 퍼플 */
--secondary-500: #9F7AEA;

/* Accent - 민트/청록 */
--accent-500: #38B2AC;

/* Neutral */
--gray-50: #F7FAFC;
--gray-100: #EDF2F7;
--gray-800: #2D3748;
--gray-900: #1A202C;

/* 가족 구성원 기본 색상 */
--color-member-1: #F56565;  /* 빨강 */
--color-member-2: #4299E1;  /* 파랑 */
--color-member-3: #48BB78;  /* 초록 */
--color-member-4: #ECC94B;  /* 노랑 */
```

### 타이포그래피

```css
/* 폰트 */
font-family: 'Pretendard', -apple-system, sans-serif;

/* 크기 (모바일 기준) */
--text-xs: 12px;
--text-sm: 14px;
--text-base: 16px;   /* 본문 기본 */
--text-lg: 18px;
--text-xl: 20px;
--text-2xl: 24px;    /* 페이지 타이틀 */
--text-3xl: 30px;    /* 히어로 */
```

### 디자인 원칙

1. **화려하지만 과하지 않게**
   - Framer Motion으로 부드러운 전환
   - 그라데이션 배경 활용
   - 마이크로 인터랙션 (버튼 호버, 카드 띄우기)

2. **모바일 퍼스트**
   - 터치 타겟 최소 44px
   - 하단 고정 네비게이션
   - 스와이프 제스처 지원

3. **감성적인 느낌**
   - 둥근 모서리 (rounded-2xl, rounded-3xl)
   - 부드러운 그림자 (shadow-lg, shadow-xl)
   - 이미지 중심 레이아웃

4. **접근성**
   - 충분한 색상 대비
   - 포커스 표시 명확
   - 로딩/에러 상태 표시

---

## 코딩 컨벤션

### 파일/폴더 네이밍
```
컴포넌트: PascalCase.tsx     (CalendarGrid.tsx)
훅: camelCase.ts             (useEvents.ts)
유틸: camelCase.ts           (formatDate.ts)
타입: camelCase.ts           (event.ts)
```

### 컴포넌트 구조
```tsx
// 1. imports
import { useState } from 'react';
import { motion } from 'framer-motion';

// 2. types
interface EventCardProps {
  event: Event;
  onEdit: (id: string) => void;
}

// 3. component
export function EventCard({ event, onEdit }: EventCardProps) {
  // hooks
  const [isOpen, setIsOpen] = useState(false);
  
  // handlers
  const handleClick = () => {
    setIsOpen(true);
  };
  
  // render
  return (
    <motion.div 
      className="..."
      whileHover={{ scale: 1.02 }}
    >
      {/* content */}
    </motion.div>
  );
}
```

### API 응답 형식
```typescript
// 성공
{ 
  data: T, 
  error: null 
}

// 실패
{ 
  data: null, 
  error: { 
    code: string, 
    message: string 
  } 
}
```

### 에러 처리
```typescript
try {
  const result = await supabase.from('events').insert(data);
  if (result.error) throw result.error;
  return { data: result.data, error: null };
} catch (error) {
  console.error('Event creation failed:', error);
  return { 
    data: null, 
    error: { 
      code: 'CREATE_FAILED', 
      message: '일정을 저장하지 못했어요. 다시 시도해주세요.' 
    } 
  };
}
```

---

## 외부 서비스 설정

### Supabase
```
Project URL: [Supabase 대시보드에서 확인]
Anon Key: [Supabase 대시보드에서 확인]
Service Role Key: [서버에서만 사용, 절대 노출 금지]

Storage Bucket: 'photos' (public)
```

### 카카오 개발자
```
앱 키: [카카오 개발자 콘솔에서 확인]
Redirect URI: https://[도메인]/api/auth/callback/kakao

필요 권한:
- 카카오 로그인
- 카카오톡 메시지 (선택)
```

---

## 환경변수

```env
# .env.local (절대 커밋 금지)

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx
SUPABASE_SERVICE_ROLE_KEY=eyJxxx

# Kakao
NEXT_PUBLIC_KAKAO_CLIENT_ID=xxx
KAKAO_CLIENT_SECRET=xxx

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 작업 시 주의사항

### 필수 체크
- [ ] 모든 Supabase 쿼리에 에러 핸들링
- [ ] RLS 정책 우회하는 코드 금지
- [ ] 환경변수 하드코딩 금지
- [ ] 이미지 업로드 시 파일 크기/형식 검증
- [ ] 모바일 터치 영역 44px 이상

### 성능
- [ ] 이미지는 next/image 사용 (자동 최적화)
- [ ] 무한 스크롤은 페이지네이션 적용 (20개씩)
- [ ] Supabase 실시간 구독은 필요한 테이블만

### 금지 사항
- 인라인 스타일 (Tailwind 사용)
- any 타입 (명시적 타입 정의)
- console.log 프로덕션 코드에 남기기
- 주석 없는 복잡한 로직

---

## 개발 순서 (권장)

```
Phase 1: 기초 설정
├── 프로젝트 초기화 (Next.js, Tailwind, TypeScript)
├── Supabase 연결 및 DB 스키마 생성
├── 기본 레이아웃 (Navbar, BottomNav)
└── 라우팅 구조 설정

Phase 2: 인증
├── 카카오 로그인 연동
├── 회원가입 플로우 (가족 생성/참여)
├── 초대 코드 시스템
└── 인증 미들웨어

Phase 3: 캘린더
├── 월간 캘린더 UI
├── 일정 CRUD
├── 실시간 동기화
└── 일정 알림 (카카오톡)

Phase 4: 갤러리
├── 사진 업로드 (Supabase Storage)
├── 사진 그리드 UI
├── 사진 뷰어
└── 사진 알림

Phase 5: 마무리
├── 설정 페이지
├── 프로필 수정
├── 에러 처리 보강
├── 성능 최적화
└── 배포
```

---

## 참고 문서

- [Next.js App Router Docs](https://nextjs.org/docs/app)
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Framer Motion](https://www.framer.com/motion/)
- [카카오 로그인 API](https://developers.kakao.com/docs/latest/ko/kakaologin/common)
- [카카오톡 메시지 API](https://developers.kakao.com/docs/latest/ko/message/common)
