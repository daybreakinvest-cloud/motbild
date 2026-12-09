import { createClient } from "@supabase/supabase-js";

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Endast POST är tillåtet' });
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.error('FEL: BREVO_API_KEY saknas i Vercel');
    return res.status(500).json({ error: 'Brevo API-nyckel saknas' });
  }

  // Säkerställ att datan tolkas rätt oavsett format
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { typ, data } = body || {};

  console.log('Mottagen typ:', typ);
  console.log('Mottagen data:', data);

  try {
    // 1. ANMÄLAN OM MEDLEMSKAP
    if (typ === 'MEDLEM') {
      const { fornamn, efternamn, epost, telefon, ort, engagemang } = data;

      // Bekräftelse till medlemmen
      const resMedlem = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild', email: 'support@motbild.se' },
          to: [{ email: epost, name: `${fornamn} ${efternamn}` }],
          subject: 'Bekräftelse: Din medlemsansökan till Motbild',
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2>Tack för din medlemsansökan, ${fornamn}!</h2>
              <p>Vi bekräftar härmed att vi har tagit emot dina uppgifter och ditt godkännande av stadgarna för Motbild – Bibliskt Unitariskt Nätverk.</p>
              <p>Föreningens styrelse handlägger ansökan och vi återkommer till dig inom kort.</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Med vänlig hälsning,<br/><strong>Föreningen Motbild</strong><br/>support@motbild.se</p>
            </div>
          `,
        }),
      });

      const svarMedlem = await resMedlem.json();
      console.log('Brevo svar medlem:', resMedlem.status, svarMedlem);

      // Notis till Peter / Support
      const resAdmin = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🔔 Ny medlemsansökan: ${fornamn} ${efternamn} (${ort})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny medlemsansökan har inkommit</h3>
              <p><strong>Namn:</strong> ${fornamn} ${efternamn}</p>
              <p><strong>E-post:</strong> ${epost}</p>
              <p><strong>Telefon:</strong> ${telefon}</p>
              <p><strong>Ort:</strong> ${ort}</p>
              <p><strong>Önskat engagemang:</strong> ${engagemang?.join(', ') || 'Ej specificerat'}</p>
            </div>
          `,
        }),
      });

      const svarAdmin = await resAdmin.json();
      console.log('Brevo svar admin:', resAdmin.status, svarAdmin);

      return res.status(200).json({ success: true, svarMedlem, svarAdmin });
    }

    // 2. FÖRFRÅGAN FRÅN VÄRDFÖRSAMLING (MEDARRANGÖR)
    if (typ === 'MEDARRANGOR') {
      const { fornamn, efternamn, epost, telefon, forsamling, ort, roll, samfund } = data;

      const resArrangor = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild Debatt', email: 'support@motbild.se' },
          to: [{ email: epost, name: `${fornamn} ${efternamn}` }],
          subject: 'Bekräftelse: Er förfrågan om debattarrangemang – Motbild',
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2>Hej ${fornamn}!</h2>
              <p>Tack för att <strong>${forsamling}</strong> har anmält intresse för att stå som värdförsamling för ett offentligt debattarrangemang.</p>
              <p>Vi har tagit emot era uppgifter och återkommer personligen inom kort för att diskutera tidsplan, datum och medverkande talare.</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Med vänlig hälsning,<br/><strong>Peter Abramsgård</strong><br/>Motbild – Bibliskt Unitariskt Nätverk<br/>073-330 29 83 | support@motbild.se</p>
            </div>
          `,
        }),
      });

      const svarArrangor = await resArrangor.json();
      console.log('Brevo svar arrangör:', resArrangor.status, svarArrangor);

      const resAdmin2 = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🏛️ Ny förfrågan från värdförsamling: ${forsamling} (${ort})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny församling vill bli medarrangör</h3>
              <p><strong>Församling:</strong> ${forsamling}</p>
              <p><strong>Ort:</strong> ${ort}</p>
              <p><strong>Samfund:</strong> ${samfund || 'Ej angett'}</p>
              <p><strong>Kontaktperson:</strong> ${fornamn} ${efternamn} (${roll})</p>
              <p><strong>E-post:</strong> ${epost}</p>
              <p><strong>Telefon:</strong> ${telefon}</p>
            </div>
          `,
        }),
      });

      const svarAdmin2 = await resAdmin2.json();
      console.log('Brevo svar admin 2:', resAdmin2.status, svarAdmin2);

      return res.status(200).json({ success: true, svarArrangor, svarAdmin2 });
    }

    // 3. REGISTRERING I BIBELSKOLAN STUDION
    if (typ === 'STUDION_REGISTRERING') {
      const supabaseUrl =
        process.env.VITE_SUPABASE_URL || 'https://mcglpgfmyqscmemeszgd.supabase.co';
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (!serviceRoleKey) {
        console.error('FEL: SUPABASE_SERVICE_ROLE_KEY saknas i Vercel');
        return res.status(500).json({ error: 'Servernyckel saknas i konfigurationen.' });
      }

      const cleanFornamn = String(data?.fornamn || '').trim();
      const cleanEfternamn = String(data?.efternamn || '').trim();
      const fullName =
        String(data?.namn || `${cleanFornamn} ${cleanEfternamn}`).trim() || cleanFornamn;
      const cleanEmail = String(data?.epost || '').trim().toLowerCase();
      const password = String(data?.losenord || '');
      const targetRedirect =
        String(data?.redirectTo || '').trim() || 'https://www.motbild.se/studion';

      if (!cleanFornamn || !cleanEmail || password.length < 6) {
        return res.status(400).json({
          error: 'Fyll i namn, e-postadress och ett lösenord på minst 6 tecken.',
        });
      }

      const supabase = createClient(supabaseUrl, serviceRoleKey);

      const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
        type: 'signup',
        email: cleanEmail,
        password,
        options: {
          redirectTo: targetRedirect,
          data: {
            namn: fullName,
            full_name: fullName,
            fornamn: cleanFornamn,
            efternamn: cleanEfternamn,
          },
        },
      });

      if (linkError || !linkData?.user || !linkData?.properties?.action_link) {
        console.error('Supabase generateLink fel:', linkError);
        const msg = String(linkError?.message || '').toLowerCase();
        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
          return res.status(400).json({
            error:
              'Det finns redan ett konto med denna e-postadress. Prova att logga in under fliken Logga in.',
          });
        }
        return res.status(400).json({
          error: linkError?.message || 'Kunde inte skapa studiekontot.',
        });
      }

      const userId = linkData.user.id;
      const actionLink = linkData.properties.action_link;

      // Hämta eller skapa elevrad i studion_studenter och hämta elevnumret
      let { data: studentRow } = await supabase
        .from('studion_studenter')
        .select('namn, elevnummer')
        .eq('id', userId)
        .maybeSingle();

      if (!studentRow) {
        const { data: insertedRow, error: insertErr } = await supabase
          .from('studion_studenter')
          .insert({ id: userId, namn: fullName, epost: cleanEmail })
          .select('namn, elevnummer')
          .maybeSingle();

        if (insertErr) {
          console.error('Kunde inte spara i studion_studenter:', insertErr);
        } else {
          studentRow = insertedRow;
        }
      } else if (!studentRow.namn) {
        await supabase
          .from('studion_studenter')
          .update({ namn: fullName })
          .eq('id', userId);
      }

      const rawNr = studentRow?.elevnummer;
      const elevnummer = rawNr ? String(rawNr).padStart(4, '0') : '0001';
      const safeFornamn = escapeHtml(cleanFornamn);
      const safeFullName = escapeHtml(fullName);
      const safeEmail = escapeHtml(cleanEmail);

      // Välkomst- och bekräftelsemejl till eleven
      const resStudent = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild Studion', email: 'support@motbild.se' },
          to: [{ email: cleanEmail, name: fullName }],
          subject: `Välkommen till Bibelskolan Studion, ${cleanFornamn} – bekräfta ditt konto (Elevnr ${elevnummer})`,
          htmlContent: `
            <div style="font-family: Georgia, serif; color: #090023; line-height: 1.65; max-width: 600px; margin: 0 auto; padding: 24px;">
              <p>Hej ${safeFornamn},</p>
              <p>Vad roligt att du har skrivit in dig i Bibelskolan Studion. Det här är en plats för dig som söker verklig fördjupning och vill stanna upp inför Skriften i egen takt.</p>
              <p>Du är nu registrerad som elev hos oss med ditt personliga elevnummer: <strong>${elevnummer}</strong>.</p>
              <p>För att öppna allt behöver du bara bekräfta din e-postadress genom att klicka här nedanför. Då blir du inloggad direkt och kommer rakt in till undervisningen och din studio:</p>
              <p style="margin: 28px 0;">
                <a href="${actionLink}" style="display: inline-block; background-color: #090023; color: #F9F8F5; text-decoration: none; padding: 14px 24px; border-radius: 10px; font-weight: bold; font-size: 14px;">
                  Bekräfta ditt konto och gå till din studio
                </a>
              </p>
              <p>Nästa gång du besöker Studion loggar du enkelt in med antingen din e-postadress och ditt lösenord eller med Google.</p>
              <p>Varmt välkommen – vi ses där inne!</p>
              <p style="margin-top: 24px;">
                Allt gott,<br/>
                <strong>Peter Abramsgård</strong><br/>
                Motbild – Bibliskt Unitariskt Nätverk<br/>
                support@motbild.se
              </p>
            </div>
          `,
        }),
      });

      if (!resStudent.ok) {
        const brevoErr = await resStudent.text();
        console.error('Brevo fel Studion välkomstmejl:', brevoErr);
        await supabase.auth.admin.deleteUser(userId);
        return res.status(500).json({
          error: 'Kunde inte skicka välkomstmejlet. Försök igen om en stund.',
        });
      }

      // Notis / kopia till support@motbild.se
      const resAdminStudion = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🎓 Ny elev i Studion: ${fullName} (Elevnr ${elevnummer})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny elev har skrivit in sig i Bibelskolan Studion</h3>
              <p><strong>Namn:</strong> ${safeFullName}</p>
              <p><strong>Elevnummer:</strong> ${elevnummer}</p>
              <p><strong>E-post:</strong> ${safeEmail}</p>
            </div>
          `,
        }),
      });

      if (!resAdminStudion.ok) {
        console.error('Brevo admin-notis fel:', await resAdminStudion.text());
      }

      return res.status(200).json({ success: true, elevnummer });
    }

    return res.status(400).json({ error: 'Okänd typ' });
  } catch (err: any) {
    console.error('Kritiskt fel i notify:', err);
    return res.status(500).json({ error: err.message });
  }
}
