import { NextRequest, NextResponse } from 'next/server';
import { getSeriesMaterials } from '@/lib/db/queries/series';

interface Params {
  params: Promise<{
    seriesId: string;
  }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { seriesId } = await params;
    const materials = await getSeriesMaterials(seriesId);
    return NextResponse.json(materials);
  } catch (error) {
    console.error('Failed to fetch series materials', error);
    return NextResponse.json({ error: '获取系列材料失败' }, { status: 500 });
  }
}
