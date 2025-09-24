"use client";

import Link from "next/link";
import type { SeriesSummary } from "@/types/series";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, ListChecks } from "lucide-react";

interface SeriesCardProps {
  series: SeriesSummary;
  onSelect?: (_seriesId: string) => void;
}

export function SeriesCard({ series, onSelect }: SeriesCardProps) {
  const totalMinutes = Math.round(series.totalDurationSeconds / 60);

  return (
    <Card className={series.isCurrent ? "border-primary" : undefined}>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              {series.title}
              {series.isCurrent ? (
                <Badge variant="default">当前系列</Badge>
              ) : null}
            </CardTitle>
            <CardDescription className="line-clamp-2">
              {series.description ?? "暂无简介"}
            </CardDescription>
          </div>
          <Badge variant="outline">{series.totalMaterials} 材料</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <ListChecks className="h-4 w-4" />
            <span>{series.totalMaterials} 个材料</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{totalMinutes} 分钟</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/series/${series.id}`}>查看详情</Link>
        </Button>
        {series.isCurrent ? null : (
          <Button size="sm" onClick={() => onSelect?.(series.id)}>
            设为当前
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
