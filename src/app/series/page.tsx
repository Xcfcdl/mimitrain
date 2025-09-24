"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SeriesList } from "@/components/series/SeriesList";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useSeriesStore } from "@/store/seriesStore";

export default function SeriesPage() {
  const router = useRouter();
  const { series, isLoading, error, fetchSeries, fetchCurrentSeries, setCurrentSeries, resetError } = useSeriesStore();

  useEffect(() => {
    fetchSeries().then(() => fetchCurrentSeries().catch(() => undefined)).catch(() => undefined);
    return () => {
      resetError();
    };
  }, [fetchCurrentSeries, fetchSeries, resetError]);

  const handleSetCurrent = async (seriesId: string) => {
    await setCurrentSeries(seriesId).catch(() => undefined);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <h1 className="text-xl font-semibold">系列管理</h1>
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> 返回
          </Button>
        </div>
      </header>

      <main className="container mx-auto space-y-6 px-4 py-8">
        {error ? (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <SeriesList series={series} onSelectSeries={handleSetCurrent} isLoading={isLoading} />
      </main>
    </div>
  );
}
