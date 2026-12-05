import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Lock, Mail } from "lucide-react";

interface StudionAuthCardProps {
  lang?: "sv" | "en";
  title?: string;
  subtitle?: string;
}

export function StudionAuthCard({
  lang = "sv",
  title,
  subtitle,
}: StudionAuthCardProps) {
  const isEn = lang === "en";
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [namn, setNamn] = useState("");
  const [epost, setEpost] = useState("");
  const [losenord, setLosenord] = useState("");
  const [laddar, setLaddar] = useState(false);
  const [fel, setFel] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleGoogleLogin() {
    setFel(null);
    setInfo(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.href,
      },
    });
    if (error) {
      setFel(
        isEn
          ? "Could not start Google sign-in. Please try again."
          : "Kunde inte starta Google-inloggningen. Försök igen."
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFel(null);
    setInfo(null);
    setLaddar(true);

    const cleanEmail = epost.trim().toLowerCase();

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: losenord,
        options: {
          emailRedirectTo: window.location.href,
          data: {
            namn: namn.trim(),
            full_name: namn.trim(),
          },
        },
      });

      if (error) {
        setFel(error.message);
      } else if (data.user && !data.session) {
        setInfo(
          isEn
            ? "Check your inbox and click the confirmation link we just sent you to unlock your study room."
            : "Kolla din inkorg och klicka på bekräftelselänken vi just skickade till dig för att öppna ditt studierum."
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: losenord,
      });

      if (error) {
        setFel(
          isEn
            ? "Invalid email or password."
            : "Fel e-postadress eller lösenord."
        );
      }
    }

    setLaddar(false);
  }

  return (
    <div className="bg-white border border-black/10 rounded-3xl p-8 sm:p-10 shadow-xs max-w-lg mx-auto space-y-6 font-serif text-[#090023]">
      <div className="text-center space-y-2">
        <div className="size-11 rounded-2xl bg-[#f3f0ed] flex items-center justify-center mx-auto">
          <Lock className="size-5 text-[#090023]" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#090023]">
          {title ??
            (isEn
              ? "Sign in to access your study room"
              : "Logga in till ditt studierum")}
        </h2>
        <p className="text-base text-[#090023] leading-relaxed">
          {subtitle ??
            (isEn
              ? "The first lesson in each epistle is open to everyone. From lesson 2 onward, a cost-free study account is required."
              : "Första lektionen i varje brev är öppen för alla. Från lektion 2 och framåt krävs ett kostnadsfritt studiekonto.")}
        </p>
      </div>

      {/* Google-inloggning */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full py-3.5 px-4 bg-[#f3f0ed] hover:bg-[#e8e3de] border border-black/15 rounded-xl font-bold text-xs uppercase tracking-widest text-[#090023] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
      >
        <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#090023"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
          />
        </svg>
        {isEn ? "Continue with Google" : "Fortsätt med Google"}
      </button>

      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-[#090023]/60">
        <span className="h-px flex-1 bg-black/10" />
        <span>{isEn ? "or" : "eller"}</span>
        <span className="h-px flex-1 bg-black/10" />
      </div>

      {/* Växla mellan Skapa konto / Logga in */}
      <div className="grid grid-cols-2 gap-2 bg-[#f3f0ed] p-1 rounded-xl">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setFel(null);
            setInfo(null);
          }}
          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            mode === "signup"
              ? "bg-[#090023] text-[#F9F8F5]"
              : "text-[#090023]"
          }`}
        >
          {isEn ? "Create account" : "Skapa konto"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setFel(null);
            setInfo(null);
          }}
          className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            mode === "login"
              ? "bg-[#090023] text-[#F9F8F5]"
              : "text-[#090023]"
          }`}
        >
          {isEn ? "Sign in" : "Logga in"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
              {isEn ? "Name *" : "Namn *"}
            </label>
            <input
              type="text"
              required
              value={namn}
              onChange={(e) => setNamn(e.target.value)}
              placeholder={isEn ? "Your name" : "Ditt namn"}
              className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
            {isEn ? "Email *" : "E-post *"}
          </label>
          <input
            type="email"
            required
            value={epost}
            onChange={(e) => setEpost(e.target.value)}
            placeholder={isEn ? "name@example.com" : "namn@exempel.se"}
            className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
            {isEn ? "Password *" : "Lösenord *"}
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={losenord}
            onChange={(e) => setLosenord(e.target.value)}
            placeholder={isEn ? "At least 6 characters" : "Minst 6 tecken"}
            className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
          />
        </div>

        {fel && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
            {fel}
          </div>
        )}

        {info && (
          <div className="p-3.5 rounded-xl bg-[#f3f0ed] border border-black/10 text-xs text-[#090023] flex items-start gap-2 leading-relaxed">
            <Mail className="size-4 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={laddar}
          className="w-full py-3.5 bg-[#090023] hover:bg-black text-[#F9F8F5] rounded-xl font-bold text-xs uppercase tracking-widest transition-all cursor-pointer disabled:opacity-60"
        >
          {laddar
            ? isEn
              ? "Please wait..."
              : "Vänta..."
            : mode === "signup"
              ? isEn
                ? "Create account"
                : "Skapa studiekonto"
              : isEn
                ? "Sign in"
                : "Logga in"}
        </button>
      </form>
    </div>
  );
}
