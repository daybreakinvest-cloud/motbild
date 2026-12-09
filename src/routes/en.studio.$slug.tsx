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
            <StudionAuthCard
              lang="en"
              redirectTo={
                typeof window !== "undefined" ? window.location.href : undefined
              }
            />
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
                  The lessons are produced independently, without a paywall. Take the opportunity to make a personal contribution. It helps us to continue producing new material.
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
