import { ogImage, ogSize } from '../../og';

export const alt = 'Amsal docs';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Read the docs', lines: ['Animated people in', 'your app, in'], accent: 'one line.' });
}
