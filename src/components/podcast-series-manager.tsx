"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SeriesCard } from "@/components/series/SeriesCard";
import { MaterialList } from "@/components/series/MaterialList";
import { useSeriesStore } from "@/store/seriesStore";

export function PodcastSeriesManager() {
  const { series, materialsMap, isLoading, fetchSeries, fetchSeriesMaterials, setCurrentSeries, error, resetError } =
    useSeriesStore();
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);

  useEffect(() => {
    fetchSeries().catch(() => undefined);
    return () => {
      resetError();
    };
  }, [fetchSeries, resetError]);

  useEffect(() => {
    if (!selectedSeriesId) return;
    if (materialsMap[selectedSeriesId]) return;
    setIsLoadingMaterials(true);
    fetchSeriesMaterials(selectedSeriesId)
      .catch(() => undefined)
      .finally(() => setIsLoadingMaterials(false));
  }, [fetchSeriesMaterials, materialsMap, selectedSeriesId]);

  const materials = selectedSeriesId ? materialsMap[selectedSeriesId] ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">系列内容概览</h2>
        <Button variant="outline" size="sm" asChild>
          <Link href="/series">打开会员端系列页</Link>
        </Button>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr,1fr]">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-base font-semibold">系列列表</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">正在加载系列...</div>
            ) : series.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                暂无系列，请先上传材料
              </div>
            ) : (
              <div className="space-y-4">
                {series.map((item) => (
                  <div key={item.id} onClick={() => setSelectedSeriesId(item.id)}>
                    <SeriesCard series={item} onSelect={(id) => setCurrentSeries(id).catch(() => undefined)} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-base font-semibold">材料列表</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedSeriesId ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                请选择左侧系列查看材料
              </div>
            ) : isLoadingMaterials && !materials.length ? (
              <div className="py-12 text-center text-sm text-muted-foreground">正在加载材料...</div>
            ) : (
              <MaterialList materials={materials} />
            )}
          </CardContent>
        </Card>
      </div>

      <Separator />
      <p className="text-xs text-muted-foreground">
        提示：此视图仅显示会员端可见数据，更多管理操作请前往材料上传与任务面板。
      </p>
    </div>
  );
}
