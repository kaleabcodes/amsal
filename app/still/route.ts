import { stillSvg } from '../../src/site/art';

export function GET(request: Request) {
  const svg = stillSvg(new URL(request.url).search);
  if (!svg) return new Response('Not found', { status: 404 });
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400',
    },
  });
}
