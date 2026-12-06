import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import BootstrapClient from '@/components/bootstrap-client';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { SiteHeader } from '@/components/site-header';
import { AiChatbot } from '@/components/ai-chatbot';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Saint Francis LMS',
    template: '%s · Saint Francis LMS'
  },
  description: 'A secure, scalable Learning Management & Analytics Platform.',
  metadataBase: new URL('http://localhost:3000'),
  appleWebApp: {
    capable: true,
    title: 'Saint Francis LMS',
    statusBarStyle: 'default'
  },
  openGraph: {
    title: 'Saint Francis LMS',
    description: 'A secure, scalable STEAM Learning Management & Analytics Platform.',
    siteName: 'Saint Francis LMS',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saint Francis LMS',
    description: 'A secure, scalable STEAM Learning Management & Analytics Platform.'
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
        <AiChatbot />
        <BootstrapClient />
      </body>
    </html>
  );
}
