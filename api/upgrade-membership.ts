import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Endast POST är tillåtet" });
  }

  const supabaseUrl =
    process.env.VITE_SUPABASE_URL || "https://mcglpgfmyqscmemeszgd.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return res.status(500).json({ error: "SUPABASE_SERVICE_ROLE_KEY saknas i Vercel" });
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "BREVO_API_KEY saknas i Vercel" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const { epost, medlemstyp, engagemang, annat, website } = body || {};

  const referer = String(req.headers["referer"] || "");
  const isEnglish =
    body?.sprak === "en" || body?.lang === "en" || referer.includes("/en/");

  // Bottest
  if (website && String(website).trim() !== "") {
    return res.status(200).json({ success: true });
  }

  if (!epost || !String(epost).trim()) {
    return res.status(400).json({
      error: isEnglish ? "Email address is missing." : "E-postadress saknas.",
    });
  }

  const cleanEmail = String(epost).trim().toLowerCase();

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
    const isActive = medlemstyp === "aktiv" || medlemstyp === "active";
    const finalEngagemang = isActive
      ? [isEnglish ? "Active member" : "Aktiv medlem", ...(engagemang || [])]
      : [isEnglish ? "Passive member" : "Passiv medlem"];
    const finalAnnat = isActive && annat ? String(annat).trim() : "";

    const { error: updateErr } = await supabase
      .from("medlemmar")
      .update({
        engagemang: finalEngagemang,
        annat_engagemang: finalAnnat || null,
      })
      .eq("epost", cleanEmail);

    if (updateErr) {
      console.error("Supabase update error:", updateErr);
      return res.status(500).json({
        error: isEnglish
          ? "Could not update membership in the database."
          : "Kunde inte uppdatera medlemskapet i databasen.",
      });
    }

    // 3. Skicka bekräftelsemejl via Brevo
    const memberSubject = isEnglish
      ? "Confirmation: Your membership update – Motbild"
      : "Bekräftelse: Ändring av ditt medlemskap i Motbild";

    const memberHtml = isEnglish
      ? `
        <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Hello ${medlem.fornamn}!</h2>
          <p>We confirm that your membership in the Motbild Association has been successfully updated.</p>
          <p><strong>New membership status:</strong> ${finalEngagemang.join(", ")}</p>
          ${finalAnnat ? `<p><strong>Other competence:</strong> ${finalAnnat}</p>` : ""}
          <p>Thank you for your dedication and support!</p>
          <br/>
          <p style="font-size: 13px; color: #555;">Warm regards,<br/><strong>The Motbild Association</strong><br/>support@motbild.se</p>
        </div>
      `
      : `
        <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Hej ${medlem.fornamn}!</h2>
          <p>Vi bekräftar härmed att ditt medlemskap i Föreningen Motbild har uppdaterats.</p>
          <p><strong>Ny medlemsstatus:</strong> ${finalEngagemang.join(", ")}</p>
          ${finalAnnat ? `<p><strong>Övrig kompetens:</strong> ${finalAnnat}</p>` : ""}
          <p>Tack för ditt engagemang och stöd!</p>
          <br/>
          <p style="font-size: 13px; color: #555;">Med vänlig hälsning,<br/><strong>Föreningen Motbild</strong><br/>support@motbild.se</p>
        </div>
      `;

    const memberEmailRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Motbild", email: "support@motbild.se" },
        to: [{ email: cleanEmail, name: `${medlem.fornamn} ${medlem.efternamn}` }],
        subject: memberSubject,
        htmlContent: memberHtml,
      }),
    });

    if (!memberEmailRes.ok) {
      const errText = await memberEmailRes.text();
      console.error("Brevo member email error:", errText);
    }

    const adminEmailRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Motbild System", email: "support@motbild.se" },
        to: [{ email: "support@motbild.se", name: "Motbild Admin" }],
        subject: isEnglish
          ? `🔄 Membership updated (EN): ${medlem.fornamn} ${medlem.efternamn}`
          : `🔄 Medlemskap uppdaterat: ${medlem.fornamn} ${medlem.efternamn}`,
        htmlContent: `
          <div style="font-family: sans-serif; color: #090023;">
            <h3>${isEnglish ? "Membership has been updated via /en/join" : "Ett medlemskap har uppdaterats"}</h3>
            <p><strong>${isEnglish ? "Member" : "Medlem"}:</strong> ${medlem.fornamn} ${medlem.efternamn}</p>
            <p><strong>${isEnglish ? "Email" : "E-post"}:</strong> ${cleanEmail}</p>
            <p><strong>${isEnglish ? "New status" : "Ny status"}:</strong> ${finalEngagemang.join(", ")}</p>
            ${finalAnnat ? `<p><strong>${isEnglish ? "Other" : "Annat"}:</strong> ${finalAnnat}</p>` : ""}
          </div>
        `,
      }),
    });

    if (!adminEmailRes.ok) {
      const errText = await adminEmailRes.text();
      console.error("Brevo admin email error:", errText);
    }

    return res.status(200).json({ success: true });
  } catch (err: any) {
    console.error("Unexpected upgrade error:", err);
    return res.status(500).json({ error: err.message });
  }
}
