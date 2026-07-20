import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// R2 uses S3-compatible API
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;

// Singleton client (survives hot reload in dev)
const globalForR2 = globalThis as unknown as { _r2Client?: S3Client };

if (!globalForR2._r2Client) {
  globalForR2._r2Client = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

const r2Client = globalForR2._r2Client;

/**
 * Upload a file to Cloudflare R2
 * @param key - Storage path, e.g. "maps/1234567890-abcdef.json"
 * @param body - File buffer
 * @param contentType - MIME type
 */
export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    Body: body,
    ContentType: contentType,
  });

  await r2Client.send(command);
}

/**
 * Download a file from R2 (server-side, with credentials)
 * @param key - Storage path
 * @returns File buffer and content type
 */
export async function getFromR2(key: string): Promise<{ buffer: Buffer; contentType: string }> {
  const command = new GetObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
  });

  const response = await r2Client.send(command);
  const stream = response.Body as ReadableStream | NodeJS.ReadableStream;

  // Convert stream to buffer
  const chunks: Uint8Array[] = [];
  if ('getReader' in stream) {
    // Web ReadableStream
    const reader = (stream as ReadableStream).getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
  } else {
    // Node.js Readable
    for await (const chunk of stream as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
  }

  const buffer = Buffer.concat(chunks);
  const contentType = response.ContentType || 'application/octet-stream';
  return { buffer, contentType };
}

/**
 * Get the proxy URL for a file in R2 (served through our API)
 * @param key - Storage path
 * @returns Proxy URL path like /api/r2/maps/xxx.json
 */
export function getR2PublicUrl(key: string): string {
  return `/api/r2/${key}`;
}

export function getR2KeyFromUrl(url: string): string | null {
  let pathname = url;
  if (/^https?:\/\//i.test(url)) {
    try {
      pathname = new URL(url).pathname;
    } catch {
      return null;
    }
  }

  if (!pathname.startsWith('/api/r2/')) return null;
  const key = pathname.slice('/api/r2/'.length);
  return key || null;
}

/**
 * Delete a file from R2
 * @param key - Storage path to delete
 */
export async function deleteFromR2(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
  });

  await r2Client.send(command);
}
