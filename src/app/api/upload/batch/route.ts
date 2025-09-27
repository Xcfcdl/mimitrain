import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { audioMaterials, fileUploads, categories } from '@/db/schema';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { eq, and, isNull } from 'drizzle-orm';

// Validation schema for batch upload
const batchUploadSchema = z.object({
  files: z.array(z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    categoryId: z.string().optional(),
    seriesId: z.string().optional(),
    episodeNumber: z.number().min(1).optional(),
  })),
  defaultCategory: z.string().optional(),
  defaultDifficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  createSeries: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
  }).optional(),
});

const audioFileTypes = [
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/x-m4a',
  'audio/mp4',
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_BATCH_SIZE = 50; // Maximum files per batch

export async function POST(request: NextRequest) {
  try {
    // Authentication
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const metadataJson = formData.get('metadata') as string;

    if (!files || files.length === 0) {
      return NextResponse.json({ error: '没有选择文件' }, { status: 400 });
    }

    if (files.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { error: `批量上传不能超过 ${MAX_BATCH_SIZE} 个文件` },
        { status: 400 }
      );
    }

    // Parse and validate metadata
    let metadata;
    try {
      metadata = metadataJson ? JSON.parse(metadataJson) : {};
    } catch {
      metadata = {};
    }

    const validatedData = batchUploadSchema.safeParse(metadata);
    if (!validatedData.success) {
      return NextResponse.json(
        { error: '元数据验证失败', details: validatedData.error.errors },
        { status: 400 }
      );
    }

    const batchData = validatedData.data;

    // Validate all files are audio files
    for (const file of files) {
      if (!audioFileTypes.includes(file.type)) {
        return NextResponse.json(
          { error: `不支持的文件类型: ${file.name} (${file.type})` },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `文件大小超过限制: ${file.name} (最大 100MB)` },
          { status: 400 }
        );
      }
    }

    // Ensure files array length matches metadata
    if (batchData.files && batchData.files.length !== files.length) {
      return NextResponse.json(
        { error: '文件数量与元数据数量不匹配' },
        { status: 400 }
      );
    }

    const db = getDb();
    const results = [];

    // Create series if requested
    let seriesId = batchData.createSeries ? nanoid() : null;
    if (batchData.createSeries) {
      await db.insert(categories).values({
        id: seriesId!,
        type: 'podcast',
        name: batchData.createSeries.name,
        description: batchData.createSeries.description || null,
      });
    }

    // Process each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileMetadata = batchData.files?.[i] || {};

      try {
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 15);
        const extension = file.name.split('.').pop() || 'mp3';
        const r2ObjectKey = `audio/${timestamp}_${randomString}.${extension}`;

        // Store file upload record
        const fileUploadId = nanoid();
        await db.insert(fileUploads).values({
          id: fileUploadId,
          userId,
          originalName: file.name,
          fileName: `${timestamp}_${randomString}.${extension}`,
          fileSize: file.size,
          fileType: 'audio',
          mimeType: file.type,
          r2ObjectKey,
          status: 'uploading',
        });

        try {
          // Read file content and upload to R2
          const arrayBuffer = await file.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const uploadUrl = await uploadToR2(r2ObjectKey, buffer, file.type);

          // Determine category
          let categoryId = fileMetadata.categoryId || batchData.defaultCategory;
          if (!categoryId) {
            // Use or create default category
            const [defaultCategory] = await db
              .select()
              .from(categories)
              .where(eq(categories.name, '批量上传'))
              .limit(1);

            if (defaultCategory) {
              categoryId = defaultCategory.id;
            } else {
              categoryId = nanoid();
              await db.insert(categories).values({
                id: categoryId,
                type: 'other',
                name: '批量上传',
                description: '通过批量上传的音频材料',
              });
            }
          }

          // Create audio material
          const audioMaterialId = nanoid();
          await db.insert(audioMaterials).values({
            id: audioMaterialId,
            userId,
            categoryId,
            title: fileMetadata.title || file.name.replace(/\.[^/.]+$/, ''),
            description: fileMetadata.description || null,
            r2ObjectKey,
            difficulty: fileMetadata.difficulty || batchData.defaultDifficulty || 'intermediate',
            status: 'ready',
            seriesId: fileMetadata.seriesId || seriesId || null,
            episodeNumber: fileMetadata.episodeNumber || null,
            originalFilename: file.name,
            metadata: JSON.stringify({
              uploadId: fileUploadId,
              fileSize: file.size,
              mimeType: file.type,
              batchIndex: i,
            }),
          });

          // Update file upload record
          await db
            .update(fileUploads)
            .set({
              status: 'completed',
              completedAt: new Date().toISOString(),
            })
            .where(eq(fileUploads.id, fileUploadId));

          results.push({
            id: audioMaterialId,
            originalName: file.name,
            title: fileMetadata.title || file.name.replace(/\.[^/.]+$/, ''),
            status: 'completed',
            r2ObjectKey,
            uploadUrl,
            categoryId,
            seriesId: fileMetadata.seriesId || seriesId,
            episodeNumber: fileMetadata.episodeNumber,
          });

        } catch (error) {
          await db
            .update(fileUploads)
            .set({
              status: 'failed',
              errorMessage: error instanceof Error ? error.message : '上传失败',
            })
            .where(eq(fileUploads.id, fileUploadId));

          results.push({
            originalName: file.name,
            status: 'failed',
            error: error instanceof Error ? error.message : '上传失败',
          });
        }
      } catch (error) {
        results.push({
          originalName: file.name,
          status: 'failed',
          error: error instanceof Error ? error.message : '处理失败',
        });
      }
    }

    const successCount = results.filter(r => r.status === 'completed').length;
    const failedCount = results.filter(r => r.status === 'failed').length;

    return NextResponse.json({
      success: true,
      summary: {
        totalFiles: files.length,
        successCount,
        failedCount,
      },
      results,
      seriesId,
    });

  } catch (error) {
    console.error('Batch upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '批量上传失败' },
      { status: 500 }
    );
  }
}

// Upload to R2 storage (same as single upload)
async function uploadToR2(key: string, buffer: Buffer, contentType: string): Promise<string> {
  try {
    // Try to use Cloudflare Workers R2 bucket
    const workerUrl = process.env.NEXT_PUBLIC_WORKER_URL || process.env.WORKER_URL;

    if (workerUrl) {
      const response = await fetch(`${workerUrl}/upload/r2`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key,
          content: buffer.toString('base64'),
          contentType,
        }),
      });

      if (response.ok) {
        const result = await response.json() as any;
        return result.url || `https://storage.example.com/${key}`;
      }
    }

    // Fallback to local development storage simulation
    console.log(`Uploading ${key} to R2 (size: ${buffer.length} bytes)`);
    return `https://storage.example.com/${key}`;

  } catch (error) {
    console.error('R2 upload failed:', error);
    throw new Error('文件存储失败');
  }
}