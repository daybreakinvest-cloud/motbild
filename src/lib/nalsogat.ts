import { supabase } from "@/lib/supabase";
import { type RelateradArtikelLink, fetchRelatedArticles } from "@/lib/studion";

export type { RelateradArtikelLink };
export { fetchRelatedArticles };

export interface NalsogatAmneRow {
  id: string;
  slug: string;
  namn: string;
  namn_en: string | null;
}

export interface NalsogatPredikanRow {
  id: string;
  slug: string;
  amne_id: string;
  titel: string;
  tema: string | null;
  beskrivning: string | null;
  varaktighet: string | null;
  publicerad: boolean;
  publicerad_at: string | null;
  reviderad_at: string | null;
  slug_en: string | null;
  titel_en: string | null;
  tema_en: string | null;
  beskrivning_en: string | null;
  oversatt_till_engelska: boolean;
}

export interface NalsogatPredikanInnehall {
  predikan_id: string;
  audio_url: string;
  outline: string | null;
  relaterade_artiklar: string[] | null;
  audio_url_en: string | null;
  outline_en: string | null;
}

export async function fetchNalsogatSubjects(): Promise<NalsogatAmneRow[]> {
  const { data, error } = await supabase
    .from("nalsogat_amnen")
    .select("id, slug, namn, namn_en");

  if (error) {
    console.error("Error fetching Nalsogat subjects:", error);
    return [];
  }
  return (data ?? []) as NalsogatAmneRow[];
}

export async function fetchSwedishSermons(): Promise<NalsogatPredikanRow[]> {
  const { data, error } = await supabase
    .from("nalsogat_predikningar")
    .select("*")
    .eq("publicerad", true);

  if (error) {
    console.error("Error fetching Swedish sermons:", error);
    return [];
  }
  return ((data ?? []) as NalsogatPredikanRow[]).sort((a, b) =>
    a.titel.localeCompare(b.titel, "sv", { sensitivity: "base" })
  );
}

export async function fetchSwedishSermonBySlug(
  slug: string
): Promise<NalsogatPredikanRow | null> {
  const { data, error } = await supabase
    .from("nalsogat_predikningar")
    .select("*")
    .eq("publicerad", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Error fetching Swedish sermon:", error);
    return null;
  }
  return (data as NalsogatPredikanRow | null) ?? null;
}

export async function fetchEnglishSermons(): Promise<NalsogatPredikanRow[]> {
  const { data, error } = await supabase
    .from("nalsogat_predikningar")
    .select("*")
    .eq("publicerad", true)
    .eq("oversatt_till_engelska", true)
    .not("slug_en", "is", null);

  if (error) {
    console.error("Error fetching English sermons:", error);
    return [];
  }
  return ((data ?? []) as NalsogatPredikanRow[]).sort((a, b) =>
    (a.titel_en ?? a.titel).localeCompare(b.titel_en ?? b.titel, "en", {
      sensitivity: "base",
    })
  );
}

export async function fetchEnglishSermonBySlug(
  slugEn: string
): Promise<NalsogatPredikanRow | null> {
  const { data, error } = await supabase
    .from("nalsogat_predikningar")
    .select("*")
    .eq("publicerad", true)
    .eq("oversatt_till_engelska", true)
    .eq("slug_en", slugEn)
    .maybeSingle();

  if (error) {
    console.error("Error fetching English sermon:", error);
    return null;
  }
  return (data as NalsogatPredikanRow | null) ?? null;
}

export async function fetchSermonContent(
  predikanId: string
): Promise<NalsogatPredikanInnehall | null> {
  const { data, error } = await supabase
    .from("nalsogat_predikan_innehall")
    .select("*")
    .eq("predikan_id", predikanId)
    .maybeSingle();

  if (error) {
    console.error("Error fetching sermon content:", error);
    return null;
  }
  return (data as NalsogatPredikanInnehall | null) ?? null;
}

export function downloadSermonOutlineFile(params: {
  slug: string;
  titel: string;
  tema?: string | null;
  outline: string;
  lang: "sv" | "en";
}) {
  const header =
    params.lang === "en"
      ? `${params.titel}\n${params.tema ? `Theme: ${params.tema}\n` : ""}Motbild – Needleeye\n========================================\n\n`
      : `${params.titel}\n${params.tema ? `Tema: ${params.tema}\n` : ""}Motbild – Nålsögat\n========================================\n\n`;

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
