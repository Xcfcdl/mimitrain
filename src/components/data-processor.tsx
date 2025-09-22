"use client"

import { useState } from "react"
import { ParsedAudioFile, ParsedSubtitleFile, SubtitleSegment } from "./file-parser"

export interface ProcessedMaterial {
  id: string
  title: string
  description?: string
  audioFile: ParsedAudioFile
  subtitleFile?: ParsedSubtitleFile
  categoryId?: string
  tags: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  language: string
  createdAt: Date
  segments: ProcessedSegment[]
}

export interface ProcessedSegment {
  id: string
  materialId: string
  startTime: number
  endTime: number
  originalText: string
  translatedText?: string
  pronunciation?: string
  difficulty: number
  keywords: string[]
  grammarPoints: string[]
}

// 处理音频材料数据
export const processAudioMaterial = async (
  audioFile: ParsedAudioFile,
  subtitleFile?: ParsedSubtitleFile,
  metadata?: {
    title?: string
    description?: string
    categoryId?: string
    tags?: string[]
    difficulty?: 'beginner' | 'intermediate' | 'advanced'
  }
): Promise<ProcessedMaterial> => {
  const segments = subtitleFile ? 
    await processSubtitleSegments(subtitleFile.segments, audioFile.id) : 
    []

  return {
    id: crypto.randomUUID(),
    title: metadata?.title || audioFile.filename,
    description: metadata?.description,
    audioFile,
    subtitleFile,
    categoryId: metadata?.categoryId,
    tags: metadata?.tags || [],
    difficulty: metadata?.difficulty || 'intermediate',
    language: subtitleFile?.language || 'ja',
    createdAt: new Date(),
    segments
  }
}

// 处理字幕段落
const processSubtitleSegments = async (
  segments: SubtitleSegment[],
  materialId: string
): Promise<ProcessedSegment[]> => {
  return segments.map((segment, index) => ({
    id: crypto.randomUUID(),
    materialId,
    startTime: segment.startTime,
    endTime: segment.endTime,
    originalText: segment.text,
    difficulty: calculateTextDifficulty(segment.text),
    keywords: extractKeywords(segment.text),
    grammarPoints: extractGrammarPoints(segment.text)
  }))
}

// 计算文本难度
const calculateTextDifficulty = (text: string): number => {
  let difficulty = 1
  
  // 基于字符复杂度
  const kanjiCount = (text.match(/[\u4E00-\u9FAF]/g) || []).length
  const hiraganaCount = (text.match(/[\u3040-\u309F]/g) || []).length
  const katakanaCount = (text.match(/[\u30A0-\u30FF]/g) || []).length
  
  // 汉字比例越高，难度越大
  const kanjiRatio = kanjiCount / text.length
  difficulty += kanjiRatio * 3
  
  // 文本长度影响难度
  if (text.length > 50) difficulty += 1
  if (text.length > 100) difficulty += 1
  
  // 复杂语法结构
  if (text.includes('という')) difficulty += 0.5
  if (text.includes('ということ')) difficulty += 1
  if (text.includes('であれば')) difficulty += 1
  if (text.includes('にもかかわらず')) difficulty += 1.5
  
  return Math.min(Math.max(difficulty, 1), 5)
}

// 提取关键词
const extractKeywords = (text: string): string[] => {
  const keywords: string[] = []
  
  // 简单的关键词提取逻辑
  const words = text.split(/[\s、。！？]/).filter(word => word.length > 1)
  
  words.forEach(word => {
    // 提取名词（简化版）
    if (word.match(/[\u4E00-\u9FAF]+/)) {
      keywords.push(word)
    }
    // 提取动词（简化版）
    if (word.endsWith('る') || word.endsWith('す') || word.endsWith('た')) {
      keywords.push(word)
    }
  })
  
  return [...new Set(keywords)].slice(0, 5) // 去重并限制数量
}

// 提取语法点
const extractGrammarPoints = (text: string): string[] => {
  const grammarPoints: string[] = []
  
  // 常见语法模式
  const patterns = [
    { pattern: /〜ている/, point: '进行时态' },
    { pattern: /〜た/, point: '过去时态' },
    { pattern: /〜ます/, point: '敬语形' },
    { pattern: /〜だ/, point: '断定助动词' },
    { pattern: /〜という/, point: '引用' },
    { pattern: /〜ので/, point: '原因理由' },
    { pattern: /〜から/, point: '原因理由' },
    { pattern: /〜けれど/, point: '转折' },
    { pattern: /〜が/, point: '转折/主语标记' },
    { pattern: /〜を/, point: '宾语标记' },
    { pattern: /〜に/, point: '方向/时间标记' },
    { pattern: /〜で/, point: '场所/手段标记' }
  ]
  
  patterns.forEach(({ pattern, point }) => {
    if (pattern.test(text)) {
      grammarPoints.push(point)
    }
  })
  
  return [...new Set(grammarPoints)]
}

// 保存处理后的材料到数据库
export const saveMaterialToDatabase = async (
  material: ProcessedMaterial
): Promise<{ success: boolean; materialId?: string; error?: string }> => {
  try {
    // 保存音频材料主记录
    const materialResponse = await fetch('/api/admin/materials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: material.title,
        description: material.description,
        filename: material.audioFile.filename,
        duration: material.audioFile.metadata.duration,
        fileType: material.audioFile.metadata.format,
        categoryId: material.categoryId,
        difficulty: material.difficulty,
        language: material.language
      })
    })
    
    if (!materialResponse.ok) {
      throw new Error('保存材料失败')
    }
    
    const { materialId } = await materialResponse.json() as { materialId: string }
    
    // 保存字幕段落
    if (material.segments.length > 0) {
      const segmentsResponse = await fetch('/api/admin/segments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          materialId,
          segments: material.segments.map(segment => ({
            startTime: segment.startTime,
            endTime: segment.endTime,
            originalText: segment.originalText,
            translatedText: segment.translatedText,
            pronunciation: segment.pronunciation
          }))
        })
      })
      
      if (!segmentsResponse.ok) {
        throw new Error('保存字幕段落失败')
      }
    }
    
    // 保存标签关联
    if (material.tags.length > 0) {
      await fetch('/api/admin/material-tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          materialId,
          tags: material.tags
        })
      })
    }
    
    return { success: true, materialId }
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '保存失败' 
    }
  }
}

// 批量处理材料
export const batchProcessMaterials = async (
  files: { audio: File; subtitle?: File }[],
  defaultMetadata?: {
    categoryId?: string
    tags?: string[]
    difficulty?: 'beginner' | 'intermediate' | 'advanced'
  }
): Promise<{
  success: ProcessedMaterial[]
  failed: { filename: string; error: string }[]
}> => {
  const success: ProcessedMaterial[] = []
  const failed: { filename: string; error: string }[] = []
  
  for (const fileSet of files) {
    try {
      // 这里需要先解析文件，然后处理
      // 由于涉及文件解析，实际实现时需要调用相应的解析函数
      
      // 示例处理逻辑
      const audioMetadata = {
        duration: 0, // 需要实际解析
        format: fileSet.audio.type,
        title: fileSet.audio.name
      }
      
      const parsedAudio: ParsedAudioFile = {
        id: crypto.randomUUID(),
        filename: fileSet.audio.name,
        metadata: audioMetadata
      }
      
      const material = await processAudioMaterial(
        parsedAudio,
        undefined, // 需要解析字幕文件
        {
          ...defaultMetadata,
          title: fileSet.audio.name.replace(/\.[^/.]+$/, "")
        }
      )
      
      const saveResult = await saveMaterialToDatabase(material)
      if (saveResult.success) {
        success.push(material)
      } else {
        failed.push({
          filename: fileSet.audio.name,
          error: saveResult.error || '保存失败'
        })
      }
    } catch (error) {
      failed.push({
        filename: fileSet.audio.name,
        error: error instanceof Error ? error.message : '处理失败'
      })
    }
  }
  
  return { success, failed }
}