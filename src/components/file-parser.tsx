"use client"

import { useState } from "react"

export interface AudioMetadata {
  duration: number
  title?: string
  artist?: string
  album?: string
  format: string
  bitrate?: number
  sampleRate?: number
}

export interface SubtitleSegment {
  id: number
  startTime: number
  endTime: number
  text: string
  speaker?: string
}

export interface ParsedAudioFile {
  id: string
  filename: string
  metadata: AudioMetadata
  segments?: SubtitleSegment[]
}

export interface ParsedSubtitleFile {
  id: string
  filename: string
  format: 'srt' | 'vtt' | 'ass' | 'ssa'
  segments: SubtitleSegment[]
  language?: string
}

// 解析音频文件元数据
export const parseAudioFile = async (file: File): Promise<AudioMetadata> => {
  return new Promise((resolve, reject) => {
    const audio = new Audio()
    const url = URL.createObjectURL(file)
    
    audio.addEventListener('loadedmetadata', () => {
      const metadata: AudioMetadata = {
        duration: audio.duration,
        format: file.type,
        title: file.name.replace(/\.[^/.]+$/, "")
      }
      
      URL.revokeObjectURL(url)
      resolve(metadata)
    })
    
    audio.addEventListener('error', () => {
      URL.revokeObjectURL(url)
      reject(new Error('无法解析音频文件'))
    })
    
    audio.src = url
  })
}

// 解析SRT字幕文件
const parseSRT = (content: string): SubtitleSegment[] => {
  const segments: SubtitleSegment[] = []
  const blocks = content.trim().split(/\n\s*\n/)
  
  blocks.forEach((block, index) => {
    const lines = block.trim().split('\n')
    if (lines.length >= 3) {
      const timeMatch = lines[1].match(/(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/)
      if (timeMatch) {
        const startTime = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]) + parseInt(timeMatch[4]) / 1000
        const endTime = parseInt(timeMatch[5]) * 3600 + parseInt(timeMatch[6]) * 60 + parseInt(timeMatch[7]) + parseInt(timeMatch[8]) / 1000
        const text = lines.slice(2).join('\n')
        
        segments.push({
          id: index + 1,
          startTime,
          endTime,
          text: text.replace(/<[^>]*>/g, '') // 移除HTML标签
        })
      }
    }
  })
  
  return segments
}

// 解析VTT字幕文件
const parseVTT = (content: string): SubtitleSegment[] => {
  const segments: SubtitleSegment[] = []
  const lines = content.split('\n')
  let currentSegment: Partial<SubtitleSegment> = {}
  let segmentId = 1
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    
    if (line.includes('-->')) {
      const timeMatch = line.match(/(\d{2}):(\d{2}):(\d{2})\.(\d{3}) --> (\d{2}):(\d{2}):(\d{2})\.(\d{3})/)
      if (timeMatch) {
        currentSegment.id = segmentId++
        currentSegment.startTime = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]) + parseInt(timeMatch[4]) / 1000
        currentSegment.endTime = parseInt(timeMatch[5]) * 3600 + parseInt(timeMatch[6]) * 60 + parseInt(timeMatch[7]) + parseInt(timeMatch[8]) / 1000
      }
    } else if (line && currentSegment.startTime !== undefined && !currentSegment.text) {
      currentSegment.text = line
      segments.push(currentSegment as SubtitleSegment)
      currentSegment = {}
    }
  }
  
  return segments
}

// 解析字幕文件
export const parseSubtitleFile = async (file: File): Promise<ParsedSubtitleFile> => {
  const content = await file.text()
  const filename = file.name
  const extension = filename.split('.').pop()?.toLowerCase()
  
  let format: 'srt' | 'vtt' | 'ass' | 'ssa'
  let segments: SubtitleSegment[] = []
  
  switch (extension) {
    case 'srt':
      format = 'srt'
      segments = parseSRT(content)
      break
    case 'vtt':
      format = 'vtt'
      segments = parseVTT(content)
      break
    case 'ass':
    case 'ssa':
      format = extension as 'ass' | 'ssa'
      // 简化的ASS/SSA解析，实际项目中可能需要更复杂的解析
      segments = []
      break
    default:
      throw new Error(`不支持的字幕格式: ${extension}`)
  }
  
  return {
    id: crypto.randomUUID(),
    filename,
    format,
    segments,
    language: detectLanguage(segments.map(s => s.text).join(' '))
  }
}

// 简单的语言检测
const detectLanguage = (text: string): string => {
  const japanesePattern = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/
  const englishPattern = /[a-zA-Z]/
  
  if (japanesePattern.test(text)) {
    return 'ja'
  } else if (englishPattern.test(text)) {
    return 'en'
  }
  return 'unknown'
}

// 关联音频和字幕文件
export const associateAudioWithSubtitle = (
  audioFile: ParsedAudioFile,
  subtitleFile: ParsedSubtitleFile
): ParsedAudioFile => {
  return {
    ...audioFile,
    segments: subtitleFile.segments
  }
}

// 验证音频和字幕时长匹配
export const validateAudioSubtitleSync = (
  audioDuration: number,
  subtitleSegments: SubtitleSegment[]
): { isValid: boolean; issues: string[] } => {
  const issues: string[] = []
  
  if (subtitleSegments.length === 0) {
    issues.push('字幕文件为空')
    return { isValid: false, issues }
  }
  
  const lastSegment = subtitleSegments[subtitleSegments.length - 1]
  const subtitleDuration = lastSegment.endTime
  
  if (Math.abs(audioDuration - subtitleDuration) > 5) {
    issues.push(`音频时长(${audioDuration.toFixed(1)}s)与字幕时长(${subtitleDuration.toFixed(1)}s)差异过大`)
  }
  
  // 检查时间重叠
  for (let i = 0; i < subtitleSegments.length - 1; i++) {
    if (subtitleSegments[i].endTime > subtitleSegments[i + 1].startTime) {
      issues.push(`字幕段${i + 1}和${i + 2}存在时间重叠`)
    }
  }
  
  return {
    isValid: issues.length === 0,
    issues
  }
}