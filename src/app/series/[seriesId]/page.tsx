"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { SeriesDetail, SeriesMaterialSummary } from "@/types/series";
import { MaterialList } from "@/components/series/MaterialList";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Clock, ListChecks } from "lucide-react";
import { useSeriesStore } from "@/store/seriesStore";

export default function SeriesDetailPage() {
  const params = useParams<{ seriesId: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<SeriesDetail | null>(null);
  const [materials, setMaterials] = useState<SeriesMaterialSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { fetchSeriesDetail, fetchSeriesMaterials, setCurrentSeries, resetError } = useSeriesStore();

  useEffect(() => {
    const loadDetail = async () => {
      if (!params?.seriesId) return;
      try {
        setLoading(true);
        const detailData = await fetchSeriesDetail(params.seriesId);
        if (!detailData) {
          throw new Error("系列不存在或已被移除");
        }

        const materialsData = await fetchSeriesMaterials(params.seriesId);
        setDetail(detailData);
        setMaterials(materialsData);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : "加载系列详情失败");
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
    return () => {
      resetError();
    };
  }, [fetchSeriesDetail, fetchSeriesMaterials, params?.seriesId, resetError]);

  const totalMinutes = useMemo(() => {
    if (!detail) return 0;
    return Math.round(detail.totalDurationSeconds / 60);
  }, [detail]);

  const handleSetCurrent = async () => {
    if (!detail) return;
    try {
      setIsSaving(true);
      await setCurrentSeries(detail.id);
      setDetail((prev) => (prev ? { ...prev, isCurrent: true } : prev));
    } catch (err) {
      console.error(err);
      setError("设为当前系列失败，请稍后再试");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        正在加载系列详情...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> 返回
        </Button>
      </div>
    );
  }

  if (!detail) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> 返回
          </Button>
          <div className="flex items-center gap-3">
            {detail.isCurrent ? (
              <Badge>当前系列</Badge>
            ) : (
              <Button size="sm" onClick={handleSetCurrent} disabled={isSaving}>
                {isSaving ? "设定中..." : "设为当前系列"}
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto space-y-8 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-semibold">{detail.title}</CardTitle>
            <CardDescription>{detail.description ?? "暂无简介"}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <ListChecks className="h-4 w-4" />{detail.totalMaterials} 个材料
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />约 {totalMinutes} 分钟
              </span>
              {detail.createdAt ? (
                <span>创建于 {new Date(detail.createdAt).toLocaleDateString()}</span>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <section>
          <h2 className="mb-4 text-lg font-semibold">训练材料</h2>
          <MaterialList materials={materials} />
        </section>
      </main>
    </div>
  );
}
