import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Saint Francis LMS — STEAM Learning & Analytics',
    short_name: 'Saint Francis LMS',
    description: 'A secure, scalable STEAM Learning Management & Analytics Platform.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#f7f7f8',
    theme_color: '#5b4de8',
    categories: ['education', 'productivity'],
    icons: [
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  };
}
