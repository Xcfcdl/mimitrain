"use client";

import { useMemo, useState } from "react";
import type { SeriesSummary } from "@/types/series";
import { Input } from "@/components/ui/input";
import { SeriesCard } from "./SeriesCard";
import { Search } from "lucide-react";

interface SeriesListProps {
  series: SeriesSummary[];
  onSelectSeries?: (_seriesId: string) => void;
  isLoading?: boolean;
}

export function SeriesList({ series, onSelectSeries, isLoading }: SeriesListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredSeries = useMemo(() => {
    if (!searchTerm.trim()) {
      return series;
    }
    const keyword = searchTerm.toLowerCase();
    return series.filter((item) =>
      item.title.toLowerCase().includes(keyword) ||
      (item.description ?? "").toLowerCase().includes(keyword)
    );
  }, [series, searchTerm]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        正在加载系列...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="搜索系列或描述"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="pl-9"
        />
      </div>

      {filteredSeries.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center text-muted-foreground">
          未找到匹配的系列，尝试调整搜索词
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredSeries.map((item) => (
            <SeriesCard key={item.id} series={item} onSelect={onSelectSeries} />
          ))}
        </div>
      )}
    </div>
  );
}
