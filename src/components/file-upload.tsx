"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, File, X, CheckCircle, AlertCircle, Music, FileText, Database } from "lucide-react"

interface FileUploadProps {
  fileType: 'audio' | 'subtitle' | 'document'
  multiple?: boolean
  maxSize?: number // in MB
  onUploadComplete?: (files: UploadedFile[]) => void
  onUploadError?: (error: string) => void
}

interface UploadedFile {
  id: string
  name: string
  size: number
  type: string
  status: 'uploading' | 'completed' | 'failed'
  progress: number
  error?: string
}

const fileTypeConfig = {
  audio: {
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg']
    },
    icon: Music,
    label: '音频文件',
    description: '支持 MP3, WAV, M4A, AAC, OGG 格式'
  },
  subtitle: {
    accept: {
      'text/*': ['.srt', '.vtt', '.ass', '.ssa'],
      'application/x-subrip': ['.srt']
    },
    icon: FileText,
    label: '字幕文件',
    description: '支持 SRT, VTT, ASS, SSA 格式'
  },
  document: {
    accept: {
      'application/json': ['.json'],
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    icon: Database,
    label: '数据文件',
    description: '支持 JSON, CSV, XLS, XLSX 格式'
  }
}

export function FileUpload({ 
  fileType, 
  multiple = false, 
  maxSize = 100,
  onUploadComplete,
  onUploadError 
}: FileUploadProps) {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isUploading, setIsUploading] = useState(false)

  const config = fileTypeConfig[fileType]
  const IconComponent = config.icon

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    setIsUploading(true)
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'uploading',
      progress: 0
    }))

    setFiles(prev => [...prev, ...newFiles])

    // 上传文件
    for (const [index, file] of acceptedFiles.entries()) {
      try {
        await uploadFile(file, newFiles[index])
      } catch (error) {
        console.error('Upload failed:', error)
        const errorMessage = error instanceof Error ? error.message : '上传失败'
        updateFileStatus(newFiles[index].id, 'failed', 0, errorMessage)
      }
    }

    setIsUploading(false)
  }, [fileType])

  const uploadFile = async (file: File, fileInfo: UploadedFile) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('fileType', fileType)
    formData.append('metadata', JSON.stringify({
      originalName: file.name,
      uploadedAt: new Date().toISOString()
    }))

    try {
      // 模拟上传进度
      const progressInterval = setInterval(() => {
        setFiles(prev => prev.map(f => 
          f.id === fileInfo.id 
            ? { ...f, progress: Math.min(f.progress + 10, 90) }
            : f
        ))
      }, 200)

      const token = localStorage.getItem('token')
      const response = await fetch('/api/admin/data-management/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      clearInterval(progressInterval)

      if (!response.ok) {
        const errorData = await response.json() as { error?: string }
        throw new Error(errorData.error || '上传失败')
      }

      const result = await response.json()
      updateFileStatus(fileInfo.id, 'completed', 100)
      
      if (onUploadComplete) {
        onUploadComplete([{ ...fileInfo, status: 'completed', progress: 100 }])
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '上传失败'
      updateFileStatus(fileInfo.id, 'failed', 0, errorMessage)
      
      if (onUploadError) {
        onUploadError(errorMessage)
      }
    }
  }

  const updateFileStatus = (id: string, status: UploadedFile['status'], progress: number, error?: string) => {
    setFiles(prev => prev.map(file => 
      file.id === id 
        ? { ...file, status, progress, error }
        : file
    ))
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(file => file.id !== id))
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: config.accept,
    multiple,
    maxSize: maxSize * 1024 * 1024, // Convert MB to bytes
    disabled: isUploading
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconComponent className="h-5 w-5" />
            {config.label}上传
          </CardTitle>
          <CardDescription>
            {config.description} (最大 {maxSize}MB)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'}
              ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            {isDragActive ? (
              <p className="text-lg">拖放文件到这里...</p>
            ) : (
              <div>
                <p className="text-lg mb-2">拖放文件到这里，或点击选择文件</p>
                <p className="text-sm text-gray-500">
                  {multiple ? '支持多文件上传' : '单文件上传'}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>上传列表</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {files.map((file) => (
              <div key={file.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <File className="h-8 w-8 text-gray-400" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                  
                  {file.status === 'uploading' && (
                    <div className="mt-2">
                      <Progress value={file.progress} className="h-2" />
                      <p className="text-xs text-gray-500 mt-1">{file.progress}%</p>
                    </div>
                  )}
                  
                  {file.status === 'failed' && file.error && (
                    <Alert className="mt-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        {file.error}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  {file.status === 'completed' && (
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      完成
                    </Badge>
                  )}
                  {file.status === 'uploading' && (
                    <Badge variant="secondary">
                      上传中...
                    </Badge>
                  )}
                  {file.status === 'failed' && (
                    <Badge variant="destructive">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      失败
                    </Badge>
                  )}
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(file.id)}
                    disabled={file.status === 'uploading'}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}