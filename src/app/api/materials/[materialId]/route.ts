import { NextRequest, NextResponse } from 'next/server';
import { getMaterialById } from '@/lib/db/queries/materials';

interface Params {
  params: Promise<{
    materialId: string;
  }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { materialId } = await params;
    const material = await getMaterialById(materialId);
    if (!material) {
      return NextResponse.json({ error: '训练材料不存在' }, { status: 404 });
    }

    return NextResponse.json(material);
  } catch (error) {
    console.error('Failed to fetch material detail', error);
    return NextResponse.json({ error: '获取训练材料失败' }, { status: 500 });
  }
}
