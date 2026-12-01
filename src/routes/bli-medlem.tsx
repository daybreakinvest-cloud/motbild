import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, Send, ChevronDown, Check, X } from "lucide-react";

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
  const [medlemstyp, setMedlemstyp] = useState<"aktiv" | "passiv" | null>(null);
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
  const [formFel, setFormFel] = useState<string | null>(null);
  const [arDubblett, setArDubblett] = useState(false);

  // Bot-skydd (honeypot + tidsgräns)
  const [botTrap, setBotTrap] = useState("");
  const loadedAtRef = useRef(Date.now());

  // Uppgraderingspopup
  const [visaUpgradeModal, setVisaUpgradeModal] = useState(false);
  const [upgradeEpost, setUpgradeEpost] = useState("");
  const [upgradeTyp, setUpgradeTyp] = useState<"aktiv" | "passiv">("aktiv");
  const [upgradeVal, setUpgradeVal] = useState<string[]>([]);
  const [upgradeDropdownOppen, setUpgradeDropdownOppen] = useState(false);
  const upgradeDropdownRef = useRef<HTMLDivElement>(null);
  const [upgradeAnnat, setUpgradeAnnat] = useState("");
  const [upgradeBotTrap, setUpgradeBotTrap] = useState("");
  const [upgradeLaddar, setUpgradeLaddar] = useState(false);
  const [upgradeSkickat, setUpgradeSkickat] = useState(false);
  const [upgradeFel, setUpgradeFel] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOppen(false);
      }
      if (
        upgradeDropdownRef.current &&
        !upgradeDropdownRef.current.contains(event.target as Node)
      ) {
        setUpgradeDropdownOppen(false);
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

  function togglaUpgradeVal(item: string) {
    setUpgradeVal((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  function oppnaUpgradeModal() {
    setUpgradeEpost(epost.trim());
    setUpgradeTyp("aktiv");
    setUpgradeVal([]);
    setUpgradeAnnat("");
    setUpgradeBotTrap("");
    setUpgradeFel(null);
    setUpgradeSkickat(false);
    setVisaUpgradeModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormFel(null);
    setArDubblett(false);

    // Bot-skydd
    if (botTrap.trim() || Date.now() - loadedAtRef.current < 1500) {
      return;
    }

    if (!godkant || !godkantGdpr) return;

    if (!medlemstyp) {
      setFormFel("Välj om du ansöker om aktivt eller passivt medlemskap.");
      return;
    }

    if (medlemstyp === "aktiv" && valdaEngagemang.length === 0 && !annat.trim()) {
      setFormFel("Välj minst ett tjänsteområde eller fyll i fältet Annat.");
      return;
    }

    setLaddar(true);
    const cleanEmail = epost.trim().toLowerCase();
    const finalEngagemang =
      medlemstyp === "aktiv" ? ["Aktiv medlem", ...valdaEngagemang] : ["Passiv medlem"];
    const finalAnnat = medlemstyp === "aktiv" ? annat.trim() : "";

    const { error } = await supabase.from("medlemmar").insert({
      engagemang: finalEngagemang,
      annat_engagemang: finalAnnat,
      fornamn: fornamn.trim(),
      efternamn: efternamn.trim(),
      adress: adress.trim(),
      ort: ort.trim(),
      postnummer: postnummer.trim(),
      kommun: kommun.trim(),
      epost: cleanEmail,
      telefon: telefon.trim(),
      godkant_stadgar: godkant,
    });

    if (!error) {
      setSkickat(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          typ: "MEDLEM",
          data: {
            fornamn: fornamn.trim(),
            efternamn: efternamn.trim(),
            epost: cleanEmail,
            telefon: telefon.trim(),
            ort: ort.trim(),
            engagemang: finalEngagemang,
          },
        }),
      });
    } else if (error.code === "23505") {
      setArDubblett(true);
      setFormFel(
        "Det finns redan en ansökan registrerad med denna e-postadress. Är du redan medlem kan du ändra eller uppgradera ditt medlemskap nedan."
      );
    } else {
      setFormFel("Något gick fel vid inskickandet. Försök igen.");
    }
    setLaddar(false);
  }

  async function handleUpgradeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUpgradeFel(null);

    if (upgradeBotTrap.trim()) {
      setUpgradeSkickat(true);
      return;
    }

    if (upgradeTyp === "aktiv" && upgradeVal.length === 0 && !upgradeAnnat.trim()) {
      setUpgradeFel("Välj minst ett tjänsteområde eller fyll i fältet Annat.");
      return;
    }

    setUpgradeLaddar(true);
    try {
      const res = await fetch("/api/upgrade-membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          epost: upgradeEpost.trim().toLowerCase(),
          medlemstyp: upgradeTyp,
          engagemang: upgradeVal,
          annat: upgradeAnnat.trim(),
          website: upgradeBotTrap,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setUpgradeFel(data.error || "Något gick fel. Försök igen.");
      } else {
        setUpgradeSkickat(true);
      }
    } catch {
      setUpgradeFel("Kunde inte nå servern. Försök igen.");
    }
    setUpgradeLaddar(false);
  }

  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      {!skickat && (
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
)}
      {/* 2. INNEHÅLL & FORMULÄR */}
      <section className="py-16 md:py-20 px-6 max-w-3xl mx-auto">
        {!skickat && (
          <div className="space-y-6 mb-8">
            <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-4 text-base text-[#090023] font-serif leading-relaxed">
              <p>
                Motbild byggs av människor. Oavsett inom vilket område din tjänst ligger, är din
                erfarenhet, din insats och dina ambitioner viktiga. Tillsammans bygger vi stabilt,
                trovärdigt och långsiktigt.
              </p>
            </div>

            <div className="bg-[#B9B0A5] border border-black/10 rounded-2xl p-6 sm:p-8 space-y-4 text-base text-[#F9F8F5] font-serif leading-relaxed">
              <h2 className="text-xl sm:text-2xl font-bold text-[#F9F8F5]">Förutsättningar</h2>
              <p>
                För att bli medlem i Föreningen Motbild behöver du dela vår tro och godkänna
                föreningens{" "}
                <Link
                  to="/stadgar"
                  className="underline font-semibold text-[#090023] hover:opacity-75"
                >
                  stadgar
                </Link>
                .
              </p>
              <p>
                <strong>Aktivt medlemskap</strong> är för dig som vill engagera dig praktiskt – när
                du väljer det i formuläret visas de olika tjänsteområden där du kan bidra.{" "}
                <strong>Passivt medlemskap</strong> är för dig som vill stå bakom arbetet utan
                praktiska åtaganden – väljer du passivt döljs tjänsteområdena.
              </p>
              <p>
                Du kan när som helst uppgradera från passivt till aktivt medlemskap eller ändra
                dina val.{" "}
                <button
                  type="button"
                  onClick={oppnaUpgradeModal}
                  className="underline font-semibold text-[#090023] hover:opacity-75 cursor-pointer text-left"
                >
                  Är du redan medlem och vill ändra eller uppgradera ditt medlemskap? Klicka här.
                </button>
              </p>
            </div>
          </div>
        )}

        {skickat ? (
          <div className="bg-[#f3f0ed] border border-black/10 rounded-2xl p-8 text-center space-y-3 font-sans">
            <CheckCircle2 className="size-12 text-emerald-700 mx-auto" />
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023]">
              Tack för din ansökan!
            </h3>
            <p className="text-base font-serif text-[#090023] leading-relaxed">
              Vi har tagit emot dina uppgifter och återkommer till dig inom kort.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            {/* Osynligt bot-skydd */}
            <div className="absolute -left-[9999px] opacity-0 pointer-events-none" aria-hidden="true">
              <label htmlFor="website-field">Webbplats</label>
              <input
                id="website-field"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={botTrap}
                onChange={(e) => setBotTrap(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold font-serif text-[#090023]">
                Ansökan om medlemskap
              </h2>
              <p className="text-base font-serif text-[#090023] leading-relaxed">
                Godkänn först{" "}
                <Link
                  to="/stadgar"
                  className="underline font-semibold text-[#090023] hover:opacity-75"
                >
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
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                    Typ av medlemskap *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMedlemstyp("aktiv")}
                      className={`p-3.5 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        medlemstyp === "aktiv"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-black/30"
                      }`}
                    >
                      Aktivt medlemskap
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMedlemstyp("passiv");
                        setDropdownOppen(false);
                      }}
                      className={`p-3.5 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        medlemstyp === "passiv"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-black/30"
                      }`}
                    >
                      Passivt medlemskap
                    </button>
                  </div>
                </div>

                {medlemstyp === "aktiv" && (
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-3">
                      Tjänsteområden
                    </h3>
                    <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                      Hur vill du engagera dig? * (välj ett eller flera)
                    </label>

                    <div ref={dropdownRef} className="relative mb-4">
                      <button
                        type="button"
                        onClick={() => setDropdownOppen((prev) => !prev)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-3 text-left text-xs font-sans text-[#090023] flex items-center justify-between gap-3 cursor-pointer hover:border-black/30 focus:border-[#090023] outline-none transition-all"
                      >
                        <span
                          className={
                            valdaEngagemang.length > 0 ? "font-semibold" : "text-[#090023]/70"
                          }
                        >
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
                )}

                <div className="pt-4 border-t border-black/10">
                  <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-4">
                    Personuppgifter
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Förnamn *
                      </label>
                      <input
                        required
                        value={fornamn}
                        onChange={(e) => setFornamn(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Efternamn *
                      </label>
                      <input
                        required
                        value={efternamn}
                        onChange={(e) => setEfternamn(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Adress *
                      </label>
                      <input
                        required
                        value={adress}
                        onChange={(e) => setAdress(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Ort *
                      </label>
                      <input
                        required
                        value={ort}
                        onChange={(e) => setOrt(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Postnummer *
                      </label>
                      <input
                        required
                        value={postnummer}
                        onChange={(e) => setPostnummer(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Kommun *
                      </label>
                      <input
                        required
                        value={kommun}
                        onChange={(e) => setKommun(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        E-post *
                      </label>
                      <input
                        type="email"
                        required
                        value={epost}
                        onChange={(e) => setEpost(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Telefon *
                      </label>
                      <input
                        type="tel"
                        required
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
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
                        Jag samtycker till att Motbild behandlar de personuppgifter jag lämnar för
                        att kunna handlägga min medlemsansökan.
                      </span>
                    </label>
                  </div>

                  {formFel && (
                    <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-serif space-y-2">
                      <p>{formFel}</p>
                      {arDubblett && (
                        <button
                          type="button"
                          onClick={oppnaUpgradeModal}
                          className="underline font-bold cursor-pointer"
                        >
                          Öppna ändring / uppgradering av medlemskap
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={laddar}
                    className="w-full mt-6 h-12 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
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

      {/* UPPGRADERINGS-POPUP */}
      {visaUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-black/15 rounded-3xl max-w-lg w-full p-7 sm:p-8 shadow-2xl relative space-y-5 text-[#090023] max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setVisaUpgradeModal(false)}
              className="absolute right-5 top-5 p-1 text-[#090023] hover:opacity-70 cursor-pointer"
              aria-label="Stäng"
            >
              <X className="size-5" />
            </button>

            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] pr-6">
              Uppgradera eller ändra medlemskap
            </h3>

            {upgradeSkickat ? (
              <div className="space-y-4">
                <div className="bg-[#f3f0ed] rounded-2xl p-5 text-sm font-serif text-[#090023] leading-relaxed">
                  Vi har skickat en bekräftelselänk till <strong>{upgradeEpost}</strong>. Klicka på
                  länken i mejlet för att slutföra ändringen.
                </div>
                <button
                  type="button"
                  onClick={() => setVisaUpgradeModal(false)}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-widest cursor-pointer"
                >
                  Stäng
                </button>
              </div>
            ) : (
              <form onSubmit={handleUpgradeSubmit} className="space-y-5">
                <div
                  className="absolute -left-[9999px] opacity-0 pointer-events-none"
                  aria-hidden="true"
                >
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={upgradeBotTrap}
                    onChange={(e) => setUpgradeBotTrap(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                    Din registrerade e-post *
                  </label>
                  <input
                    type="email"
                    required
                    value={upgradeEpost}
                    onChange={(e) => setUpgradeEpost(e.target.value)}
                    placeholder="namn@exempel.se"
                    className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                    Ny medlemsstatus *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setUpgradeTyp("aktiv")}
                      className={`p-3 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        upgradeTyp === "aktiv"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10"
                      }`}
                    >
                      Aktivt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUpgradeTyp("passiv");
                        setUpgradeDropdownOppen(false);
                      }}
                      className={`p-3 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        upgradeTyp === "passiv"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10"
                      }`}
                    >
                      Passivt
                    </button>
                  </div>
                </div>

                {upgradeTyp === "aktiv" && (
                  <div className="space-y-3">
                    <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023]">
                      Tjänsteområden * (välj ett eller flera)
                    </label>
                    <div ref={upgradeDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setUpgradeDropdownOppen((prev) => !prev)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-3 text-left text-xs font-sans text-[#090023] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span
                          className={
                            upgradeVal.length > 0 ? "font-semibold" : "text-[#090023]/70"
                          }
                        >
                          {upgradeVal.length > 0
                            ? upgradeVal.join(", ")
                            : "Välj ett eller flera alternativ..."}
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 transition-transform ${
                            upgradeDropdownOppen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {upgradeDropdownOppen && (
                        <div className="mt-1.5 bg-white border border-black/15 rounded-xl shadow-lg p-2 space-y-1 max-h-48 overflow-y-auto">
                          {ENGAGEMANG_VAL.map((val) => {
                            const vald = upgradeVal.includes(val);
                            return (
                              <button
                                type="button"
                                key={val}
                                onClick={() => togglaUpgradeVal(val)}
                                className={`w-full px-3 py-2 text-left rounded-lg text-xs font-sans flex items-center gap-3 cursor-pointer ${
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

                    <input
                      type="text"
                      value={upgradeAnnat}
                      onChange={(e) => setUpgradeAnnat(e.target.value)}
                      className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      placeholder="Annat / övrig kompetens..."
                    />
                  </div>
                )}

                {upgradeFel && (
                  <p className="text-xs text-red-700 font-serif">{upgradeFel}</p>
                )}

                <button
                  type="submit"
                  disabled={upgradeLaddar}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-widest cursor-pointer disabled:opacity-60"
                >
                  {upgradeLaddar ? "Skickar..." : "Skicka bekräftelselänk"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
