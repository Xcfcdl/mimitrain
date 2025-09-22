'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Play, Clock, BookOpen, TrendingUp, Settings } from 'lucide-react';

interface UserSummary {
  totalTrainingTime: number;
  completedMaterials: number;
  currentStreak: number;
  lastTrainedAt: string;
}

interface CurrentSeries {
  id: string;
  title: string;
  description: string;
  totalEpisodes: number;
  progress: number;
}

interface RecentProgress {
  id: string;
  materialTitle: string;
  seriesTitle: string;
  position: number;
  duration: number;
  trainedAt: string;
}

export default function Dashboard() {
  const [userSummary, setUserSummary] = useState<UserSummary>({
    totalTrainingTime: 0,
    completedMaterials: 0,
    currentStreak: 0,
    lastTrainedAt: ''
  });

  const [currentSeries, setCurrentSeries] = useState<CurrentSeries | null>(null);
  const [recentProgress, setRecentProgress] = useState<RecentProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        // 调用真实的API
        const [summary, series, progress] = await Promise.all([
          fetch('/api/user/summary', {
            headers: { 'x-user-id': 'demo-user-id' }
          }).then(async (res) => (await res.json()) as UserSummary),
          fetch('/api/user/current-series', {
            headers: { 'x-user-id': 'demo-user-id' }
          }).then(async (res) => (await res.json()) as CurrentSeries | null),
          fetch('/api/user/recent-progress', {
            headers: { 'x-user-id': 'demo-user-id' }
          }).then(async (res) => (await res.json()) as RecentProgress[])
        ]);

        setUserSummary(summary);
        setCurrentSeries(series);
        setRecentProgress(Array.isArray(progress) ? progress : []);
      } catch (error) {
        console.error('加载Dashboard数据失败:', error);
        // 如果API调用失败，使用默认数据
        setUserSummary({
          totalTrainingTime: 0,
          completedMaterials: 0,
          currentStreak: 0,
          lastTrainedAt: new Date().toISOString()
        });
        setCurrentSeries(null);
        setRecentProgress([]);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`;
    }
    return `${minutes}分钟`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <Link href="/" className="text-2xl font-bold text-primary">
                Mimi-Train
              </Link>
              <nav className="hidden md:flex space-x-6">
                <Link href="/dashboard" className="text-primary font-medium">
                  Dashboard
                </Link>
                <Link href="/series" className="text-muted-foreground hover:text-foreground">
                  系列管理
                </Link>
                <Link href="/stats" className="text-muted-foreground hover:text-foreground">
                  统计分析
                </Link>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/account">
                  <Settings className="w-4 h-4 mr-2" />
                  账户设置
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/admin">
                  管理后台
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            欢迎回来！
          </h1>
          <p className="text-muted-foreground">
            继续您的日语听力训练之旅
          </p>
        </div>

        {/* 概览卡片 */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                总训练时长
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatTime(userSummary.totalTrainingTime)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                完成材料
              </CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {userSummary.completedMaterials}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                连续训练
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {userSummary.currentStreak}天
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                最后训练
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {userSummary.lastTrainedAt ? formatDate(userSummary.lastTrainedAt) : '今天'}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* 继续学习 */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Play className="h-5 w-5" />
                  <span>继续学习</span>
                </CardTitle>
                {currentSeries && (
                  <CardDescription>
                    当前系列：{currentSeries.title}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                {currentSeries ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold">{currentSeries.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {currentSeries.description}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {currentSeries.progress}/{currentSeries.totalEpisodes} 集
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>系列进度</span>
                        <span>{Math.round((currentSeries.progress / currentSeries.totalEpisodes) * 100)}%</span>
                      </div>
                      <Progress
                        value={(currentSeries.progress / currentSeries.totalEpisodes) * 100}
                        className="h-2"
                      />
                    </div>

                    <div className="flex space-x-2">
                      <Button className="flex-1" asChild>
                        <Link href={`/training/${recentProgress[0]?.id || 'sample'}`}>
                          <Play className="w-4 h-4 mr-2" />
                          继续训练
                        </Link>
                      </Button>
                      <Button variant="outline" asChild>
                        <Link href={`/series/${currentSeries.id}`}>
                          查看详情
                        </Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Play className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">
                      还没有开始训练，选择一个系列开始学习吧！
                    </p>
                    <Button asChild>
                      <Link href="/series">
                        <BookOpen className="w-4 h-4 mr-2" />
                        浏览系列
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 最近训练记录 */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>最近训练</CardTitle>
                <CardDescription>
                  您最近的训练记录
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recentProgress.length > 0 ? (
                  <div className="space-y-4">
                    {recentProgress.map((progress) => (
                      <div key={progress.id} className="space-y-2">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">
                              {progress.materialTitle}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              {progress.seriesTitle}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {Math.round((progress.position / progress.duration) * 100)}%
                          </Badge>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{formatDate(progress.trainedAt)}</span>
                          <span>{formatTime(progress.position)} / {formatTime(progress.duration)}</span>
                        </div>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href="/stats">查看全部记录</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      暂无训练记录
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 快速操作 */}
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle>快速操作</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <Button variant="outline" className="h-20 flex-col" asChild>
                  <Link href="/series">
                    <BookOpen className="h-6 w-6 mb-2" />
                    浏览系列
                  </Link>
                </Button>
                <Button variant="outline" className="h-20 flex-col" asChild>
                  <Link href="/stats">
                    <TrendingUp className="h-6 w-6 mb-2" />
                    查看统计
                  </Link>
                </Button>
                <Button variant="outline" className="h-20 flex-col" asChild>
                  <Link href="/account">
                    <Settings className="h-6 w-6 mb-2" />
                    账户设置
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
