import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import '../src/site/site.css';
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { LEGACY_REDIRECT } from '../src/site/router';

export const SITE = 'https://amsal.kaleabcodes.dev';
export const DESCRIPTION =
  'Amsal is an open-source library of animated, customizable people. 48 ready-made avatars with states, moods and three finishes, for the web, React, Next.js and React Native.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Amsal · Animated avatars for the web, React and React Native', template: '%s · Amsal' },
  description: DESCRIPTION,
  applicationName: 'Amsal',
  keywords: ['avatar', 'animated avatar', 'react avatar', 'svg avatar', 'react native avatar', 'ai assistant avatar', 'lip sync', 'nextjs'],
  openGraph: {
    type: 'website',
    siteName: 'Amsal',
    url: '/',
    title: 'Amsal · Animated avatars for every app',
    description: 'Animated, customizable people that blink, follow the cursor, think, talk and celebrate. Open source.',
  },
  twitter: { card: 'summary_large_image' },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/amsal.png', type: 'image/png' }], apple: '/amsal.png' },
};

export const viewport: Viewport = { themeColor: '#0a0a0b', viewportFit: 'cover', width: 'device-width', initialScale: 1 };

export function Document({ route, children }: { route?: 'studio'; children: ReactNode }) {
  return (
    <html lang="en" data-route={route} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <Script id="legacy-hash-redirect" strategy="beforeInteractive">{LEGACY_REDIRECT}</Script>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
