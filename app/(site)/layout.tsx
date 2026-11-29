import type { ReactNode } from 'react';
import { Document } from '../shared';
import { SiteFrame } from '../../src/site/Chrome';

export { metadata, viewport } from '../shared';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <Document>
      <SiteFrame>{children}</SiteFrame>
    </Document>
  );
}
