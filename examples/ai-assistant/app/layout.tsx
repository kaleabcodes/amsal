import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Talk to Selam · Amsal AI assistant' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
