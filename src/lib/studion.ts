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
