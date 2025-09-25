"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AudioPlayer } from "@/components/training/AudioPlayer";
import { SubtitlePanel } from "@/components/training/SubtitlePanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTrainingStore } from "@/store/trainingStore";

export default function TrainingPage() {
  const params = useParams<{ materialId: string }>();
  const router = useRouter();
  const {
    material,
    transcript,
    isLoading,
    error,
    currentTime,
    playbackRate,
    loadMaterial,
    setCurrentTime,
    setPlaybackRate,
    saveProgress,
    reset,
    initialPosition,
  } = useTrainingStore();
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const [lastSavedPosition, setLastSavedPosition] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.materialId) return;
    loadMaterial(params.materialId);
    return () => {
      reset();
    };
  }, [loadMaterial, params?.materialId, reset]);

  useEffect(() => {
    if (seekTarget === null) return;
    const timeout = setTimeout(() => setSeekTarget(null), 300);
    return () => clearTimeout(timeout);
  }, [seekTarget]);

  useEffect(() => {
    setLastSavedPosition(initialPosition);
  }, [material?.id, initialPosition]);

  useEffect(() => {
    if (!material) return;
    const timeout = setTimeout(async () => {
      try {
        if (Math.abs(currentTime - lastSavedPosition) < 2) return;
        setLastSavedPosition(currentTime);
        setSaveError(null);
        await saveProgress(material.id, currentTime);
      } catch (err) {
        console.error(err);
        setSaveError("进度保存失败，请稍后重试");
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, [material, currentTime, lastSavedPosition, saveProgress]);

  const audioSrc = useMemo(() => {
    if (!material?.r2ObjectKey) return "";
    const workerOrigin = process.env.NEXT_PUBLIC_WORKER_URL ?? 'http://localhost:8787';
    if (/^https?:\/\//i.test(material.r2ObjectKey)) {
      return material.r2ObjectKey;
    }
    const origin = workerOrigin.replace(/\/+$/, '');
    const key = material.r2ObjectKey.replace(/^\/+/, '');
    return `${origin}/${key}`;
  }, [material?.r2ObjectKey]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> 正在加载训练内容...
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-sm text-destructive">{error ?? "训练材料不存在"}</p>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> 返回
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> 返回
          </Button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {material.seriesTitle ? (
              <Badge variant="secondary">{material.seriesTitle}</Badge>
            ) : null}
            {material.difficulty ? <Badge variant="outline">{material.difficulty}</Badge> : null}
          </div>
        </div>
      </header>

      <main className="container mx-auto space-y-6 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-semibold">{material.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AudioPlayer
              src={audioSrc}
              title={material.title}
              onProgressChange={(time) => setCurrentTime(time)}
              onPlaybackRateChange={setPlaybackRate}
              initialPlaybackRate={playbackRate}
              seekTo={seekTarget}
            />
            {saveError ? (
              <p className="text-xs text-destructive">{saveError}</p>
            ) : null}
          </CardContent>
        </Card>

        <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold">字幕</h2>
            <SubtitlePanel transcript={transcript} currentTime={currentTime} onSeek={setSeekTarget} />
          </div>
        </section>
      </main>
    </div>
  );
}
