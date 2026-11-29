'use client';

import dynamic from 'next/dynamic';
import { Brand } from '../../src/site/parts';

const People = dynamic(
  async () => {
    const [{ People }, { migrateStoredSettings }] = await Promise.all([import('../../src/People'), import('../../src/studio/hooks')]);
    migrateStoredSettings();
    return People;
  },
  { ssr: false, loading: () => <div className="loading" role="status"><p>Opening the studio…</p></div> },
);

export function Studio() {
  return <People brand={<Brand />} />;
}
