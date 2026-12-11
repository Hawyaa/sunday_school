import { NextRequest, NextResponse, connection } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads');

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.pdf': 'application/pdf',
};

export async function GET(req: NextRequest) {
  await connection();
  const file = req.nextUrl.searchParams.get('file') || '';
  const safe = path.basename(file);
  if (!safe) return new NextResponse('Not found', { status: 404 });

  try {
    const full = path.join(UPLOAD_DIR, safe);
    const bytes = await fs.readFile(full);
    const ext = path.extname(safe).toLowerCase();
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ success: false, message: 'No file received' }, { status: 400 });
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.name) || '';
  const base = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'upload';
  const filename = `${base}-${Date.now()}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);

  await fs.writeFile(fullPath, Buffer.from(await file.arrayBuffer()));
  const url = `/api/cms/upload?file=${encodeURIComponent(filename)}`;

  return NextResponse.json({
    success: true,
    data: {
      url,
      filename,
      originalName: file.name,
      mimetype: file.type,
      size: file.size,
    },
  });
}
