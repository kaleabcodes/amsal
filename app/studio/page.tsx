import type { Metadata } from 'next';
import { Studio } from './Studio';

export const metadata: Metadata = {
  title: { absolute: 'Studio · Amsal' },
  description: 'Design an animated person in the browser: face, hair, outfit, Ethiopian traditional dress, states and moods. Export SVG, GIF, video or code.',
  alternates: { canonical: '/studio' },
  openGraph: { url: '/studio', title: 'Amsal studio', description: 'Design an animated person and export it as SVG, GIF, video or code.' },
};

export default function StudioPage() {
  return <Studio />;
}
