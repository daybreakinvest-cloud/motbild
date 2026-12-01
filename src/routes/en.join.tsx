import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, Send, ChevronDown, Check, X } from "lucide-react";

export const Route = createFileRoute("/en/join")({
  component: EnglishJoinPage,
});

const ENGAGEMENT_OPTIONS = [
  "Education & Lectures",
  "Debate & Apologetics",
  "Research & Writing",
  "Media & Podcast/Video",
  "Marketing",
  "Events & Organizing",
  "Tech & Web",
  "Languages & Translation",
  "Administration & Coordination",
  "Service & Practical Support",
];

function EnglishJoinPage() {
  const [membershipType, setMembershipType] = useState<"active" | "passive" | null>(null);
  const [selectedEngagement, setSelectedEngagement] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [other, setOther] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [acceptedGdpr, setAcceptedGdpr] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);

  // Bot protection (honeypot + time threshold)
  const [botTrap, setBotTrap] = useState("");
  const loadedAtRef = useRef(Date.now());

  // Upgrade modal
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeEmail, setUpgradeEmail] = useState("");
  const [upgradeType, setUpgradeType] = useState<"active" | "passive">("active");
  const [upgradeEngagement, setUpgradeEngagement] = useState<string[]>([]);
  const [upgradeDropdownOpen, setUpgradeDropdownOpen] = useState(false);
  const upgradeDropdownRef = useRef<HTMLDivElement>(null);
  const [upgradeOther, setUpgradeOther] = useState("");
  const [upgradeBotTrap, setUpgradeBotTrap] = useState("");
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [upgradeSubmitted, setUpgradeSubmitted] = useState(false);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (
        upgradeDropdownRef.current &&
        !upgradeDropdownRef.current.contains(event.target as Node)
      ) {
        setUpgradeDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleEngagement(item: string) {
    setSelectedEngagement((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  function toggleUpgradeEngagement(item: string) {
    setUpgradeEngagement((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  function openUpgradeModal() {
    setUpgradeEmail(email.trim());
    setUpgradeType("active");
    setUpgradeEngagement([]);
    setUpgradeOther("");
    setUpgradeBotTrap("");
    setUpgradeError(null);
    setUpgradeSubmitted(false);
    setShowUpgradeModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setIsDuplicate(false);

    // Bot protection
    if (botTrap.trim() || Date.now() - loadedAtRef.current < 1500) {
      return;
    }

    if (!accepted || !acceptedGdpr) return;

    if (!membershipType) {
      setFormError("Please select whether you are applying for active or passive membership.");
      return;
    }

    if (membershipType === "active" && selectedEngagement.length === 0 && !other.trim()) {
      setFormError("Please select at least one area of service or fill in the Other field.");
      return;
    }

    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    const finalEngagemang =
      membershipType === "active" ? ["Active member", ...selectedEngagement] : ["Passive member"];
    const finalOther = membershipType === "active" ? other.trim() : "";

    const { error } = await supabase.from("medlemmar").insert({
      engagemang: finalEngagemang,
      annat_engagemang: finalOther,
      fornamn: firstName.trim(),
      efternamn: lastName.trim(),
      adress: address.trim(),
      ort: city.trim(),
      postnummer: postalCode.trim(),
      kommun: municipality.trim(),
      epost: cleanEmail,
      telefon: phone.trim(),
      godkant_stadgar: accepted,
    });

    if (!error) {
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      fetch("/api/notify-en", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          typ: "MEDLEM",
          data: {
            fornamn: firstName.trim(),
            efternamn: lastName.trim(),
            epost: cleanEmail,
            telefon: phone.trim(),
            ort: city.trim(),
            engagemang: finalEngagemang,
          },
        }),
      });
    } else if (error.code === "23505") {
      setIsDuplicate(true);
      setFormError(
        "An application is already registered with this email address. If you are already a member, you can modify or upgrade your membership below."
      );
    } else {
      setFormError("Something went wrong while submitting your application. Please try again.");
    }
    setLoading(false);
  }

  async function handleUpgradeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUpgradeError(null);

    if (upgradeBotTrap.trim()) {
      setUpgradeSubmitted(true);
      return;
    }

    if (upgradeType === "active" && upgradeEngagement.length === 0 && !upgradeOther.trim()) {
      setUpgradeError("Please select at least one area of service or fill in the Other field.");
      return;
    }

    setUpgradeLoading(true);
    try {
      const res = await fetch("/api/upgrade-membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          epost: upgradeEmail.trim().toLowerCase(),
          medlemstyp: upgradeType === "active" ? "aktiv" : "passiv",
          engagemang: upgradeEngagement,
          annat: upgradeOther.trim(),
          website: upgradeBotTrap,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setUpgradeError(data.error || "Something went wrong. Please try again.");
      } else {
        setUpgradeSubmitted(true);
      }
    } catch {
      setUpgradeError("Could not reach the server. Please try again.");
    }
    setUpgradeLoading(false);
  }

  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      {!submitted && (
        <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
          <div className="max-w-4xl mx-auto space-y-5">
            <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
              Make the truth harder to ignore
            </h1>
            <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed">
              Sound arguments change nothing in silence. Genuine weight arises only when a conviction is borne by many.
            </p>
          </div>
        </section>
      )}

      {/* 2. CONTENT & FORM */}
      <section className="py-16 md:py-20 px-6 max-w-3xl mx-auto">
        {!submitted && (
          <div className="space-y-6 mb-8">
            <div className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-4 text-base text-[#090023] font-serif leading-relaxed">
              <p>
                Motbild is built by people. Regardless of which area your service lies within, your
                experience, your contribution, and your ambitions are essential. Together, we build stably,
                credibly, and for the long term.
              </p>
            </div>

            <div className="bg-[#B9B0A5] border border-black/10 rounded-2xl p-6 sm:p-8 space-y-4 text-base text-[#F9F8F5] font-serif leading-relaxed">
              <h2 className="text-xl sm:text-2xl font-bold text-[#F9F8F5]">Prerequisites</h2>
              <p>
                To become a member of the Motbild Association, you must share our faith and agree to
                the association’s{" "}
                <Link
                  to="/en/bylaws"
                  className="underline font-semibold text-[#090023] hover:opacity-75"
                >
                  bylaws
                </Link>
                .
              </p>
              <p>
                <strong>Active membership</strong> is for those who wish to contribute practically—when
                you select this in the form, the various areas of service in which you can contribute will appear.{" "}
                <strong>Passive membership</strong> is for those who wish to support the work without
                practical commitments—selecting passive hides the service areas.
              </p>
              <p>
                You can upgrade from passive to active membership or modify your choices at any time.{" "}
                <button
                  type="button"
                  onClick={openUpgradeModal}
                  className="underline font-semibold text-[#090023] hover:opacity-75 cursor-pointer text-left"
                >
                  Are you already a member and wish to modify or upgrade your membership? Click here.
                </button>
              </p>
            </div>
          </div>
        )}

        {submitted ? (
          <div className="bg-[#f3f0ed] border border-black/10 rounded-2xl p-8 text-center space-y-3 font-sans">
            <CheckCircle2 className="size-12 text-emerald-700 mx-auto" />
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023]">
              Thank you for your application!
            </h3>
            <p className="text-base font-serif text-[#090023] leading-relaxed">
              We have received your details and will get back to you shortly.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-black/10 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            {/* Invisible bot protection */}
            <div className="absolute -left-[9999px] opacity-0 pointer-events-none" aria-hidden="true">
              <label htmlFor="website-field">Website</label>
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
                Application for membership
              </h2>
              <p className="text-base font-serif text-[#090023] leading-relaxed">
                Please first review and accept the{" "}
                <Link
                  to="/en/bylaws"
                  className="underline font-semibold text-[#090023] hover:opacity-75"
                >
                  bylaws
                </Link>
                . This is a prerequisite for becoming a member.
              </p>
              <label className="flex items-start gap-2.5 text-sm text-[#090023] font-serif cursor-pointer">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-1 size-4 accent-[#090023]"
                />
                <span>I have read and accept the bylaws of Motbild.</span>
              </label>
            </div>

            {accepted && (
              <div className="pt-6 border-t border-black/10 space-y-6">
                <div>
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                    Membership type *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMembershipType("active")}
                      className={`p-3.5 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        membershipType === "active"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-black/30"
                      }`}
                    >
                      Active membership
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMembershipType("passive");
                        setDropdownOpen(false);
                      }}
                      className={`p-3.5 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        membershipType === "passive"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10 hover:border-black/30"
                      }`}
                    >
                      Passive membership
                    </button>
                  </div>
                </div>

                {membershipType === "active" && (
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-3">
                      Areas of service
                    </h3>
                    <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                      How would you like to get involved? * (select one or more)
                    </label>

                    <div ref={dropdownRef} className="relative mb-4">
                      <button
                        type="button"
                        onClick={() => setDropdownOpen((prev) => !prev)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-3 text-left text-xs font-sans text-[#090023] flex items-center justify-between gap-3 cursor-pointer hover:border-black/30 focus:border-[#090023] outline-none transition-all"
                      >
                        <span
                          className={
                            selectedEngagement.length > 0 ? "font-semibold" : "text-[#090023]/70"
                          }
                        >
                          {selectedEngagement.length > 0
                            ? selectedEngagement.join(", ")
                            : "Select one or more options..."}
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 text-[#090023] transition-transform ${
                            dropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {dropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-black/15 rounded-xl shadow-lg p-2 space-y-1 max-h-64 overflow-y-auto z-20">
                          {ENGAGEMENT_OPTIONS.map((val) => {
                            const isSelected = selectedEngagement.includes(val);
                            return (
                              <button
                                type="button"
                                key={val}
                                onClick={() => toggleEngagement(val)}
                                className={`w-full px-3 py-2.5 text-left rounded-lg text-xs font-sans flex items-center gap-3 transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-[#090023] text-[#F9F8F5] font-semibold"
                                    : "text-[#090023] hover:bg-[#f3f0ed]"
                                }`}
                              >
                                <span
                                  className={`size-4 rounded border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? "bg-[#F9F8F5] border-[#F9F8F5] text-[#090023]"
                                      : "border-black/30 bg-white"
                                  }`}
                                >
                                  {isSelected && <Check className="size-3" />}
                                </span>
                                <span>{val}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                      Other
                    </label>
                    <input
                      type="text"
                      value={other}
                      onChange={(e) => setOther(e.target.value)}
                      className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      placeholder="Other competence..."
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-black/10">
                  <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] mb-4">
                    Personal details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        First name *
                      </label>
                      <input
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Last name *
                      </label>
                      <input
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Address *
                      </label>
                      <input
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        City *
                      </label>
                      <input
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Postal code *
                      </label>
                      <input
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Municipality *
                      </label>
                      <input
                        required
                        value={municipality}
                        onChange={(e) => setMunicipality(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-1">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="flex items-start gap-2.5 text-xs text-[#090023] font-serif cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedGdpr}
                        onChange={(e) => setAcceptedGdpr(e.target.checked)}
                        required
                        className="mt-0.5 size-4 accent-[#090023]"
                      />
                      <span>
                        I consent to Motbild processing the personal data I provide in order to
                        administer my membership application.
                      </span>
                    </label>
                  </div>

                  {formError && (
                    <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-serif space-y-2">
                      <p>{formError}</p>
                      {isDuplicate && (
                        <button
                          type="button"
                          onClick={openUpgradeModal}
                          className="underline font-bold cursor-pointer"
                        >
                          Open membership modification / upgrade
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-6 h-12 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Send className="size-4 text-[#F9F8F5]" />
                    {loading ? "Submitting application..." : "Submit application"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </section>

      {/* UPGRADE POPUP MODAL */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-black/15 rounded-3xl max-w-lg w-full p-7 sm:p-8 shadow-2xl relative space-y-5 text-[#090023] max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowUpgradeModal(false)}
              className="absolute right-5 top-5 p-1 text-[#090023] hover:opacity-70 cursor-pointer"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>

            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#090023] pr-6">
              Upgrade or modify membership
            </h3>

            {upgradeSubmitted ? (
              <div className="space-y-4">
                <div className="bg-[#f3f0ed] rounded-2xl p-5 text-sm font-serif text-[#090023] leading-relaxed">
                  We have sent a confirmation link to <strong>{upgradeEmail}</strong>. Click the
                  link in the email to complete the change.
                </div>
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-widest cursor-pointer"
                >
                  Close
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
                    Your registered email *
                  </label>
                  <input
                    type="email"
                    required
                    value={upgradeEmail}
                    onChange={(e) => setUpgradeEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023] mb-2">
                    New membership status *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setUpgradeType("active")}
                      className={`p-3 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        upgradeType === "active"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10"
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUpgradeType("passive");
                        setUpgradeDropdownOpen(false);
                      }}
                      className={`p-3 rounded-xl text-xs font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                        upgradeType === "passive"
                          ? "bg-[#090023] text-[#F9F8F5] border-[#090023]"
                          : "bg-[#f3f0ed] text-[#090023] border-black/10"
                      }`}
                    >
                      Passive
                    </button>
                  </div>
                </div>

                {upgradeType === "active" && (
                  <div className="space-y-3">
                    <label className="block text-xs font-sans font-semibold uppercase tracking-wider text-[#090023]">
                      Areas of service * (select one or more)
                    </label>
                    <div ref={upgradeDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setUpgradeDropdownOpen((prev) => !prev)}
                        className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-3 text-left text-xs font-sans text-[#090023] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span
                          className={
                            upgradeEngagement.length > 0 ? "font-semibold" : "text-[#090023]/70"
                          }
                        >
                          {upgradeEngagement.length > 0
                            ? upgradeEngagement.join(", ")
                            : "Select one or more options..."}
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 transition-transform ${
                            upgradeDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {upgradeDropdownOpen && (
                        <div className="mt-1.5 bg-white border border-black/15 rounded-xl shadow-lg p-2 space-y-1 max-h-48 overflow-y-auto">
                          {ENGAGEMENT_OPTIONS.map((val) => {
                            const isSelected = upgradeEngagement.includes(val);
                            return (
                              <button
                                type="button"
                                key={val}
                                onClick={() => toggleUpgradeEngagement(val)}
                                className={`w-full px-3 py-2 text-left rounded-lg text-xs font-sans flex items-center gap-3 cursor-pointer ${
                                  isSelected
                                    ? "bg-[#090023] text-[#F9F8F5] font-semibold"
                                    : "text-[#090023] hover:bg-[#f3f0ed]"
                                }`}
                              >
                                <span
                                  className={`size-4 rounded border flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? "bg-[#F9F8F5] border-[#F9F8F5] text-[#090023]"
                                      : "border-black/30 bg-white"
                                  }`}
                                >
                                  {isSelected && <Check className="size-3" />}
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
                      value={upgradeOther}
                      onChange={(e) => setUpgradeOther(e.target.value)}
                      className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-xs text-[#090023] font-serif outline-none focus:border-[#090023]"
                      placeholder="Other / additional competence..."
                    />
                  </div>
                )}

                {upgradeError && (
                  <p className="text-xs text-red-700 font-serif">{upgradeError}</p>
                )}

                <button
                  type="submit"
                  disabled={upgradeLoading}
                  className="w-full py-3 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-sans font-bold text-xs uppercase tracking-widest cursor-pointer disabled:opacity-60"
                >
                  {upgradeLoading ? "Sending..." : "Send confirmation link"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
