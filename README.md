# Family Calendar

가족 구성원이 함께 사용하는 공유 캘린더 & 앨범 웹서비스입니다.

초대 코드 하나로 가족을 연결하고, 일정을 공유하고, 소중한 순간을 함께 기록합니다.

## 주요 기능

- **공유 캘린더** - 가족 일정을 한눈에 확인, 구성원별 색상으로 구분
- **가족 앨범** - 사진 업로드 및 카테고리별 정리
- **스토리** - 가족의 일상을 타임라인으로 공유
- **실시간 동기화** - 누군가 일정을 추가하면 즉시 반영
- **카카오 로그인** - 별도 회원가입 없이 간편 시작
- **초대 코드** - 4자리 코드로 가족 그룹 참여

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| State | Zustand |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Auth | Supabase Auth + 카카오 로그인 |
| 배포 | Vercel |

## 시작하기

### 1. 설치

```bash
pnpm install
```

### 2. 환경변수 설정

`.env.local` 파일을 생성하고 아래 값을 입력합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_KAKAO_CLIENT_ID=your_kakao_client_id
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. 실행

```bash
pnpm dev
```

http://localhost:3000 에서 확인할 수 있습니다.

## 프로젝트 구조

```
src/
├── app/
│   ├── (auth)/        # 로그인, 회원가입, 초대
│   ├── (main)/
│   │   ├── calendar/  # 캘린더
│   │   ├── gallery/   # 가족 앨범
│   │   ├── story/     # 스토리
│   │   ├── profile/   # 프로필
│   │   └── settings/  # 설정
│   └── api/           # API 라우트
├── components/        # UI 컴포넌트
├── hooks/             # 커스텀 훅
├── lib/               # Supabase, 유틸리티
├── stores/            # Zustand 스토어
└── types/             # TypeScript 타입
```
