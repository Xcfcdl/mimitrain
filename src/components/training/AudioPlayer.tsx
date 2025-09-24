"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Pause, Play } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  title?: string;
  initialPosition?: number;
  initialPlaybackRate?: number;
  onProgressChange?: (_position: number, _duration: number) => void;
  onPlaybackRateChange?: (_rate: number) => void;
  seekTo?: number | null;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function AudioPlayer({
  src,
  title,
  initialPosition = 0,
  initialPlaybackRate = 1,
  onProgressChange,
  onPlaybackRateChange,
  seekTo = null,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialPosition);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(initialPlaybackRate);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoaded = () => {
      setDuration(audio.duration || 0);
      if (initialPosition > 0) {
        audio.currentTime = initialPosition;
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      onProgressChange?.(audio.currentTime, audio.duration || 0);
    };

    const handleEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoaded);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [initialPosition, onProgressChange]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (seekTo === null || Number.isNaN(seekTo)) return;
    audio.currentTime = seekTo;
    setCurrentTime(seekTo);
  }, [seekTo]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(console.error);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (value: number | number[]) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newPosition = Array.isArray(value) ? value[0] : value;
    audio.currentTime = newPosition;
    setCurrentTime(newPosition);
    onProgressChange?.(newPosition, audio.duration || 0);
  };

  const handleRateChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const rate = Number(event.target.value);
    setPlaybackRate(rate);
    onPlaybackRateChange?.(rate);
  };

  const formattedTime = useMemo(() => formatTime(currentTime), [currentTime]);
  const formattedDuration = useMemo(() => formatTime(duration), [duration]);

  return (
    <div className="space-y-4 rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">当前材料</p>
          <h2 className="text-lg font-semibold">{title ?? "未命名音频"}</h2>
        </div>
        <Button onClick={togglePlay} size="sm">
          {isPlaying ? (
            <>
              <Pause className="mr-2 h-4 w-4" /> 暂停
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" /> 播放
            </>
          )}
        </Button>
      </div>

      <div className="space-y-2">
        <input
          type="range"
          min={0}
          max={duration || Math.max(currentTime, initialPosition, 1)}
          step={0.5}
          value={Math.min(currentTime, duration || initialPosition)}
          onChange={(event) => handleSeek(Number(event.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formattedTime}</span>
          <span>{formattedDuration}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor="playbackRate" className="text-xs text-muted-foreground">
          倍速
        </Label>
        <select
          id="playbackRate"
          value={playbackRate}
          onChange={handleRateChange}
          className="rounded-md border px-3 py-1 text-sm"
        >
          {PLAYBACK_RATES.map((rate) => (
            <option key={rate} value={rate}>
              {rate.toFixed(2)}x
            </option>
          ))}
        </select>
      </div>

      <audio ref={audioRef} src={src} preload="metadata" />
    </div>
  );
}

function formatTime(value: number) {
  if (!value || Number.isNaN(value)) return "00:00";
  const minutes = Math.floor(value / 60).toString().padStart(2, "0");
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
