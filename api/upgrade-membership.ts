import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://mcglpgfmyqscmemeszgd.supabase.co";
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_NWVbRb1w62MTcMmW0ImfNg_-N4vaTj6";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Endast POST är tillåtet" });
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Brevo API-nyckel saknas" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const { epost, medlemstyp, engagemang, annat, website } = body || {};

  // Bottest
  if (website && website.trim() !== "") {
    return res.status(200).json({ success: true });
  }

  if (!epost || !epost.trim()) {
    return res.status(400).json({ error: "E-postadress saknas" });
  }

  const cleanEmail = epost.trim().toLowerCase();
  const referer = req.headers["referer"] || "";
  const isEnglish = body.sprak === "en" || body.lang === "en" || referer.includes("/en/");

  try {
    // 1. Kontrollera att medlemmen finns i Supabase
    const { data: medlem, error: dbErr } = await supabase
      .from("medlemmar")
      .select("fornamn, efternamn, epost")
      .eq("epost", cleanEmail)
      .maybeSingle();

    if (dbErr || !medlem) {
      return res.status(404).json({
        error: isEnglish
          ? "No registered member was found with this email address."
          : "Ingen registrerad medlem hittades med denna e-postadress.",
      });
    }

    // 2. Uppdatera medlemsuppgifterna i databasen
    const finalEngagemang =
      medlemstyp === "aktiv" || medlemstyp === "active"
        ? [isEnglish ? "Active member" : "Aktiv medlem", ...(engagemang || [])]
        : [isEnglish ? "Passive member" : "Passiv medlem"];

    await supabase
      .from("medlemmar")
      .update({
        engagemang: finalEngagemang,
        annat_engagemang: annat ? annat.trim() : null,
      })
      .eq("epost", cleanEmail);

    // 3. Skicka bekräftelsemejl via Brevo
    if (isEnglish) {
      // ENGELSKT MEJL
      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Motbild", email: "support@motbild.se" },
          to: [{ email: cleanEmail, name: `${medlem.fornamn} ${medlem.efternamn}` }],
          subject: "Confirmation: Your membership update – Motbild",
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2>Hello ${medlem.fornamn}!</h2>
              <p>We confirm that your membership in the Motbild Association has been successfully updated.</p>
              <p><strong>New membership status:</strong> ${finalEngagemang.join(", ")}</p>
              ${annat ? `<p><strong>Other competence:</strong> ${annat}</p>` : ""}
              <p>Thank you for your dedication and support!</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Warm regards,<br/><strong>The Motbild Association</strong><br/>support@motbild.se</p>
            </div>
          `,
        }),
      });

      // Notis till Peter/Support på engelska
      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Motbild System", email: "support@motbild.se" },
          to: [{ email: "support@motbild.se", name: "Motbild Admin" }],
          subject: `🔄 Membership updated (EN): ${medlem.fornamn} ${medlem.efternamn}`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Membership has been updated via /en/join</h3>
              <p><strong>Member:</strong> ${medlem.fornamn} ${medlem.efternamn}</p>
              <p><strong>Email:</strong> ${cleanEmail}</p>
              <p><strong>New status:</strong> ${finalEngagemang.join(", ")}</p>
            </div>
          `,
        }),
      });
    } else {
      // SVENSKT MEJL
      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Motbild", email: "support@motbild.se" },
          to: [{ email: cleanEmail, name: `${medlem.fornamn} ${medlem.efternamn}` }],
          subject: "Bekräftelse: Ändring av ditt medlemskap i Motbild",
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2>Hej ${medlem.fornamn}!</h2>
              <p>Vi bekräftar härmed att ditt medlemskap i Föreningen Motbild har uppdaterats.</p>
              <p><strong>Ny medlemsstatus:</strong> ${finalEngagemang.join(", ")}</p>
              ${annat ? `<p><strong>Övrig kompetens:</strong> ${annat}</p>` : ""}
              <p>Tack för ditt engagemang och stöd!</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Med vänlig hälsning,<br/><strong>Föreningen Motbild</strong><br/>support@motbild.se</p>
            </div>
          `,
        }),
      });

      // Notis till Peter/Support på svenska
      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Motbild System", email: "support@motbild.se" },
          to: [{ email: "support@motbild.se", name: "Motbild Admin" }],
          subject: `🔄 Medlemskap uppdaterat: ${medlem.fornamn} ${medlem.efternamn}`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ett medlemskap har uppdaterats</h3>
              <p><strong>Medlem:</strong> ${medlem.fornamn} ${medlem.efternamn}</p>
              <p><strong>E-post:</strong> ${cleanEmail}</p>
              <p><strong>Ny status:</strong> ${finalEngagemang.join(", ")}</p>
            </div>
          `,
        }),
      });
    }

    return res.status(200).json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
