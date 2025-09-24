"use client";

import type { TranscriptSegmentDTO } from "@/types/materials";

interface SubtitlePanelProps {
  transcript: TranscriptSegmentDTO[];
  currentTime: number;
  onSeek?: (_position: number) => void;
}

export function SubtitlePanel({ transcript, currentTime, onSeek }: SubtitlePanelProps) {
  if (transcript.length === 0) {
    return (
      <div className="rounded-lg border border-dashed bg-white/60 p-6 text-center text-sm text-muted-foreground">
        暂无字幕数据
      </div>
    );
  }

  return (
    <div className="space-y-2 overflow-y-auto rounded-lg border bg-white p-4 shadow-sm">
      {transcript.map((segment) => {
        const isActive = currentTime * 1000 >= segment.startTime && currentTime * 1000 < segment.endTime;
        return (
          <button
            key={segment.id}
            type="button"
            onClick={() => onSeek?.(segment.startTime / 1000)}
            className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
              isActive ? "bg-primary/10 text-primary" : "hover:bg-muted"
            }`}
          >
            <p className="text-sm font-medium">{segment.textOriginal}</p>
            {segment.textTranslation ? (
              <p className="text-xs text-muted-foreground">{segment.textTranslation}</p>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
