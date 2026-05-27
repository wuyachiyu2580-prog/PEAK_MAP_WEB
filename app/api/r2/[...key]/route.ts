import { NextResponse } from 'next/server';
import { getFromR2 } from '@/lib/r2';

/**
 * R2 file proxy - serves files from R2 through our API
 * This avoids needing public bucket access
 * URL: /api/r2/maps/xxx.json or /api/r2/images/xxx.png
 */
export async function GET(
  request: Request,
  { params }: { params: { key: string[] } }
) {
  const key = params.key.join('/');

  if (!key) {
    return NextResponse.json({ error: 'Missing file key' }, { status: 400 });
  }

  // Basic path traversal protection
  if (key.includes('..') || key.startsWith('/')) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  try {
    const { buffer, contentType } = await getFromR2(key);

    // Determine cache duration based on content type
    // Images and JSON maps are immutable (random filenames), cache them long
    const cacheControl = 'public, max-age=31536000, immutable';

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': buffer.byteLength.toString(),
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err: any) {
    console.error(`R2 proxy error for key "${key}":`, err);

    if (err?.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 });
  }
}
