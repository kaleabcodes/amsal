import { ogImage, ogSize } from '../og';

export const alt = 'Amsal: animated avatars for the web, React and React Native';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Free & open source', lines: ['Give your product a', 'cast of living'], accent: 'people.' });
}
