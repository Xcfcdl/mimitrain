import { NextRequest, NextResponse } from 'next/server';
import { getMaterialById } from '@/lib/db/queries/materials';

interface Params {
  params: {
    materialId: string;
  };
}

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const material = await getMaterialById(params.materialId);
    if (!material) {
      return NextResponse.json({ error: '训练材料不存在' }, { status: 404 });
    }

    return NextResponse.json(material);
  } catch (error) {
    console.error('Failed to fetch material detail', error);
    return NextResponse.json({ error: '获取训练材料失败' }, { status: 500 });
  }
}
