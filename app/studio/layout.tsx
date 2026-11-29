import type { ReactNode } from 'react';
import { Document } from '../shared';

export { metadata, viewport } from '../shared';

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <Document route="studio">{children}</Document>;
}
