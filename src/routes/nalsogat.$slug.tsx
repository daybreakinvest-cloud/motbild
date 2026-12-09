import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import {
  type NalsogatAmneRow,
  type NalsogatPredikanRow,
  type NalsogatPredikanInnehall,
  type RelateradArtikelLink,
  fetchNalsogatSubjects,
  fetchSwedishSermonBySlug,
  fetchSwedishSermons,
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

export const Route = createFileRoute("/nalsogat/$slug")({
  component: NalsogatSermonPage,
});

function NalsogatSermonPage() {
  const { slug } = Route.useParams();
  const [predikan, setPredikan] = useState<NalsogatPredikanRow | null>(null);
  const [amne, setAmne] = useState<NalsogatAmneRow | null>(null);
  const [allaPredikningar, setAllaPredikningar] = useState<NalsogatPredikanRow[]>(
    []
  );
  const [innehall, setInnehall] = useState<NalsogatPredikanInnehall | null>(null);
  const [relateradeArtiklar, setRelateradeArtiklar] = useState<
    RelateradArtikelLink[]
  >([]);
  const [laddar, setLaddar] = useState(true);
  const [visaDonationModal, setVisaDonationModal] = useState(false);

  useEffect(() => {
    let active = true;
    setLaddar(true);
    setInnehall(null);
    setRelateradeArtiklar([]);
    window.scrollTo({ top: 0, behavior: "smooth" });

    async function load() {
      const [subjects, current, list] = await Promise.all([
        fetchNalsogatSubjects(),
        fetchSwedishSermonBySlug(slug),
        fetchSwedishSermons(),
      ]);

      if (!active) return;

      setPredikan(current);
      setAllaPredikningar(list);

      if (current) {
        setAmne(subjects.find((s) => s.id === current.amne_id) ?? null);
        const content = await fetchSermonContent(current.id);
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
    return () => {
      active = false;
    };
  }, [slug]);

  if (laddar) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-5xl mx-auto font-serif text-base text-[#090023]">
          Hämtar predikan...
        </div>
      </SiteLayout>
    );
  }

  if (!predikan) {
    return (
      <SiteLayout>
        <div className="py-24 px-6 max-w-3xl mx-auto font-serif space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            Predikan kunde inte hittas
          </h1>
          <p className="text-base text-[#090023] leading-relaxed">
            Den här predikan finns inte eller har ännu inte publicerats.
          </p>
          <Link
            to="/nalsogat"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> TILLBAKA TILL NÅLSÖGAT
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const amnePredikningar = allaPredikningar.filter(
    (p) => p.amne_id === predikan.amne_id
  );
  const currentIdx = amnePredikningar.findIndex((p) => p.id === predikan.id);
  const prevPredikan = currentIdx > 0 ? amnePredikningar[currentIdx - 1] : null;
  const nextPredikan =
    currentIdx >= 0 && currentIdx < amnePredikningar.length - 1
      ? amnePredikningar[currentIdx + 1]
      : null;

  return (
    <SiteLayout
      seoTitle={predikan.titel}
      seoDescription={predikan.beskrivning ?? predikan.tema ?? undefined}
    >
      <div className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-10">
        {/* Bakåtlänk */}
        <div>
          <Link
            to="/nalsogat"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
          >
            <ArrowLeft className="size-4" /> TILLBAKA TILL NÅLSÖGAT
          </Link>
        </div>

        {/* Predikohuvud */}
        <div className="space-y-3 border-b border-black/10 pb-6">
          <div className="flex flex-wrap items-center gap-2">
            {amne && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {amne.namn}
              </span>
            )}
            {predikan.varaktighet && (
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full">
                {predikan.varaktighet}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#090023] leading-tight">
            {predikan.titel}
          </h1>
          {predikan.beskrivning && (
            <p className="text-base sm:text-lg text-[#090023] max-w-3xl leading-relaxed">
              {predikan.beskrivning}
            </p>
          )}
        </div>

        {innehall ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Ljudspelare med rund bild & röstvåg */}
              <div className="lg:col-span-7">
                <AudioLessonPlayer
                  audioUrl={innehall.audio_url}
                  titel={predikan.titel}
                  tema={predikan.tema}
                  lektionLabel={amne ? amne.namn.toUpperCase() : "NÅLSÖGAT"}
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
                        downloadSermonOutlineFile({
                          slug: predikan.slug,
                          titel: predikan.titel,
                          tema: predikan.tema,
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
                    Ingen studieplan har lagts till för denna predikan ännu.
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

            {/* Donationsknapp */}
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
            Predikans material kunde inte hämtas just nu.
          </div>
        )}

        {/* Föregående / Nästa predikan */}
        {(prevPredikan || nextPredikan) && (
          <div className="pt-8 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            {prevPredikan ? (
              <Link
                to="/nalsogat/$slug"
                params={{ slug: prevPredikan.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                <ArrowLeft className="size-4" /> {prevPredikan.titel}
              </Link>
            ) : (
              <span />
            )}

            {nextPredikan && (
              <Link
                to="/nalsogat/$slug"
                params={{ slug: nextPredikan.slug }}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#090023] hover:underline"
              >
                {nextPredikan.titel} <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        )}

        {/* Donationsmodal (Swish + Stripe) */}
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
                  STÖD NÅLSÖGAT
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#090023]">
                  Visa din uppskattning
                </h3>
                <p className="text-base text-[#090023] leading-relaxed">
                  Varje predikan i Nålsögat produceras oberoende, reklamfritt och utan betalvägg. Vill du stödja arbetet finns möjlighet till ett personligt bidrag i anslutning till varje predikan.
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

              <a
                href={STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-[#FFA8CD] hover:bg-[#ff94be] text-[#090023] rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                BIDRA VIA STRIPE <ExternalLink className="size-4 text-[#090023]" />
              </a>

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
