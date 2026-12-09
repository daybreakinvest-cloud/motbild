import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import {
  type NalsogatAmneRow,
  type NalsogatPredikanRow,
  fetchNalsogatSubjects,
  fetchSwedishSermons,
} from "@/lib/nalsogat";
import { ChevronDown, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/nalsogat/")({
  component: NalsogatIndexPage,
});

function NalsogatIndexPage() {
  const [amnen, setAmnen] = useState<NalsogatAmneRow[]>([]);
  const [predikningar, setPredikningar] = useState<NalsogatPredikanRow[]>([]);
  const [laddar, setLaddar] = useState(true);
  const [valdAmneId, setValdAmneId] = useState<string | null>(null);
  const [oppnadeAmnen, setOppnadeAmnen] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchNalsogatSubjects(), fetchSwedishSermons()]).then(
      ([subjects, sermons]) => {
        if (!active) return;
        setAmnen(subjects);
        setPredikningar(sermons);
        setLaddar(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const amneMap = useMemo(() => {
    return new Map(amnen.map((a) => [a.id, a]));
  }, [amnen]);

  const sorteradeAmnen = useMemo(() => {
    const harPredikningar = new Set(predikningar.map((p) => p.amne_id));
    return amnen
      .filter((a) => harPredikningar.has(a.id))
      .sort((a, b) => a.namn.localeCompare(b.namn, "sv", { sensitivity: "base" }));
  }, [amnen, predikningar]);

  const predikningarPerAmne = useMemo(() => {
    const map = new Map<string, NalsogatPredikanRow[]>();
    for (const p of predikningar) {
      const list = map.get(p.amne_id) ?? [];
      list.push(p);
      map.set(p.amne_id, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) =>
        a.titel.localeCompare(b.titel, "sv", { sensitivity: "base" })
      );
      map.set(key, list);
    }
    return map;
  }, [predikningar]);

  const filtreradePredikningar = useMemo(() => {
    if (!valdAmneId) return predikningar;
    return predikningar.filter((p) => p.amne_id === valdAmneId);
  }, [predikningar, valdAmneId]);

  function togglaAmne(id: string) {
    setOppnadeAmnen((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function valjAmne(id: string) {
    setValdAmneId((prev) => (prev === id ? null : id));
    setOppnadeAmnen((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  return (
    <SiteLayout>
      {/* HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Den som låtit hjärtat rannsakas vet vad verklig frihet och glädje är
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed pt-2">
            Du får hjälp att utmana religiösa traditioner och lämna bakom dig det som saknar bestående värde
          </p>
        </div>
      </section>

      {/* HUVUDINNEHÅLL */}
      <section className="py-12 md:py-16 px-6 max-w-6xl mx-auto font-serif space-y-12">
        <div className="bg-white border border-black/10 rounded-2xl p-7 sm:p-8 shadow-xs text-base text-[#090023] leading-relaxed">
          <p>
            Varje predikan i Nålsögat produceras oberoende, reklamfritt och utan betalvägg. Vill du stödja arbetet finns möjlighet till ett personligt bidrag i anslutning till varje predikan.
          </p>
        </div>

        {/* KATEGORITRÄD TILL VÄNSTER & PREDIKNINGAR TILL HÖGER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* VÄNSTER: KATEGORITRÄD */}
          <div className="lg:col-span-4 bg-white border border-black/10 rounded-2xl p-5 shadow-xs sticky top-24">
            <div className="flex justify-between items-center pb-3 border-b border-black/10 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#090023]">
                KATEGORITRÄD
              </span>
              {valdAmneId && (
                <button
                  type="button"
                  onClick={() => setValdAmneId(null)}
                  className="text-[10px] font-bold uppercase tracking-wider text-[#F9F8F5] bg-[#090023] px-2 py-0.5 rounded-md hover:underline cursor-pointer"
                >
                  RENSA FILTER
                </button>
              )}
            </div>

            {sorteradeAmnen.length === 0 ? (
              <p className="text-xs text-[#090023]/75 py-2">
                {laddar ? "Hämtar ämnen..." : "Inga ämnen publicerade ännu."}
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs font-serif">
                {sorteradeAmnen.map((amne) => {
                  const arOppnad = oppnadeAmnen.includes(amne.id);
                  const arVald = valdAmneId === amne.id;
                  const underPredikningar = predikningarPerAmne.get(amne.id) ?? [];

                  return (
                    <li key={amne.id} className="py-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglaAmne(amne.id)}
                          aria-label={arOppnad ? `Stäng ${amne.namn}` : `Öppna ${amne.namn}`}
                          className="p-1 text-[#090023] cursor-pointer"
                        >
                          {arOppnad ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => valjAmne(amne.id)}
                          className={`text-left hover:underline cursor-pointer transition-colors text-[#090023] ${
                            arVald ? "font-bold underline" : ""
                          }`}
                        >
                          {amne.namn}
                        </button>
                      </div>

                      {arOppnad && underPredikningar.length > 0 && (
                        <ul className="space-y-1 pl-6 pt-1 text-xs font-serif">
                          {underPredikningar.map((p) => (
                            <li key={p.id}>
                              <Link
                                to="/nalsogat/$slug"
                                params={{ slug: p.slug }}
                                className="block py-0.5 text-[#090023] hover:underline"
                              >
                                {p.titel}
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

          {/* HÖGER: PREDIKNINGSLISTA */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex justify-between items-center text-xs text-[#090023] px-1">
              <span>
                {laddar
                  ? "Hämtar predikningar..."
                  : filtreradePredikningar.length === 1
                    ? "Visar 1 predikan"
                    : `Visar ${filtreradePredikningar.length} predikningar`}
              </span>
            </div>

            {filtreradePredikningar.map((p) => {
              const amne = amneMap.get(p.amne_id);
              return (
                <Link
                  key={p.id}
                  to="/nalsogat/$slug"
                  params={{ slug: p.slug }}
                  className="block bg-white border border-black/10 rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#090023] transition-all space-y-3 group"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {amne && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                        {amne.namn}
                      </span>
                    )}
                    {p.varaktighet && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-2.5 py-0.5 rounded-full">
                        {p.varaktighet}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-[#090023] group-hover:underline">
                    {p.titel}
                  </h2>

                  {p.tema && <p className="text-sm italic text-[#090023]/80">{p.tema}</p>}

                  {p.beskrivning && (
                    <p className="text-base text-[#090023] leading-relaxed">
                      {p.beskrivning}
                    </p>
                  )}

                  <div className="pt-2 flex justify-end">
                    <span className="font-bold text-[#090023] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                      ÖPPNA PREDIKAN <ChevronRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}

            {!laddar && predikningar.length === 0 && (
              <div className="bg-white border border-black/10 rounded-2xl p-8 text-center text-base text-[#090023]">
                Inga predikningar har publicerats ännu.
              </div>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
