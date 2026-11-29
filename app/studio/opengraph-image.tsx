import { ogImage, ogSize } from '../og';

export const alt = 'Amsal studio: design an animated person';
export const size = ogSize;
export const contentType = 'image/png';

export default function Image() {
  return ogImage({ kicker: 'Try the studio', lines: ['Design an animated', 'person and'], accent: 'export it.' });
}
