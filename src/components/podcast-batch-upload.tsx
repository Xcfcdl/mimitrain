"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Folder, FolderOpen, Music, Upload, CheckCircle, AlertCircle, Clock } from "lucide-react"

interface UploadProgress {
  total: number
  completed: number
  current?: string
  status: 'idle' | 'scanning' | 'uploading' | 'completed' | 'error'
  error?: string
}

interface PodcastBatchUploadProps {
  onUploadComplete?: (results: { totalFiles: number; processedFiles: number }) => void
  onUploadError?: (error: string) => void
}

type BatchUploadResponse = {
  totalFiles?: number
  processedFiles?: number
}

function isBatchUploadResponse(data: unknown): data is BatchUploadResponse {
  if (typeof data !== 'object' || data === null) return false
  const d = data as Record<string, unknown>
  const okNumber = (v: unknown) => v === undefined || typeof v === 'number'
  return okNumber(d.totalFiles) && okNumber(d.processedFiles)
}

export function PodcastBatchUpload({ onUploadComplete, onUploadError }: PodcastBatchUploadProps) {
  const [directoryPath, setDirectoryPath] = useState("")
  const [seriesTitle, setSeriesTitle] = useState("")
  const [seriesAuthor, setSeriesAuthor] = useState("")
  const [seriesLanguage, setSeriesLanguage] = useState("ja")
  const [progress, setProgress] = useState<UploadProgress>({
    total: 0,
    completed: 0,
    status: 'idle'
  })

  const handleBatchUpload = async () => {
    if (!directoryPath || !seriesTitle || !seriesAuthor) {
      return
    }

    setProgress({ total: 0, completed: 0, status: 'uploading' })

    try {
      const response = await fetch('/api/admin/podcast/batch-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
          body: JSON.stringify({
            audioDir: directoryPath,
            subtitleDir: directoryPath,
            seriesTitle,
            seriesAuthor,
            seriesLanguage,
            preview: false
          }),
        })

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const json: unknown = await response.json()
        if (!isBatchUploadResponse(json)) {
          throw new Error('Invalid response payload')
        }
        setProgress({
          total: json.totalFiles ?? 0,
          completed: json.processedFiles ?? 0,
          status: 'completed'
        })

        // 通知上传完成
        if (onUploadComplete) {
          onUploadComplete({
            totalFiles: json.totalFiles ?? 0,
            processedFiles: json.processedFiles ?? 0
          })
        }
    } catch (error) {
      console.error('Upload failed:', error)
      setProgress(prev => ({ ...prev, status: 'error' }))

      // 通知上传错误
      if (onUploadError && error instanceof Error) {
        onUploadError(error.message)
      }
    }
  }

  const getStatusIcon = () => {
    switch (progress.status) {
      case 'scanning':
        return <Clock className="h-4 w-4 animate-spin" />
      case 'uploading':
        return <Upload className="h-4 w-4 animate-pulse" />
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Music className="h-4 w-4" />
    }
  }

  const getStatusText = () => {
    switch (progress.status) {
      case 'scanning':
        return '正在扫描目录...'
      case 'uploading':
        return `正在上传 (${progress.completed}/${progress.total})`
      case 'completed':
        return `上传完成 (${progress.completed}/${progress.total})`
      case 'error':
        return '上传失败'
      default:
        return '准备上传'
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="directoryPath">目录路径</Label>
          <Input
            id="directoryPath"
            placeholder="/Volumes/USB/podcasts"
            value={directoryPath}
            onChange={(e) => setDirectoryPath(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seriesTitle">播客系列标题</Label>
          <Input
            id="seriesTitle"
            placeholder="我的播客系列"
            value={seriesTitle}
            onChange={(e) => setSeriesTitle(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seriesAuthor">作者</Label>
          <Input
            id="seriesAuthor"
            placeholder="播客作者"
            value={seriesAuthor}
            onChange={(e) => setSeriesAuthor(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seriesLanguage">语言</Label>
          <Input
            id="seriesLanguage"
            placeholder="ja"
            value={seriesLanguage}
            onChange={(e) => setSeriesLanguage(e.target.value)}
          />
        </div>
      </div>

      <Button 
        onClick={handleBatchUpload}
        disabled={!directoryPath || !seriesTitle || !seriesAuthor || progress.status === 'scanning' || progress.status === 'uploading'}
        className="w-full"
      >
        <Folder className="mr-2 h-4 w-4" />
        开始批量上传
      </Button>

      {progress.status !== 'idle' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {getStatusIcon()}
              上传进度
            </CardTitle>
            <CardDescription>
              {getStatusText()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {progress.total > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>进度</span>
                  <span>{progress.completed}/{progress.total}</span>
                </div>
                <Progress value={(progress.completed / progress.total) * 100} />
              </div>
            )}
            
            {progress.current && (
              <div className="text-sm text-muted-foreground">
                当前处理: {progress.current}
              </div>
            )}

            {progress.error && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {progress.error}
                </AlertDescription>
              </Alert>
            )}

            {progress.status === 'completed' && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  批量上传完成！共处理 {progress.completed} 个文件。
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          请确保目录中包含音频文件（.mp3, .wav, .m4a）和对应的转录文件（_full.json）。
          系统将自动匹配同名文件并创建播客集数记录。
        </AlertDescription>
      </Alert>
    </div>
  )
}
