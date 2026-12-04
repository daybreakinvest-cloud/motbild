Här är hela koden för kategoriträdet, inloggningen (Google + e-post/lösenord),
avbockningen (både lokalt utan inloggning och privat i Supabase med automatisk
synk vid inloggning), lektionssidorna med ljudspelare + realtids-röstvåg +
nedladdningsbar outline + artikellänkar + Swish/Stripe, samt Google-indexering i
sitemap.ts.

Lägg in filerna i GitHub i denna ordning:

1. Ny fil: src/lib/studion.ts

import { supabase } from "@/lib/supabase";

export interface StudionKategoriNod {
  id: string;
  namn: string;
  namnEn: string;
  underkategorier?: StudionKategoriNod[];
}

export const STUDION_KATEGORI_TRAD: StudionKategoriNod[] = [
  {
    id: "efesierbrevet",
    namn: "Efesierbrevet",
    namnEn: "Ephesians",
  },
];

export interface StudionLektionRow {
  id: string;
  slug: string;
  kategori_id: string;
  lektion_nr: number;
  titel: string;
  tema: string | null;
  beskrivning: string | null;
  varaktighet: string | null;
  ar_oppen: boolean;
  publicerad: boolean;
  publicerad_at: string | null;
  reviderad_at: string | null;
  slug_en: string | null;
  titel_en: string | null;
  tema_en: string | null;
  beskrivning_en: string | null;
  oversatt_till_engelska: boolean;
}

export interface StudionLektionInnehall {
  lektion_id: string;
  audio_url: string;
  outline: string | null;
  relaterade_artiklar: string[] | null;
  audio_url_en: string | null;
  outline_en: string | null;
}

export interface RelateradArtikelLink {
  id: string;
  slug: string;
  slug_en: string | null;
  titel: string;
  titel_en: string | null;
  oversatt_till_engelska: boolean;
  oversattningsstatus: string;
}

const LOCAL_CHECKED_KEY = "motbild_studion_avbockade";

export async function fetchSwedishLessons(): Promise<StudionLektionRow[]> {
  const { data, error } = await supabase
    .from("studion_lektioner")
    .select("*")
    .eq("publicerad", true)
    .order("lektion_nr", { ascending: true });

  if (error) {
    console.error("Error fetching Swedish lessons:", error);
    return [];
  }
  return (data ?? []) as StudionLektionRow[];
}

export async function fetchSwedishLessonBySlug(
  slug: string
): Promise<StudionLektionRow | null> {
  const { data, error } = await supabase
    .from("studion_lektioner")
    .select("*")
    .eq("publicerad", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Error fetching Swedish lesson:", error);
    return null;
  }
  return (data as StudionLektionRow | null) ?? null;
}

export async function fetchEnglishLessons(): Promise<StudionLektionRow[]> {
  const { data, error } = await supabase
    .from("studion_lektioner")
    .select("*")
    .eq("publicerad", true)
    .eq("oversatt_till_engelska", true)
    .not("slug_en", "is", null)
    .order("lektion_nr", { ascending: true });

  if (error) {
    console.error("Error fetching English lessons:", error);
    return [];
  }
  return (data ?? []) as StudionLektionRow[];
}

export async function fetchEnglishLessonBySlug(
  slugEn: string
): Promise<StudionLektionRow | null> {
  const { data, error } = await supabase
    .from("studion_lektioner")
    .select("*")
    .eq("publicerad", true)
    .eq("oversatt_till_engelska", true)
    .eq("slug_en", slugEn)
    .maybeSingle();

  if (error) {
    console.error("Error fetching English lesson:", error);
    return null;
  }
  return (data as StudionLektionRow | null) ?? null;
}

export async function fetchLessonContent(
  lektionId: string
): Promise<StudionLektionInnehall | null> {
  const { data, error } = await supabase
    .from("studion_lektion_innehall")
    .select("*")
    .eq("lektion_id", lektionId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching lesson content:", error);
    return null;
  }
  return (data as StudionLektionInnehall | null) ?? null;
}

export async function fetchRelatedArticles(
  slugs: string[]
): Promise<RelateradArtikelLink[]> {
  if (!slugs || slugs.length === 0) return [];
  const { data, error } = await supabase
    .from("artiklar")
    .select(
      "id, slug, slug_en, titel, titel_en, oversatt_till_engelska, oversattningsstatus"
    )
    .eq("publicerad", true)
    .in("slug", slugs);

  if (error) {
    console.error("Error fetching related articles:", error);
    return [];
  }
  return (data ?? []) as RelateradArtikelLink[];
}

export function getLocalCheckedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CHECKED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function setLocalCheckedIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_CHECKED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleLocalChecked(lektionId: string): string[] {
  const current = getLocalCheckedIds();
  const next = current.includes(lektionId)
    ? current.filter((id) => id !== lektionId)
    : [...current, lektionId];
  setLocalCheckedIds(next);
  return next;
}

export async function fetchUserCheckedIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("studion_avbockningar")
    .select("lektion_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Error fetching user progress:", error);
    return [];
  }
  return (data ?? []).map((row: { lektion_id: string }) => row.lektion_id);
}

export async function syncLocalChecksToUser(userId: string): Promise<string[]> {
  const existing = await fetchUserCheckedIds(userId);
  const localIds = getLocalCheckedIds();
  const missing = localIds.filter((id) => !existing.includes(id));

  if (missing.length > 0) {
    const rows = missing.map((lektion_id) => ({ user_id: userId, lektion_id }));
    const { error } = await supabase.from("studion_avbockningar").insert(rows);
    if (error) {
      console.error("Error syncing local checkmarks:", error);
    }
  }

  return fetchUserCheckedIds(userId);
}

export async function toggleUserChecked(
  userId: string,
  lektionId: string,
  currentlyChecked: boolean
): Promise<boolean> {
  if (currentlyChecked) {
    const { error } = await supabase
      .from("studion_avbockningar")
      .delete()
      .eq("user_id", userId)
      .eq("lektion_id", lektionId);

    if (error) {
      console.error("Error removing checkmark:", error);
      return false;
    }
    return true;
  }

  const { error } = await supabase
    .from("studion_avbockningar")
    .insert({ user_id: userId, lektion_id: lektionId });

  if (error) {
    console.error("Error saving checkmark:", error);
    return false;
  }
  return true;
}

export function downloadOutlineFile(params: {
  slug: string;
  titel: string;
  tema?: string | null;
  outline: string;
  lang: "sv" | "en";
}) {
  const header =
    params.lang === "en"
      ? `${params.titel}\n${params.tema ? `Theme: ${params.tema}\n` : ""}Motbild – The Studio Bible School\n========================================\n\n`
      : `${params.titel}\n${params.tema ? `Tema: ${params.tema}\n` : ""}Motbild – Bibelskolan Studion\n========================================\n\n`;

  const blob = new Blob([header + params.outline], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${params.slug}-${params.lang === "en" ? "study-guide" : "studieplan"}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

2. Ny fil: src/components/AudioLessonPlayer.tsx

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

3. Ny fil: src/components/StudionAuthCard.tsx

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Lock, Mail } from "lucide-react";

interface StudionAuthCardProps {
  lang?: "sv" | "en";
  title?: string;
  subtitle?: string;
}

export function StudionAuthCard({
  lang = "sv",
  title,
  subtitle,
}: StudionAuthCardProps) {
  const isEn = lang === "en";
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [namn, setNamn] = useState("");
  const [epost, setEpost] = useState("");
  const [losenord, setLosenord] = useState("");
  const [laddar, setLaddar] = useState(false);
  const [fel, setFel] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleGoogleLogin() {
    setFel(null);
    setInfo(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.href,
      },
    });
    if (error) {
      setFel(
        isEn
          ? "Could not start Google sign-in. Please try again."
          : "Kunde inte starta Google-inloggningen. Försök igen."
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFel(null);
    setInfo(null);
    setLaddar(true);

    const cleanEmail = epost.trim().toLowerCase();

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: losenord,
        options: {
          emailRedirectTo: window.location.href,
          data: {
            namn: namn.trim(),
            full_name: namn.trim(),
          },
        },
      });

      if (error) {
        setFel(error.message);
      } else if (data.user && !data.session) {
        setInfo(
          isEn
            ? "Check your inbox and click the confirmation link we just sent you to unlock your study room."
            : "Kolla din inkorg och klicka på bekräftelselänken vi just skickade till dig för att öppna ditt studierum."
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: losenord,
      });

      if (error) {
        setFel(
          isEn
            ? "Invalid email or password."
            : "Fel e-postadress eller lösenord."
        );
      }
    }

    setLaddar(false);
  }

  return (
    <div className="bg-white border border-black/10 rounded-3xl p-8 sm:p-10 shadow-xs max-w-lg mx-auto space-y-6 font-serif text-[#090023]">
      <div className="text-center space-y-2">
        <div className="size-11 rounded-2xl bg-[#f3f0ed] flex items-center justify-center mx-auto">
          <Lock className="size-5 text-[#090023]" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#090023]">
          {title ??
            (isEn
              ? "Sign in to access your study room"
              : "Logga in till ditt studierum")}
        </h2>
        <p className="text-base text-[#090023] leading-relaxed">
          {subtitle ??
            (isEn
              ? "The first lesson in each epistle is open to everyone. From lesson 2 onward, a cost-free study account is required."
              : "Första lektionen i varje brev är öppen för alla. Från lektion 2 och framåt krävs ett kostnadsfritt studiekonto.")}
        </p>
      </div>

      {/* Google-inloggning */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full py-3.5 px-4 bg-[#f3f0ed] hover:bg-[#e8e3de] border border-black/15 rounded-xl font-bold text-xs uppercase tracking-widest text-[#090023] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
      >
        <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#090023"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
          />
        </svg>
        {isEn ? "Continue with Google" : "Fortsätt med Google"}
      </button>

      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-[#090023]/60">
        <span className="h-px flex-1 bg-black/10" />
        <span>{isEn ? "or" : "eller"}</span>
        <span className="h-px flex-1 bg-black/10" />
      </div>

      {/* Växla mellan Skapa konto / Logga in */}
      <div className="grid grid-cols-2 gap-2 bg-[#f3f0ed] p-1 rounded-xl">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setFel(null);
            setInfo(null);
          }}
          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            mode === "signup"
              ? "bg-[#090023] text-[#F9F8F5]"
              : "text-[#090023]"
          }`}
        >
          {isEn ? "Create account" : "Skapa konto"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setFel(null);
            setInfo(null);
          }}
          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            mode === "login"
              ? "bg-[#090023] text-[#F9F8F5]"
              : "text-[#090023]"
          }`}
        >
          {isEn ? "Sign in" : "Logga in"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
              {isEn ? "Name *" : "Namn *"}
            </label>
            <input
              type="text"
              required
              value={namn}
              onChange={(e) => setNamn(e.target.value)}
              placeholder={isEn ? "Your name" : "Ditt namn"}
              className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
            {isEn ? "Email *" : "E-post *"}
          </label>
          <input
            type="email"
            required
            value={epost}
            onChange={(e) => setEpost(e.target.value)}
            placeholder={isEn ? "name@example.com" : "namn@exempel.se"}
            className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
            {isEn ? "Password *" : "Lösenord *"}
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={losenord}
            onChange={(e) => setLosenord(e.target.value)}
            placeholder={isEn ? "At least 6 characters" : "Minst 6 tecken"}
            className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
          />
        </div>

        {fel && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
            {fel}
          </div>
        )}

        {info && (
          <div className="p-3.5 rounded-xl bg-[#f3f0ed] border border-black/10 text-xs text-[#090023] flex items-start gap-2 leading-relaxed">
            <Mail className="size-4 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={laddar}
          className="w-full py-3.5 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-bold text-xs uppercase tracking-widest transition-all cursor-pointer disabled:opacity-60"
        >
          {laddar
            ? isEn
              ? "Please wait..."
              : "Vänta..."
            : mode === "signup"
              ? isEn
                ? "Create account"
                : "Skapa studiekonto"
              : isEn
                ? "Sign in"
                : "Logga in"}
        </button>
      </form>
    </div>
  );
}

4. Uppdatera src/routes/studion.index.tsx

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import {
  STUDION_KATEGORI_TRAD,
  type StudionKategoriNod,
  type StudionLektionRow,
  fetchSwedishLessons,
  getLocalCheckedIds,
  toggleLocalChecked,
  syncLocalChecksToUser,
  toggleUserChecked,
} from "@/lib/studion";
import { StudionAuthCard } from "@/components/StudionAuthCard";
import {
  Search,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Circle,
  Lock,
  LogOut,
  X,
} from "lucide-react";

export const Route = createFileRoute("/studion/")({
  component: StudionIndexPage,
});

const KORT = [
  {
    etikett: "IDÉ & INRIKTNING",
    rubrik: "En dynamisk skola i eget tempo",
    stycken: [
      "Studion är en öppen bibelskola utan låst läroplan eller krav på färdiga kurspaket. Undervisningen går systematiskt igenom Nya testamentets brev med fokus på kristen tro och personlig efterföljd, mot en bibliskt unitarisk bakgrund.",
      "Målet är en fördjupning för dig som har en genuin hunger och vill överlåta dig till Skriften.",
    ],
  },
  {
    etikett: "METODIK & PEDAGOGIK",
    rubrik: "Old school med ny teknik",
    stycken: [
      "Undervisningen består av ljudlektioner på cirka 40 minuter. Du följer med i Bibeln och för egna anteckningar. Det finns en logisk, rekommenderad ordning genom varje brev och tema, men du har full frihet att studera i den följd du själv vill.",
      "Här finns inga prov eller quiz – Ordet ska få sjunka in på djupet.",
    ],
  },
  {
    etikett: "VERKTYG & TEKNIK",
    rubrik: "Avskalad ljudupplevelse",
    stycken: [
      "Till varje lektion finns en automatiserad outline/studieplan bredvid ljudfilen som kan laddas ner, samt direktlänkar till relevanta fördjupningsartiklar under Artiklar.",
    ],
  },
  {
    etikett: "PERSONLIGT STUDIERUM",
    rubrik: "Garanterad säkerhet, integritet & Trygghet",
    stycken: [
      "Med inloggning via Google eller e-post och lösenord får du ett privat och intimt digitalt studierum. Där kan du bocka av avklarade lektioner och hålla koll på din egen studieprocess, helt skyddat.",
      "Första lektionen i varje brev är öppen och sökbar på Google – resten kräver inloggning.",
    ],
  },
  {
    etikett: "FINANSIERING",
    rubrik: "Ge av hjärtat",
    stycken: [
      "Varje lektion är 100 % reklamfri och kostnadsfri utan betalvägg, med möjlighet till frivilliga donationer.",
    ],
  },
];

function StudionIndexPage() {
  const [lektioner, setLektioner] = useState<StudionLektionRow[]>([]);
  const [laddar, setLaddar] = useState(true);
  const [sokord, setSokord] = useState("");
  const [valdKategori, setValdKategori] = useState<string | null>(null);
  const [oppnadeNoder, setOppnadeNoder] = useState<string[]>(["efesierbrevet"]);

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [avbockadeIds, setAvbockadeIds] = useState<string[]>([]);
  const [visaLoginModal, setVisaLoginModal] = useState(false);

  useEffect(() => {
    let active = true;

    fetchSwedishLessons().then((data) => {
      if (active) {
        setLektioner(data);
        setLaddar(false);
      }
    });

    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      if (data.user) {
        setUserId(data.user.id);
        setUserEmail(data.user.email ?? null);
        const synced = await syncLocalChecksToUser(data.user.id);
        if (active) setAvbockadeIds(synced);
      } else {
        setAvbockadeIds(getLocalCheckedIds());
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUserId(session.user.id);
          setUserEmail(session.user.email ?? null);
          setVisaLoginModal(false);
          const synced = await syncLocalChecksToUser(session.user.id);
          if (active) setAvbockadeIds(synced);
        } else {
          setUserId(null);
          setUserEmail(null);
          setAvbockadeIds(getLocalCheckedIds());
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  function togglaNod(id: string) {
    setOppnadeNoder((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id]
    );
  }

  async function handleToggleCheck(lektionId: string) {
    const currentlyChecked = avbockadeIds.includes(lektionId);

    if (userId) {
      setAvbockadeIds((prev) =>
        currentlyChecked
          ? prev.filter((id) => id !== lektionId)
          : [...prev, lektionId]
      );
      const ok = await toggleUserChecked(userId, lektionId, currentlyChecked);
      if (!ok) {
        setAvbockadeIds((prev) =>
          currentlyChecked
            ? [...prev, lektionId]
            : prev.filter((id) => id !== lektionId)
        );
      }
    } else {
      const next = toggleLocalChecked(lektionId);
      setAvbockadeIds(next);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  const filtreradeLektioner = useMemo(() => {
    return lektioner.filter((lek) => {
      const q = sokord.trim().toLowerCase();
      const matcharSok =
        q === "" ||
        lek.titel.toLowerCase().includes(q) ||
        (lek.tema ?? "").toLowerCase().includes(q) ||
        (lek.beskrivning ?? "").toLowerCase().includes(q);

      const matcharKategori = !valdKategori || lek.kategori_id === valdKategori;
      return matcharSok && matcharKategori;
    });
  }, [lektioner, sokord, valdKategori]);

  function renderaTrad(noder: StudionKategoriNod[]) {
    return (
      <ul className="space-y-1 pl-3 text-xs font-serif">
        {noder.map((nod) => {
          const harUnder = nod.underkategorier && nod.underkategorier.length > 0;
          const arOppnad = oppnadeNoder.includes(nod.id);
          const arVald = valdKategori === nod.id;

          return (
            <li key={nod.id} className="py-0.5">
              <div className="flex items-center gap-1.5 group">
                {harUnder ? (
                  <button
                    type="button"
                    onClick={() => togglaNod(nod.id)}
                    className="p-1 text-[#090023] cursor-pointer"
                  >
                    {arOppnad ? (
                      <ChevronDown className="size-3.5" />
                    ) : (
                      <ChevronRight className="size-3.5" />
                    )}
                  </button>
                ) : (
                  <span className="w-4" />
                )}

                <button
                  type="button"
                  onClick={() => setValdKategori(arVald ? null : nod.id)}
                  className={`text-left hover:underline cursor-pointer transition-colors text-[#090023] ${
                    arVald ? "font-bold underline" : ""
                  }`}
                >
                  {nod.namn}
                </button>
              </div>

              {harUnder &&
                arOppnad &&
                nod.underkategorier &&
                renderaTrad(nod.underkategorier)}
            </li>
          );
        })}
      </ul>
    );
  }

  const antalAvklarade = lektioner.filter((l) =>
    avbockadeIds.includes(l.id)
  ).length;

  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="inline-block px-4 py-1.5 rounded-full border border-white/20 text-xs uppercase tracking-widest text-[#F9F8F5]">
            BIBELSKOLAN STUDION
          </div>
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Låt Skriften forma ditt sinne – inte bekräfta dina fördomar
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed pt-2">
            Passiv kunskap skapar ingen efterföljd. Verklig förändring börjar när du möter Skriften och låter nya upptäckter pröva det du redan tror.
          </p>
        </div>
      </section>

      {/* 2. INLEDNINGSTEXT & DE FEM KORTEN */}
      <section className="py-16 md:py-20 px-6 max-w-6xl mx-auto font-serif space-y-14">
        <div className="max-w-3xl mx-auto text-center space-y-5 text-base sm:text-lg leading-relaxed text-[#090023]">
          <p>
            Studion finns till för dig som söker verklig fördjupning. I grunden handlar det om lärjungaskap och efterföljd – att möta texterna med ärlighet inför Skriften och vara öppen för nya perspektiv och upptäckter.
          </p>
          <p>
            Den som lyssnar med hjärtat får en stark och djup förståelse av Skriften som transformerar sinnet.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
          {KORT.map((kort, index) => (
            <div
              key={kort.etikett}
              className={`bg-white border border-black/10 rounded-2xl p-7 sm:p-8 shadow-xs space-y-3 ${
                index < 3 ? "lg:col-span-2" : "lg:col-span-3"
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full inline-block">
                {kort.etikett}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#090023] pt-1">
                {kort.rubrik}
              </h2>
              <div className="space-y-3 pt-1">
                {kort.stycken.map((stycke, i) => (
                  <p key={i} className="text-base text-[#090023] leading-relaxed">
                    {stycke}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 3. STUDIERUM, SÖK & KATEGORITRÄD */}
        <div className="pt-6 border-t border-black/10 space-y-8">
          {/* Statusrad för personligt studierum */}
          <div className="bg-white border border-black/10 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full inline-block">
                DITT STUDIERUM
              </span>
              <p className="text-sm text-[#090023]">
                {userId
                  ? `Inloggad som ${userEmail} · ${antalAvklarade} av ${lektioner.length} lektioner avklarade`
                  : `Ej inloggad (avbockningar sparas lokalt i din webbläsare) · ${antalAvklarade} av ${lektioner.length} avklarade`}
              </p>
            </div>

            {userId ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f3f0ed] hover:bg-[#e8e3de] text-xs font-bold uppercase tracking-wider text-[#090023] cursor-pointer transition-colors"
              >
                <LogOut className="size-3.5" /> Logga ut
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVisaLoginModal(true)}
                className="px-5 py-2.5 rounded-xl bg-[#090023] hover:bg-black text-xs font-bold uppercase tracking-wider text-[#F9F8F5] cursor-pointer transition-colors"
              >
                Logga in / Skapa konto
              </button>
            )}
          </div>

          {/* Sökruta */}
          <div className="max-w-xl mx-auto relative">
            <Search className="size-5 text-[#090023] absolute left-4 top-3.5" />
            <input
              type="text"
              value={sokord}
              onChange={(e) => setSokord(e.target.value)}
              placeholder="Sök på brev, lektionstitel eller tema..."
              className="w-full h-12 pl-12 pr-4 bg-white text-[#090023] rounded-2xl text-xs font-medium outline-none border border-black/10 shadow-xs focus:ring-2 focus:ring-[#090023]"
            />
          </div>

          {/* Kategoriträd + Lektionslista */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 bg-white border border-black/10 rounded-2xl p-5 shadow-xs sticky top-24">
              <div className="flex justify-between items-center pb-3 border-b border-black/10 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#090023]">
                  KATEGORITRÄD
                </span>
                {valdKategori && (
                  <button
                    type="button"
                    onClick={() => setValdKategori(null)}
                    className="text-[10px] font-bold uppercase tracking-wider text-[#F9F8F5] bg-[#090023] px-2 py-0.5 rounded-md hover:underline cursor-pointer"
                  >
                    RENSA FILTER
                  </button>
                )}
              </div>
              {renderaTrad(STUDION_KATEGORI_TRAD)}
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div className="flex justify-between items-center text-xs text-[#090023] px-1">
                <span>
                  {laddar
                    ? "Hämtar lektioner..."
                    : filtreradeLektioner.length === 1
                      ? "Visar 1 lektion"
                      : `Visar ${filtreradeLektioner.length} lektioner`}
                </span>
              </div>

              {filtreradeLektioner.map((lek) => {
                const arAvklarad = avbockadeIds.includes(lek.id);
                const arLast = !lek.ar_oppen && !userId;

                return (
                  <div
                    key={lek.id}
                    className="bg-white border border-black/10 rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#090023] transition-all space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                          LEKTION {lek.lektion_nr}
                        </span>
                        {lek.varaktighet && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                            {lek.varaktighet}
                          </span>
                        )}
                        {lek.ar_oppen ? (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#FFA8CD]/50 px-2.5 py-0.5 rounded-full">
                            ÖPPEN LEKTION
                          </span>
                        ) : (
                          arLast && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                              <Lock className="size-3" /> KRÄVER INLOGGNING
                            </span>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleCheck(lek.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                          arAvklarad
                            ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                            : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-[#090023]"
                        }`}
                      >
                        {arAvklarad ? (
                          <>
                            <CheckCircle2 className="size-3.5" /> Avklarad
                          </>
                        ) : (
                          <>
                            <Circle className="size-3.5" /> Markera som klar
                          </>
                        )}
                      </button>
                    </div>

                    <Link
                      to="/studion/$slug"
                      params={{ slug: lek.slug }}
                      className="block space-y-2 group"
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-[#090023] group-hover:underline">
                        {lek.titel}
                      </h2>
                      {lek.tema && (
                        <p className="text-sm italic text-[#090023]/80">{lek.tema}</p>
                      )}
                      {lek.beskrivning && (
                        <p className="text-base text-[#090023] leading-relaxed">
                          {lek.beskrivning}
                        </p>
                      )}
                      <div className="pt-2 flex justify-end">
                        <span className="font-bold text-[#090023] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                          ÖPPNA LEKTION <ChevronRight className="size-3.5" />
                        </span>
                      </div>
                    </Link>
                  </div>
                );
              })}

              {!laddar && lektioner.length === 0 && (
                <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-8 sm:p-10 text-center space-y-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-white px-3.5 py-1.5 rounded-full border border-black/10 inline-block">
                    SERIER &amp; LEKTIONER
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#090023] pt-1">
                    Första serien förbereds
                  </h2>
                  <p className="text-base text-[#090023] max-w-xl mx-auto leading-relaxed">
                    Lektionerna publiceras löpande med start i Efesierbrevet. När den första lektionen läggs upp i databasen visas den direkt här.
                  </p>
                </div>
              )}

              {!laddar && lektioner.length > 0 && filtreradeLektioner.length === 0 && (
                <div className="bg-white border border-black/10 rounded-2xl p-10 text-center space-y-2">
                  <p className="text-base font-bold text-[#090023]">
                    Inga lektioner matchade din sökning.
                  </p>
                  <p className="text-base text-[#090023]">
                    Prova ett annat sökord eller klicka på en serie i trädet till vänster.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* INLOGGNINGS-POPUP */}
      {visaLoginModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setVisaLoginModal(false)}
              className="absolute right-5 top-5 z-10 p-1.5 rounded-full bg-[#f3f0ed] text-[#090023] hover:opacity-75 cursor-pointer"
              aria-label="Stäng"
            >
              <X className="size-4" />
            </button>
            <StudionAuthCard lang="sv" />
          </div>
        </div>
      )}
    </SiteLayout>
  );
}

5. Ny fil: src/routes/studion.$slug.tsx

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import {
  type StudionLektionRow,
  type StudionLektionInnehall,
  type RelateradArtikelLink,
  fetchSwedishLessonBySlug,
  fetchSwedishLessons,
  fetchLessonContent,
  fetchRelatedArticles,
  getLocalCheckedIds,
  toggleLocalChecked,
  syncLocalChecksToUser,
  toggleUserChecked,
  downloadOutlineFile,
} from "@/lib/studion";
import { AudioLessonPlayer } from "@/components/AudioLessonPlayer";
import { StudionAuthCard } from "@/components/StudionAuthCard";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  Heart,
  X,
} from "lucide-react";

export const Route = createFileRoute("/studion/$slug")({
  component: StudionLessonPage,
});

function StudionLessonPage() {
  const { slug } = Route.useParams();
  const [lektion, setLektion] = useState<StudionLektionRow | null>(null);
  const [allaLektioner, setAllaLektioner] = useState<StudionLektionRow[]>([]);
  const [innehall, setInnehall] = useState<StudionLektionInnehall | null>(null);
  const [relateradeArtiklar, setRelateradeArtiklar] = useState<
    RelateradArtikelLink[]
  >([]);
  const [laddar, setLaddar] = useState(true);

  const [userId, setUserId] = useState<string | null>(null);
  const [avbockadeIds, setAvbockadeIds] = useState<string[]>([]);
  const [visaDonationModal, setVisaDonationModal] = useState(false);

  useEffect(() => {
    let active = true;
    setLaddar(true);
    setInnehall(null);
    setRelateradeArtiklar([]);
    window.scrollTo({ top: 0, behavior: "smooth" });

    async function load() {
      const [{ data: userData }, lek, lista] = await Promise.all([
        supabase.auth.getUser(),
        fetchSwedishLessonBySlug(slug),
        fetchSwedishLessons(),
      ]);

      if (!active) return;

      const currentUser = userData.user;
      setUserId(currentUser?.id ?? null);
      setLektion(lek);
      setAllaLektioner(lista);

      if (currentUser) {
        const synced = await syncLocalChecksToUser(currentUser.id);
        if (active) setAvbockadeIds(synced);
      } else {
        setAvbockadeIds(getLocalCheckedIds());
      }

      if (lek && (lek.ar_oppen || currentUser)) {
        const content = await fetchLessonContent(lek.id);
        if (!active) return;
        setInnehall(content);

        if (content?.relaterade_artiklar?.length) {
          const arts = await fetchRelatedArticles(content.relaterade_artiklar);
          if (active) setRelateradeArtiklar(arts);
        }
      }

      if (active) setLaddar(false);
    }

    load();

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUserId(session.user.id);
          const synced = await syncLocalChecksToUser(session.user.id);
          if (active) setAvbockadeIds(synced);

          const lek = await fetchSwedishLessonBySlug(slug);
          if (!active || !lek) return;
          const content = await fetchLessonContent(lek.id);
          if (!active) return;
          setInnehall(content);
          if (content?.relaterade_artiklar?.length) {
            const arts = await fetchRelatedArticles(content.relaterade_artiklar);
            if (active) setRelateradeArtiklar(arts);
          }
        } else {
          setUserId(null);
          setAvbockadeIds(getLocalCheckedIds());
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [slug]);

  async function handleToggleCheck() {
    if (!lektion) return;
    const currentlyChecked = avbockadeIds.includes(lektion.id);

    if (userId) {
      setAvbockadeIds((prev) =>
        currentlyChecked
          ? prev.filter((id) => id !== lektion.id)
          : [...prev, lektion.id]
      );
      const ok = await toggleUserChecked(userId, lektion.id, currentlyChecked);
      if (!ok) {
        setAvbockadeIds((prev) =>
          currentlyChecked
            ? [...prev, lektion.id]
            : prev.filter((id) => id !== lektion.id)
        );
      }
    } else {
      const next = toggleLocalChecked(lektion.id);
      setAvbockadeIds(next);
    }
  }

  if (laddar) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-5xl mx-auto font-serif text-base text-[#090023]">
          Hämtar lektion...
        </div>
      </SiteLayout>
    );
  }

  if (!lektion) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-3xl mx-auto font-serif space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            Lektionen kunde inte hittas
          </h1>
          <p className="text-base text-[#090023] leading-relaxed">
            Den här lektionen finns inte eller har ännu inte publicerats.
          </p>
          <Link
            to="/studion"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> TILLBAKA TILL STUDION
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const arLast = !lektion.ar_oppen && !userId;
  const arAvklarad = avbockadeIds.includes(lektion.id);

  const serieLektioner = allaLektioner.filter(
    (l) => l.kategori_id === lektion.kategori_id
  );
  const currentIdx = serieLektioner.findIndex((l) => l.id === lektion.id);
  const prevLektion = currentIdx > 0 ? serieLektioner[currentIdx - 1] : null;
  const nextLektion =
    currentIdx >= 0 && currentIdx < serieLektioner.length - 1
      ? serieLektioner[currentIdx + 1]
      : null;

  return (
    <SiteLayout
      seoTitle={lektion.titel}
      seoDescription={lektion.beskrivning ?? lektion.tema ?? undefined}
    >
      <div className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-10">
        {/* Bakåtlänk + Avbockning */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/studion"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> TILLBAKA TILL STUDION
          </Link>

          <button
            type="button"
            onClick={handleToggleCheck}
            className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl border transition-colors cursor-pointer ${
              arAvklarad
                ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                : "bg-white text-[#090023] border-black/15 hover:border-[#090023]"
            }`}
          >
            {arAvklarad ? (
              <>
                <CheckCircle2 className="size-4" /> Avklarad
              </>
            ) : (
              <>
                <Circle className="size-4" /> Markera som avklarad
              </>
            )}
          </button>
        </div>

        {/* Lektionshuvud */}
        <div className="space-y-3 border-b border-black/10 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
              LEKTION {lektion.lektion_nr}
            </span>
            {lektion.varaktighet && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {lektion.varaktighet}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            {lektion.titel}
          </h1>
          {lektion.beskrivning && (
            <p className="text-base sm:text-lg text-[#090023] max-w-3xl leading-relaxed">
              {lektion.beskrivning}
            </p>
          )}
        </div>

        {/* Antingen Inloggningsspärr ELLER Spelare + Outline bredvid varandra */}
        {arLast ? (
          <div className="py-4">
            <StudionAuthCard lang="sv" />
          </div>
        ) : innehall ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Ljudspelare med rund bild & röstvåg */}
              <div className="lg:col-span-7">
                <AudioLessonPlayer
                  audioUrl={innehall.audio_url}
                  titel={lektion.titel}
                  tema={lektion.tema}
                  lektionLabel={`LEKTION ${lektion.lektion_nr}`}
                  lang="sv"
                />
              </div>

              {/* Studieplan / Outline bredvid spelaren */}
              <div className="lg:col-span-5 bg-white border border-black/10 rounded-3xl p-7 sm:p-8 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#090023]">
                    Studieplan
                  </h2>
                  {innehall.outline?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadOutlineFile({
                          slug: lektion.slug,
                          titel: lektion.titel,
                          tema: lektion.tema,
                          outline: innehall.outline!,
                          lang: "sv",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f3f0ed] hover:bg-[#e8e3de] text-xs font-bold uppercase tracking-wider text-[#090023] cursor-pointer transition-colors"
                    >
                      <Download className="size-3.5" /> Ladda ner
                    </button>
                  )}
                </div>

                {innehall.outline?.trim() ? (
                  <div className="text-sm sm:text-base text-[#090023] leading-relaxed whitespace-pre-line max-h-[460px] overflow-y-auto pr-2">
                    {innehall.outline}
                  </div>
                ) : (
                  <p className="text-sm text-[#090023]/75">
                    Ingen studieplan har lagts till för denna lektion ännu.
                  </p>
                )}
              </div>
            </div>

            {/* Relaterade fördjupningsartiklar */}
            {relateradeArtiklar.length > 0 && (
              <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-7 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023]">
                  <BookOpen className="size-4" /> Fördjupningsartiklar under Artiklar
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {relateradeArtiklar.map((art) => (
                    <Link
                      key={art.id}
                      to="/artiklar/$slug"
                      params={{ slug: art.slug }}
                      className="bg-white border border-black/10 rounded-2xl p-5 hover:border-[#090023] transition-colors flex items-center justify-between gap-4"
                    >
                      <span className="font-bold text-base text-[#090023]">
                        {art.titel}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-[#090023]" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Gåva / Uppskattning (Swish på svenska) */}
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setVisaDonationModal(true)}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-[#FFA8CD] hover:bg-[#ff94be] text-[#090023] font-bold text-sm transition-all cursor-pointer shadow-sm"
              >
                <Heart className="size-4 text-[#090023]" />
                Visa din uppskattning
              </button>
            </div>
          </>
        ) : (
          <div className="bg-white border border-black/10 rounded-2xl p-8 text-center text-base text-[#090023]">
            Lektionsmaterialet kunde inte hämtas just nu.
          </div>
        )}

        {/* Föregående / Nästa lektion */}
        {(prevLektion || nextLektion) && (
          <div className="pt-8 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            {prevLektion ? (
              <Link
                to="/studion/$slug"
                params={{ slug: prevLektion.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                <ArrowLeft className="size-4" /> Lektion {prevLektion.lektion_nr}:{" "}
                {prevLektion.titel}
              </Link>
            ) : (
              <span />
            )}

            {nextLektion && (
              <Link
                to="/studion/$slug"
                params={{ slug: nextLektion.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                Lektion {nextLektion.lektion_nr}: {nextLektion.titel}{" "}
                <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        )}

        {/* Donationsmodal (Swish) */}
        {visaDonationModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-black/15 rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-5 text-[#090023]">
              <button
                type="button"
                onClick={() => setVisaDonationModal(false)}
                className="absolute right-5 top-5 p-1 text-[#090023] hover:opacity-70 cursor-pointer"
                aria-label="Stäng"
              >
                <X className="size-5" />
              </button>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full inline-block">
                  STÖD STUDION
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#090023]">
                  Visa din uppskattning
                </h3>
                <p className="text-base text-[#090023] leading-relaxed">
                  Varje lektion i Studion produceras helt oberoende och utan betalvägg. En frivillig gåva hjälper oss att fortsätta undervisa.
                </p>
              </div>

              <div className="bg-[#f3f0ed] p-5 rounded-2xl space-y-2 text-sm border border-black/5">
                <p className="font-bold text-xs uppercase tracking-wider text-[#090023]">
                  Swish direkt till läraren:
                </p>
                <p className="text-lg font-bold text-[#090023]">073-330 29 83</p>
                <p className="text-xs text-[#090023]">
                  Mottagare: Peter Abramsgård
                </p>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisaDonationModal(false)}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-bold text-xs uppercase tracking-widest transition-all cursor-pointer"
                >
                  STÄNG
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}

6. Uppdatera src/routes/en.studio.index.tsx

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import {
  STUDION_KATEGORI_TRAD,
  type StudionKategoriNod,
  type StudionLektionRow,
  fetchEnglishLessons,
  getLocalCheckedIds,
  toggleLocalChecked,
  syncLocalChecksToUser,
  toggleUserChecked,
} from "@/lib/studion";
import { StudionAuthCard } from "@/components/StudionAuthCard";
import {
  Search,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Circle,
  Lock,
  LogOut,
  X,
} from "lucide-react";

export const Route = createFileRoute("/en/studio/")({
  component: EnglishStudioIndexPage,
});

const CARDS = [
  {
    label: "IDEA & DIRECTION",
    heading: "A dynamic school at your own pace",
    paragraphs: [
      "The Studio is an open Bible school without a locked curriculum or required course packages. Teaching systematically walks through the New Testament epistles with a focus on Christian faith and personal discipleship, set against a Biblical Unitarian background.",
      "The goal is deeper study for anyone who has a genuine hunger and wants to commit themselves to Scripture.",
    ],
  },
  {
    label: "METHODOLOGY & PEDAGOGY",
    heading: "Old school with new technology",
    paragraphs: [
      "Teaching consists of audio lessons of approximately 40 minutes. You follow along in the Bible and take your own notes. There is a logical, recommended order through each epistle and theme, while you retain full freedom to study in whichever sequence you choose.",
      "There are no tests or quizzes—the Word is meant to sink in deeply.",
    ],
  },
  {
    label: "TOOLS & TECHNOLOGY",
    heading: "A stripped-back listening experience",
    paragraphs: [
      "Each lesson includes an automated outline/study guide beside the audio file available for download, along with direct links to relevant in-depth articles under Articles.",
    ],
  },
  {
    label: "PERSONAL STUDY ROOM",
    heading: "Guaranteed security, privacy & peace of mind",
    paragraphs: [
      "By signing in via Google or email and password, you gain a private and intimate digital study room where you can check off completed lessons and keep track of your own study progress, completely protected.",
      "The first lesson in each epistle is open and searchable on Google—the rest require signing in.",
    ],
  },
  {
    label: "FUNDING",
    heading: "Give from the heart",
    paragraphs: [
      "Every lesson is 100% ad-free and available at no cost without a paywall, with the option to offer voluntary donations.",
    ],
  },
];

function EnglishStudioIndexPage() {
  const [lessons, setLessons] = useState<StudionLektionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<string[]>(["efesierbrevet"]);

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    let active = true;

    fetchEnglishLessons().then((data) => {
      if (active) {
        setLessons(data);
        setLoading(false);
      }
    });

    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      if (data.user) {
        setUserId(data.user.id);
        setUserEmail(data.user.email ?? null);
        const synced = await syncLocalChecksToUser(data.user.id);
        if (active) setCheckedIds(synced);
      } else {
        setCheckedIds(getLocalCheckedIds());
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUserId(session.user.id);
          setUserEmail(session.user.email ?? null);
          setShowLoginModal(false);
          const synced = await syncLocalChecksToUser(session.user.id);
          if (active) setCheckedIds(synced);
        } else {
          setUserId(null);
          setUserEmail(null);
          setCheckedIds(getLocalCheckedIds());
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  function toggleNode(id: string) {
    setExpandedNodes((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id]
    );
  }

  async function handleToggleCheck(lessonId: string) {
    const currentlyChecked = checkedIds.includes(lessonId);

    if (userId) {
      setCheckedIds((prev) =>
        currentlyChecked
          ? prev.filter((id) => id !== lessonId)
          : [...prev, lessonId]
      );
      const ok = await toggleUserChecked(userId, lessonId, currentlyChecked);
      if (!ok) {
        setCheckedIds((prev) =>
          currentlyChecked
            ? [...prev, lessonId]
            : prev.filter((id) => id !== lessonId)
        );
      }
    } else {
      const next = toggleLocalChecked(lessonId);
      setCheckedIds(next);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  const filteredLessons = useMemo(() => {
    return lessons.filter((lek) => {
      const q = searchQuery.trim().toLowerCase();
      const title = (lek.titel_en ?? "").toLowerCase();
      const theme = (lek.tema_en ?? "").toLowerCase();
      const desc = (lek.beskrivning_en ?? "").toLowerCase();

      const matchesSearch =
        q === "" || title.includes(q) || theme.includes(q) || desc.includes(q);
      const matchesCategory =
        !selectedCategory || lek.kategori_id === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [lessons, searchQuery, selectedCategory]);

  function renderTree(nodes: StudionKategoriNod[]) {
    return (
      <ul className="space-y-1 pl-3 text-xs font-serif">
        {nodes.map((node) => {
          const hasChildren = node.underkategorier && node.underkategorier.length > 0;
          const isExpanded = expandedNodes.includes(node.id);
          const isSelected = selectedCategory === node.id;

          return (
            <li key={node.id} className="py-0.5">
              <div className="flex items-center gap-1.5 group">
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() => toggleNode(node.id)}
                    className="p-1 text-[#090023] cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="size-3.5" />
                    ) : (
                      <ChevronRight className="size-3.5" />
                    )}
                  </button>
                ) : (
                  <span className="w-4" />
                )}

                <button
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? null : node.id)}
                  className={`text-left hover:underline cursor-pointer transition-colors text-[#090023] ${
                    isSelected ? "font-bold underline" : ""
                  }`}
                >
                  {node.namnEn}
                </button>
              </div>

              {hasChildren &&
                isExpanded &&
                node.underkategorier &&
                renderTree(node.underkategorier)}
            </li>
          );
        })}
      </ul>
    );
  }

  const completedCount = lessons.filter((l) => checkedIds.includes(l.id)).length;

  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="inline-block px-4 py-1.5 rounded-full border border-white/20 text-xs uppercase tracking-widest text-[#F9F8F5]">
            THE STUDIO BIBLE SCHOOL
          </div>
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Let Scripture shape your mind—not confirm your prejudices
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed pt-2">
            Passive knowledge produces no discipleship. Real change begins when you meet Scripture and allow new discoveries to test what you already believe.
          </p>
        </div>
      </section>

      {/* 2. INTRO TEXT & THE FIVE CARDS */}
      <section className="py-16 md:py-20 px-6 max-w-6xl mx-auto font-serif space-y-14">
        <div className="max-w-3xl mx-auto text-center space-y-5 text-base sm:text-lg leading-relaxed text-[#090023]">
          <p>
            The Studio exists for those who seek genuine depth. At its core, it is about discipleship and following Christ—approaching the texts with honesty before Scripture and remaining open to new perspectives and discoveries.
          </p>
          <p>
            Whoever listens with the heart gains a strong and deep understanding of Scripture that transforms the mind.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
          {CARDS.map((card, index) => (
            <div
              key={card.label}
              className={`bg-white border border-black/10 rounded-2xl p-7 sm:p-8 shadow-xs space-y-3 ${
                index < 3 ? "lg:col-span-2" : "lg:col-span-3"
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full inline-block">
                {card.label}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#090023] pt-1">
                {card.heading}
              </h2>
              <div className="space-y-3 pt-1">
                {card.paragraphs.map((paragraph, i) => (
                  <p key={i} className="text-base text-[#090023] leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 3. STUDY ROOM, SEARCH & CATEGORY TREE */}
        <div className="pt-6 border-t border-black/10 space-y-8">
          <div className="bg-white border border-black/10 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full inline-block">
                YOUR STUDY ROOM
              </span>
              <p className="text-sm text-[#090023]">
                {userId
                  ? `Signed in as ${userEmail} · ${completedCount} of ${lessons.length} lessons completed`
                  : `Not signed in (checkmarks are saved locally in your browser) · ${completedCount} of ${lessons.length} completed`}
              </p>
            </div>

            {userId ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f3f0ed] hover:bg-[#e8e3de] text-xs font-bold uppercase tracking-wider text-[#090023] cursor-pointer transition-colors"
              >
                <LogOut className="size-3.5" /> Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="px-5 py-2.5 rounded-xl bg-[#090023] hover:bg-black text-xs font-bold uppercase tracking-wider text-[#F9F8F5] cursor-pointer transition-colors"
              >
                Sign in / Create account
              </button>
            )}
          </div>

          <div className="max-w-xl mx-auto relative">
            <Search className="size-5 text-[#090023] absolute left-4 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by epistle, lesson title, or theme..."
              className="w-full h-12 pl-12 pr-4 bg-white text-[#090023] rounded-2xl text-xs font-medium outline-none border border-black/10 shadow-xs focus:ring-2 focus:ring-[#090023]"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 bg-white border border-black/10 rounded-2xl p-5 shadow-xs sticky top-24">
              <div className="flex justify-between items-center pb-3 border-b border-black/10 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#090023]">
                  CATEGORY TREE
                </span>
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-[10px] font-bold uppercase tracking-wider text-[#F9F8F5] bg-[#090023] px-2 py-0.5 rounded-md hover:underline cursor-pointer"
                  >
                    CLEAR FILTER
                  </button>
                )}
              </div>
              {renderTree(STUDION_KATEGORI_TRAD)}
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div className="flex justify-between items-center text-xs text-[#090023] px-1">
                <span>
                  {loading
                    ? "Loading lessons..."
                    : filteredLessons.length === 1
                      ? "Showing 1 lesson"
                      : `Showing ${filteredLessons.length} lessons`}
                </span>
              </div>

              {filteredLessons.map((lek) => {
                const isCompleted = checkedIds.includes(lek.id);
                const isLocked = !lek.ar_oppen && !userId;

                return (
                  <div
                    key={lek.id}
                    className="bg-white border border-black/10 rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#090023] transition-all space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                          LESSON {lek.lektion_nr}
                        </span>
                        {lek.varaktighet && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                            {lek.varaktighet}
                          </span>
                        )}
                        {lek.ar_oppen ? (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#FFA8CD]/50 px-2.5 py-0.5 rounded-full">
                            OPEN LESSON
                          </span>
                        ) : (
                          isLocked && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                              <Lock className="size-3" /> SIGN IN REQUIRED
                            </span>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleCheck(lek.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                          isCompleted
                            ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                            : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-[#090023]"
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="size-3.5" /> Completed
                          </>
                        ) : (
                          <>
                            <Circle className="size-3.5" /> Mark complete
                          </>
                        )}
                      </button>
                    </div>

                    <Link
                      to="/en/studio/$slug"
                      params={{ slug: lek.slug_en! }}
                      className="block space-y-2 group"
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-[#090023] group-hover:underline">
                        {lek.titel_en}
                      </h2>
                      {lek.tema_en && (
                        <p className="text-sm italic text-[#090023]/80">
                          {lek.tema_en}
                        </p>
                      )}
                      {lek.beskrivning_en && (
                        <p className="text-base text-[#090023] leading-relaxed">
                          {lek.beskrivning_en}
                        </p>
                      )}
                      <div className="pt-2 flex justify-end">
                        <span className="font-bold text-[#090023] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                          OPEN LESSON <ChevronRight className="size-3.5" />
                        </span>
                      </div>
                    </Link>
                  </div>
                );
              })}

              {!loading && lessons.length === 0 && (
                <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-8 sm:p-10 text-center space-y-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-white px-3.5 py-1.5 rounded-full border border-black/10 inline-block">
                    SERIES &amp; LESSONS
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#090023] pt-1">
                    First series in preparation
                  </h2>
                  <p className="text-base text-[#090023] max-w-xl mx-auto leading-relaxed">
                    Lessons are published progressively, starting with the Epistle to the Ephesians. Once English lessons are available, they will appear here.
                  </p>
                </div>
              )}

              {!loading && lessons.length > 0 && filteredLessons.length === 0 && (
                <div className="bg-white border border-black/10 rounded-2xl p-10 text-center space-y-2">
                  <p className="text-base font-bold text-[#090023]">
                    No lessons matched your search.
                  </p>
                  <p className="text-base text-[#090023]">
                    Try another search term or select a series in the tree on the left.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              className="absolute right-5 top-5 z-10 p-1.5 rounded-full bg-[#f3f0ed] text-[#090023] hover:opacity-75 cursor-pointer"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <StudionAuthCard lang="en" />
          </div>
        </div>
      )}
    </SiteLayout>
  );
}

7. Ny fil: src/routes/en.studio.$slug.tsx

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import {
  type StudionLektionRow,
  type StudionLektionInnehall,
  type RelateradArtikelLink,
  fetchEnglishLessonBySlug,
  fetchEnglishLessons,
  fetchLessonContent,
  fetchRelatedArticles,
  getLocalCheckedIds,
  toggleLocalChecked,
  syncLocalChecksToUser,
  toggleUserChecked,
  downloadOutlineFile,
} from "@/lib/studion";
import { AudioLessonPlayer } from "@/components/AudioLessonPlayer";
import { StudionAuthCard } from "@/components/StudionAuthCard";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Heart,
  X,
} from "lucide-react";

const STRIPE_PAYMENT_LINK = "https://donate.stripe.com/6oU4gs3IteFc2wf6hb9AA00";

export const Route = createFileRoute("/en/studio/$slug")({
  component: EnglishStudioLessonPage,
});

function EnglishStudioLessonPage() {
  const { slug } = Route.useParams();
  const [lesson, setLesson] = useState<StudionLektionRow | null>(null);
  const [allLessons, setAllLessons] = useState<StudionLektionRow[]>([]);
  const [content, setContent] = useState<StudionLektionInnehall | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<
    RelateradArtikelLink[]
  >([]);
  const [loading, setLoading] = useState(true);

  const [userId, setUserId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setContent(null);
    setRelatedArticles([]);
    window.scrollTo({ top: 0, behavior: "smooth" });

    async function load() {
      const [{ data: userData }, lek, list] = await Promise.all([
        supabase.auth.getUser(),
        fetchEnglishLessonBySlug(slug),
        fetchEnglishLessons(),
      ]);

      if (!active) return;

      const currentUser = userData.user;
      setUserId(currentUser?.id ?? null);
      setLesson(lek);
      setAllLessons(list);

      if (currentUser) {
        const synced = await syncLocalChecksToUser(currentUser.id);
        if (active) setCheckedIds(synced);
      } else {
        setCheckedIds(getLocalCheckedIds());
      }

      if (lek && (lek.ar_oppen || currentUser)) {
        const fetchedContent = await fetchLessonContent(lek.id);
        if (!active) return;
        setContent(fetchedContent);

        if (fetchedContent?.relaterade_artiklar?.length) {
          const arts = await fetchRelatedArticles(
            fetchedContent.relaterade_artiklar
          );
          if (active) setRelatedArticles(arts);
        }
      }

      if (active) setLoading(false);
    }

    load();

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setUserId(session.user.id);
          const synced = await syncLocalChecksToUser(session.user.id);
          if (active) setCheckedIds(synced);

          const lek = await fetchEnglishLessonBySlug(slug);
          if (!active || !lek) return;
          const fetchedContent = await fetchLessonContent(lek.id);
          if (!active) return;
          setContent(fetchedContent);
          if (fetchedContent?.relaterade_artiklar?.length) {
            const arts = await fetchRelatedArticles(
              fetchedContent.relaterade_artiklar
            );
            if (active) setRelatedArticles(arts);
          }
        } else {
          setUserId(null);
          setCheckedIds(getLocalCheckedIds());
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [slug]);

  async function handleToggleCheck() {
    if (!lesson) return;
    const currentlyChecked = checkedIds.includes(lesson.id);

    if (userId) {
      setCheckedIds((prev) =>
        currentlyChecked
          ? prev.filter((id) => id !== lesson.id)
          : [...prev, lesson.id]
      );
      const ok = await toggleUserChecked(userId, lesson.id, currentlyChecked);
      if (!ok) {
        setCheckedIds((prev) =>
          currentlyChecked
            ? [...prev, lesson.id]
            : prev.filter((id) => id !== lesson.id)
        );
      }
    } else {
      const next = toggleLocalChecked(lesson.id);
      setCheckedIds(next);
    }
  }

  if (loading) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-5xl mx-auto font-serif text-base text-[#090023]">
          Loading lesson...
        </div>
      </SiteLayout>
    );
  }

  if (!lesson) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-3xl mx-auto font-serif space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            Lesson not found
          </h1>
          <p className="text-base text-[#090023] leading-relaxed">
            This lesson does not exist or has not yet been published in English.
          </p>
          <Link
            to="/en/studio"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> BACK TO THE STUDIO
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const isLocked = !lesson.ar_oppen && !userId;
  const isCompleted = checkedIds.includes(lesson.id);
  const title = lesson.titel_en ?? lesson.titel;
  const theme = lesson.tema_en ?? lesson.tema;
  const description = lesson.beskrivning_en ?? lesson.beskrivning;
  const audioUrl = content?.audio_url_en ?? content?.audio_url ?? "";
  const outline = content?.outline_en ?? content?.outline ?? "";

  const seriesLessons = allLessons.filter(
    (l) => l.kategori_id === lesson.kategori_id
  );
  const currentIdx = seriesLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? seriesLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < seriesLessons.length - 1
      ? seriesLessons[currentIdx + 1]
      : null;

  return (
    <SiteLayout
      seoTitle={title}
      seoDescription={description ?? theme ?? undefined}
    >
      <div className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/en/studio"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> BACK TO THE STUDIO
          </Link>

          <button
            type="button"
            onClick={handleToggleCheck}
            className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl border transition-colors cursor-pointer ${
              isCompleted
                ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                : "bg-white text-[#090023] border-black/15 hover:border-[#090023]"
            }`}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="size-4" /> Completed
              </>
            ) : (
              <>
                <Circle className="size-4" /> Mark as complete
              </>
            )}
          </button>
        </div>

        <div className="space-y-3 border-b border-black/10 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
              LESSON {lesson.lektion_nr}
            </span>
            {lesson.varaktighet && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {lesson.varaktighet}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            {title}
          </h1>
          {description && (
            <p className="text-base sm:text-lg text-[#090023] max-w-3xl leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {isLocked ? (
          <div className="py-4">
            <StudionAuthCard lang="en" />
          </div>
        ) : content ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <AudioLessonPlayer
                  audioUrl={audioUrl}
                  titel={title}
                  tema={theme}
                  lektionLabel={`LESSON ${lesson.lektion_nr}`}
                  lang="en"
                />
              </div>

              <div className="lg:col-span-5 bg-white border border-black/10 rounded-3xl p-7 sm:p-8 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#090023]">
                    Study guide
                  </h2>
                  {outline.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadOutlineFile({
                          slug: lesson.slug_en ?? lesson.slug,
                          titel: title,
                          tema: theme,
                          outline,
                          lang: "en",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f3f0ed] hover:bg-[#e8e3de] text-xs font-bold uppercase tracking-wider text-[#090023] cursor-pointer transition-colors"
                    >
                      <Download className="size-3.5" /> Download
                    </button>
                  )}
                </div>

                {outline.trim() ? (
                  <div className="text-sm sm:text-base text-[#090023] leading-relaxed whitespace-pre-line max-h-[460px] overflow-y-auto pr-2">
                    {outline}
                  </div>
                ) : (
                  <p className="text-sm text-[#090023]/75">
                    No study guide has been added for this lesson yet.
                  </p>
                )}
              </div>
            </div>

            {relatedArticles.length > 0 && (
              <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-7 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023]">
                  <BookOpen className="size-4" /> Related articles under Articles
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {relatedArticles.map((art) => {
                    const hasEn =
                      art.oversatt_till_engelska &&
                      art.oversattningsstatus === "klar" &&
                      Boolean(art.slug_en);
                    return hasEn ? (
                      <Link
                        key={art.id}
                        to="/en/articles/$slug"
                        params={{ slug: art.slug_en! }}
                        className="bg-white border border-black/10 rounded-2xl p-5 hover:border-[#090023] transition-colors flex items-center justify-between gap-4"
                      >
                        <span className="font-bold text-base text-[#090023]">
                          {art.titel_en ?? art.titel}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-[#090023]" />
                      </Link>
                    ) : (
                      <Link
                        key={art.id}
                        to="/artiklar/$slug"
                        params={{ slug: art.slug }}
                        className="bg-white border border-black/10 rounded-2xl p-5 hover:border-[#090023] transition-colors flex items-center justify-between gap-4"
                      >
                        <span className="font-bold text-base text-[#090023]">
                          {art.titel} (SV)
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-[#090023]" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Support button (Stripe on English page) */}
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setShowSupportModal(true)}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-[#FFA8CD] hover:bg-[#ff94be] text-[#090023] font-bold text-sm transition-all cursor-pointer shadow-sm"
              >
                <Heart className="size-4 text-[#090023]" />
                Show your appreciation
              </button>
            </div>
          </>
        ) : (
          <div className="bg-white border border-black/10 rounded-2xl p-8 text-center text-base text-[#090023]">
            Lesson content could not be loaded right now.
          </div>
        )}

        {(prevLesson || nextLesson) && (
          <div className="pt-8 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            {prevLesson ? (
              <Link
                to="/en/studio/$slug"
                params={{ slug: prevLesson.slug_en! }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                <ArrowLeft className="size-4" /> Lesson {prevLesson.lektion_nr}:{" "}
                {prevLesson.titel_en ?? prevLesson.titel}
              </Link>
            ) : (
              <span />
            )}

            {nextLesson && (
              <Link
                to="/en/studio/$slug"
                params={{ slug: nextLesson.slug_en! }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                Lesson {nextLesson.lektion_nr}:{" "}
                {nextLesson.titel_en ?? nextLesson.titel}{" "}
                <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        )}

        {/* Support Modal (Stripe) */}
        {showSupportModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-black/15 rounded-3xl max-w-md w-full p-8 shadow-2xl relative space-y-5 text-[#090023]">
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="absolute right-5 top-5 p-1 text-[#090023] hover:opacity-70 cursor-pointer"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full inline-block">
                  SUPPORT THE STUDIO
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#090023]">
                  Show your appreciation
                </h3>
                <p className="text-base text-[#090023] leading-relaxed">
                  Every lesson in The Studio is produced independently and without a paywall. A voluntary contribution helps us continue teaching.
                </p>
              </div>

              <a
                href={STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-[#FFA8CD] hover:bg-[#ff94be] text-[#090023] rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                CONTRIBUTE VIA STRIPE{" "}
                <ExternalLink className="size-4 text-[#090023]" />
              </a>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowSupportModal(false)}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-bold text-xs uppercase tracking-widest transition-all cursor-pointer"
                >
                  CLOSE
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}

8. Uppdatera api/sitemap.ts (indexering av öppna Lektion 1-sidor på Google)

Byt ut hela api/sitemap.ts till denna så att öppna lektioner (ar_oppen = true)
automatiskt hamnar i sitemap.xml (låsta lektioner hålls utanför):

import { createClient } from "@supabase/supabase-js";

const BASE_URL = "https://motbild.se";

const STATIC_PAIRS = [
  { sv: "/", en: "/en", priority: "1.0" },
  { sv: "/artiklar", en: "/en/articles", priority: "0.9" },
  { sv: "/studion", en: "/en/studio", priority: "0.9" },
  { sv: "/om-oss", en: "/en/about", priority: "0.8" },
  { sv: "/debatt", en: "/en/debate", priority: "0.8" },
  { sv: "/medarrangor", en: "/en/co-host", priority: "0.8" },
  { sv: "/bli-medlem", en: "/en/join", priority: "0.8" },
  { sv: "/stadgar", en: "/en/bylaws", priority: "0.5" },
  { sv: "/integritetspolicy", en: "/en/privacy-policy", priority: "0.3" },
  { sv: "/cookiepolicy", en: "/en/cookie-policy", priority: "0.3" },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildUrlEntry(options: {
  loc: string;
  lastmod?: string | null;
  priority: string;
  alternates?: { lang: string; href: string }[];
}): string {
  const lines = [`  <url>`, `    <loc>${escapeXml(options.loc)}</loc>`];
  if (options.lastmod) {
    lines.push(`    <lastmod>${escapeXml(options.lastmod.slice(0, 10))}</lastmod>`);
  }
  if (options.alternates) {
    for (const alt of options.alternates) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${escapeXml(alt.href)}" />`
      );
    }
  }
  lines.push(`    <priority>${options.priority}</priority>`);
  lines.push(`  </url>`);
  return lines.join("\n");
}

export default {
  async fetch() {
    const supabaseUrl =
      process.env.VITE_SUPABASE_URL || "https://mcglpgfmyqscmemeszgd.supabase.co";
    const supabaseKey =
      process.env.VITE_SUPABASE_ANON_KEY ||
      "sb_publishable_NWVbRb1w62MTcMmW0ImfNg_-N4vaTj6";

    const supabase = createClient(supabaseUrl, supabaseKey);

    const [{ data: articles }, { data: openLessons }] = await Promise.all([
      supabase
        .from("artiklar")
        .select(
          "slug, slug_en, publicerad_at, reviderad_at, oversatt_till_engelska, oversattningsstatus"
        )
        .eq("publicerad", true)
        .order("publicerad_at", { ascending: false }),
      supabase
        .from("studion_lektioner")
        .select("slug, slug_en, publicerad_at, reviderad_at, oversatt_till_engelska")
        .eq("publicerad", true)
        .eq("ar_oppen", true)
        .order("lektion_nr", { ascending: true }),
    ]);

    const entries: string[] = [];

    for (const pair of STATIC_PAIRS) {
      const svUrl = `${BASE_URL}${pair.sv === "/" ? "" : pair.sv}`;
      const enUrl = `${BASE_URL}${pair.en}`;
      const alts = [
        { lang: "sv", href: svUrl },
        { lang: "en", href: enUrl },
        { lang: "x-default", href: svUrl },
      ];

      entries.push(buildUrlEntry({ loc: svUrl, priority: pair.priority, alternates: alts }));
      entries.push(buildUrlEntry({ loc: enUrl, priority: pair.priority, alternates: alts }));
    }

    for (const art of articles ?? []) {
      const svUrl = `${BASE_URL}/artiklar/${art.slug}`;
      const lastmod = art.reviderad_at || art.publicerad_at || null;
      const hasEn =
        Boolean(art.oversatt_till_engelska) &&
        art.oversattningsstatus === "klar" &&
        Boolean(art.slug_en);

      if (hasEn && art.slug_en) {
        const enUrl = `${BASE_URL}/en/articles/${art.slug_en}`;
        const alts = [
          { lang: "sv", href: svUrl },
          { lang: "en", href: enUrl },
          { lang: "x-default", href: svUrl },
        ];
        entries.push(
          buildUrlEntry({ loc: svUrl, lastmod, priority: "0.9", alternates: alts })
        );
        entries.push(
          buildUrlEntry({ loc: enUrl, lastmod, priority: "0.9", alternates: alts })
        );
      } else {
        entries.push(
          buildUrlEntry({
            loc: svUrl,
            lastmod,
            priority: "0.9",
            alternates: [{ lang: "sv", href: svUrl }],
          })
        );
      }
    }

    for (const lek of openLessons ?? []) {
      const svUrl = `${BASE_URL}/studion/${lek.slug}`;
      const lastmod = lek.reviderad_at || lek.publicerad_at || null;
      const hasEn = Boolean(lek.oversatt_till_engelska) && Boolean(lek.slug_en);

      if (hasEn && lek.slug_en) {
        const enUrl = `${BASE_URL}/en/studio/${lek.slug_en}`;
        const alts = [
          { lang: "sv", href: svUrl },
          { lang: "en", href: enUrl },
          { lang: "x-default", href: svUrl },
        ];
        entries.push(
          buildUrlEntry({ loc: svUrl, lastmod, priority: "0.8", alternates: alts })
        );
        entries.push(
          buildUrlEntry({ loc: enUrl, lastmod, priority: "0.8", alternates: alts })
        );
      } else {
        entries.push(
          buildUrlEntry({
            loc: svUrl,
            lastmod,
            priority: "0.8",
            alternates: [{ lang: "sv", href: svUrl }],
          })
        );
      }
    }

    const xml = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
      ...entries,
      `</urlset>`,
    ].join("\n");

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=3600",
      },
    });
  },
};

Säg till när du lagt in allt i GitHub och Vercel byggt klart – så testar vi en
testlektion (eller tar de slutliga testerna av era fyra formulär från planen)!
