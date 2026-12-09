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
            <StudionAuthCard
              lang="sv"
              redirectTo={
                typeof window !== "undefined" ? window.location.href : undefined
              }
            />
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
                  Lektionerna produceras oberoende, utan betalvägg. Du har möjlighet att ge ett personligt bidrag. Det hjälper oss att fortsätta producera nya lektioner.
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
