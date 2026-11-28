import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, Send, ChevronDown, Check } from "lucide-react";

export const Route = createFileRoute("/bli-medlem")({
  component: BliMedlemPage,
});

const ENGAGEMANG_VAL = [
  "Utbildning & Föreläsningar",
  "Debatt & Apologetik",
  "Forskning & Skrivande",
  "Media & Podd/Video",
  "Marknadsföring",
  "Event & Arrangemang",
  "Teknik & Webb",
  "Språk & Översättning",
  "Administration & Samordning",
  "Service & Praktiskt stöd",
];

function BliMedlemPage() {
  const [valdaEngagemang, setValdaEngagemang] = useState<string[]>([]);
  const [dropdownOppen, setDropdownOppen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [annat, setAnnat] = useState("");
  const [fornamn, setFornamn] = useState("");
  const [efternamn, setEfternamn] = useState("");
  const [adress, setAdress] = useState("");
  const [ort, setOrt] = useState("");
  const [postnummer, setPostnummer] = useState("");
  const [kommun, setKommun] = useState("");
  const [epost, setEpost] = useState("");
  const [telefon, setTelefon] = useState("");
  const [godkant, setGodkant] = useState(false);
  const [godkantGdpr, setGodkantGdpr] = useState(false);
  const [skickat, setSkickat] = useState(false);
  const [laddar, setLaddar] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOppen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function togglaEngagemang(item: string) {
    setValdaEngagemang((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!godkant || !godkantGdpr) return;
    if (valdaEngagemang.length === 0 && !annat.trim()) {
      alert("Välj minst ett område under engagemang eller fyll i fältet Annat.");
      return;
    }
    setLaddar(true);

    const { error } = await supabase.from("medlemmar").insert({
      engagemang: valdaEngagemang,
      annat_engagemang: annat,
      fornamn,
      efternamn,
      adress,
      ort,
      postnummer,
      kommun,
      epost,
      telefon,
      godkant_stadgar: godkant,
    });

    if (!error) {
      setSkickat(true);
      // Skicka bekräftelsemejl och notis
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          typ: "MEDLEM",
          data: { fornamn, efternamn, epost, telefon, ort, engagemang: valdaEngagemang },
        }),
      });
    } else {
      alert("Något gick fel vid inskickandet. Försök igen.");
    }
    setLaddar(false);
  }

  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Gör sanningen svårare att ignorera
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed">
            Goda argument förändrar ingenting i tystnad. Verklig tyngd uppstår först när en övertygelse bärs av fler.
          </p>
        </div>
      </section>

      {/* 2. INNEHÅLL & FORMULÄR */}
      <section className="py-16 md:py-20 px-6 max-w-3xl mx-auto">
        <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-4 mb-8 text-base text-[#090023] font-serif leading-relaxed">
          <p>Motbild byggs av människor.</p>
          <p>
            Oavsett om din tjänst ligger inom utbildning, forskning, debatt, service,
            administration eller media är din erfarenhet och dina ambitioner viktiga.
          </p>
          <p>Tillsammans bygger vi stabilt, trovärdigt och långsiktigt.</p>
        </div>

        {skickat ? (
          <div className="bg-[#f3f0ed] border border-black/10 rounded-2xl p-8 text-center space-y-3 font-sans">
            <CheckCircle2 className="size-12 text-emerald-700 mx-auto" />
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023]">
              Tack för din medlemsansökan!
            </h3>
            <p className="text-base font-serif text-[#090023] leading-relaxed">
              Vi har tagit emot dina uppgifter och återkommer till dig inom kort.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold font-serif text-[#090023]">
                Ansökan om medlemskap
              </h2>
              <p className="text-base font-serif text-[#090023] leading-relaxed">
                Godkänn först{" "}
                <Link to="/stadgar" className="underline font-semibold text-[#090023] hover:opacity-75">
                  stadgarna
                </Link>
                . Det är en förutsättning för att bli medlem.
              </p>
              <label className="flex items-start gap-2.5 text-sm text-[#090023] font-serif cursor-pointer">
                <input
                  type="checkbox"
                  checked={godkant}
                  onChange={(e) => setGodkant(e.target.checked)}
                  className="mt-1 size-4 accent-[#090023]"
                />
                <span>Jag har tagit del av och godkänner Motbilds stadgar.</span>
              </label>
            </div>

            {godkant && (
              <div className="pt-6 border-t border-black/10 space-y-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-3">
                    Kompetens, erfarenhet och engagemang
                  </h2>
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                    Hur vill du engagera dig? * (välj ett eller flera)
                  </label>

                  <div ref={dropdownRef} className="relative mb-4">
                    <button
                      type="button"
                      onClick={() => setDropdownOppen((prev) => !prev)}
                      className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-3 text-left text-xs font-sans text-[#090023] flex items-center justify-between gap-3 cursor-pointer hover:border-black/30 focus:border-[#090023] outline-none transition-all"
                    >
                      <span className={valdaEngagemang.length > 0 ? "font-semibold" : "text-[#090023]/70"}>
                        {valdaEngagemang.length > 0
                          ? valdaEngagemang.join(", ")
                          : "Välj ett eller flera alternativ..."}
                      </span>
                      <ChevronDown
                        className={`size-4 shrink-0 text-[#090023] transition-transform ${
                          dropdownOppen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {dropdownOppen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-black/15 rounded-xl shadow-lg p-2 space-y-1 max-h-64 overflow-y-auto z-20">
                        {ENGAGEMANG_VAL.map((val) => {
                          const vald = valdaEngagemang.includes(val);
                          return (
                            <button
                              type="button"
                              key={val}
                              onClick={() => togglaEngagemang(val)}
                              className={`w-full px-3 py-2.5 text-left rounded-lg text-xs font-sans flex items-center gap-3 transition-colors cursor-pointer ${
                                vald
                                  ? "bg-[#090023] text-[#F9F8F5] font-semibold"
                                  : "text-[#090023] hover:bg-[#f3f0ed]"
                              }`}
                            >
                              <span
                                className={`size-4 rounded border flex items-center justify-center shrink-0 ${
                                  vald
                                    ? "bg-[#F9F8F5] border-[#F9F8F5] text-[#090023]"
                                    : "border-black/30 bg-white"
                                }`}
                              >
                                {vald && <Check className="size-3" />}
                              </span>
                              <span>{val}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                    Annat
                  </label>
                  <input
                    type="text"
                    value={annat}
                    onChange={(e) => setAnnat(e.target.value)}
                    className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                    placeholder="Övrig kompetens..."
                  />
                </div>

                <div className="pt-4 border-t border-black/10">
                  <h2 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-4">
                    Personuppgifter
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Förnamn *</label>
                      <input required value={fornamn} onChange={(e) => setFornamn(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Efternamn *</label>
                      <input required value={efternamn} onChange={(e) => setEfternamn(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Adress *</label>
                      <input required value={adress} onChange={(e) => setAdress(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Ort *</label>
                      <input required value={ort} onChange={(e) => setOrt(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Postnummer *</label>
                      <input required value={postnummer} onChange={(e) => setPostnummer(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Kommun *</label>
                      <input required value={kommun} onChange={(e) => setKommun(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">E-post *</label>
                      <input type="email" required value={epost} onChange={(e) => setEpost(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">Telefon *</label>
                      <input type="tel" required value={telefon} onChange={(e) => setTelefon(e.target.value)} className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]" />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="flex items-start gap-2.5 text-xs text-[#090023] font-serif cursor-pointer">
                      <input
                        type="checkbox"
                        checked={godkantGdpr}
                        onChange={(e) => setGodkantGdpr(e.target.checked)}
                        required
                        className="mt-0.5 size-4 accent-[#090023]"
                      />
                      <span>
                        Jag samtycker till att Motbild behandlar de personuppgifter jag lämnar för att kunna handlägga min medlemsansökan.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={laddar}
                    className="w-full mt-6 h-12 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Send className="size-4 text-[#F9F8F5]" />
                    {laddar ? "Skickar ansökan..." : "Skicka ansökan"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </section>
    </SiteLayout>
  );
}
