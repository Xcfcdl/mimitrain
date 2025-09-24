"use client";

import Link from "next/link";
import type { SeriesMaterialSummary } from "@/types/series";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, FileText, PlayCircle } from "lucide-react";

interface MaterialListProps {
  materials: SeriesMaterialSummary[];
}

export function MaterialList({ materials }: MaterialListProps) {
  if (materials.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-12 text-center text-muted-foreground">
        该系列暂时没有训练材料
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {materials.map((material) => {
        const minutes = material.durationSeconds ? Math.round(material.durationSeconds / 60) : 0;
        return (
          <Card key={material.id}>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-semibold">
                  {material.episodeNumber ? `第 ${material.episodeNumber} 集 · ` : null}
                  {material.title}
                </CardTitle>
                {material.description ? (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {material.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {material.difficulty ? (
                  <Badge variant="secondary">{material.difficulty}</Badge>
                ) : null}
                {material.hasTranscript ? (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />字幕
                  </Badge>
                ) : (
                  <Badge variant="outline" className="flex items-center gap-1" title="暂无字幕">
                    <FileText className="h-3 w-3" />无字幕
                  </Badge>
                )}
                <Badge variant="outline" className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />{minutes} 分钟
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex justify-end">
              <Button asChild>
                <Link href={`/training/${material.id}`}>
                  <PlayCircle className="mr-2 h-4 w-4" /> 开始训练
                </Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
