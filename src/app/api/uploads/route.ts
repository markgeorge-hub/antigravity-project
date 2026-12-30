import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { saveValidatedImageUpload } from '@/lib/storage';

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No image file provided', code: 'MISSING_FILE' },
        { status: 400 }
      );
    }

    const saved = await saveValidatedImageUpload(file);
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed';
    return NextResponse.json(
      { error: message, code: 'UPLOAD_ERROR' },
      { status: 400 }
    );
  }
}
