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
