import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import {
  type NalsogatAmneRow,
  type NalsogatPredikanRow,
  type NalsogatPredikanInnehall,
  type RelateradArtikelLink,
  fetchNalsogatSubjects,
  fetchEnglishSermonBySlug,
  fetchEnglishSermons,
  fetchSermonContent,
  fetchRelatedArticles,
  downloadSermonOutlineFile,
} from "@/lib/nalsogat";
import { AudioLessonPlayer } from "@/components/AudioLessonPlayer";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  ExternalLink,
  Heart,
  X,
} from "lucide-react";

const STRIPE_PAYMENT_LINK = "https://donate.stripe.com/6oU4gs3IteFc2wf6hb9AA00";

export const Route = createFileRoute("/en/needleeye/$slug")({
  component: EnglishNeedleeyeSermonPage,
});

function EnglishNeedleeyeSermonPage() {
  const { slug } = Route.useParams();
  const [sermon, setSermon] = useState<NalsogatPredikanRow | null>(null);
  const [subject, setSubject] = useState<NalsogatAmneRow | null>(null);
  const [allSermons, setAllSermons] = useState<NalsogatPredikanRow[]>([]);
  const [content, setContent] = useState<NalsogatPredikanInnehall | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<
    RelateradArtikelLink[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setContent(null);
    setRelatedArticles([]);
    window.scrollTo({ top: 0, behavior: "smooth" });

    async function load() {
      const [subjects, current, list] = await Promise.all([
        fetchNalsogatSubjects(),
        fetchEnglishSermonBySlug(slug),
        fetchEnglishSermons(),
      ]);

      if (!active) return;

      setSermon(current);
      setAllSermons(list);

      if (current) {
        setSubject(subjects.find((s) => s.id === current.amne_id) ?? null);
        const fetchedContent = await fetchSermonContent(current.id);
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
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-5xl mx-auto font-serif text-base text-[#090023]">
          Loading sermon...
        </div>
      </SiteLayout>
    );
  }

  if (!sermon) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-3xl mx-auto font-serif space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            Sermon not found
          </h1>
          <p className="text-base text-[#090023] leading-relaxed">
            This sermon does not exist or has not yet been published in English.
          </p>
          <Link
            to="/en/needleeye"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> BACK TO NEEDLEEYE
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const title = sermon.titel_en ?? sermon.titel;
  const theme = sermon.tema_en ?? sermon.tema;
  const description = sermon.beskrivning_en ?? sermon.beskrivning;
  const subjectName = subject ? subject.namn_en ?? subject.namn : "NEEDLEEYE";
  const audioUrl = content?.audio_url_en ?? content?.audio_url ?? "";
  const outline = content?.outline_en ?? content?.outline ?? "";

  const subjectSermons = allSermons.filter((s) => s.amne_id === sermon.amne_id);
  const currentIdx = subjectSermons.findIndex((s) => s.id === sermon.id);
  const prevSermon = currentIdx > 0 ? subjectSermons[currentIdx - 1] : null;
  const nextSermon =
    currentIdx >= 0 && currentIdx < subjectSermons.length - 1
      ? subjectSermons[currentIdx + 1]
      : null;

  return (
    <SiteLayout
      seoTitle={title}
      seoDescription={description ?? theme ?? undefined}
    >
      <div className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-10">
        <div>
          <Link
            to="/en/needleeye"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> BACK TO NEEDLEEYE
          </Link>
        </div>

        <div className="space-y-3 border-b border-black/10 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            {subject && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {subjectName}
              </span>
            )}
            {sermon.varaktighet && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {sermon.varaktighet}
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

        {content ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <AudioLessonPlayer
                  audioUrl={audioUrl}
                  titel={title}
                  tema={theme}
                  lektionLabel={subjectName.toUpperCase()}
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
                        downloadSermonOutlineFile({
                          slug: sermon.slug_en ?? sermon.slug,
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
                    No study guide has been added for this sermon yet.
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
            Sermon content could not be loaded right now.
          </div>
        )}

        {(prevSermon || nextSermon) && (
          <div className="pt-8 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            {prevSermon ? (
              <Link
                to="/en/needleeye/$slug"
                params={{ slug: prevSermon.slug_en ?? prevSermon.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                <ArrowLeft className="size-4" />{" "}
                {prevSermon.titel_en ?? prevSermon.titel}
              </Link>
            ) : (
              <span />
            )}

            {nextSermon && (
              <Link
                to="/en/needleeye/$slug"
                params={{ slug: nextSermon.slug_en ?? nextSermon.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                {nextSermon.titel_en ?? nextSermon.titel}{" "}
                <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        )}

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
                  SUPPORT NEEDLEEYE
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#090023]">
                  Show your appreciation
                </h3>
                <p className="text-base text-[#090023] leading-relaxed">
                  Every sermon in Needleeye is produced independently, ad-free, and without a paywall. If you wish to support the work, you can make a personal contribution alongside each sermon.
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

              <div className="bg-[#f3f0ed] p-5 rounded-2xl space-y-2 text-sm border border-black/5">
                <p className="font-bold text-xs uppercase tracking-wider text-[#090023]">
                  Swish (for residents in Sweden):
                </p>
                <p className="text-lg font-bold text-[#090023]">073-330 29 83</p>
                <p className="text-xs text-[#090023]">
                  Recipient: Peter Abramsgård
                </p>
              </div>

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
