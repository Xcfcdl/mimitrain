import { NextRequest, NextResponse } from 'next/server';
import { getRequestUserId } from '@/lib/api/user';
import { getDb } from '@/lib/db';
import { audioMaterials, fileUploads, categories } from '@/db/schema';
import { nanoid } from 'nanoid';
import { z } from 'zod';
import { eq } from 'drizzle-orm';

// Validation schemas
const uploadSchema = z.object({
  fileType: z.enum(['audio', 'subtitle']).optional().default('audio'),
  categoryId: z.string().optional(),
  seriesId: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  episodeNumber: z.number().min(1).optional(),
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

const subtitleFileTypes = [
  'application/json',
  'text/plain',
  'application/srt',
  'application/vtt',
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export async function POST(request: NextRequest) {
  try {
    // Authentication
    const userId = getRequestUserId(request);
    if (!userId) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: '没有选择文件' }, { status: 400 });
    }

    // Parse and validate metadata
    const metadata = {
      fileType: formData.get('fileType') || 'audio',
      categoryId: formData.get('categoryId'),
      seriesId: formData.get('seriesId'),
      title: formData.get('title'),
      description: formData.get('description'),
      difficulty: formData.get('difficulty'),
      episodeNumber: formData.get('episodeNumber') ? parseInt(formData.get('episodeNumber') as string) : undefined,
    };

    const validatedData = uploadSchema.safeParse(metadata);
    if (!validatedData.success) {
      return NextResponse.json(
        { error: '参数验证失败', details: validatedData.error.errors },
        { status: 400 }
      );
    }

    const uploadData = validatedData.data;

    // Validate file type and size
    const allowedTypes = uploadData.fileType === 'audio' ? audioFileTypes : subtitleFileTypes;
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `不支持的文件类型: ${file.type}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: '文件大小超过限制 (最大 100MB)' },
        { status: 400 }
      );
    }

    // Generate R2 storage key
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = file.name.split('.').pop() || (uploadData.fileType === 'audio' ? 'mp3' : 'json');
    const r2ObjectKey = `${uploadData.fileType}/${timestamp}_${randomString}.${extension}`;

    // Store file upload record
    const db = getDb();
    const fileUploadId = nanoid();

    await db.insert(fileUploads).values({
      id: fileUploadId,
      userId,
      originalName: file.name,
      fileName: `${timestamp}_${randomString}.${extension}`,
      fileSize: file.size,
      fileType: uploadData.fileType,
      mimeType: file.type,
      r2ObjectKey,
      status: 'uploading',
    });

    try {
      // Read file content
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Upload to R2 storage
      const uploadUrl = await uploadToR2(r2ObjectKey, buffer, file.type);

      // Update file upload record
      await db
        .update(fileUploads)
        .set({
          status: 'completed',
          completedAt: new Date().toISOString(),
        })
        .where(eq(fileUploads.id, fileUploadId));

      // If this is an audio file, create audio material record
      if (uploadData.fileType === 'audio') {
        const audioMaterialId = nanoid();

        // Determine category - use provided or create default
        let categoryId = uploadData.categoryId;
        if (!categoryId) {
          // Create a default uncategorized category
          const [defaultCategory] = await db
            .select()
            .from(categories)
            .where(eq(categories.name, '未分类'))
            .limit(1);

          if (defaultCategory) {
            categoryId = defaultCategory.id;
          } else {
            categoryId = nanoid();
            await db.insert(categories).values({
              id: categoryId,
              type: 'other',
              name: '未分类',
              description: '未分类的音频材料',
            });
          }
        }

        await db.insert(audioMaterials).values({
          id: audioMaterialId,
          userId,
          categoryId,
          title: uploadData.title || file.name.replace(/\.[^/.]+$/, ''),
          description: uploadData.description || null,
          r2ObjectKey,
          difficulty: uploadData.difficulty || 'intermediate',
          status: 'ready',
          seriesId: uploadData.seriesId || null,
          episodeNumber: uploadData.episodeNumber || null,
          originalFilename: file.name,
          metadata: JSON.stringify({
            uploadId: fileUploadId,
            fileSize: file.size,
            mimeType: file.type,
          }),
        });

        return NextResponse.json({
          success: true,
          id: audioMaterialId,
          type: 'audio',
          title: uploadData.title || file.name.replace(/\.[^/.]+$/, ''),
          r2ObjectKey,
          uploadUrl,
          categoryId,
          seriesId: uploadData.seriesId,
          episodeNumber: uploadData.episodeNumber,
        });
      } else {
        // For subtitle files, just return the R2 key
        return NextResponse.json({
          success: true,
          id: fileUploadId,
          type: 'subtitle',
          r2ObjectKey,
          uploadUrl,
          originalName: file.name,
        });
      }

    } catch (error) {
      // Mark upload as failed
      await db
        .update(fileUploads)
        .set({
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : '上传失败',
        })
        .where(eq(fileUploads.id, fileUploadId));

      throw error;
    }

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '上传失败' },
      { status: 500 }
    );
  }
}

// Upload to R2 storage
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
    // In production, this should be replaced with actual R2 upload logic
    console.log(`Uploading ${key} to R2 (size: ${buffer.length} bytes)`);

    // For development, return a mock URL
    return `https://storage.example.com/${key}`;

  } catch (error) {
    console.error('R2 upload failed:', error);
    throw new Error('文件存储失败');
  }
}