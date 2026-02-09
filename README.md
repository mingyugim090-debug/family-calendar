# Family Calendar

가족 구성원이 함께 사용하는 공유 캘린더 & 앨범 웹서비스
## 주요 기능

- **공유 캘린더** - 가족 일정을 한눈에 확인, 구성원별 색상으로 구분
- **가족 앨범** - 사진 업로드 및 카테고리별 정리
- **스토리** - 인스타그램처럼 가족의 일상 공유
- **실시간 동기화** - 누군가 일정을 추가하면 즉시 반영
- **초대 코드** - 4자리 코드로 가족 그룹 참여

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| State | Zustand |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Auth | Supabase Auth|
| 배포 | Vercel |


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


http://localhost:3000
