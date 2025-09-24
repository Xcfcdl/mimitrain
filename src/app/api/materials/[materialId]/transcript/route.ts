import { NextRequest, NextResponse } from 'next/server';
import { getTranscriptByMaterialId } from '@/lib/db/queries/materials';

interface Params {
  params: {
    materialId: string;
  };
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const transcript = await getTranscriptByMaterialId(params.materialId);
    return NextResponse.json(transcript);
  } catch (error) {
    console.error('Failed to fetch transcript', error);
    return NextResponse.json({ error: '获取字幕失败' }, { status: 500 });
  }
}
