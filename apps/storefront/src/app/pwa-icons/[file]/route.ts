import { ImageResponse } from 'next/og';
import { createElement } from 'react';

// Temporary text-based app icon, to be replaced by WorkTasker's final brand asset.
const sizes = { '192.png': 192, '512.png': 512, '180.png': 180 } as const;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!Object.hasOwn(sizes, file)) return new Response('Not found', { status: 404 });
  const size = sizes[file as keyof typeof sizes];
  return new ImageResponse(
    createElement('div', {
      style: {
        width: '100%', height: '100%', display: 'flex', alignItems: 'center',
        justifyContent: 'center', backgroundColor: '#123D71', color: '#FFD44D',
        fontSize: Math.round(size * 0.28), fontWeight: 700
      }
    }, 'WT'),
    { width: size, height: size }
  );
}
