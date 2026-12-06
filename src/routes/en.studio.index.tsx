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
          {/* Status bar for personal study room */}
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

          {/* Search box */}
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

          {/* Category tree + Lesson list */}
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

      {/* LOGIN POPUP MODAL */}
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
