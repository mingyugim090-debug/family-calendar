import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "정호's Family",
    short_name: '패밀리',
    description: '가족 일정을 한눈에, 소중한 순간을 함께 공유하세요',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAFA',
    theme_color: '#111827',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
