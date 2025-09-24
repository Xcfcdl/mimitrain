"use client"

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserMenu } from "@/components/user-menu";
import { useAuth } from "@/hooks/use-auth";

export default function Home() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-primary">Mimi-Train</h1>
            <span className="text-sm text-muted-foreground">耳トレ</span>
          </div>
          <div className="flex items-center space-x-4">
            {isLoading ? (
              <div className="animate-pulse">
                <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
              </div>
            ) : isAuthenticated && user ? (
              <>
                <Link href="/dashboard">
                  <Button variant="outline">Dashboard</Button>
                </Link>
                <UserMenu user={user} onLogout={logout} />
              </>
            ) : (
              <Link href="/login">
                <Button>登录 / 注册</Button>
              </Link>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6">
            专业的日语听力训练平台
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            自带材料，精听训练，跟读练习，听写训练 - 让您的日语听力水平快速提升
          </p>
          {isAuthenticated && user ? (
            <Link href="/dashboard">
              <Button size="lg" className="text-lg px-8 py-3">
                进入 Dashboard
              </Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button size="lg" className="text-lg px-8 py-3">
                开始训练
              </Button>
            </Link>
          )}
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <span>🎵</span>
                <span>自定义材料</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                支持上传您自己的音频文件，或从 YouTube 等平台导入材料，打造个性化的学习内容
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <span>🔄</span>
                <span>AB句循环</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                设置A点和B点进行反复播放，配合变速功能，让您彻底掌握每一个句子的发音和语调
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <span>✍️</span>
                <span>在线听写</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                边听边打字，实时核对答案，提升听力理解能力和日语输入速度
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* How it works */}
        <div className="text-center">
          <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
            如何使用
          </h3>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                1
              </div>
              <h4 className="font-semibold mb-2">注册账户</h4>
              <p className="text-sm text-muted-foreground">使用激活码创建您的学习账户</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                2
              </div>
              <h4 className="font-semibold mb-2">导入材料</h4>
              <p className="text-sm text-muted-foreground">上传音频文件或导入在线内容</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                3
              </div>
              <h4 className="font-semibold mb-2">开始训练</h4>
              <p className="text-sm text-muted-foreground">使用各种训练模式提升听力</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                4
              </div>
              <h4 className="font-semibold mb-2">跟踪进度</h4>
              <p className="text-sm text-muted-foreground">查看学习统计和进度记录</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 text-center text-muted-foreground">
        <p>&copy; 2024 Mimi-Train. 专注于日语听力训练的在线平台.</p>
      </footer>
    </div>
  );
}
