"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Search, MoreHorizontal, Music, Clock, User, Globe } from "lucide-react"

interface PodcastSeries {
  id: string
  title: string
  author: string
  language: string
  totalEpisodes: number
  totalDuration: number
  createdAt?: string | null
}

interface PodcastEpisode {
  id: string
  seriesId: string
  episodeNumber: number
  title: string
  durationSeconds: number
  audioR2Key: string
  transcriptR2Key: string
  createdAt: string
}

export function PodcastSeriesManager() {
  const [series, setSeries] = useState<PodcastSeries[]>([])
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([])
  const [selectedSeries, setSelectedSeries] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSeries()
  }, [])

  useEffect(() => {
    if (selectedSeries) {
      fetchEpisodes(selectedSeries)
    }
  }, [selectedSeries])

  const fetchSeries = async () => {
    try {
      const response = await fetch('http://localhost:8787/api/admin/podcast/series', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    })
      if (response.ok) {
        const data = await response.json() as PodcastSeries[]
        setSeries(data)
      }
    } catch (error) {
      console.error('获取播客系列失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchEpisodes = async (seriesId: string) => {
    try {
      const response = await fetch(`http://localhost:8787/api/admin/podcast/series/${seriesId}/episodes`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    })
      if (response.ok) {
        const data = await response.json() as PodcastEpisode[]
        setEpisodes(data)
      }
    } catch (error) {
      console.error('获取播客集数失败:', error)
    }
  }

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    return `${minutes}m`
  }

  const filteredSeries = series.filter(s => 
    s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.author.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索播客系列..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>播客系列</CardTitle>
            <CardDescription>
              共 {filteredSeries.length} 个系列
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {filteredSeries.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  暂无播客系列
                </p>
              ) : (
                filteredSeries.map((s) => (
                  <div
                    key={s.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedSeries === s.id ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedSeries(s.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Music className="h-4 w-4" />
                          <h3 className="font-medium">{s.title}</h3>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {s.author}
                          </div>
                          <div className="flex items-center gap-1">
                            <Globe className="h-3 w-3" />
                            {s.language}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(s.totalDuration)}
                          </div>
                        </div>
                        <div className="mt-2">
                          <Badge variant="secondary">
                            {s.totalEpisodes} 集
                          </Badge>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem>编辑</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive">删除</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>播客集数</CardTitle>
            <CardDescription>
              {selectedSeries ? `共 ${episodes.length} 集` : '请选择播客系列'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedSeries ? (
              <p className="text-center text-muted-foreground py-8">
                请从左侧选择一个播客系列查看集数
              </p>
            ) : episodes.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                该系列暂无集数
              </p>
            ) : (
              <div className="space-y-2">
                {episodes.map((episode) => (
                  <div key={episode.id} className="p-3 rounded-lg border">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">第 {episode.episodeNumber} 集</Badge>
                          <h4 className="font-medium">{episode.title}</h4>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(episode.durationSeconds)}
                          </div>
                          <span>{new Date(episode.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem>查看详情</DropdownMenuItem>
                          <DropdownMenuItem>下载音频</DropdownMenuItem>
                          <DropdownMenuItem>下载转录</DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive">删除</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
