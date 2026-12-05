import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";

interface AudioLessonPlayerProps {
  audioUrl: string;
  titel: string;
  tema?: string | null;
  lektionLabel: string;
  lang?: "sv" | "en";
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AudioLessonPlayer({
  audioUrl,
  titel,
  tema,
  lektionLabel,
  lang = "sv",
}: AudioLessonPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef(false);
  const fallbackWaveRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Reset state when audioUrl changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [audioUrl]);

  // Draw waveform loop
  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bars = 44;
    const dataArray = analyserRef.current
      ? new Uint8Array(analyserRef.current.frequencyBinCount)
      : null;

    function draw(timeMs: number) {
      if (!canvas || !ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      let hasLiveSignal = false;
      if (isPlaying && analyserRef.current && dataArray && !fallbackWaveRef.current) {
        analyserRef.current.getByteFrequencyData(dataArray);
        for (let i = 0; i < dataArray.length; i++) {
          if (dataArray[i] > 2) {
            hasLiveSignal = true;
            break;
          }
        }
      }

      const barGap = 4;
      const barWidth = Math.max(2, (width - barGap * (bars - 1)) / bars);
      const centerY = height / 2;

      for (let i = 0; i < bars; i++) {
        let amplitude = 0.08;

        if (isPlaying) {
          if (hasLiveSignal && dataArray) {
            const binIndex = Math.min(
              dataArray.length - 1,
              Math.floor((i / bars) * (dataArray.length * 0.65))
            );
            amplitude = Math.max(0.12, dataArray[binIndex] / 255);
          } else {
            // Clean fallback motion if browser restricts Web Audio CORS
            const t = timeMs * 0.006;
            const wave =
              Math.sin(t + i * 0.45) * 0.35 +
              Math.cos(t * 1.4 - i * 0.3) * 0.25 +
              0.4;
            amplitude = Math.max(0.14, Math.min(0.9, wave));
          }
        } else {
          amplitude = 0.08 + Math.sin(i * 0.4) * 0.03;
        }

        const barHeight = Math.max(4, amplitude * (height - 8));
        const x = i * (barWidth + barGap);
        const y = centerY - barHeight / 2;

        ctx.fillStyle = isPlaying ? "#FFA8CD" : "rgba(249, 248, 245, 0.35)";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  function setupAudioGraph() {
    const audioEl = audioRef.current;
    if (!audioEl || sourceConnectedRef.current) return;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (!AudioCtx) {
        fallbackWaveRef.current = true;
        return;
      }

      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;

      const source = ctx.createMediaElementSource(audioEl);
      source.connect(analyser);
      analyser.connect(ctx.destination);

      analyserRef.current = analyser;
      sourceConnectedRef.current = true;
    } catch {
      fallbackWaveRef.current = true;
    }
  }

  async function togglePlay() {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (isPlaying) {
      audioEl.pause();
      setIsPlaying(false);
      return;
    }

    setupAudioGraph();
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      try {
        await audioCtxRef.current.resume();
      } catch {
        // Ignore resume failure
      }
    }

    try {
      await audioEl.play();
      setIsPlaying(true);
    } catch (err) {
      console.error("Playback failed:", err);
    }
  }

  function skipSeconds(delta: number) {
    const audioEl = audioRef.current;
    if (!audioEl) return;
    const next = Math.max(0, Math.min(duration || audioEl.duration || 0, audioEl.currentTime + delta));
    audioEl.currentTime = next;
    setCurrentTime(next);
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
    setCurrentTime(val);
  }

  function cyclePlaybackRate() {
    const rates = [1, 1.25, 1.5];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  }

  return (
    <div className="bg-[#090023] text-[#F9F8F5] rounded-3xl p-8 sm:p-10 border border-white/15 shadow-xl font-serif space-y-7">
      <audio
        ref={audioRef}
        src={audioUrl}
        crossOrigin="anonymous"
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Rund bild på Peter mot mörk botten */}
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="size-36 sm:size-44 rounded-full bg-white overflow-hidden border-2 border-white/20 shadow-lg shrink-0">
          <img
            src="/peter_abramsgard_portrattbild.png"
            alt="Peter Abramsgård"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#F9F8F5] bg-white/10 px-3 py-1 rounded-full inline-block">
            {lektionLabel}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F9F8F5] leading-snug">
            {titel}
          </h2>
          {tema && (
            <p className="text-base text-[#F9F8F5]/85 max-w-md mx-auto">
              {tema}
            </p>
          )}
        </div>
      </div>

      {/* Levande röstvåg */}
      <div className="py-2">
        <canvas
          ref={canvasRef}
          className="w-full h-16 block"
          aria-label={lang === "en" ? "Audio waveform" : "Röstvåg"}
        />
      </div>

      {/* Tidslinje */}
      <div className="space-y-2">
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={Math.min(currentTime, duration || 100)}
          onChange={handleSeek}
          aria-label={lang === "en" ? "Seek audio" : "Spola i ljudfilen"}
          className="w-full accent-[#FFA8CD] cursor-pointer h-1.5 bg-white/20 rounded-lg"
        />
        <div className="flex justify-between text-xs text-[#F9F8F5]/80 tabular-nums">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Kontroller */}
      <div className="flex items-center justify-center gap-4 pt-1">
        <button
          type="button"
          onClick={() => skipSeconds(-15)}
          className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-[#F9F8F5] transition-colors cursor-pointer"
          aria-label={lang === "en" ? "Rewind 15 seconds" : "Spola bakåt 15 sekunder"}
          title="-15s"
        >
          <RotateCcw className="size-4" />
        </button>

        <button
          type="button"
          onClick={togglePlay}
          className="size-14 rounded-full bg-[#FFA8CD] hover:bg-[#ff94be] text-[#090023] flex items-center justify-center transition-all cursor-pointer shadow-md"
          aria-label={
            isPlaying
              ? lang === "en"
                ? "Pause"
                : "Pausa"
              : lang === "en"
                ? "Play"
                : "Spela"
          }
        >
          {isPlaying ? <Pause className="size-6" /> : <Play className="size-6 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={() => skipSeconds(15)}
          className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-[#F9F8F5] transition-colors cursor-pointer"
          aria-label={lang === "en" ? "Forward 15 seconds" : "Spola framåt 15 sekunder"}
          title="+15s"
        >
          <RotateCw className="size-4" />
        </button>

        <button
          type="button"
          onClick={cyclePlaybackRate}
          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-[#F9F8F5] transition-colors cursor-pointer ml-2"
          aria-label={lang === "en" ? "Playback speed" : "Uppspelningshastighet"}
        >
          {playbackRate}x
        </button>
      </div>
    </div>
  );
}
