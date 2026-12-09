import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import {
  type NalsogatAmneRow,
  type NalsogatPredikanRow,
  fetchNalsogatSubjects,
  fetchEnglishSermons,
} from "@/lib/nalsogat";
import { ChevronDown, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/en/needleeye/")({
  component: EnglishNeedleeyeIndexPage,
});

function EnglishNeedleeyeIndexPage() {
  const [subjects, setSubjects] = useState<NalsogatAmneRow[]>([]);
  const [sermons, setSermons] = useState<NalsogatPredikanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchNalsogatSubjects(), fetchEnglishSermons()]).then(
      ([subjList, sermonList]) => {
        if (!active) return;
        setSubjects(subjList);
        setSermons(sermonList);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const subjectMap = useMemo(() => {
    return new Map(subjects.map((s) => [s.id, s]));
  }, [subjects]);

  const sortedSubjects = useMemo(() => {
    const hasSermons = new Set(sermons.map((s) => s.amne_id));
    return subjects
      .filter((s) => hasSermons.has(s.id))
      .sort((a, b) =>
        (a.namn_en ?? a.namn).localeCompare(b.namn_en ?? b.namn, "en", {
          sensitivity: "base",
        })
      );
  }, [subjects, sermons]);

  const sermonsBySubject = useMemo(() => {
    const map = new Map<string, NalsogatPredikanRow[]>();
    for (const s of sermons) {
      const list = map.get(s.amne_id) ?? [];
      list.push(s);
      map.set(s.amne_id, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) =>
        (a.titel_en ?? a.titel).localeCompare(b.titel_en ?? b.titel, "en", {
          sensitivity: "base",
        })
      );
      map.set(key, list);
    }
    return map;
  }, [sermons]);

  const filteredSermons = useMemo(() => {
    if (!selectedSubjectId) return sermons;
    return sermons.filter((s) => s.amne_id === selectedSubjectId);
  }, [sermons, selectedSubjectId]);

  function toggleSubject(id: string) {
    setExpandedSubjects((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function selectSubject(id: string) {
    setSelectedSubjectId((prev) => (prev === id ? null : id));
    setExpandedSubjects((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  return (
    <SiteLayout>
      {/* HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Whoever has allowed the heart to be searched knows what true freedom and joy are
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed pt-2">
            You receive help to challenge religious traditions and leave behind what lacks lasting value
          </p>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-12">
        <div className="bg-white border border-black/10 rounded-2xl p-7 sm:p-8 shadow-xs text-base text-[#090023] leading-relaxed">
          <p>
            Every sermon in Needleeye is produced independently, ad-free, and without a paywall. If you wish to support the work, you can make a personal contribution alongside each sermon.
          </p>
        </div>

        {/* CATEGORY TREE ON LEFT & SERMONS ON RIGHT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT: CATEGORY TREE */}
          <div className="lg:col-span-4 bg-white border border-black/10 rounded-2xl p-5 shadow-xs sticky top-24">
            <div className="flex justify-between items-center pb-3 border-b border-black/10 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#090023]">
                CATEGORY TREE
              </span>
              {selectedSubjectId && (
                <button
                  type="button"
                  onClick={() => setSelectedSubjectId(null)}
                  className="text-[10px] font-bold uppercase tracking-wider text-[#F9F8F5] bg-[#090023] px-2 py-0.5 rounded-md hover:underline cursor-pointer"
                >
                  CLEAR FILTER
                </button>
              )}
            </div>

            {sortedSubjects.length === 0 ? (
              <p className="text-xs text-[#090023]/75 py-2">
                {loading ? "Loading topics..." : "No topics published yet."}
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs font-serif">
                {sortedSubjects.map((subj) => {
                  const isExpanded = expandedSubjects.includes(subj.id);
                  const isSelected = selectedSubjectId === subj.id;
                  const subjectName = subj.namn_en ?? subj.namn;
                  const childSermons = sermonsBySubject.get(subj.id) ?? [];

                  return (
                    <li key={subj.id} className="py-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleSubject(subj.id)}
                          aria-label={
                            isExpanded
                              ? `Collapse ${subjectName}`
                              : `Expand ${subjectName}`
                          }
                          className="p-1 text-[#090023] cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => selectSubject(subj.id)}
                          className={`text-left hover:underline cursor-pointer transition-colors text-[#090023] ${
                            isSelected ? "font-bold underline" : ""
                          }`}
                        >
                          {subjectName}
                        </button>
                      </div>

                      {isExpanded && childSermons.length > 0 && (
                        <ul className="space-y-1 pl-6 pt-1 text-xs font-serif">
                          {childSermons.map((s) => (
                            <li key={s.id}>
                              <Link
                                to="/en/needleeye/$slug"
                                params={{ slug: s.slug_en ?? s.slug }}
                                className="block py-0.5 text-[#090023] hover:underline"
                              >
                                {s.titel_en ?? s.titel}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* RIGHT: SERMON LIST */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex justify-between items-center text-xs text-[#090023] px-1">
              <span>
                {loading
                  ? "Loading sermons..."
                  : filteredSermons.length === 1
                    ? "Showing 1 sermon"
                    : `Showing ${filteredSermons.length} sermons`}
              </span>
            </div>

            {filteredSermons.map((s) => {
              const subj = subjectMap.get(s.amne_id);
              const title = s.titel_en ?? s.titel;
              const theme = s.tema_en ?? s.tema;
              const desc = s.beskrivning_en ?? s.beskrivning;

              return (
                <Link
                  key={s.id}
                  to="/en/needleeye/$slug"
                  params={{ slug: s.slug_en ?? s.slug }}
                  className="block bg-white border border-black/10 rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#090023] transition-all space-y-3 group"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {subj && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                        {subj.namn_en ?? subj.namn}
                      </span>
                    )}
                    {s.varaktighet && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                        {s.varaktighet}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-[#090023] group-hover:underline">
                    {title}
                  </h2>

                  {theme && <p className="text-sm italic text-[#090023]/80">{theme}</p>}

                  {desc && (
                    <p className="text-base text-[#090023] leading-relaxed">{desc}</p>
                  )}

                  <div className="pt-2 flex justify-end">
                    <span className="font-bold text-[#090023] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                      OPEN SERMON <ChevronRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}

            {!loading && sermons.length === 0 && (
              <div className="bg-white border border-black/10 rounded-2xl p-8 text-center text-base text-[#090023]">
                No sermons have been published yet.
              </div>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
