import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { Lock, Mail } from "lucide-react";

interface StudionAuthCardProps {
  lang?: "sv" | "en";
  title?: string;
  subtitle?: string;
  redirectTo?: string;
  defaultMode?: "signup" | "login";
  onSuccess?: () => void;
}

export function StudionAuthCard({
  lang = "sv",
  title,
  subtitle,
  redirectTo,
  defaultMode = "signup",
  onSuccess,
}: StudionAuthCardProps) {
  const isEn = lang === "en";
  const [mode, setMode] = useState<"signup" | "login" | "reset">(defaultMode);
  const [fornamn, setFornamn] = useState("");
  const [efternamn, setEfternamn] = useState("");
  const [epost, setEpost] = useState("");
  const [losenord, setLosenord] = useState("");
  const [godkantGdpr, setGodkantGdpr] = useState(false);
  const [laddar, setLaddar] = useState(false);
  const [fel, setFel] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function getTargetRedirect() {
    if (redirectTo) return redirectTo;
    if (typeof window === "undefined") return "";
    return `${window.location.origin}${isEn ? "/en/studion" : "/studion"}`;
  }

  async function handleGoogleLogin() {
    setFel(null);
    setInfo(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getTargetRedirect(),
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
    const targetRedirect = getTargetRedirect();

    if (mode === "signup") {
      if (!godkantGdpr) {
        setFel(
          isEn
            ? "Please accept the privacy policy to create an account."
            : "Du behöver godkänna integritetspolicyn för att skapa konto."
        );
        setLaddar(false);
        return;
      }

      try {
        const res = await fetch(isEn ? "/api/notify-en" : "/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            typ: "STUDION_REGISTRERING",
            data: {
              fornamn: fornamn.trim(),
              efternamn: efternamn.trim(),
              namn: `${fornamn.trim()} ${efternamn.trim()}`.trim(),
              epost: cleanEmail,
              losenord,
              redirectTo: targetRedirect,
            },
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setFel(
            data.error ||
              (isEn
                ? "Could not create account. Please try again."
                : "Kunde inte skapa kontot. Försök igen.")
          );
        } else {
          setInfo(
            isEn
              ? "Account created! We have sent a welcome and confirmation email with your student number. Click the link in the email to sign in automatically. Can't find it? Check your spam or junk folder."
              : "Konto skapat! Vi har skickat ett välkomst- och bekräftelsemejl med ditt elevnummer till din e-post. Klicka på länken i mejlet för att logga in automatiskt. Hittar du inte mejlet? Kontrollera skräpposten/skräpkorgen."
          );
          setLosenord("");
        }
      } catch {
        setFel(
          isEn
            ? "Could not reach the server. Please try again."
            : "Kunde inte nå servern. Försök igen."
        );
      }
    } else if (mode === "login") {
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
      } else {
        onSuccess?.();
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: targetRedirect,
      });

      if (error) {
        setFel(
          isEn
            ? "Could not send password reset email. Please try again."
            : "Kunde inte skicka återställningsmejl. Försök igen."
        );
      } else {
        setInfo(
          isEn
            ? "We have sent a password reset link to your email. Please also check your spam or junk folder."
            : "Vi har skickat en återställningslänk till din e-post. Kontrollera även skräpposten/skräpkorgen."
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
              ? "Your study room in The Studio"
              : "Ditt studierum i Studion")}
        </h2>
        <p className="text-base text-[#090023] leading-relaxed">
          {subtitle ??
            (isEn
              ? "The first lesson in each epistle is open to everyone. From lesson 2 onward, a cost-free study account is required."
              : "Första lektionen i varje brev är öppen för alla. Från lektion 2 och framåt krävs ett kostnadsfritt studiekonto.")}
        </p>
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
            mode === "login" || mode === "reset"
              ? "bg-[#090023] text-[#F9F8F5]"
              : "text-[#090023]"
          }`}
        >
          {isEn ? "Sign in" : "Logga in"}
        </button>
      </div>

      {/* Google-inloggning visas enbart under fliken Logga in */}
      {mode === "login" && (
        <>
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
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
                {isEn ? "First name *" : "Förnamn *"}
              </label>
              <input
                type="text"
                required
                value={fornamn}
                onChange={(e) => setFornamn(e.target.value)}
                placeholder={isEn ? "First name" : "Förnamn"}
                className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#090023] mb-1">
                {isEn ? "Last name *" : "Efternamn *"}
              </label>
              <input
                type="text"
                required
                value={efternamn}
                onChange={(e) => setEfternamn(e.target.value)}
                placeholder={isEn ? "Last name" : "Efternamn"}
                className="w-full bg-[#f3f0ed] border border-black/15 rounded-xl px-4 py-2.5 text-sm text-[#090023] outline-none focus:border-[#090023]"
              />
            </div>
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

        {mode !== "reset" && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#090023]">
                {isEn ? "Password *" : "Lösenord *"}
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setFel(null);
                    setInfo(null);
                  }}
                  className="text-xs underline text-[#090023] hover:opacity-75 cursor-pointer"
                >
                  {isEn ? "Forgot password?" : "Glömt lösenord?"}
                </button>
              )}
            </div>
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
        )}

        {mode === "signup" && (
          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-2.5 text-xs text-[#090023] cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                checked={godkantGdpr}
                onChange={(e) => setGodkantGdpr(e.target.checked)}
                required
                className="mt-0.5 size-4 accent-[#090023]"
              />
              <span>
                {isEn ? (
                  <>
                    I consent to Motbild processing my personal data in accordance with the{" "}
                    <Link
                      to="/en/privacy-policy"
                      className="underline font-semibold text-[#090023]"
                    >
                      privacy policy
                    </Link>
                    .
                  </>
                ) : (
                  <>
                    Jag samtycker till att Motbild behandlar mina personuppgifter enligt{" "}
                    <Link
                      to="/integritetspolicy"
                      className="underline font-semibold text-[#090023]"
                    >
                      integritetspolicyn
                    </Link>
                    .
                  </>
                )}
              </span>
            </label>

            <p className="text-xs text-[#090023]/80 leading-relaxed">
              {isEn
                ? "Tip: After registering, please also check your spam/junk folder if the confirmation email does not appear in your inbox."
                : "Tips: Kontrollera även skräpposten/skräpkorgen om bekräftelsemejlet inte dyker upp i din inkorg."}
            </p>
          </div>
        )}

        {mode === "reset" && (
          <div className="text-right">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setFel(null);
                setInfo(null);
              }}
              className="text-xs underline text-[#090023] hover:opacity-75 cursor-pointer"
            >
              {isEn ? "Back to Sign in" : "Tillbaka till Logga in"}
            </button>
          </div>
        )}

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
                ? "Create study account"
                : "Skapa studiekonto"
              : mode === "login"
                ? isEn
                  ? "Sign in"
                  : "Logga in"
                : isEn
                  ? "Send reset link"
                  : "Skicka återställningslänk"}
        </button>
      </form>
    </div>
  );
}
