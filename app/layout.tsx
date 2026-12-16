import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import BootstrapClient from '@/components/bootstrap-client';
import { PwaRegister } from '@/components/pwa-register';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { SiteHeader } from '@/components/site-header';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'STEAM-CCW Learning Platform',
    template: '%s · STEAM-CCW'
  },
  description: 'A secure, scalable STEAM Learning Management, Analytics & 3D AR/VR Studio Platform.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  appleWebApp: {
    capable: true,
    title: 'STEAM-CCW',
    statusBarStyle: 'default'
  },
  openGraph: {
    title: 'STEAM-CCW Learning Platform',
    description: 'A secure, scalable STEAM Learning Management, Analytics & 3D AR/VR Studio Platform.',
    siteName: 'STEAM-CCW',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'STEAM-CCW Learning Platform',
    description: 'A secure, scalable STEAM Learning Management, Analytics & 3D AR/VR Studio Platform.'
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0f0f12' },
    { media: '(prefers-color-scheme: light)', color: '#f7f7f8' }
  ]
};

// Applies the saved theme (light by default) before first paint to avoid a flash of the wrong theme.
const themeScript = `(function(){try{var t=localStorage.getItem('sf-theme');if(t!=='light'&&t!=='dark'){t='light';}document.documentElement.setAttribute('data-bs-theme',t);}catch(e){}document.documentElement.classList.add('js');})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-bs-theme="light" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteHeader />
        {children}
        <BootstrapClient />
        <PwaRegister />
      </body>
    </html>
  );
}
