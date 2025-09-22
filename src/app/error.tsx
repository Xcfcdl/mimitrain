"use client"

export default function Error({ error }: { error: Error & { digest?: string } }) {
  console.error(error)
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold">出错了</h1>
        <p className="text-muted-foreground">抱歉，页面渲染出现问题。</p>
      </div>
    </div>
  )
}

