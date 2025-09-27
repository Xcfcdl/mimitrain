'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  User,
  Mail,
  Calendar,
  Settings,
  Bell,
  Shield,
  Database,
  Clock,
  BookOpen,
  TrendingUp,
  Activity,
  Download,
  Upload,
  Trash2,
  Save
} from 'lucide-react';
import type { UserProfile, UserStats, AccountSettings } from '@/types/user';

export default function AccountPage() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [settings, setSettings] = useState<AccountSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAccountData();
  }, []);

  const loadAccountData = async () => {
    try {
      // 加载用户资料
      const profileResponse = await fetch('/api/user/profile', {
        headers: { 'x-user-id': 'demo-user-id' }
      });
      const profile = await profileResponse.json();
      setUserProfile(profile);

      // 加载用户统计
      const statsResponse = await fetch('/api/user/stats', {
        headers: { 'x-user-id': 'demo-user-id' }
      });
      const stats = await statsResponse.json();
      setUserStats(stats);

      // 加载用户设置
      const settingsResponse = await fetch('/api/user/settings', {
        headers: { 'x-user-id': 'demo-user-id' }
      });
      const userSettings = await settingsResponse.json();
      setSettings(userSettings);
    } catch (error) {
      console.error('加载账户数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;

    setSaving(true);
    try {
      const response = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'demo-user-id'
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        // 显示成功消息
      }
    } catch (error) {
      console.error('保存设置失败:', error);
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`;
    }
    return `${minutes}分钟`;
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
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
              <a href="/" className="text-2xl font-bold text-primary">
                Mimi-Train
              </a>
              <nav className="hidden md:flex space-x-6">
                <a href="/dashboard" className="text-muted-foreground hover:text-foreground">
                  Dashboard
                </a>
                <a href="/series" className="text-muted-foreground hover:text-foreground">
                  系列管理
                </a>
                <a href="/stats" className="text-muted-foreground hover:text-foreground">
                  统计分析
                </a>
                <a href="/account" className="text-primary font-medium">
                  账户设置
                </a>
              </nav>
            </div>
            <Button size="sm" asChild>
              <a href="/admin">
                管理后台
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            账户设置
          </h1>
          <p className="text-muted-foreground">
            管理您的个人信息和偏好设置
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* 侧边栏 - 用户信息和统计 */}
          <div className="lg:col-span-1 space-y-6">
            {/* 用户信息卡片 */}
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="text-lg">
                      {userProfile?.email?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">
                      {userProfile?.email?.split('@')[0] || '用户'}
                    </CardTitle>
                    <CardDescription>
                      {userProfile?.email}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">角色</span>
                  <Badge variant={userProfile?.role === 'super_admin' ? 'default' : 'secondary'}>
                    {userProfile?.role === 'super_admin' ? '管理员' : '会员'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">状态</span>
                  <Badge variant={userProfile?.isActive ? 'default' : 'destructive'}>
                    {userProfile?.isActive ? '活跃' : '已停用'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">注册时间</span>
                  <span className="text-sm">
                    {userProfile?.createdAt ? formatDate(userProfile.createdAt) : '-'}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* 使用统计卡片 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5" />
                  <span>使用统计</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {userStats && (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">总训练时长</span>
                      </div>
                      <span className="text-sm font-medium">
                        {formatTime(userStats.totalTrainingTime)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">完成材料</span>
                      </div>
                      <span className="text-sm font-medium">
                        {userStats.completedMaterials}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">连续训练</span>
                      </div>
                      <span className="text-sm font-medium">
                        {userStats.currentStreak}天
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Upload className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">上传材料</span>
                      </div>
                      <span className="text-sm font-medium">
                        {userStats.totalMaterialsUploaded}
                      </span>
                    </div>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">存储空间</span>
                        <span className="text-sm font-medium">
                          {formatBytes(userStats.storageUsed)} / {formatBytes(userStats.storageLimit)}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{
                            width: `${(userStats.storageUsed / userStats.storageLimit) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 主要内容区域 */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="profile" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile">个人资料</TabsTrigger>
                <TabsTrigger value="preferences">学习偏好</TabsTrigger>
                <TabsTrigger value="notifications">通知设置</TabsTrigger>
                <TabsTrigger value="privacy">隐私设置</TabsTrigger>
              </TabsList>

              {/* 个人资料 */}
              <TabsContent value="profile">
                <Card>
                  <CardHeader>
                    <CardTitle>个人资料</CardTitle>
                    <CardDescription>
                      管理您的个人信息和账户设置
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="email">邮箱地址</Label>
                        <Input id="email" value={userProfile?.email || ''} disabled />
                        <p className="text-xs text-muted-foreground">
                          邮箱地址不可更改，如需修改请联系管理员
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="role">用户角色</Label>
                        <Input id="role" value={userProfile?.role === 'super_admin' ? '管理员' : '会员'} disabled />
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <h4 className="text-lg font-medium">数据管理</h4>
                      <div className="grid md:grid-cols-2 gap-4">
                        <Button variant="outline" className="h-20 flex-col">
                          <Download className="h-6 w-6 mb-2" />
                          导出训练数据
                        </Button>
                        <Button variant="outline" className="h-20 flex-col">
                          <Database className="h-6 w-6 mb-2" />
                          备份学习记录
                        </Button>
                      </div>
                      <div className="pt-4 border-t">
                        <Button variant="destructive" size="sm">
                          <Trash2 className="w-4 h-4 mr-2" />
                          删除账户
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          删除账户将永久移除所有数据，此操作不可恢复
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 学习偏好 */}
              <TabsContent value="preferences">
                <Card>
                  <CardHeader>
                    <CardTitle>学习偏好</CardTitle>
                    <CardDescription>
                      自定义您的学习体验
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {settings && (
                      <>
                        <div className="space-y-4">
                          <h4 className="text-lg font-medium">默认设置</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="difficulty">默认难度</Label>
                              <Select
                                value={settings.preferences.defaultDifficulty}
                                onValueChange={(value: 'beginner' | 'intermediate' | 'advanced') =>
                                  setSettings(prev => prev ? {
                                    ...prev,
                                    preferences: { ...prev.preferences, defaultDifficulty: value }
                                  } : null)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="beginner">初级</SelectItem>
                                  <SelectItem value="intermediate">中级</SelectItem>
                                  <SelectItem value="advanced">高级</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="playback-speed">默认播放速度</Label>
                              <Select
                                value={settings.preferences.defaultPlaybackSpeed.toString()}
                                onValueChange={(value) =>
                                  setSettings(prev => prev ? {
                                    ...prev,
                                    preferences: { ...prev.preferences, defaultPlaybackSpeed: parseInt(value) }
                                  } : null)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="50">0.5x</SelectItem>
                                  <SelectItem value="75">0.75x</SelectItem>
                                  <SelectItem value="100">1.0x</SelectItem>
                                  <SelectItem value="125">1.25x</SelectItem>
                                  <SelectItem value="150">1.5x</SelectItem>
                                  <SelectItem value="200">2.0x</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                          <h4 className="text-lg font-medium">播放设置</h4>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label>自动播放下一个</Label>
                                <p className="text-sm text-muted-foreground">
                                  当前材料播放完成后自动开始下一个
                                </p>
                              </div>
                              <Switch
                                checked={settings.preferences.autoPlayNext}
                                onCheckedChange={(checked) =>
                                  setSettings(prev => prev ? {
                                    ...prev,
                                    preferences: { ...prev.preferences, autoPlayNext: checked }
                                  } : null)
                                }
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label>默认显示字幕</Label>
                                <p className="text-sm text-muted-foreground">
                                  新材料默认开启字幕显示
                                </p>
                              </div>
                              <Switch
                                checked={settings.preferences.showSubtitles}
                                onCheckedChange={(checked) =>
                                  setSettings(prev => prev ? {
                                    ...prev,
                                    preferences: { ...prev.preferences, showSubtitles: checked }
                                  } : null)
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 通知设置 */}
              <TabsContent value="notifications">
                <Card>
                  <CardHeader>
                    <CardTitle>通知设置</CardTitle>
                    <CardDescription>
                      管理您接收的通知类型
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {settings && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>邮件通知</Label>
                            <p className="text-sm text-muted-foreground">
                              接收重要的账户和学习相关邮件
                            </p>
                          </div>
                          <Switch
                            checked={settings.notifications.emailNotifications}
                            onCheckedChange={(checked) =>
                              setSettings(prev => prev ? {
                                ...prev,
                                notifications: { ...prev.notifications, emailNotifications: checked }
                              } : null)
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>训练提醒</Label>
                            <p className="text-sm text-muted-foreground">
                              当您长时间未训练时发送提醒
                            </p>
                          </div>
                          <Switch
                            checked={settings.notifications.trainingReminders}
                            onCheckedChange={(checked) =>
                              setSettings(prev => prev ? {
                                ...prev,
                                notifications: { ...prev.notifications, trainingReminders: checked }
                              } : null)
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>进度更新</Label>
                            <p className="text-sm text-muted-foreground">
                              完成训练目标时的进度通知
                            </p>
                          </div>
                          <Switch
                            checked={settings.notifications.progressUpdates}
                            onCheckedChange={(checked) =>
                              setSettings(prev => prev ? {
                                ...prev,
                                notifications: { ...prev.notifications, progressUpdates: checked }
                              } : null)
                            }
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* 隐私设置 */}
              <TabsContent value="privacy">
                <Card>
                  <CardHeader>
                    <CardTitle>隐私设置</CardTitle>
                    <CardDescription>
                      管理您的隐私和数据收集偏好
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {settings && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>个人资料可见性</Label>
                            <p className="text-sm text-muted-foreground">
                              控制其他用户是否能看到您的个人资料
                            </p>
                          </div>
                          <Select
                            value={settings.privacy.profileVisibility}
                            onValueChange={(value: 'public' | 'private') =>
                              setSettings(prev => prev ? {
                                ...prev,
                                privacy: { ...prev.privacy, profileVisibility: value }
                              } : null)
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="public">公开</SelectItem>
                              <SelectItem value="private">私密</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>分享学习进度</Label>
                            <p className="text-sm text-muted-foreground">
                              允许与他人分享您的学习成就和进度
                            </p>
                          </div>
                          <Switch
                            checked={settings.privacy.shareProgress}
                            onCheckedChange={(checked) =>
                              setSettings(prev => prev ? {
                                ...prev,
                                privacy: { ...prev.privacy, shareProgress: checked }
                              } : null)
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>数据收集</Label>
                            <p className="text-sm text-muted-foreground">
                              允许收集匿名使用数据以改进服务
                            </p>
                          </div>
                          <Switch
                            checked={settings.privacy.allowDataCollection}
                            onCheckedChange={(checked) =>
                              setSettings(prev => prev ? {
                                ...prev,
                                privacy: { ...prev.privacy, allowDataCollection: checked }
                              } : null)
                            }
                          />
                        </div>

                        <Separator />

                        <div className="space-y-4">
                          <h4 className="text-lg font-medium">数据权利</h4>
                          <div className="grid md:grid-cols-2 gap-4">
                            <Button variant="outline" className="h-16 flex-col">
                              <Download className="h-5 w-5 mb-1" />
                              下载我的数据
                            </Button>
                            <Button variant="outline" className="h-16 flex-col">
                              <Shield className="h-5 w-5 mb-1" />
                              隐私政策
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* 保存按钮 */}
            <div className="flex justify-end mt-6">
              <Button onClick={handleSaveSettings} disabled={saving}>
                <Save className="w-4 h-4 mr-2" />
                {saving ? '保存中...' : '保存设置'}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}