import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";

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
        {/* Intro text */}
        <div className="max-w-3xl mx-auto text-center space-y-5 text-base sm:text-lg leading-relaxed text-[#090023]">
          <p>
            The Studio exists for those who seek genuine depth. At its core, it is about discipleship and following Christ—approaching the texts with honesty before Scripture and remaining open to new perspectives and discoveries.
          </p>
          <p>
            Whoever listens with the heart gains a strong and deep understanding of Scripture that transforms the mind.
          </p>
        </div>

        {/* The 5 cards */}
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

        {/* 3. PLACEHOLDER FOR CATEGORY TREE & LESSONS */}
        <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-8 sm:p-10 text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-white px-3.5 py-1.5 rounded-full border border-black/10 inline-block">
            SERIES &amp; LESSONS
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#090023] pt-1">
            First series in preparation
          </h2>
          <p className="text-base text-[#090023] max-w-xl mx-auto leading-relaxed">
            Lessons are published progressively, starting with the Epistle to the Ephesians. Once the first series is ready, the category tree and lessons will appear here.
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}
