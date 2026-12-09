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
    return res.status(405).json({ error: 'Only POST is allowed' });
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Brevo API key missing' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { typ, data } = body || {};

  try {
    // 1. MEMBERSHIP APPLICATION (ENGLISH)
    if (typ === 'MEDLEM') {
      const { fornamn, efternamn, epost, telefon, ort, engagemang } = data;

      // Confirmation to the member
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild', email: 'support@motbild.se' },
          to: [{ email: epost, name: `${fornamn} ${efternamn}` }],
          subject: 'Confirmation: Your membership application to Motbild',
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #090023;">Thank you for your membership application, ${fornamn}!</h2>
              <p>We hereby confirm that we have received your details and your acceptance of the bylaws of Motbild – Biblical Unitarian Network.</p>
              <p>The association’s board is reviewing your application and we will get back to you shortly.</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Kind regards,<br/><strong>Motbild</strong><br/>support@motbild.se</p>
            </div>
          `,
        }),
      });

      // Notis till Peter / Support
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🔔 Ny medlemsansökan (EN): ${fornamn} ${efternamn} (${ort})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny medlemsansökan har inkommit (Engelska sidan)</h3>
              <p><strong>Namn:</strong> ${fornamn} ${efternamn}</p>
              <p><strong>E-post:</strong> ${epost}</p>
              <p><strong>Telefon:</strong> ${telefon}</p>
              <p><strong>Ort:</strong> ${ort}</p>
              <p><strong>Önskat engagemang:</strong> ${engagemang?.join(', ') || 'Ej specificerat'}</p>
            </div>
          `,
        }),
      });

      return res.status(200).json({ success: true });
    }

    // 2. CO-HOST INQUIRY FROM HOST CHURCH (ENGLISH)
    if (typ === 'MEDARRANGOR') {
      const { fornamn, efternamn, epost, telefon, forsamling, ort, roll, samfund } = data;

      // Confirmation to the church
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild Debate', email: 'support@motbild.se' },
          to: [{ email: epost, name: `${fornamn} ${efternamn}` }],
          subject: 'Confirmation: Your inquiry regarding a debate event – Motbild',
          htmlContent: `
            <div style="font-family: serif; color: #090023; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #090023;">Hello ${fornamn}!</h2>
              <p>Thank you for expressing <strong>${forsamling}</strong>’s interest in co-hosting a public debate event.</p>
              <p>We have received your details and will get back to you personally shortly to discuss scheduling, dates, and participating speakers.</p>
              <br/>
              <p style="font-size: 13px; color: #555;">Kind regards,<br/><strong>Peter Abramsgård</strong><br/>Motbild – Biblical Unitarian Network<br/>+46 73-330 29 83 | support@motbild.se</p>
            </div>
          `,
        }),
      });

      // Notis till Peter / Support
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🏛️ Ny förfrågan från värdförsamling (EN): ${forsamling} (${ort})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny församling vill bli medarrangör (Engelska sidan)</h3>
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

      return res.status(200).json({ success: true });
    }

    // 3. STUDION BIBLE SCHOOL REGISTRATION (ENGLISH)
    if (typ === 'STUDION_REGISTRERING') {
      const supabaseUrl =
        process.env.VITE_SUPABASE_URL || 'https://mcglpgfmyqscmemeszgd.supabase.co';
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (!serviceRoleKey) {
        return res.status(500).json({ error: 'Server configuration key missing.' });
      }

      const cleanFornamn = String(data?.fornamn || '').trim();
      const cleanEfternamn = String(data?.efternamn || '').trim();
      const fullName =
        String(data?.namn || `${cleanFornamn} ${cleanEfternamn}`).trim() || cleanFornamn;
      const cleanEmail = String(data?.epost || '').trim().toLowerCase();
      const password = String(data?.losenord || '');
      const targetRedirect =
        String(data?.redirectTo || '').trim() || 'https://www.motbild.se/en/studion';

      if (!cleanFornamn || !cleanEmail || password.length < 6) {
        return res.status(400).json({
          error: 'Please enter your name, email address, and a password of at least 6 characters.',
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
        const msg = String(linkError?.message || '').toLowerCase();
        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
          return res.status(400).json({
            error:
              'An account with this email address already exists. Please try signing in under the Sign in tab.',
          });
        }
        return res.status(400).json({
          error: linkError?.message || 'Could not create study account.',
        });
      }

      const userId = linkData.user.id;
      const actionLink = linkData.properties.action_link;

      let { data: studentRow } = await supabase
        .from('studion_studenter')
        .select('namn, elevnummer')
        .eq('id', userId)
        .maybeSingle();

      if (!studentRow) {
        const { data: insertedRow } = await supabase
          .from('studion_studenter')
          .insert({ id: userId, namn: fullName, epost: cleanEmail })
          .select('namn, elevnummer')
          .maybeSingle();
        studentRow = insertedRow;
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

      // Welcome and confirmation email to student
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
          subject: `Welcome to Studion Bible School, ${cleanFornamn} – confirm your account (Student No. ${elevnummer})`,
          htmlContent: `
            <div style="font-family: Georgia, serif; color: #090023; line-height: 1.65; max-width: 600px; margin: 0 auto; padding: 24px;">
              <p>Hello ${safeFornamn},</p>
              <p>How wonderful that you have enrolled in Studion Bible School. This is a place for those who seek genuine depth and want to pause before Scripture at their own pace.</p>
              <p>You are now registered as a student with us with your personal student number: <strong>${elevnummer}</strong>.</p>
              <p>To unlock everything, simply confirm your email address by clicking below. You will then be signed in automatically and taken straight into the teaching and your studio:</p>
              <p style="margin: 28px 0;">
                <a href="${actionLink}" style="display: inline-block; background-color: #090023; color: #F9F8F5; text-decoration: none; padding: 14px 24px; border-radius: 10px; font-weight: bold; font-size: 14px;">
                  Confirm your account and go to your studio
                </a>
              </p>
              <p>The next time you visit Studion, you can simply sign in with either your email address and password or with Google.</p>
              <p>Warmly welcome—we’ll see you inside!</p>
              <p style="margin-top: 24px;">
                All the best,<br/>
                <strong>Peter Abramsgård</strong><br/>
                Motbild – Biblical Unitarian Network<br/>
                support@motbild.se
              </p>
            </div>
          `,
        }),
      });

      if (!resStudent.ok) {
        await supabase.auth.admin.deleteUser(userId);
        return res.status(500).json({
          error: 'Could not send the welcome email. Please try again shortly.',
        });
      }

      // Admin notification to support@motbild.se
      await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Motbild System', email: 'support@motbild.se' },
          to: [{ email: 'support@motbild.se', name: 'Motbild Admin' }],
          subject: `🎓 Ny elev i Studion (EN): ${fullName} (Elevnr ${elevnummer})`,
          htmlContent: `
            <div style="font-family: sans-serif; color: #090023;">
              <h3>Ny elev har skrivit in sig i Studion (Engelska sidan)</h3>
              <p><strong>Namn:</strong> ${safeFullName}</p>
              <p><strong>Elevnummer:</strong> ${elevnummer}</p>
              <p><strong>E-post:</strong> ${safeEmail}</p>
            </div>
          `,
        }),
      });

      return res.status(200).json({ success: true, elevnummer });
    }

    return res.status(400).json({ error: 'Unknown type' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
