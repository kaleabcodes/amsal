import type { Metadata } from 'next';
import { Docs } from '../../../src/site/Docs';

export const metadata: Metadata = {
  title: 'Docs',
  description: 'Install Amsal, render a person in React, Next.js or React Native, drive states, moods and lip sync, connect an AI assistant, and design your own people.',
  alternates: { canonical: '/docs' },
  openGraph: { url: '/docs', title: 'Amsal docs', description: 'Everything you need to put animated people in your app.' },
};

export default function DocsPage() {
  return <Docs />;
}
